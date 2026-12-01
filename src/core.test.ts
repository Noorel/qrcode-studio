import { describe, expect, it } from 'vitest';
import { contrastRatio, isHex, luminance } from './color';
import { escapeXml, frameLayout, frameSvg } from './frame';
import { builtinIcon, ICONS, ICON_LABELS, iconSvg, isIconName, svgDataUri } from './icons';
import { PRESETS } from './presets';
import { extensionOf, scanWarnings, toQrOptions, toUtf8Binary } from './qr-options';
import { DEFAULT_STATE, loadState, sanitize, saveState, type State } from './state';

const with_ = (patch: Partial<State>): State => ({ ...DEFAULT_STATE, ...patch });

describe('color', () => {
  it('matches WCAG reference values', () => {
    expect(luminance('#ffffff')).toBeCloseTo(1);
    expect(luminance('#000000')).toBe(0);
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21);
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21);
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });
  it('rejects non #rrggbb input', () => {
    expect(isHex('#abc')).toBe(false);
    expect(() => luminance('red')).toThrow();
  });
});

describe('state', () => {
  it('sanitize keeps only known keys of the right type', () => {
    const s = sanitize({ dots: 'dots', margin: '12', evil: 1, logoHide: false });
    expect(s.dots).toBe('dots');
    expect(s.margin).toBe(DEFAULT_STATE.margin);
    expect(s.logoHide).toBe(false);
    expect('evil' in s).toBe(false);
  });

  it('round-trips through storage and survives corrupt JSON', () => {
    const mem = new Map<string, string>();
    const storage = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => mem.set(k, v),
    };
    saveState(with_({ url: 'https://x.y' }), storage);
    expect(loadState(storage).url).toBe('https://x.y');
    mem.set('qrcode-studio:v1', '{oops');
    expect(loadState(storage)).toEqual(DEFAULT_STATE);
  });
});

describe('icons', () => {
  it('every icon has a label', () => {
    expect(Object.keys(ICON_LABELS).sort()).toEqual(Object.keys(ICONS).sort());
  });
  it('builds a coloured SVG and a data URI', () => {
    const wifi = builtinIcon('wifi');
    if (!wifi) throw new Error('wifi missing');
    const svg = iconSvg(wifi, '#ffffff', '#ff0000', 'circle');
    expect(svg).toContain('<circle cx="12" cy="12" r="12" fill="#ff0000"/>');
    expect(svg).toContain('stroke="#ffffff"');
    expect(iconSvg(wifi, '#fff', '#f00', 'none')).not.toContain('fill="#f00"');
    const filled = iconSvg(
      { viewBox: '0 0 512 512', body: '<path d="M0 0"/>', fill: true },
      '#123456',
      '#fff',
      'circle',
    );
    expect(filled).toContain('<g fill="#123456">');
    expect(filled).toContain('viewBox="0 0 512 512"');
    expect(svgDataUri(svg).startsWith('data:image/svg+xml;charset=utf-8,%3Csvg')).toBe(true);
  });
  it('guards icon names', () => {
    expect(isIconName('wifi')).toBe(true);
    expect(isIconName('toString')).toBe(false);
  });
});

describe('presets', () => {
  it('only produce valid hex colours and contrast enough to scan', () => {
    for (const p of PRESETS) {
      const s = with_(p.style);
      for (const v of Object.values(p.style))
        if (typeof v === 'string' && v.startsWith('#')) expect(isHex(v), p.name).toBe(true);
      expect(contrastRatio(s.dotsColor, s.bgColor), p.name).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('toQrOptions', () => {
  it('maps a solid style without gradient', () => {
    const o = toQrOptions(with_({ dotsFill: 'solid', logo: 'none' }), 'hi', 512);
    expect(o.data).toBe('hi');
    expect(o.width).toBe(512);
    expect(o.margin).toBe(8);
    expect(o.dotsOptions?.gradient).toBeUndefined();
    expect(o.image).toBe('');
  });

  it('applies the dot gradient to corners when synced', () => {
    const o = toQrOptions(with_({ dotsFill: 'radial', cornersSync: true }), 'x', 1024);
    expect(o.dotsOptions?.gradient?.type).toBe('radial');
    expect(o.cornersSquareOptions?.gradient).toEqual(o.dotsOptions?.gradient);
    expect(o.cornersDotOptions?.color).toBe(DEFAULT_STATE.dotsColor);
  });

  it('uses the uploaded logo, transparent background and a placeholder for empty data', () => {
    const o = toQrOptions(with_({ logo: 'upload', bgTransparent: true }), '', 256, 'data:x');
    expect(o.image).toBe('data:x');
    expect(o.backgroundOptions?.color).toBe('transparent');
    expect(o.data).toBe(' ');
  });

  it('embeds the selected icon', () => {
    const o = toQrOptions(with_({ logo: 'icon', icon: 'mail' }), 'x', 256);
    expect(o.image).toMatch(/^data:image\/svg\+xml/);
  });
});

describe('scanWarnings', () => {
  it('is silent for the default style', () => {
    expect(scanWarnings(DEFAULT_STATE, 'https://x')).toEqual([]);
  });
  it('flags empty data, low contrast, inverted QR and risky logo', () => {
    const w = scanWarnings(
      with_({
        dotsFill: 'solid',
        dotsColor: '#eeeeee',
        bgColor: '#ffffff',
        logo: 'icon',
        ec: 'L',
        logoSize: 40,
      }),
      ' ',
    );
    expect(w).toHaveLength(3);
    const inverted = scanWarnings(
      with_({ dotsFill: 'solid', dotsColor: '#ffffff', bgColor: '#000000' }),
      'x',
    );
    expect(inverted.join()).toMatch(/inversés/);
  });
});

describe('frame', () => {
  it('reserves a label band below or above the QR', () => {
    const b = frameLayout(1000, 'bottom');
    expect(b).toMatchObject({ width: 1100, height: 1270, qrX: 50, qrY: 50 });
    expect(b.textY).toBeGreaterThan(b.qrY + 1000);
    const t = frameLayout(1000, 'top');
    expect(t.qrY).toBe(220);
    expect(t.textY).toBeLessThan(t.qrY);
  });

  it('wraps the QR svg and escapes the label', () => {
    const out = frameSvg('<?xml version="1.0"?>\n<svg width="10" height="10"></svg>', 10, {
      position: 'bottom',
      text: 'A & <B>',
      color: '#000000',
      textColor: '#ffffff',
    });
    expect(out).not.toContain('<?xml');
    expect(out).toContain('<svg x="1" y="1" width="10"');
    expect(out).toContain('A &amp; &lt;B&gt;');
    expect(escapeXml(`"'`)).toBe('&quot;&apos;');
  });
});

it('picks the export format from the chosen file name', () => {
  expect(extensionOf('menu.SVG')).toBe('svg');
  expect(extensionOf('a.b.jpg')).toBe('jpeg');
  expect(extensionOf('x.webp')).toBe('webp');
  expect(extensionOf('sans-extension')).toBe('png');
  expect(extensionOf('x.gif')).toBe('png');
});

it('hands UTF-8 bytes to the encoder so accents survive', () => {
  expect(toUtf8Binary('Café')).toBe('Caf\u00c3\u00a9');
  expect(toUtf8Binary('https://a.b')).toBe('https://a.b');
  expect(toQrOptions(DEFAULT_STATE, 'é', 100).data).toBe('\u00c3\u00a9');
});
