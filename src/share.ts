import { CONTENT_FIELDS, DEFAULT_STATE, sanitize, type State } from './state';

const ALL_CONTENT = new Set(Object.values(CONTENT_FIELDS).flat());

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const fromBase64Url = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/**
 * Sérialise uniquement ce qui diffère des valeurs par défaut, sans les champs de contenu
 * des autres types (un mot de passe Wi-Fi saisi plus tôt ne fuit pas dans un lien d'URL).
 */
export function encodeShare(state: State): string {
  const own = new Set(CONTENT_FIELDS[state.kind]);
  const diff: Partial<Record<keyof State, unknown>> = {};
  for (const key of Object.keys(state) as (keyof State)[]) {
    if (ALL_CONTENT.has(key) && !own.has(key)) continue;
    if (state[key] !== DEFAULT_STATE[key]) diff[key] = state[key];
  }
  return toBase64Url(new TextEncoder().encode(JSON.stringify(diff)));
}

/** Lit `#s=…` ; renvoie null si le fragment est absent ou illisible. */
export function decodeShare(hash: string): State | null {
  const m = /[#&]s=([\w-]+)/.exec(hash);
  if (!m?.[1]) return null;
  try {
    return sanitize(JSON.parse(new TextDecoder().decode(fromBase64Url(m[1]))));
  } catch {
    return null;
  }
}
