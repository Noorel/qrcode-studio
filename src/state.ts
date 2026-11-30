import type {
  CornerDotType,
  CornerSquareType,
  DotType,
  ErrorCorrectionLevel,
} from 'qr-code-styling';
import type { CustomDot, CustomSquare } from './corners';

export type ContentKind =
  | 'url'
  | 'text'
  | 'wifi'
  | 'email'
  | 'tel'
  | 'sms'
  | 'whatsapp'
  | 'vcard'
  | 'event'
  | 'epc'
  | 'geo';
export type Fill = 'solid' | 'linear' | 'radial';
export type LogoMode = 'none' | 'icon' | 'upload';
export type IconShape = 'circle' | 'squircle' | 'none';
export type FramePosition = 'none' | 'bottom' | 'top';

/** Toute l'interface est décrite par cet objet plat : chaque clé = un champ `name` du formulaire. */
export interface State {
  kind: ContentKind;
  url: string;
  text: string;
  wifiSsid: string;
  wifiPass: string;
  wifiEnc: 'WPA' | 'WEP' | 'nopass';
  wifiHidden: boolean;
  mailTo: string;
  mailSubject: string;
  mailBody: string;
  tel: string;
  smsNumber: string;
  smsMessage: string;
  vcFirst: string;
  vcLast: string;
  vcOrg: string;
  vcTitle: string;
  vcTel: string;
  vcEmail: string;
  vcUrl: string;
  geoLat: string;
  geoLng: string;
  waNumber: string;
  waMessage: string;
  evTitle: string;
  evLocation: string;
  evStart: string;
  evEnd: string;
  evDesc: string;
  epcName: string;
  epcIban: string;
  epcBic: string;
  epcAmount: string;
  epcRef: string;

  shape: 'square' | 'circle';
  dots: DotType;
  dotsFill: Fill;
  dotsColor: string;
  dotsColor2: string;
  gradRotation: number;
  cornerSquare: CornerSquareType | CustomSquare;
  cornerSquareColor: string;
  cornerDot: CornerDotType | CustomDot;
  cornerDotColor: string;
  cornersSync: boolean;

  bgColor: string;
  bgTransparent: boolean;
  margin: number;

  logo: LogoMode;
  icon: string;
  iconColor: string;
  iconBg: string;
  iconShape: IconShape;
  logoSize: number;
  logoMargin: number;
  logoHide: boolean;

  ec: ErrorCorrectionLevel;

  frame: FramePosition;
  frameText: string;
  frameColor: string;
  frameTextColor: string;

  exportSize: number;
  bulkFormat: 'png' | 'svg';
}

/** Champs de contenu propres à chaque type (les autres ne sont jamais partagés). */
export const CONTENT_FIELDS: Record<ContentKind, readonly (keyof State)[]> = {
  url: ['url'],
  text: ['text'],
  wifi: ['wifiSsid', 'wifiPass', 'wifiEnc', 'wifiHidden'],
  email: ['mailTo', 'mailSubject', 'mailBody'],
  tel: ['tel'],
  sms: ['smsNumber', 'smsMessage'],
  whatsapp: ['waNumber', 'waMessage'],
  vcard: ['vcFirst', 'vcLast', 'vcOrg', 'vcTitle', 'vcTel', 'vcEmail', 'vcUrl'],
  event: ['evTitle', 'evLocation', 'evStart', 'evEnd', 'evDesc'],
  epc: ['epcName', 'epcIban', 'epcBic', 'epcAmount', 'epcRef'],
  geo: ['geoLat', 'geoLng'],
};

export const DEFAULT_STATE: Readonly<State> = Object.freeze({
  kind: 'url',
  url: 'https://github.com',
  text: 'Bonjour !',
  wifiSsid: 'Bureau-Invités',
  wifiPass: 'bienvenue2026',
  wifiEnc: 'WPA',
  wifiHidden: false,
  mailTo: 'contact@exemple.fr',
  mailSubject: 'Demande d’information',
  mailBody: '',
  tel: '+33 1 23 45 67 89',
  smsNumber: '+33 6 12 34 56 78',
  smsMessage: 'Je suis devant l’entrée',
  vcFirst: 'Camille',
  vcLast: 'Martin',
  vcOrg: 'Exemple SAS',
  vcTitle: 'Cheffe de projet',
  vcTel: '+33 6 12 34 56 78',
  vcEmail: 'camille@exemple.fr',
  vcUrl: 'https://exemple.fr',
  geoLat: '48.8584',
  geoLng: '2.2945',
  waNumber: '+33 6 12 34 56 78',
  waMessage: 'Bonjour, je vous contacte depuis votre QR code.',
  evTitle: 'Soirée de lancement',
  evLocation: '12 rue de la Paix, Paris',
  evStart: '2026-12-12T19:00',
  evEnd: '2026-12-12T23:00',
  evDesc: '',
  epcName: 'Association Exemple',
  epcIban: 'FR76 3000 6000 0112 3456 7890 189',
  epcBic: '',
  epcAmount: '25',
  epcRef: 'Cotisation 2027',

  shape: 'square',
  dots: 'rounded',
  dotsFill: 'linear',
  dotsColor: '#14162b',
  dotsColor2: '#3446e8',
  gradRotation: 45,
  cornerSquare: 'extra-rounded',
  cornerSquareColor: '#3446e8',
  cornerDot: 'dot',
  cornerDotColor: '#14162b',
  cornersSync: false,

  bgColor: '#ffffff',
  bgTransparent: false,
  margin: 16,

  logo: 'icon',
  icon: 'link',
  iconColor: '#ffffff',
  iconBg: '#3446e8',
  iconShape: 'circle',
  logoSize: 30,
  logoMargin: 6,
  logoHide: true,

  ec: 'H',

  frame: 'none',
  frameText: 'SCANNEZ-MOI',
  frameColor: '#14162b',
  frameTextColor: '#ffffff',

  exportSize: 1024,
  bulkFormat: 'png',
});

const STORAGE_KEY = 'qrcode-studio:v1';

/**
 * Fusionne une valeur inconnue (localStorage, preset) dans l'état par défaut :
 * seules les clés connues dont le type correspond sont gardées.
 */
export function sanitize(input: unknown, base: Readonly<State> = DEFAULT_STATE): State {
  const out: State = { ...base };
  if (typeof input !== 'object' || input === null) return out;
  const record = out as unknown as Record<string, unknown>;
  for (const [key, value] of Object.entries(input)) {
    if (key in base && typeof value === typeof record[key]) record[key] = value;
  }
  return out;
}

export function loadState(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    return sanitize(raw ? JSON.parse(raw) : null);
  } catch {
    return sanitize(null);
  }
}

export function saveState(
  state: State,
  storage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage,
) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Stockage indisponible (navigation privée, quota) : l'app reste utilisable sans persistance.
  }
}
