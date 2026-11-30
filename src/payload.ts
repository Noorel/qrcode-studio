import type { State } from './state';

/** Échappement des caractères spéciaux du format MECARD/WIFI. */
export const escapeWifi = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');

/** Échappement des valeurs vCard 3.0 (RFC 2426 §5). */
export const escapeVCard = (s: string) =>
  s
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/([,;])/g, '\\$1');

export const cleanPhone = (s: string) => s.replace(/[^\d+]/g, '');

export const compactIban = (s: string) => s.replace(/\s+/g, '').toUpperCase();

/** Contrôle ISO 13616 : format + clé modulo 97. */
export function isValidIban(input: string): boolean {
  const iban = compactIban(input);
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  let mod = 0;
  for (const ch of iban.slice(4) + iban.slice(0, 4)) {
    const digits = /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch;
    for (const d of digits) mod = (mod * 10 + Number(d)) % 97;
  }
  return mod === 1;
}

/** Montant saisi (« 12,5 », « 1 000 ») → nombre, ou null si vide/invalide. */
export function parseAmount(s: string): number | null {
  const n = Number(s.replace(/\s/g, '').replace(',', '.'));
  return s.trim() && Number.isFinite(n) ? n : null;
}

/** « 2026-12-12T19:00 » (input datetime-local) → « 20261212T190000 » (iCalendar, heure locale). */
export const icsDate = (s: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(s);
  return m ? `${m[1]}${m[2]}${m[3]}T${m[4]}${m[5]}00` : '';
};

/** Échappement des textes iCalendar (RFC 5545 §3.3.11). */
export const escapeIcs = (s: string) =>
  s
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/([,;])/g, '\\$1');

/** Transforme le contenu saisi en chaîne encodée dans le QR. */
export function buildPayload(s: State): string {
  switch (s.kind) {
    case 'url':
      return s.url.trim();
    case 'text':
      return s.text;
    case 'wifi': {
      const pass = s.wifiEnc === 'nopass' ? '' : `P:${escapeWifi(s.wifiPass)};`;
      const hidden = s.wifiHidden ? 'H:true;' : '';
      return `WIFI:T:${s.wifiEnc};S:${escapeWifi(s.wifiSsid)};${pass}${hidden};`;
    }
    case 'email': {
      const params = new URLSearchParams();
      if (s.mailSubject) params.set('subject', s.mailSubject);
      if (s.mailBody) params.set('body', s.mailBody);
      // URLSearchParams encode les espaces en « + », que les clients mail n'interprètent pas.
      const query = params.toString().replace(/\+/g, '%20');
      return `mailto:${s.mailTo.trim()}${query ? `?${query}` : ''}`;
    }
    case 'tel':
      return `tel:${cleanPhone(s.tel)}`;
    case 'sms':
      return `SMSTO:${cleanPhone(s.smsNumber)}:${s.smsMessage}`;
    case 'vcard': {
      const e = escapeVCard;
      const lines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `N:${e(s.vcLast)};${e(s.vcFirst)};;;`,
        `FN:${e(`${s.vcFirst} ${s.vcLast}`.trim())}`,
        s.vcOrg && `ORG:${e(s.vcOrg)}`,
        s.vcTitle && `TITLE:${e(s.vcTitle)}`,
        s.vcTel && `TEL;TYPE=CELL:${cleanPhone(s.vcTel)}`,
        s.vcEmail && `EMAIL:${e(s.vcEmail.trim())}`,
        s.vcUrl && `URL:${e(s.vcUrl.trim())}`,
        'END:VCARD',
      ];
      return lines.filter(Boolean).join('\n');
    }
    case 'whatsapp': {
      const text = s.waMessage.trim();
      return `https://wa.me/${cleanPhone(s.waNumber).replace(/^\+/, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
    }
    case 'event': {
      const e = escapeIcs;
      const lines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'BEGIN:VEVENT',
        `SUMMARY:${e(s.evTitle)}`,
        icsDate(s.evStart) && `DTSTART:${icsDate(s.evStart)}`,
        icsDate(s.evEnd) && `DTEND:${icsDate(s.evEnd)}`,
        s.evLocation && `LOCATION:${e(s.evLocation)}`,
        s.evDesc && `DESCRIPTION:${e(s.evDesc)}`,
        'END:VEVENT',
        'END:VCALENDAR',
      ];
      return lines.filter(Boolean).join('\n');
    }
    case 'epc': {
      // EPC069-12 v2 (« Girocode ») : lignes fixes, les lignes vides finales sont omises.
      const amount = parseAmount(s.epcAmount);
      const lines = [
        'BCD',
        '002',
        '1',
        'SCT',
        s.epcBic.replace(/\s+/g, '').toUpperCase(),
        s.epcName.trim().slice(0, 70),
        compactIban(s.epcIban),
        amount === null ? '' : `EUR${amount.toFixed(2)}`,
        '',
        '',
        s.epcRef.trim().slice(0, 140),
      ];
      while (lines.at(-1) === '') lines.pop();
      return lines.join('\n');
    }
    case 'geo': {
      const lat = Number(s.geoLat.replace(',', '.'));
      const lng = Number(s.geoLng.replace(',', '.'));
      return Number.isFinite(lat) && Number.isFinite(lng) ? `geo:${lat},${lng}` : '';
    }
  }
}

/** Erreurs de saisie bloquantes pour le type de contenu courant. */
export function contentErrors(s: State): string[] {
  const errors: string[] = [];
  if (s.kind === 'epc') {
    if (!s.epcName.trim()) errors.push('Virement : indique le nom du bénéficiaire.');
    if (!isValidIban(s.epcIban)) errors.push('Virement : l’IBAN est invalide (clé de contrôle).');
    const amount = parseAmount(s.epcAmount);
    if (s.epcAmount.trim() && (amount === null || amount < 0.01 || amount > 999_999_999.99))
      errors.push('Virement : le montant doit être compris entre 0,01 et 999 999 999,99 €.');
  }
  if (s.kind === 'event') {
    if (!icsDate(s.evStart)) errors.push('Événement : indique une date de début.');
    else if (icsDate(s.evEnd) && icsDate(s.evEnd) < icsDate(s.evStart))
      errors.push('Événement : la fin est avant le début.');
  }
  if (s.kind === 'geo' && !buildPayload(s)) errors.push('Lieu : latitude ou longitude invalide.');
  return errors;
}
