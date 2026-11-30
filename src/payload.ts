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
    case 'geo': {
      const lat = Number(s.geoLat.replace(',', '.'));
      const lng = Number(s.geoLng.replace(',', '.'));
      return Number.isFinite(lat) && Number.isFinite(lng) ? `geo:${lat},${lng}` : '';
    }
  }
}
