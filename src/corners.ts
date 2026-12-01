/**
 * Coins dessinés par l'app. Pour les types non natifs, qr-code-styling assemble les coins
 * module par module (un « classy » y ressemble à un carré). On demande donc des coins
 * carrés à la librairie, puis on remplace leurs formes dans ses clipPath : couleurs et
 * dégradés de la librairie restent appliqués.
 */
export const CUSTOM_SQUARES = ['leaf', 'bevel'] as const;
export const CUSTOM_DOTS = ['leaf', 'bevel', 'diamond'] as const;
export type CustomSquare = (typeof CUSTOM_SQUARES)[number];
export type CustomDot = (typeof CUSTOM_DOTS)[number];

export const isCustomSquare = (t: string): t is CustomSquare =>
  (CUSTOM_SQUARES as readonly string[]).includes(t);
export const isCustomDot = (t: string): t is CustomDot =>
  (CUSTOM_DOTS as readonly string[]).includes(t);

const n = (v: number) => Number(v.toFixed(3));

/** Rectangle aux rayons [haut-gauche, haut-droit, bas-droit, bas-gauche]. */
export function roundedRect(x: number, y: number, s: number, r: [number, number, number, number]) {
  const clamp = (v: number) => n(Math.min(v, s / 2));
  const [a, b, c, d] = [clamp(r[0]), clamp(r[1]), clamp(r[2]), clamp(r[3])];
  return (
    `M${n(x + a)} ${n(y)}H${n(x + s - b)}A${b} ${b} 0 0 1 ${n(x + s)} ${n(y + b)}` +
    `V${n(y + s - c)}A${c} ${c} 0 0 1 ${n(x + s - c)} ${n(y + s)}` +
    `H${n(x + d)}A${d} ${d} 0 0 1 ${n(x)} ${n(y + s - d)}` +
    `V${n(y + a)}A${a} ${a} 0 0 1 ${n(x + a)} ${n(y)}Z`
  );
}

/** Octogone (coins coupés de `cut`), le style des cartouches Art déco. */
export function bevelRect(x: number, y: number, s: number, cut: number) {
  const c = n(cut);
  return (
    `M${n(x + c)} ${n(y)}H${n(x + s - c)}L${n(x + s)} ${n(y + c)}V${n(y + s - c)}` +
    `L${n(x + s - c)} ${n(y + s)}H${n(x + c)}L${n(x)} ${n(y + s - c)}V${n(y + c)}Z`
  );
}

const leaf = (x: number, y: number, s: number, k: number) =>
  roundedRect(x, y, s, [s * k, s * 0.08, s * k, s * 0.08]);

/** Anneau extérieur (7 modules, trou de 5) — à remplir en evenodd. */
export function squarePath(type: CustomSquare, x: number, y: number, size: number) {
  const m = size / 7;
  const [ix, iy, is] = [x + m, y + m, size - 2 * m];
  return type === 'leaf'
    ? leaf(x, y, size, 0.46) + leaf(ix, iy, is, 0.4)
    : bevelRect(x, y, size, size * 0.24) + bevelRect(ix, iy, is, is * 0.2);
}

/** Œil central (3 modules). */
export function dotPath(type: CustomDot, x: number, y: number, size: number) {
  if (type === 'leaf') return leaf(x, y, size, 0.5);
  if (type === 'bevel') return bevelRect(x, y, size, size * 0.26);
  // Losange légèrement débordant pour garder une surface lisible par les scanners.
  const [cx, cy, h] = [x + size / 2, y + size / 2, size * 0.62];
  return `M${n(cx)} ${n(cy - h)}L${n(cx + h)} ${n(cy)}L${n(cx)} ${n(cy + h)}L${n(cx - h)} ${n(cy)}Z`;
}

/** Rotation de chaque repère pour que les formes « regardent » vers l'extérieur. */
const ROTATION: Record<string, number> = { '0-0': 0, '1-0': 90, '0-1': -90 };

/** Remplace les coins dessinés par la librairie par nos formes. */
export function applyCustomCorners(svg: SVGElement, square: string, dot: string) {
  const swap = (prefix: string, build: (x: number, y: number, s: number) => string) => {
    for (const rect of svg.querySelectorAll<SVGRectElement>(`rect[clip-path*="${prefix}"]`)) {
      const ref = /#([^'")]+)/.exec(rect.getAttribute('clip-path') ?? '')?.[1];
      const clip = ref ? svg.querySelector(`[id="${ref}"]`) : null;
      if (!clip) continue;
      const corner = /-(\d)-(\d)-/.exec(ref ?? '');
      const x = Number(rect.getAttribute('x'));
      const y = Number(rect.getAttribute('y'));
      const size = Number(rect.getAttribute('width'));
      if (![x, y, size].every(Number.isFinite)) continue;
      const path = svg.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', build(x, y, size));
      path.setAttribute('clip-rule', 'evenodd');
      const angle = ROTATION[`${corner?.[1] ?? 0}-${corner?.[2] ?? 0}`] ?? 0;
      if (angle)
        path.setAttribute('transform', `rotate(${angle} ${n(x + size / 2)} ${n(y + size / 2)})`);
      clip.replaceChildren(path);
    }
  };
  if (isCustomSquare(square))
    swap('corners-square-color', (x, y, s) => squarePath(square, x, y, s));
  if (isCustomDot(dot)) swap('corners-dot-color', (x, y, s) => dotPath(dot, x, y, s));
}
