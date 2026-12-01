import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { findPreset, renderQr, resolveIconId } from './render';

describe('renderQr (Node)', () => {
  it('renders a styled, framed QR that decodes back to its content', async () => {
    const r = await renderQr(
      {
        preset: 'papyrus', // casse ignorée
        state: { url: 'https://noorel.github.io/qrcode-studio/', frame: 'bottom', icon: 'coffee' },
      },
      512,
    );
    expect(r.scan).toBe('ok');
    expect(r.svg).toContain('<svg');
    expect(r.svg).toContain('clip-rule="evenodd"'); // coins feuille maison
    const meta = await sharp(r.png).metadata();
    expect([meta.width, meta.height]).toEqual([r.width, r.height]);
    expect(r.height).toBeGreaterThan(r.width); // bande de l'étiquette
  });

  it('embeds Font Awesome icons by plain name', async () => {
    expect(await resolveIconId('instagram')).toBe('fa-brands:instagram');
    expect(await resolveIconId('wifi')).toBe('wifi');
    expect(await resolveIconId('pas-une-icone')).toBeNull();
    const r = await renderQr(
      { preset: 'Néon', state: { icon: 'fa-brands:instagram', kind: 'url', url: 'https://x.y' } },
      400,
    );
    expect(r.svg).toContain('<image');
    expect(r.scan).toBe('ok');
  });

  it('uses a local logo file', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'qr-'));
    const logo = join(dir, 'logo.png');
    await writeFile(
      logo,
      await sharp({ create: { width: 64, height: 64, channels: 4, background: '#e11d48' } })
        .png()
        .toBuffer(),
    );
    const r = await renderQr({ state: { logo: 'upload' }, logoPath: logo }, 400);
    expect(r.svg).toContain('data:image/png;base64');
    expect(r.scan).toBe('ok');
  });

  it('builds typed contents and rejects invalid ones', async () => {
    const wifi = await renderQr(
      { state: { kind: 'wifi', wifiSsid: 'Maison', wifiPass: 'x' } },
      300,
    );
    expect(wifi.data).toBe('WIFI:T:WPA;S:Maison;P:x;;');
    await expect(renderQr({ state: { kind: 'epc', epcIban: 'FR00' } })).rejects.toThrow(/IBAN/);
    await expect(renderQr({ preset: 'inconnu', state: {} })).rejects.toThrow(/Style inconnu/);
  });

  it('finds presets regardless of accents', () => {
    expect(findPreset('art deco')?.name).toBe('Art déco');
  });
});
