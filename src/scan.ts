import jsQR from 'jsqr';

export type ScanResult = 'ok' | 'mismatch' | 'unreadable';

/**
 * Relit réellement le QR rendu avec un décodeur logiciel (jsQR), bien plus strict qu'un
 * appareil photo : un « ok » ici est un bon signe, un échec appelle un test sur téléphone.
 */
export function verifyScan(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  expected: string,
): ScanResult {
  const code = jsQR(pixels, width, height, { inversionAttempts: 'attemptBoth' });
  if (!code) return 'unreadable';
  return code.data === expected ? 'ok' : 'mismatch';
}
