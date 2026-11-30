import type { IconShape } from './state';

/** Pictogrammes 24×24 en traits (stroke), dessinés pour l'app. */
export const ICONS = {
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  globe:
    '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20"/>',
  wifi: '<path d="M5 12.5a10 10 0 0 1 14 0"/><path d="M8.5 16a5 5 0 0 1 7 0"/><path d="M2 9a15 15 0 0 1 20 0"/><path d="M12 20h.01"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  phone:
    '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  play: '<circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4z"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  camera:
    '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
  heart:
    '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>',
  star: '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  coffee:
    '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><path d="M6 2v2M10 2v2M14 2v2"/>',
  food: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"/>',
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
} as const satisfies Record<string, string>;

export type IconName = keyof typeof ICONS;

export const ICON_LABELS: Record<IconName, string> = {
  link: 'Lien',
  globe: 'Site web',
  wifi: 'Wi-Fi',
  mail: 'E-mail',
  phone: 'Téléphone',
  chat: 'Message',
  user: 'Contact',
  pin: 'Lieu',
  calendar: 'Événement',
  bag: 'Boutique',
  play: 'Vidéo',
  music: 'Musique',
  camera: 'Photo',
  heart: 'Cœur',
  star: 'Avis',
  coffee: 'Café',
  food: 'Menu',
  zap: 'Éclair',
  gift: 'Cadeau',
  doc: 'Document',
  lock: 'Sécurité',
  card: 'Paiement',
};

export const isIconName = (s: string): s is IconName => Object.hasOwn(ICONS, s);

/** Pictogramme prêt à dessiner : nos icônes en traits ou celles de Font Awesome en aplats. */
export interface IconDef {
  viewBox: string;
  body: string;
  fill: boolean;
}

export const builtinIcon = (name: string): IconDef | null =>
  isIconName(name) ? { viewBox: '0 0 24 24', body: ICONS[name], fill: false } : null;

const paint = (def: IconDef, color: string) =>
  def.fill
    ? `<g fill="${color}">${def.body}</g>`
    : `<g fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${def.body}</g>`;

/** Vignette d'interface (couleur héritée du texte). */
export const glyphSvg = (def: IconDef) =>
  `<svg viewBox="${def.viewBox}" aria-hidden="true">${paint(def, 'currentColor')}</svg>`;

export const iconGlyph = (name: IconName) =>
  glyphSvg({ viewBox: '0 0 24 24', body: ICONS[name], fill: false });

/** SVG complet (pastille + pictogramme) prêt à être posé au centre du QR. */
export function iconSvg(def: IconDef, color: string, bg: string, shape: IconShape): string {
  const back =
    shape === 'circle'
      ? `<circle cx="12" cy="12" r="12" fill="${bg}"/>`
      : shape === 'squircle'
        ? `<rect width="24" height="24" rx="6" fill="${bg}"/>`
        : '';
  // Sans pastille le pictogramme occupe toute la place ; les aplats sont un peu plus réduits
  // que les traits pour un poids visuel équivalent.
  const [pos, size] = shape === 'none' ? [1, 22] : def.fill ? [6, 12] : [5, 14];
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 24 24">${back}` +
    `<svg x="${pos}" y="${pos}" width="${size}" height="${size}" viewBox="${def.viewBox}">${paint(def, color)}</svg></svg>`
  );
}

export const svgDataUri = (svg: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
