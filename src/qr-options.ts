import type { Gradient, Options } from 'qr-code-styling';
import { contrastRatio, luminance } from './color';
import { isCustomDot, isCustomSquare } from './corners';
import { builtinIcon, iconSvg, svgDataUri, type IconDef } from './icons';
import type { State } from './state';

/** Les tailles (marges) sont saisies pour un QR de référence de 1024 px puis mises à l'échelle. */
const REF = 1024;

export function gradientOf(s: State): Gradient | undefined {
  if (s.dotsFill === 'solid') return undefined;
  return {
    type: s.dotsFill,
    rotation: (s.gradRotation * Math.PI) / 180,
    colorStops: [
      { offset: 0, color: s.dotsColor },
      { offset: 1, color: s.dotsColor2 },
    ],
  };
}

export type IconResolver = (id: string) => IconDef | null;

export function logoImage(
  s: State,
  uploaded: string | null,
  resolve: IconResolver = builtinIcon,
): string | undefined {
  const icon = s.logo === 'icon' ? resolve(s.icon) : null;
  if (icon) return svgDataUri(iconSvg(icon, s.iconColor, s.iconBg, s.iconShape));
  if (s.logo === 'upload' && uploaded) return uploaded;
  return undefined;
}

/**
 * qr-code-styling écrit un octet par caractère (Latin-1) : « é » deviendrait illisible sur
 * les téléphones, qui attendent de l'UTF-8. On lui passe donc les octets UTF-8 sous forme
 * de chaîne « binaire » (un caractère par octet).
 */
export const toUtf8Binary = (s: string) => String.fromCharCode(...new TextEncoder().encode(s));

/** Traduit l'état de l'interface en options qr-code-styling. Fonction pure. */
export function toQrOptions(
  s: State,
  data: string,
  size: number,
  uploaded: string | null = null,
  resolve: IconResolver = builtinIcon,
): Options {
  const k = size / REF;
  const gradient = gradientOf(s);
  const corner = (color: string) =>
    s.cornersSync ? { color: s.dotsColor, ...(gradient && { gradient }) } : { color };
  const image = logoImage(s, uploaded, resolve);

  return {
    type: 'canvas',
    shape: s.shape,
    width: size,
    height: size,
    margin: Math.round(s.margin * k),
    // Une chaîne vide ferait planter l'encodeur : on encode un espace en attendant la saisie.
    data: toUtf8Binary(data || ' '),
    // Toujours transmis : update() fusionne les options, une ancienne image resterait sinon.
    image: image ?? '',
    qrOptions: { errorCorrectionLevel: s.ec },
    dotsOptions: { type: s.dots, color: s.dotsColor, ...(gradient && { gradient }) },
    // Les coins maison sont dessinés par applyCustomCorners sur une base carrée.
    cornersSquareOptions: {
      type: isCustomSquare(s.cornerSquare) ? 'square' : s.cornerSquare,
      ...corner(s.cornerSquareColor),
    },
    cornersDotOptions: {
      type: isCustomDot(s.cornerDot) ? 'square' : s.cornerDot,
      ...corner(s.cornerDotColor),
    },
    backgroundOptions: { color: s.bgTransparent ? 'transparent' : s.bgColor },
    imageOptions: {
      hideBackgroundDots: s.logoHide,
      imageSize: s.logoSize / 100,
      margin: Math.round(s.logoMargin * k),
      crossOrigin: 'anonymous',
    },
  };
}

/** Conseils de lisibilité affichés sous l'aperçu. */
export function scanWarnings(s: State, data: string): string[] {
  const warnings: string[] = [];
  const bg = s.bgTransparent ? '#ffffff' : s.bgColor;
  const fg = s.dotsFill === 'solid' ? [s.dotsColor] : [s.dotsColor, s.dotsColor2];
  const minContrast = Math.min(...fg.map((c) => contrastRatio(c, bg)));

  if (!data.trim()) warnings.push('Le contenu est vide : renseigne au moins un champ.');
  if (minContrast < 3)
    warnings.push(
      `Contraste faible (${minContrast.toFixed(1)}:1) : vise au moins 3:1 pour une lecture fiable.`,
    );
  if (!s.bgTransparent && luminance(s.dotsColor) > luminance(bg))
    warnings.push('Modules plus clairs que le fond : certains lecteurs refusent les QR inversés.');
  if (s.logo !== 'none' && s.ec !== 'H' && s.logoSize > 25)
    warnings.push('Logo large avec une correction basse : passe la tolérance en H.');
  if (s.margin < 8 && s.frame === 'none')
    warnings.push('Marge très fine : laisse un peu d’espace clair autour du QR.');
  return warnings;
}

/** Taille imprimée à une résolution donnée et distance de lecture conseillée (règle ≈ 10×). */
export function printInfo(px: number, dpi = 300) {
  const cm = (px / dpi) * 2.54;
  return { cm, maxDistanceCm: cm * 10 };
}

/** Format d'export d'après le nom de fichier choisi (PNG par défaut). */
export function extensionOf(filename: string): 'png' | 'svg' | 'jpeg' | 'webp' {
  const ext = /\.([a-z0-9]+)$/i.exec(filename)?.[1]?.toLowerCase();
  if (ext === 'svg' || ext === 'webp') return ext;
  if (ext === 'jpg' || ext === 'jpeg') return 'jpeg';
  return 'png';
}
