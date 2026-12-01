/**
 * Serveur MCP « qrcode-studio » (stdio) : génère des QR codes stylés en PNG/SVG.
 * Build : npm run build:mcp · Lancement : node mcp/dist/server.js
 */
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import sharp from 'sharp';
import { z } from 'zod';
import { slugify } from '../src/bulk';
import { CUSTOM_DOTS, CUSTOM_SQUARES } from '../src/corners';
import { loadFontAwesome, searchIcons } from '../src/fa';
import { ICONS } from '../src/icons';
import { PRESETS } from '../src/presets';
import type { State } from '../src/state';
import { renderQr, resolveIconId } from './render';

const hex = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Couleur au format #rrggbb')
  .transform((s) => s.toLowerCase());
const text = z.string().optional();

const DOTS = ['square', 'dots', 'rounded', 'extra-rounded', 'classy', 'classy-rounded'] as const;
const CORNER_SQUARES = ['square', 'extra-rounded', 'dot', 'dots', ...CUSTOM_SQUARES] as const;
const CORNER_DOTS = ['square', 'dot', 'rounded', ...CUSTOM_DOTS] as const;

const content = z
  .object({
    kind: z
      .enum([
        'url',
        'text',
        'wifi',
        'email',
        'tel',
        'sms',
        'whatsapp',
        'vcard',
        'event',
        'epc',
        'geo',
      ])
      .default('url')
      .describe('Type de contenu. epc = virement SEPA (Girocode).'),
    url: text.describe('kind=url'),
    text: text.describe('kind=text'),
    wifiSsid: text,
    wifiPass: text,
    wifiEnc: z.enum(['WPA', 'WEP', 'nopass']).optional(),
    wifiHidden: z.boolean().optional(),
    mailTo: text,
    mailSubject: text,
    mailBody: text,
    tel: text,
    smsNumber: text,
    smsMessage: text,
    waNumber: text.describe('kind=whatsapp, numéro avec indicatif'),
    waMessage: text,
    vcFirst: text.describe('kind=vcard'),
    vcLast: text,
    vcOrg: text,
    vcTitle: text,
    vcTel: text,
    vcEmail: text,
    vcUrl: text,
    evTitle: text.describe('kind=event'),
    evStart: text.describe('AAAA-MM-JJTHH:MM, heure locale'),
    evEnd: text,
    evLocation: text,
    evDesc: text,
    epcName: text.describe('kind=epc, bénéficiaire'),
    epcIban: text,
    epcBic: text,
    epcAmount: text.describe('Montant en euros, ex. « 25 » ou « 12,50 »'),
    epcRef: text.describe('Motif du virement'),
    geoLat: text,
    geoLng: text,
  })
  .describe('Ce que le QR encode. Ne renseigne que les champs du type choisi.');

const style = z
  .object({
    shape: z.enum(['square', 'circle']).optional().describe('Silhouette du QR'),
    dots: z.enum(DOTS).optional().describe('Forme des modules'),
    dotsFill: z.enum(['solid', 'linear', 'radial']).optional(),
    dotsColor: hex.optional(),
    dotsColor2: hex.optional().describe('2ᵉ couleur du dégradé'),
    gradRotation: z.number().min(0).max(360).optional().describe('Angle du dégradé linéaire'),
    cornerSquare: z
      .enum(CORNER_SQUARES)
      .optional()
      .describe('Cadre des 3 repères ; leaf = feuille, bevel = octogone Art déco'),
    cornerSquareColor: hex.optional(),
    cornerDot: z.enum(CORNER_DOTS).optional().describe('Œil des repères'),
    cornerDotColor: hex.optional(),
    cornersSync: z.boolean().optional().describe('Coins du même remplissage que les modules'),
    bgColor: hex.optional(),
    bgTransparent: z.boolean().optional(),
    margin: z.number().min(0).max(96).optional().describe('Marge pour un QR de 1024 px'),
    ec: z.enum(['L', 'M', 'Q', 'H']).optional().describe('Correction d’erreurs (H avec un logo)'),
  })
  .optional();

const logo = z
  .object({
    icon: z
      .string()
      .optional()
      .describe(
        `Pictogramme au centre : nom maison (${Object.keys(ICONS).join(', ')}), nom Font Awesome (« instagram », « mug-hot ») ou identifiant (« fa-brands:github »). Voir search_icons.`,
      ),
    imagePath: z.string().optional().describe('Chemin d’une image locale (PNG, JPG, WebP, SVG)'),
    iconColor: hex.optional(),
    iconBg: hex.optional().describe('Couleur de la pastille'),
    iconShape: z.enum(['circle', 'squircle', 'none']).optional(),
    size: z.number().min(10).max(45).optional().describe('Taille en % du QR'),
  })
  .optional()
  .describe('Logo central. Absent = pas de logo.');

const frame = z
  .object({
    text: z.string().max(28).describe('Appel à l’action, ex. « SCANNEZ-MOI »'),
    position: z.enum(['bottom', 'top']).default('bottom'),
    color: hex.optional(),
    textColor: hex.optional(),
  })
  .optional()
  .describe('Cadre avec étiquette autour du QR.');

function defaultDir() {
  const downloads = join(homedir(), 'Downloads');
  return join(existsSync(downloads) ? downloads : tmpdir(), 'qrcodes');
}

const server = new McpServer({ name: 'qrcode-studio', version: '1.0.0' });

server.registerTool(
  'generate_qr_code',
  {
    title: 'Générer un QR code stylé',
    description: [
      'Génère un QR code stylé (PNG et/ou SVG), l’enregistre sur le disque et le relit pour vérifier qu’il se scanne.',
      `Styles prêts (preset) : ${PRESETS.map((p) => `${p.name} (${p.mood})`).join(', ')}.`,
      'Le preset est appliqué d’abord, puis style, logo et frame le surchargent.',
      'Renvoie un aperçu, le chemin des fichiers et le résultat du test de lecture.',
    ].join(' '),
    inputSchema: {
      content,
      preset: z.string().optional().describe('Nom d’un style prêt (accents et casse ignorés)'),
      style,
      logo,
      frame,
      format: z.enum(['png', 'svg', 'both']).default('png'),
      size: z.number().int().min(128).max(4096).default(1024).describe('Côté du QR en pixels'),
      outputDir: z.string().optional().describe('Dossier de sortie (défaut : ~/Downloads/qrcodes)'),
      fileName: z.string().optional().describe('Nom de fichier sans extension'),
    },
  },
  async (args) => {
    try {
      const state = {
        ...stripUndefined(args.content),
        ...stripUndefined(args.style ?? {}),
      } as Partial<State>;

      if (args.logo?.imagePath) state.logo = 'upload';
      else if (args.logo?.icon) {
        const id = await resolveIconId(args.logo.icon);
        if (!id) throw new Error(`Icône introuvable « ${args.logo.icon} ». Utilise search_icons.`);
        Object.assign(state, { logo: 'icon', icon: id });
      } else state.logo = 'none';
      if (args.logo) {
        const { iconColor, iconBg, iconShape, size } = args.logo;
        Object.assign(state, stripUndefined({ iconColor, iconBg, iconShape, logoSize: size }));
      }
      if (args.frame) {
        const { text: t, position, color, textColor } = args.frame;
        Object.assign(
          state,
          stripUndefined({
            frame: position,
            frameText: t,
            frameColor: color,
            frameTextColor: textColor,
          }),
        );
      }

      const result = await renderQr(
        { state, preset: args.preset, logoPath: args.logo?.imagePath },
        args.size,
      );

      const dir = resolve(args.outputDir ?? defaultDir());
      await mkdir(dir, { recursive: true });
      const base = args.fileName ? slugify(args.fileName) : `qr-${slugify(result.data)}`;
      const files: string[] = [];
      if (args.format !== 'svg') {
        const png = join(dir, `${base}.png`);
        await writeFile(png, result.png);
        files.push(png);
      }
      if (args.format !== 'png') {
        const svg = join(dir, `${base}.svg`);
        await writeFile(svg, result.svg);
        files.push(svg);
      }

      const preview = await sharp(result.png).resize({ width: 384 }).png().toBuffer();
      const scan =
        result.scan === 'ok'
          ? 'relu avec succès'
          : result.scan === 'mismatch'
            ? 'relu mais contenu différent'
            : 'non relu par le décodeur strict : à tester avec un téléphone';
      return {
        content: [
          { type: 'image', data: preview.toString('base64'), mimeType: 'image/png' },
          {
            type: 'text',
            text: [
              `Fichiers : ${files.join(', ')}`,
              `Dimensions : ${result.width}×${result.height} px`,
              `Contenu encodé : ${result.data}`,
              `Test de lecture : ${scan}`,
              ...result.warnings.map((w) => `Attention : ${w}`),
            ].join('\n'),
          },
        ],
      };
    } catch (err) {
      return {
        isError: true,
        content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }],
      };
    }
  },
);

server.registerTool(
  'search_icons',
  {
    title: 'Chercher une icône',
    description:
      'Cherche dans les ~2 000 icônes Font Awesome Free (français ou anglais). Renvoie des identifiants à passer à generate_qr_code (logo.icon).',
    inputSchema: {
      query: z.string().describe('Ex. « café », « instagram », « maison »'),
      family: z.enum(['all', 'solid', 'regular', 'brands']).default('all'),
      limit: z.number().int().min(1).max(100).default(20),
    },
  },
  async ({ query, family, limit }) => {
    const { results, total } = searchIcons(await loadFontAwesome(), query, family, limit);
    return {
      content: [
        {
          type: 'text',
          text: total
            ? `${total} résultat(s) :\n${results.map((i) => `${i.id}  (${i.terms.join(', ')})`).join('\n')}`
            : 'Aucune icône. Essaie un mot anglais.',
        },
      ],
    };
  },
);

function stripUndefined<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
}

await server.connect(new StdioServerTransport());
