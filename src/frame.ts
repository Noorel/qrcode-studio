import type { FramePosition } from './state';

export interface FrameLayout {
  width: number;
  height: number;
  qrX: number;
  qrY: number;
  radius: number;
  textX: number;
  textY: number;
  fontSize: number;
}

export interface FrameStyle {
  position: Exclude<FramePosition, 'none'>;
  text: string;
  color: string;
  textColor: string;
}

export const FRAME_FONT = '"Bricolage Grotesque", "Inter", system-ui, sans-serif';

/** Géométrie du cadre « étiquette » autour d'un QR de côté `size`. */
export function frameLayout(size: number, position: FrameStyle['position']): FrameLayout {
  const pad = Math.round(size * 0.05);
  const band = Math.round(size * 0.17);
  const qrY = position === 'top' ? pad + band : pad;
  return {
    width: size + pad * 2,
    height: size + pad * 2 + band,
    qrX: pad,
    qrY,
    radius: Math.round(size * 0.06),
    textX: (size + pad * 2) / 2,
    textY: position === 'top' ? pad + band / 2 : size + pad + band / 2,
    fontSize: Math.round(band * 0.42),
  };
}

export const escapeXml = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c] ?? c,
  );

/** Emballe le SVG du QR dans un cadre vectoriel avec étiquette. */
export function frameSvg(qrSvg: string, size: number, style: FrameStyle): string {
  const l = frameLayout(size, style.position);
  const inner = qrSvg
    .replace(/<\?xml[^>]*>\s*/, '')
    .replace(/<svg\b/, `<svg x="${l.qrX}" y="${l.qrY}"`);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${l.width}" height="${l.height}" viewBox="0 0 ${l.width} ${l.height}">` +
    `<rect width="${l.width}" height="${l.height}" rx="${l.radius}" fill="${style.color}"/>` +
    inner +
    `<text x="${l.textX}" y="${l.textY}" fill="${style.textColor}" font-family='${FRAME_FONT}' font-weight="800" font-size="${l.fontSize}" letter-spacing="${l.fontSize * 0.08}" text-anchor="middle" dominant-baseline="central">${escapeXml(style.text)}</text>` +
    `</svg>`
  );
}

/** Dessine le cadre + le QR (image déjà rendue) sur un canvas. */
export function drawFrame(
  ctx: CanvasRenderingContext2D,
  qr: CanvasImageSource,
  size: number,
  style: FrameStyle,
) {
  const l = frameLayout(size, style.position);
  ctx.canvas.width = l.width;
  ctx.canvas.height = l.height;
  ctx.fillStyle = style.color;
  ctx.beginPath();
  ctx.roundRect(0, 0, l.width, l.height, l.radius);
  ctx.fill();
  ctx.drawImage(qr, l.qrX, l.qrY, size, size);
  ctx.fillStyle = style.textColor;
  ctx.font = `800 ${l.fontSize}px ${FRAME_FONT}`;
  ctx.letterSpacing = `${l.fontSize * 0.08}px`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(style.text, l.textX, l.textY, l.width - l.qrX * 2);
}
