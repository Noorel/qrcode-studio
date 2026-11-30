import 'modern-normalize/modern-normalize.css';
import './style.css';

import QRCodeStyling, { type FileExtension, type Options } from 'qr-code-styling';
import { parseBulk } from './bulk';
import { contrastRatio } from './color';
import { applyCustomCorners, dotPath, squarePath } from './corners';
import { drawFrame, FRAME_FONT, frameLayout, frameSvg, type FrameStyle } from './frame';
import { readForm, writeForm } from './form';
import { isFaId, loadFontAwesome, searchIcons, type FaIcon, type FaSet } from './fa';
import { builtinIcon, glyphSvg, ICON_LABELS, ICONS, iconGlyph, type IconName } from './icons';
import { buildPayload, contentErrors } from './payload';
import { PRESETS } from './presets';
import { extensionOf, printInfo, scanWarnings, toQrOptions } from './qr-options';
import { decodeShare, encodeShare } from './share';
import { DEFAULT_STATE, loadState, saveState, type State } from './state';

const PREVIEW_SIZE = 720;

const $ = (sel: string) => {
  const el = document.querySelector<HTMLElement>(sel);
  if (!el) throw new Error(`Élément introuvable : ${sel}`);
  return el;
};
const escapeHtml = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c);

/* ---------- Puces de formes (aperçu 2×2 modules) ---------- */
const g = (inner: string) =>
  `<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">${inner}</svg>`;
const ring = (outer: string, inner: string) =>
  g(`<path fill-rule="evenodd" d="${outer} ${inner}"/>`);

const DOT_SHAPES: Record<State['dots'], [string, string]> = {
  square: [
    'Carrés',
    g(
      '<rect x="2" y="2" width="7" height="7"/><rect x="11" y="2" width="7" height="7"/><rect x="2" y="11" width="7" height="7"/>',
    ),
  ],
  dots: [
    'Points',
    g(
      '<circle cx="5.5" cy="5.5" r="3.5"/><circle cx="14.5" cy="5.5" r="3.5"/><circle cx="5.5" cy="14.5" r="3.5"/>',
    ),
  ],
  rounded: [
    'Arrondis',
    g(
      '<path d="M2 5a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v1a3 3 0 0 1-3 3H9v6a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z"/>',
    ),
  ],
  'extra-rounded': [
    'Fluides',
    g('<path d="M2 6a4 4 0 0 1 4-4h8a4 4 0 0 1 0 8h-4v4a4 4 0 0 1-8 0z"/>'),
  ],
  classy: ['Élégants', g('<path d="M2 2h12a4 4 0 0 1 4 4v3H9v9H6a4 4 0 0 1-4-4z"/>')],
  'classy-rounded': [
    'Feuilles',
    g('<path d="M5 2h9a4 4 0 0 1 4 4v3H9v9H6a4 4 0 0 1-4-4V5a3 3 0 0 1 3-3z"/>'),
  ],
};
const SQUARE_HOLE = 'M5 5v10h10V5z';
const custom = (d: string) => g(`<path fill-rule="evenodd" d="${d}"/>`);
const CORNER_SQUARES: Partial<Record<State['cornerSquare'], [string, string]>> = {
  square: ['Carré', ring('M2 2h16v16H2z', SQUARE_HOLE)],
  'extra-rounded': [
    'Arrondi',
    ring(
      'M7 2h6a5 5 0 0 1 5 5v6a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5z',
      'M7 5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2z',
    ),
  ],
  dot: [
    'Rond',
    ring('M10 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16z', 'M10 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10z'),
  ],
  leaf: ['Feuille', custom(squarePath('leaf', 1.5, 1.5, 17))],
  bevel: ['Art déco', custom(squarePath('bevel', 1.5, 1.5, 17))],
  dots: [
    'Pointillé',
    g(
      [4, 10, 16]
        .flatMap((y) =>
          [4, 10, 16]
            .filter((x) => x !== 10 || y !== 10)
            .map((x) => `<circle cx="${x}" cy="${y}" r="2"/>`),
        )
        .join(''),
    ),
  ],
};
const CORNER_DOTS: Partial<Record<State['cornerDot'], [string, string]>> = {
  square: ['Carré', g('<rect x="5" y="5" width="10" height="10"/>')],
  dot: ['Rond', g('<circle cx="10" cy="10" r="5.5"/>')],
  rounded: ['Arrondi', g('<rect x="5" y="5" width="10" height="10" rx="3"/>')],
  leaf: ['Feuille', custom(dotPath('leaf', 4, 4, 12))],
  bevel: ['Art déco', custom(dotPath('bevel', 4, 4, 12))],
  diamond: ['Losange', custom(dotPath('diamond', 5, 5, 10))],
};

function renderChips(
  container: string,
  name: string,
  map: Partial<Record<string, [string, string]>>,
) {
  $(container).insertAdjacentHTML(
    'beforeend',
    `<div class="chips">${Object.entries(map)
      .map(([value, entry]) =>
        entry
          ? `<label class="chip"><input type="radio" name="${name}" value="${value}" /><span>${entry[1]}${entry[0]}</span></label>`
          : '',
      )
      .join('')}</div>`,
  );
}

renderChips('#dotsChips', 'dots', DOT_SHAPES);
renderChips('#cornerSquareChips', 'cornerSquare', CORNER_SQUARES);
renderChips('#cornerDotChips', 'cornerDot', CORNER_DOTS);
$('#icons').insertAdjacentHTML(
  'beforeend',
  (Object.keys(ICONS) as IconName[])
    .map(
      (k) =>
        `<label class="ico" title="${ICON_LABELS[k]}"><input type="radio" name="icon" value="${k}" aria-label="${ICON_LABELS[k]}" /><span>${iconGlyph(k)}</span></label>`,
    )
    .join(''),
);
$('#presets').innerHTML = PRESETS.map(
  (p, i) =>
    `<button type="button" class="preset" data-preset="${i}" style="--pv-bg:${p.style.bgColor}">` +
    `<i class="pv" aria-hidden="true"></i><b>${escapeHtml(p.name)}</b><small>${escapeHtml(p.mood)}</small></button>`,
).join('');

/* ---------- État ---------- */
const form = $('#studio') as HTMLFormElement;
// Un lien partagé (#s=…) l'emporte sur les réglages mémorisés, puis le fragment est retiré.
const clearHash = () => {
  history.replaceState(null, '', location.pathname + location.search);
};
let state: State = decodeShare(location.hash) ?? loadState();
if (location.hash) clearHash();
let uploadedLogo: string | null = null;
const bulkText = $('#bulkText') as HTMLTextAreaElement;
writeForm(form, state);

/** Instance qr-code-styling avec nos coins maison (le style est lu à chaque rendu). */
function makeQr(options: Options, style: () => Pick<State, 'cornerSquare' | 'cornerDot'>) {
  const instance = new QRCodeStyling(options);
  instance.applyExtension((svg) => {
    const { cornerSquare, cornerDot } = style();
    applyCustomCorners(svg, cornerSquare, cornerDot);
  });
  return instance;
}

/* Vignettes des styles prêts : de vrais mini-QR en SVG. */
for (const [i, preset] of PRESETS.entries()) {
  const style = {
    ...DEFAULT_STATE,
    ...preset.style,
    logo: 'none' as const,
    ec: 'M' as const,
    margin: 0,
  };
  const thumb = makeQr({ ...toQrOptions(style, 'QRCode Studio', 160), type: 'svg' }, () => style);
  const slot = document.querySelector(`[data-preset="${i}"] .pv`);
  if (slot) thumb.append(slot as HTMLElement);
}
const previewCanvas = $('#preview') as HTMLCanvasElement;
const previewCtx = previewCanvas.getContext('2d');

const frameStyle = (s: State): FrameStyle | null =>
  s.frame === 'none'
    ? null
    : { position: s.frame, text: s.frameText, color: s.frameColor, textColor: s.frameTextColor };

async function toBlob(instance: QRCodeStyling, ext: FileExtension): Promise<Blob> {
  const raw: unknown = await instance.getRawData(ext);
  if (!(raw instanceof Blob)) throw new Error('Rendu impossible');
  return raw;
}

/* ---------- Interface dérivée de l'état ---------- */
function syncUi(s: State) {
  const values = s as unknown as Record<string, unknown>;
  for (const el of document.querySelectorAll<HTMLElement>('[data-when]')) {
    const [key = '', allowed = ''] = (el.dataset.when ?? '').split(':');
    el.hidden = !allowed.split(' ').includes(String(values[key]));
  }
  for (const out of document.querySelectorAll<HTMLOutputElement>('.range output')) {
    const input = out.previousElementSibling as HTMLInputElement;
    out.value = `${input.value}${out.dataset.unit ?? ''}`;
  }
  for (const code of document.querySelectorAll<HTMLElement>('.color code')) {
    code.textContent = (code.previousElementSibling as HTMLInputElement).value.toUpperCase();
  }
}

/* ---------- Test de lecture ---------- */
const SCAN_SIZE = 480;
const scanCtx = new OffscreenCanvas(SCAN_SIZE, SCAN_SIZE).getContext('2d', {
  willReadFrequently: true,
});

async function runScan(bitmap: ImageBitmap, data: string) {
  const badge = $('#scanBadge');
  if (!scanCtx || !data.trim()) {
    badge.dataset.state = 'pending';
    badge.textContent = 'Test de lecture en attente de contenu';
    return;
  }
  // Fond blanc sous un QR transparent, comme sur du papier.
  scanCtx.fillStyle = '#ffffff';
  scanCtx.fillRect(0, 0, SCAN_SIZE, SCAN_SIZE);
  scanCtx.drawImage(bitmap, 0, 0, SCAN_SIZE, SCAN_SIZE);
  const img = scanCtx.getImageData(0, 0, SCAN_SIZE, SCAN_SIZE);
  // Décodeur chargé à la demande : il ne pèse pas sur le premier affichage.
  const { verifyScan } = await import('./scan');
  const result = verifyScan(img.data, SCAN_SIZE, SCAN_SIZE, data);
  badge.dataset.state = result === 'ok' ? 'ok' : 'fail';
  badge.textContent =
    result === 'ok'
      ? 'Lisible : décodé avec succès par notre lecteur'
      : result === 'mismatch'
        ? 'Décodé, mais le contenu lu diffère : vérifie le texte'
        : 'Non décodé par notre lecteur strict : teste-le avec un téléphone';
}

/* ---------- Aperçu ---------- */
let renderTicket = 0;
async function renderPreview(s: State, data: string) {
  const ticket = ++renderTicket;
  // Instance neuve à chaque rendu : update() fusionne les options et garderait
  // un dégradé, une image ou une couleur de coin retirés entre-temps.
  const blob = await toBlob(
    makeQr(toQrOptions(s, data, PREVIEW_SIZE, uploadedLogo, resolveIcon), () => s),
    'png',
  );
  const frame = frameStyle(s);
  if (frame) await document.fonts.load(`800 40px ${FRAME_FONT}`);
  const bitmap = await createImageBitmap(blob);
  if (ticket !== renderTicket || !previewCtx) return; // un rendu plus récent est passé devant
  await runScan(bitmap, data);
  if (frame) drawFrame(previewCtx, bitmap, PREVIEW_SIZE, frame);
  else {
    previewCanvas.width = PREVIEW_SIZE;
    previewCanvas.height = PREVIEW_SIZE;
    previewCtx.clearRect(0, 0, PREVIEW_SIZE, PREVIEW_SIZE);
    previewCtx.drawImage(bitmap, 0, 0);
  }
  bitmap.close();
}

function update() {
  state = readForm(form, state);
  saveState(state);
  syncUi(state);

  const data = buildPayload(state);
  $('#payloadInfo').textContent = `${new TextEncoder().encode(data).length} octets encodés`;
  const bg = state.bgTransparent ? '#ffffff' : state.bgColor;
  $('#contrastInfo').textContent = `contraste ${contrastRatio(state.dotsColor, bg).toFixed(1)}:1`;

  const { cm, maxDistanceCm } = printInfo(state.exportSize);
  $('#printInfo').textContent =
    `≈ ${cm.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} cm imprimé à 300 dpi · lisible jusqu’à ~${Math.round(maxDistanceCm)} cm`;

  const warnings = [...contentErrors(state), ...scanWarnings(state, data)];
  const list = $('#warnings');
  list.hidden = warnings.length === 0;
  list.replaceChildren(
    ...warnings.map((w) => Object.assign(document.createElement('li'), { textContent: w })),
  );

  renderPreview(state, data).catch((err: unknown) => {
    console.error(err);
    toast('Aperçu impossible avec ces réglages (contenu trop long ?).');
  });
}

let frameRequest = 0;
const scheduleUpdate = (e: Event) => {
  const t = e.target as Element;
  if (t === bulkText || t.id === 'faQuery' || t.getAttribute('name') === 'faSet') return;
  cancelAnimationFrame(frameRequest);
  frameRequest = requestAnimationFrame(update);
};
form.addEventListener('input', scheduleUpdate);
form.addEventListener('change', scheduleUpdate);
form.addEventListener('submit', (e) => {
  e.preventDefault();
});

/* ---------- Presets & réinitialisation ---------- */
$('#presets').addEventListener('click', (e) => {
  const btn = (e.target as Element).closest<HTMLElement>('[data-preset]');
  const preset = PRESETS[Number(btn?.dataset.preset)];
  if (!preset) return;
  writeForm(form, {
    ...readForm(form, state),
    ...preset.style,
    cornersSync: false,
    bgTransparent: false,
  });
  update();
});
$('#reset').addEventListener('click', () => {
  uploadedLogo = null;
  writeForm(form, { ...DEFAULT_STATE });
  update();
  toast('Réglages remis à zéro.');
});

/* ---------- Logo personnalisé ---------- */
function readLogo(file: File | undefined) {
  if (!file?.type.startsWith('image/')) {
    if (file) toast('Ce fichier n’est pas une image.');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    uploadedLogo = typeof reader.result === 'string' ? reader.result : null;
    $('#dropText').textContent = `✓ ${file.name} · clique pour changer`;
    writeForm(form, { ...readForm(form, state), logo: 'upload' });
    update();
  };
  reader.readAsDataURL(file);
}
const drop = $('#drop');
($('#file') as HTMLInputElement).addEventListener('change', (e) => {
  readLogo((e.target as HTMLInputElement).files?.[0]);
});
for (const type of ['dragenter', 'dragover'] as const)
  drop.addEventListener(type, (e) => {
    e.preventDefault();
    drop.classList.add('over');
  });
for (const type of ['dragleave', 'drop'] as const)
  drop.addEventListener(type, (e) => {
    e.preventDefault();
    drop.classList.remove('over');
  });
drop.addEventListener('drop', (e) => {
  readLogo(e.dataTransfer?.files[0]);
});
document.addEventListener('paste', (e) => {
  const file = e.clipboardData?.files[0];
  if (file) readLogo(file);
});

/* ---------- Export ---------- */
const MIME: Record<FileExtension, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  svg: 'image/svg+xml',
};

async function exportBlob(s: State, ext: FileExtension, data = buildPayload(s)): Promise<Blob> {
  const size = s.exportSize;
  const options = toQrOptions(s, data, size, uploadedLogo, resolveIcon);
  if (ext === 'jpeg' && s.bgTransparent) options.backgroundOptions = { color: '#ffffff' };
  const frame = frameStyle(s);

  if (ext === 'svg') {
    const blob = await toBlob(
      makeQr({ ...options, type: 'svg' }, () => s),
      'svg',
    );
    if (!frame) return blob;
    return new Blob([frameSvg(await blob.text(), size, frame)], { type: MIME.svg });
  }

  const blob = await toBlob(
    makeQr(options, () => s),
    ext,
  );
  if (!frame) return blob;
  await document.fonts.load(`800 40px ${FRAME_FONT}`);
  const { width, height } = frameLayout(size, frame.position);
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d') as unknown as CanvasRenderingContext2D | null;
  if (!ctx) throw new Error('Canvas indisponible');
  const bitmap = await createImageBitmap(blob);
  drawFrame(ctx, bitmap, size, frame);
  bitmap.close();
  return canvas.convertToBlob({ type: MIME[ext], quality: 0.95 });
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

let toastTimer = 0;
function toast(message: string) {
  const el = $('#toast');
  el.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (el.textContent = ''), 4000);
}

async function withBusy(btn: HTMLButtonElement, job: () => Promise<void>) {
  btn.disabled = true;
  try {
    await job();
  } catch (err) {
    console.error(err);
    toast('L’export a échoué. Essaie une taille plus petite.');
  } finally {
    btn.disabled = false;
  }
}

$('.dl').addEventListener('click', (e) => {
  const btn = (e.target as Element).closest<HTMLButtonElement>('[data-fmt]');
  if (!btn) return;
  const ext = btn.dataset.fmt as FileExtension;
  void withBusy(btn, async () => {
    const name = `qr-code-${state.kind}.${ext === 'jpeg' ? 'jpg' : ext}`;
    download(await exportBlob(state, ext), name);
    toast(`${name} téléchargé.`);
  });
});

($('#copy') as HTMLButtonElement).addEventListener('click', (e) => {
  const btn = e.currentTarget as HTMLButtonElement;
  void withBusy(btn, async () => {
    try {
      // La promesse est passée directement à ClipboardItem pour garder le geste utilisateur (Safari).
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': exportBlob(state, 'png') }),
      ]);
      toast('Image copiée dans le presse-papiers.');
    } catch {
      toast('Copie refusée par le navigateur : utilise le bouton PNG.');
    }
  });
});

/* ---------- Enregistrer sous… ---------- */
// Fenêtre d'enregistrement du système (Chrome, Edge, app installée) : dossier, nom et format au choix.
interface SavePicker {
  showSaveFilePicker?: (opts: {
    suggestedName: string;
    types: { description: string; accept: Record<string, string[]> }[];
  }) => Promise<FileSystemFileHandle>;
}
const SAVE_TYPES = [
  { description: 'Image PNG', accept: { 'image/png': ['.png'] } },
  { description: 'Image vectorielle SVG', accept: { 'image/svg+xml': ['.svg'] } },
  { description: 'Image JPEG', accept: { 'image/jpeg': ['.jpg', '.jpeg'] } },
  { description: 'Image WebP', accept: { 'image/webp': ['.webp'] } },
];

($('#saveAs') as HTMLButtonElement).addEventListener('click', (e) => {
  const btn = e.currentTarget as HTMLButtonElement;
  const picker = (window as SavePicker).showSaveFilePicker;
  const name = `qr-code-${state.kind}`;
  if (!picker) {
    void withBusy(btn, async () => {
      download(await exportBlob(state, 'png'), `${name}.png`);
      toast('Ton navigateur ne propose pas de choisir le dossier : PNG téléchargé.');
    });
    return;
  }
  // La fenêtre doit s'ouvrir tout de suite, pendant le clic ; l'image est générée ensuite.
  picker({ suggestedName: `${name}.png`, types: SAVE_TYPES }).then(
    (handle) =>
      withBusy(btn, async () => {
        const blob = await exportBlob(state, extensionOf(handle.name));
        const file = await handle.createWritable();
        await file.write(blob);
        await file.close();
        toast(`${handle.name} enregistré.`);
      }),
    (err: unknown) => {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        console.error(err);
        toast('Enregistrement impossible : utilise les boutons de format.');
      }
    },
  );
});

/* ---------- Lien de partage ---------- */
$('#share').addEventListener('click', () => {
  const url = `${location.origin}${location.pathname}#s=${encodeShare(state)}`;
  navigator.clipboard.writeText(url).then(
    () => {
      toast(
        uploadedLogo
          ? 'Lien copié (ton image de logo n’y est pas incluse).'
          : 'Lien copié : il recrée ce QR à l’identique.',
      );
    },
    () => {
      toast('Copie refusée par le navigateur.');
    },
  );
});

/* ---------- Génération en lot ---------- */
const bulkGo = $('#bulkGo') as HTMLButtonElement;
const syncBulk = () => {
  const n = parseBulk(bulkText.value).length;
  bulkGo.disabled = n === 0;
  bulkGo.textContent = n ? `Télécharger le ZIP (${n})` : 'Télécharger le ZIP';
};
bulkText.addEventListener('input', syncBulk);
($('#bulkFile') as HTMLInputElement).addEventListener('change', (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  void file.text().then((text) => {
    bulkText.value = text;
    syncBulk();
  });
});
bulkGo.addEventListener('click', () => {
  const entries = parseBulk(bulkText.value);
  const ext = state.bulkFormat;
  void withBusy(bulkGo, async () => {
    const files: Record<string, Uint8Array> = {};
    for (const [i, entry] of entries.entries()) {
      bulkGo.textContent = `Génération ${i + 1}/${entries.length}…`;
      const blob = await exportBlob(state, ext, entry.data);
      files[`${entry.name}.${ext}`] = new Uint8Array(await blob.arrayBuffer());
    }
    // Les PNG sont déjà compressés : niveau 0 = ZIP instantané.
    const { zipSync } = await import('fflate');
    const zip = zipSync(files, { level: ext === 'png' ? 0 : 6 });
    download(new Blob([zip], { type: 'application/zip' }), 'qrcodes.zip');
    toast(`${entries.length} QR codes téléchargés dans qrcodes.zip.`);
  }).finally(syncBulk);
});

// Lien partagé ouvert alors que la page est déjà chargée (seul le fragment change).
window.addEventListener('hashchange', () => {
  const shared = decodeShare(location.hash);
  if (!shared) return;
  clearHash();
  writeForm(form, shared);
  update();
  toast('Réglages du lien partagé appliqués.');
});

/* ---------- Bibliothèque Font Awesome ---------- */
const faIndex = new Map<string, FaIcon>();
function resolveIcon(id: string) {
  return builtinIcon(id) ?? faIndex.get(id)?.def ?? null;
}

const faQuery = $('#faQuery') as HTMLInputElement;
const faResults = $('#faResults');
const faStatus = $('#faStatus');

const faRadio = (id: string, label: string, glyph: string) =>
  `<label class="ico" title="${escapeHtml(label)}"><input type="radio" name="icon" value="${escapeHtml(id)}" aria-label="${escapeHtml(label)}"${id === state.icon ? ' checked' : ''} /><span>${glyph}</span></label>`;

function renderFaResults() {
  const set = (form.elements.namedItem('faSet') as RadioNodeList).value as FaSet | 'all';
  const { results, total } = searchIcons([...faIndex.values()], faQuery.value, set);
  // L'icône choisie reste toujours présente, sinon le groupe radio la perdrait.
  const current = faIndex.get(state.icon);
  const shown = current && !results.includes(current) ? [current, ...results] : results;
  faResults.innerHTML = shown.map((i) => faRadio(i.id, i.name, glyphSvg(i.def))).join('');
  faStatus.textContent = total
    ? `${total} icône${total > 1 ? 's' : ''}${total > results.length ? `, ${results.length} affichées : précise la recherche` : ''}.`
    : 'Aucune icône trouvée. Essaie un mot anglais (Font Awesome est en anglais).';
}

let faLoading: Promise<void> | null = null;
function ensureFa() {
  faLoading ??= loadFontAwesome()
    .then((icons) => {
      for (const icon of icons) faIndex.set(icon.id, icon);
      renderFaResults();
      if (isFaId(state.icon)) update();
    })
    .catch((err: unknown) => {
      console.error(err);
      faLoading = null;
      faStatus.textContent = 'Chargement des icônes impossible. Vérifie ta connexion.';
    });
  return faLoading;
}

let faTimer = 0;
faQuery.addEventListener('focus', () => void ensureFa(), { once: true });
faQuery.addEventListener('input', () => {
  clearTimeout(faTimer);
  faTimer = window.setTimeout(() => void ensureFa().then(renderFaResults), 120);
});
$('#faSets').addEventListener('change', () => void ensureFa().then(renderFaResults));

// Icône Font Awesome mémorisée : on garde sa place dans le groupe radio puis on charge.
if (isFaId(state.icon)) {
  faResults.innerHTML = faRadio(state.icon, state.icon, '<svg viewBox="0 0 1 1"></svg>');
  faStatus.textContent = 'Chargement de la bibliothèque…';
  void ensureFa();
}

/* ---------- Installation (PWA) ---------- */
// Chrome, Edge et Android proposent l'installation ; Safari passe par « Ajouter au Dock / à l'écran d'accueil ».
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}
let installPrompt: InstallPromptEvent | null = null;
const installBtn = $('#install') as HTMLButtonElement;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e as InstallPromptEvent;
  installBtn.hidden = false;
});
installBtn.addEventListener('click', () => {
  void installPrompt?.prompt();
  installPrompt = null;
  installBtn.hidden = true;
});
window.addEventListener('appinstalled', () => {
  installBtn.hidden = true;
  toast('QRCode Studio est installé : lance-le comme une app, même hors ligne.');
});

update();
