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
  // jsQR lit les octets en Latin-1 : on les redécode en UTF-8, l'encodage écrit par qr-code-styling.
  const utf8 = new TextDecoder().decode(Uint8Array.from(code.binaryData));
  return code.data === expected || utf8 === expected ? 'ok' : 'mismatch';
}
