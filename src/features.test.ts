import qrcode from 'qrcode-generator';
import { describe, expect, it } from 'vitest';
import { MAX_BULK, parseBulk, slugify } from './bulk';
import { buildPayload, contentErrors, icsDate, isValidIban, parseAmount } from './payload';
import { printInfo } from './qr-options';
import { verifyScan } from './scan';
import { decodeShare, encodeShare } from './share';
import { DEFAULT_STATE, type State } from './state';

const with_ = (patch: Partial<State>): State => ({ ...DEFAULT_STATE, ...patch });

describe('SEPA / EPC', () => {
  it('validates IBAN checksums', () => {
    expect(isValidIban('FR76 3000 6000 0112 3456 7890 189')).toBe(true);
    expect(isValidIban('DE89370400440532013000')).toBe(true);
    expect(isValidIban('FR76 3000 6000 0112 3456 7890 180')).toBe(false);
    expect(isValidIban('nope')).toBe(false);
  });

  it('parses French amounts', () => {
    expect(parseAmount('1 250,5')).toBe(1250.5);
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('abc')).toBeNull();
  });

  it('builds an EPC069-12 payload and trims trailing empty lines', () => {
    const p = buildPayload(
      with_({
        kind: 'epc',
        epcName: 'Asso',
        epcIban: 'fr76 3000 6000 0112 3456 7890 189',
        epcBic: '',
        epcAmount: '12,5',
        epcRef: '',
      }),
    );
    expect(p.split('\n')).toEqual([
      'BCD',
      '002',
      '1',
      'SCT',
      '',
      'Asso',
      'FR7630006000011234567890189',
      'EUR12.50',
    ]);
  });

  it('reports invalid transfers', () => {
    expect(contentErrors(with_({ kind: 'epc' }))).toEqual([]);
    expect(
      contentErrors(with_({ kind: 'epc', epcIban: 'FR00', epcAmount: '0', epcName: ' ' })),
    ).toHaveLength(3);
  });
});

describe('event', () => {
  it('converts datetime-local to iCalendar', () => {
    expect(icsDate('2026-12-12T19:05')).toBe('20261212T190500');
    expect(icsDate('')).toBe('');
  });

  it('builds a VEVENT with escaped text', () => {
    const p = buildPayload(with_({ kind: 'event', evTitle: 'A, B', evDesc: '', evEnd: '' }));
    expect(p).toContain('SUMMARY:A\\, B');
    expect(p).toContain('DTSTART:20261212T190000');
    expect(p).not.toContain('DTEND');
    expect(p.startsWith('BEGIN:VCALENDAR')).toBe(true);
  });

  it('rejects an end before the start', () => {
    expect(contentErrors(with_({ kind: 'event', evEnd: '2026-12-12T18:00' }))).toHaveLength(1);
  });
});

it('builds wa.me links', () => {
  expect(
    buildPayload(with_({ kind: 'whatsapp', waNumber: '+33 6 12', waMessage: 'Salut toi' })),
  ).toBe('https://wa.me/33612?text=Salut%20toi');
  expect(buildPayload(with_({ kind: 'whatsapp', waNumber: '06', waMessage: ' ' }))).toBe(
    'https://wa.me/06',
  );
});

describe('bulk', () => {
  it('parses lines with optional names and dedupes file names', () => {
    expect(
      parseBulk(
        'https://a.fr/x\n\nMenu ; https://b.fr\nmenu\thttps://c.fr\nTexte: avec deux-points',
      ),
    ).toEqual([
      { name: 'a-fr-x', data: 'https://a.fr/x' },
      { name: 'menu', data: 'https://b.fr' },
      { name: 'menu-2', data: 'https://c.fr' },
      { name: 'texte-avec-deux-points', data: 'Texte: avec deux-points' },
    ]);
  });

  it('caps the batch and slugifies accents', () => {
    expect(parseBulk('x\n'.repeat(MAX_BULK + 5))).toHaveLength(MAX_BULK);
    expect(slugify('Été à Noël')).toBe('ete-a-noel');
    expect(slugify('!!!')).toBe('qr');
  });
});

describe('share link', () => {
  it('round-trips the style and own content only', () => {
    const s = with_({ kind: 'url', url: 'https://é.fr', dots: 'dots', wifiPass: 'secret' });
    const token = encodeShare(s);
    expect(token).toMatch(/^[\w-]+$/);
    const back = decodeShare(`#s=${token}`);
    expect(back).toMatchObject({ url: 'https://é.fr', dots: 'dots' });
    expect(back?.wifiPass).toBe(DEFAULT_STATE.wifiPass);
  });

  it('ignores missing or corrupt fragments', () => {
    expect(decodeShare('')).toBeNull();
    expect(decodeShare('#s=%%%')).toBeNull();
    expect(decodeShare('#s=bm9wZQ')).toBeNull();
  });
});

it('computes print size at 300 dpi', () => {
  const { cm, maxDistanceCm } = printInfo(1181);
  expect(cm).toBeCloseTo(10, 1);
  expect(maxDistanceCm).toBeCloseTo(100, 0);
});

describe('verifyScan', () => {
  const render = (text: string, invert = false) => {
    const utf8 = qrcode.stringToBytesFuncs['UTF-8'];
    if (utf8) qrcode.stringToBytes = utf8;
    const qr = qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    const scale = 4;
    const quiet = 4;
    const n = qr.getModuleCount();
    const size = (n + quiet * 2) * scale;
    const px = new Uint8ClampedArray(size * size * 4);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const r = Math.floor(y / scale) - quiet;
        const c = Math.floor(x / scale) - quiet;
        const dark = r >= 0 && c >= 0 && r < n && c < n && qr.isDark(r, c);
        const v = dark !== invert ? 0 : 255;
        px.set([v, v, v, 255], (y * size + x) * 4);
      }
    return { px, size };
  };

  it('decodes what was encoded, inverted too', () => {
    const { px, size } = render('https://github.com');
    expect(verifyScan(px, size, size, 'https://github.com')).toBe('ok');
    expect(verifyScan(px, size, size, 'autre')).toBe('mismatch');
    const accents = 'WIFI:S:Café Lumière;;';
    const a = render(accents);
    expect(verifyScan(a.px, a.size, a.size, accents)).toBe('ok');
    const inv = render('hello', true);
    expect(verifyScan(inv.px, inv.size, inv.size, 'hello')).toBe('ok');
  });

  it('reports blank images as unreadable', () => {
    expect(verifyScan(new Uint8ClampedArray(64 * 64 * 4).fill(255), 64, 64, 'x')).toBe(
      'unreadable',
    );
  });
});
