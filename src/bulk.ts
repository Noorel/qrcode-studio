export interface BulkEntry {
  name: string;
  data: string;
}

export const MAX_BULK = 500;

export const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/^[a-z]+:\/\/(www\.)?/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'qr';

/**
 * Une ligne = un QR. Format libre « contenu » ou « nom ; contenu » / « nom<TAB>contenu »
 * (le nom ne doit pas contenir « : », pour ne pas couper une URL ou un texte).
 * Noms de fichiers uniques, lignes vides ignorées.
 */
export function parseBulk(text: string): BulkEntry[] {
  const used = new Map<string, number>();
  const entries: BulkEntry[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = /^([^:\t;]{1,60})[\t;]\s*(.+)$/.exec(line);
    const [label, data] = m ? [m[1] ?? '', m[2] ?? ''] : ['', line];
    let name = slugify(label || data);
    const n = (used.get(name) ?? 0) + 1;
    used.set(name, n);
    if (n > 1) name = `${name}-${n}`;
    entries.push({ name, data });
    if (entries.length >= MAX_BULK) break;
  }
  return entries;
}
