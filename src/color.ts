const HEX = /^#([0-9a-f]{6})$/i;

export const isHex = (s: string) => HEX.test(s);

/** Luminance relative WCAG 2.x d'une couleur #rrggbb. */
export function luminance(hex: string): number {
  if (!isHex(hex)) throw new Error(`Couleur invalide : ${hex}`);
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Rapport de contraste WCAG, de 1 à 21. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
