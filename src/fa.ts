import type { IconDef } from './icons';

export type FaSet = 'solid' | 'regular' | 'brands';

export interface FaIcon {
  /** Identifiant stocké dans l'état : « fa-solid:house ». */
  id: string;
  name: string;
  set: FaSet;
  /** Nom + alias, pour la recherche. */
  terms: string[];
  def: IconDef;
}

export const isFaId = (id: string) => id.startsWith('fa-');

interface RawIcon {
  iconName: string;
  icon: [number, number, (string | number)[], string, string | string[]];
}

const PREFIX_SET: Record<string, FaSet> = { fas: 'solid', far: 'regular', fab: 'brands' };

/** Convertit un pack Font Awesome (objets `faXxx`) en icônes indexées, sans doublons d'alias. */
export function fromPack(pack: Record<string, unknown>): FaIcon[] {
  const seen = new Set<string>();
  const out: FaIcon[] = [];
  for (const value of Object.values(pack)) {
    if (typeof value !== 'object' || value === null || !('iconName' in value)) continue;
    const { iconName, icon, prefix } = value as RawIcon & { prefix: string };
    const set = PREFIX_SET[prefix];
    const id = `fa-${set ?? ''}:${iconName}`;
    if (!set || seen.has(id)) continue;
    seen.add(id);
    const [w, h, aliases, , path] = icon;
    const paths = Array.isArray(path) ? path : [path];
    out.push({
      id,
      name: iconName,
      set,
      terms: [iconName, ...aliases.filter((a): a is string => typeof a === 'string')],
      def: {
        viewBox: `0 0 ${w} ${h}`,
        body: paths.map((d) => `<path d="${d}"/>`).join(''),
        fill: true,
      },
    });
  }
  return out;
}

let cache: Promise<FaIcon[]> | null = null;

/** Charge les ~2 000 icônes gratuites à la première demande (morceau de bundle séparé). */
export function loadFontAwesome(): Promise<FaIcon[]> {
  cache ??= Promise.all([
    import('@fortawesome/free-solid-svg-icons'),
    import('@fortawesome/free-regular-svg-icons'),
    import('@fortawesome/free-brands-svg-icons'),
  ]).then(([solid, regular, brands]) => [
    ...fromPack(solid.fas as Record<string, unknown>),
    ...fromPack(regular.far as Record<string, unknown>),
    ...fromPack(brands.fab as Record<string, unknown>),
  ]);
  return cache;
}

/** Mots français courants → termes anglais de Font Awesome. */
const FR: Record<string, string[]> = {
  maison: ['house', 'home'],
  accueil: ['house', 'home'],
  telephone: ['phone', 'mobile'],
  portable: ['mobile'],
  mail: ['envelope'],
  courriel: ['envelope'],
  lettre: ['envelope'],
  message: ['comment', 'message'],
  avis: ['star', 'comment'],
  panier: ['cart', 'basket'],
  boutique: ['store', 'shop', 'bag'],
  magasin: ['store', 'shop'],
  achat: ['cart', 'bag', 'credit-card'],
  paiement: ['credit-card', 'money', 'wallet'],
  argent: ['money', 'coins', 'wallet'],
  banque: ['building-columns', 'piggy-bank'],
  voiture: ['car'],
  velo: ['bicycle', 'bike'],
  avion: ['plane'],
  bus: ['bus'],
  parking: ['square-parking'],
  restaurant: ['utensils', 'burger', 'pizza'],
  menu: ['utensils', 'book-open', 'list'],
  cafe: ['mug', 'coffee'],
  biere: ['beer'],
  vin: ['wine'],
  fete: ['cake', 'champagne', 'gift', 'party'],
  cadeau: ['gift'],
  musique: ['music', 'headphones'],
  video: ['video', 'film', 'play'],
  photo: ['camera', 'image'],
  carte: ['map', 'credit-card', 'id-card'],
  lieu: ['location', 'map-pin', 'map'],
  adresse: ['location', 'map-pin'],
  coeur: ['heart'],
  etoile: ['star'],
  calendrier: ['calendar'],
  evenement: ['calendar', 'ticket'],
  billet: ['ticket'],
  heure: ['clock'],
  horloge: ['clock'],
  personne: ['user', 'person'],
  contact: ['address-card', 'user', 'id-card'],
  equipe: ['users', 'people'],
  entreprise: ['building', 'briefcase'],
  travail: ['briefcase'],
  ecole: ['school', 'graduation'],
  livre: ['book'],
  sante: ['heart-pulse', 'stethoscope', 'hospital'],
  medecin: ['stethoscope', 'user-doctor'],
  pharmacie: ['prescription', 'pills'],
  sport: ['futbol', 'dumbbell', 'person-running'],
  jeu: ['gamepad', 'dice', 'chess'],
  chien: ['dog'],
  chat: ['cat', 'comment'],
  nature: ['leaf', 'tree', 'seedling'],
  fleur: ['seedling', 'spa'],
  arbre: ['tree'],
  soleil: ['sun'],
  lune: ['moon'],
  meteo: ['cloud', 'sun', 'umbrella'],
  cle: ['key'],
  securite: ['lock', 'shield'],
  lien: ['link'],
  partage: ['share'],
  telecharger: ['download'],
  recherche: ['magnifying-glass'],
  ordinateur: ['laptop', 'computer', 'desktop'],
  reseau: ['wifi', 'network', 'share'],
  social: ['facebook', 'instagram', 'linkedin', 'x-twitter', 'tiktok', 'youtube'],
};

export const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/**
 * Recherche plein texte : chaque mot (traduit si français) doit apparaître dans un terme.
 * Les noms exacts puis les débuts de nom remontent en tête.
 */
export function searchIcons(
  icons: readonly FaIcon[],
  query: string,
  set: FaSet | 'all' = 'all',
  limit = 96,
): { results: FaIcon[]; total: number } {
  const pool = set === 'all' ? icons : icons.filter((i) => i.set === set);
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (!words.length) return { results: pool.slice(0, limit), total: pool.length };

  const scored: [number, FaIcon][] = [];
  for (const icon of pool) {
    let score = 0;
    for (const word of words) {
      const variants = [word, ...(FR[word] ?? [])];
      let best = 0;
      for (const v of variants)
        for (const term of icon.terms) {
          if (term === v) best = Math.max(best, 3);
          else if (term.startsWith(v)) best = Math.max(best, 2);
          else if (term.includes(v)) best = Math.max(best, 1);
        }
      if (!best) {
        score = 0;
        break;
      }
      score += best;
    }
    if (score) scored.push([score, icon]);
  }
  scored.sort((a, b) => b[0] - a[0] || a[1].name.length - b[1].name.length);
  return { results: scored.slice(0, limit).map(([, i]) => i), total: scored.length };
}
