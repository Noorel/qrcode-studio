/**
 * Rendu des QR côté Node pour le serveur MCP : mêmes modules que l'app web
 * (contenus, styles, coins maison, cadre, icônes), rendu SVG via jsdom puis PNG via sharp.
 */
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { JSDOM } from 'jsdom';
import QRCodeStyling, { type Options } from 'qr-code-styling';
import sharp from 'sharp';
import { applyCustomCorners } from '../src/corners';
import { loadFontAwesome, normalize, type FaIcon } from '../src/fa';
import { frameLayout, frameSvg } from '../src/frame';
import { builtinIcon, isIconName, type IconDef } from '../src/icons';
import { buildPayload, contentErrors } from '../src/payload';
import { PRESETS } from '../src/presets';
import { scanWarnings, toQrOptions } from '../src/qr-options';
import { verifyScan, type ScanResult } from '../src/scan';
import { DEFAULT_STATE, sanitize, type State } from '../src/state';

export interface RenderRequest {
  /** Champs de l'état de l'app (contenu + style), mêmes noms que dans l'interface. */
  state: Partial<State>;
  /** Nom d'un style prêt, appliqué avant `state` (accents et casse ignorés). */
  preset?: string | undefined;
  /** Image locale à poser au centre (PNG, JPG, SVG, WebP). */
  logoPath?: string | undefined;
}

export interface RenderResult {
  state: State;
  data: string;
  svg: string;
  png: Buffer;
  width: number;
  height: number;
  scan: ScanResult;
  warnings: string[];
}

export const findPreset = (name: string) =>
  PRESETS.find((p) => normalize(p.name) === normalize(name));

let faIcons: Map<string, FaIcon> | null = null;
async function fa() {
  faIcons ??= new Map((await loadFontAwesome()).map((i) => [i.id, i]));
  return faIcons;
}

/**
 * Accepte un pictogramme maison (« wifi »), un identifiant Font Awesome
 * (« fa-brands:instagram ») ou un simple nom Font Awesome (« instagram »).
 */
export async function resolveIconId(name: string): Promise<string | null> {
  if (isIconName(name)) return name;
  const icons = await fa();
  if (icons.has(name)) return name;
  const key = normalize(name);
  for (const set of ['brands', 'solid', 'regular'])
    if (icons.has(`fa-${set}:${key}`)) return `fa-${set}:${key}`;
  return null;
}

const MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

async function fileToDataUri(path: string) {
  const mime = MIME[extname(path).toLowerCase()];
  if (!mime)
    throw new Error(`Format de logo non pris en charge : ${path} (PNG, JPG, WebP ou SVG).`);
  return `data:${mime};base64,${(await readFile(path)).toString('base64')}`;
}

const dataUriBuffer = (uri: string) => {
  const [head = '', body = ''] = uri.split(',', 2);
  return head.endsWith(';base64')
    ? Buffer.from(body, 'base64')
    : Buffer.from(decodeURIComponent(body), 'utf8');
};

/**
 * jsdom ne décode pas les images : on fournit à qr-code-styling un « nodeCanvas » minimal
 * qui mesure l'image avec sharp et la réinjecte telle quelle dans le SVG.
 */
const imageLoader = {
  loadImage: async (src: string) => {
    const { width, height } = await sharp(dataUriBuffer(src)).metadata();
    return { width, height, src };
  },
  createCanvas: () => {
    let src = '';
    return {
      getContext: () => ({ drawImage: (img: { src: string }) => (src = img.src) }),
      toDataURL: () => src,
    };
  },
};

export async function renderQr(req: RenderRequest, size = 1024): Promise<RenderResult> {
  const preset = req.preset ? findPreset(req.preset) : undefined;
  if (req.preset && !preset)
    throw new Error(
      `Style inconnu « ${req.preset} ». Choix : ${PRESETS.map((p) => p.name).join(', ')}.`,
    );
  const state = sanitize({ ...DEFAULT_STATE, ...preset?.style, ...req.state });

  const errors = contentErrors(state);
  if (errors.length) throw new Error(errors.join(' '));
  const data = buildPayload(state);
  if (!data.trim()) throw new Error('Le contenu est vide.');

  const icons = state.logo === 'icon' && !isIconName(state.icon) ? await fa() : null;
  const resolve = (id: string): IconDef | null => builtinIcon(id) ?? icons?.get(id)?.def ?? null;
  const uploaded = req.logoPath ? await fileToDataUri(req.logoPath) : null;

  const base = toQrOptions(state, data, size, uploaded, resolve);
  // Les types de qr-code-styling attendent le module « canvas », absent ici : on passe notre
  // chargeur minimal et jsdom, d'où la conversion.
  const options = {
    ...base,
    type: 'svg',
    jsdom: JSDOM,
    nodeCanvas: imageLoader,
    imageOptions: { ...base.imageOptions, saveAsBlob: true },
  } as unknown as Options;
  const qr = new QRCodeStyling(options);
  qr.applyExtension((svg) => {
    applyCustomCorners(svg, state.cornerSquare, state.cornerDot);
  });
  const raw: unknown = await qr.getRawData('svg');
  if (!(raw instanceof Buffer)) throw new Error('Rendu SVG impossible.');

  let svg = raw.toString('utf8');
  let [width, height] = [size, size];
  if (state.frame !== 'none') {
    const frame = {
      position: state.frame,
      text: state.frameText,
      color: state.frameColor,
      textColor: state.frameTextColor,
    };
    svg = frameSvg(svg, size, frame);
    ({ width, height } = frameLayout(size, state.frame));
  }

  const png = await sharp(Buffer.from(svg)).png().toBuffer();

  // Relecture du QR (sans le cadre) sur fond blanc, comme imprimé.
  const scanSize = 600;
  const plain = await sharp(raw)
    .resize(scanSize, scanSize)
    .flatten({ background: '#ffffff' })
    .ensureAlpha()
    .raw()
    .toBuffer();
  const scan = verifyScan(new Uint8ClampedArray(plain), scanSize, scanSize, data);

  return { state, data, svg, png, width, height, scan, warnings: scanWarnings(state, data) };
}
