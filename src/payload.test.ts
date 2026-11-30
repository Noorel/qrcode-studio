import { describe, expect, it } from 'vitest';
import { buildPayload, escapeVCard, escapeWifi } from './payload';
import { DEFAULT_STATE, type State } from './state';

const with_ = (patch: Partial<State>): State => ({ ...DEFAULT_STATE, ...patch });

describe('buildPayload', () => {
  it('trims URLs', () => {
    expect(buildPayload(with_({ kind: 'url', url: '  https://a.b/c  ' }))).toBe('https://a.b/c');
  });

  it('keeps raw text untouched', () => {
    expect(buildPayload(with_({ kind: 'text', text: ' a\nb ' }))).toBe(' a\nb ');
  });

  it('builds a WPA Wi-Fi string with escaped specials', () => {
    const p = buildPayload(
      with_({ kind: 'wifi', wifiSsid: 'Café;1', wifiPass: 'a:b"c', wifiEnc: 'WPA' }),
    );
    expect(p).toBe('WIFI:T:WPA;S:Café\\;1;P:a\\:b\\"c;;');
  });

  it('omits the password for open networks and flags hidden ones', () => {
    const p = buildPayload(
      with_({ kind: 'wifi', wifiSsid: 'Open', wifiEnc: 'nopass', wifiHidden: true }),
    );
    expect(p).toBe('WIFI:T:nopass;S:Open;H:true;;');
  });

  it('encodes mailto subject and body with %20, not +', () => {
    const p = buildPayload(
      with_({ kind: 'email', mailTo: 'a@b.fr', mailSubject: 'Salut toi', mailBody: 'x&y' }),
    );
    expect(p).toBe('mailto:a@b.fr?subject=Salut%20toi&body=x%26y');
  });

  it('builds a bare mailto when subject and body are empty', () => {
    expect(buildPayload(with_({ kind: 'email', mailTo: 'a@b.fr', mailSubject: '' }))).toBe(
      'mailto:a@b.fr',
    );
  });

  it('normalises phone numbers', () => {
    expect(buildPayload(with_({ kind: 'tel', tel: '+33 (0)1-23.45' }))).toBe('tel:+33012345');
    expect(buildPayload(with_({ kind: 'sms', smsNumber: '06 12', smsMessage: 'Hey' }))).toBe(
      'SMSTO:0612:Hey',
    );
  });

  it('builds a vCard 3.0 and skips empty fields', () => {
    const p = buildPayload(
      with_({
        kind: 'vcard',
        vcFirst: 'Ana',
        vcLast: 'Lopez',
        vcOrg: 'A, B',
        vcTitle: '',
        vcTel: '06 00',
        vcEmail: '',
        vcUrl: '',
      }),
    );
    expect(p.split('\n')).toEqual([
      'BEGIN:VCARD',
      'VERSION:3.0',
      'N:Lopez;Ana;;;',
      'FN:Ana Lopez',
      'ORG:A\\, B',
      'TEL;TYPE=CELL:0600',
      'END:VCARD',
    ]);
  });

  it('accepts comma decimals for geo and rejects junk', () => {
    expect(buildPayload(with_({ kind: 'geo', geoLat: '48,85', geoLng: '2.29' }))).toBe(
      'geo:48.85,2.29',
    );
    expect(buildPayload(with_({ kind: 'geo', geoLat: 'abc', geoLng: '2' }))).toBe('');
  });
});

describe('escapers', () => {
  it('escapeWifi escapes backslash first-class', () => {
    expect(escapeWifi('a\\b')).toBe('a\\\\b');
  });
  it('escapeVCard escapes newlines and separators', () => {
    expect(escapeVCard('a;b\nc\\')).toBe('a\\;b\\nc\\\\');
  });
});
