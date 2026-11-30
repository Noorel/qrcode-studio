// Régénère les captures du README : npm run build && npm run screenshots
// Pilote le Chrome installé (CHROME_PATH pour un autre chemin), aucun navigateur à télécharger.
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const PORT = 4180;
const BASE = `http://localhost:${PORT}/`;
const OUT = 'docs/screenshots';
const CHROME =
  process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

/** Lien de partage (#s=…) : l'app l'applique au chargement. */
const share = (state) => `${BASE}#s=${Buffer.from(JSON.stringify(state)).toString('base64url')}`;

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
  stdio: 'ignore',
});
const browser = await chromium.launch({ executablePath: CHROME });

try {
  for (let i = 0; i < 50; i++) {
    if (
      await fetch(BASE).then(
        (r) => r.ok,
        () => false,
      )
    )
      break;
    await new Promise((r) => setTimeout(r, 200));
  }
  await mkdir(OUT, { recursive: true });

  const page = async (opts = {}) => {
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 980 },
      deviceScaleFactor: 2,
      colorScheme: 'light',
      ...opts,
    });
    const p = await ctx.newPage();
    p.ready = async () => {
      await p.waitForFunction(() =>
        ['ok', 'fail'].includes(document.querySelector('#scanBadge')?.dataset.state ?? ''),
      );
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(400);
    };
    p.preset = async (name) => {
      await p.locator('.preset', { hasText: name }).click();
      await p.waitForTimeout(500);
      await p.ready();
    };
    return p;
  };

  // 1. Vue d'ensemble, thème clair, cadre « SCANNEZ-MOI ».
  let p = await page();
  await p.goto(share({ frame: 'bottom', url: 'https://noorel.github.io/qrcode-studio/' }));
  await p.ready();
  await p.screenshot({ path: `${OUT}/hero.png` });

  // 2. Thème sombre, style Papyrus.
  p = await page({ colorScheme: 'dark' });
  await p.goto(share({ frame: 'bottom', frameText: 'MENU DU JOUR', icon: 'coffee' }));
  await p.preset('Papyrus');
  await p.screenshot({ path: `${OUT}/dark.png` });

  // 3. Styles prêts.
  await p
    .locator('.card', { has: p.locator('#presets') })
    .screenshot({ path: `${OUT}/presets.png` });

  // 4. Bibliothèque d'icônes, recherche en français.
  p = await page();
  await p.goto(share({ logo: 'icon' }));
  await p.ready();
  await p.fill('#faQuery', 'café');
  await p.waitForSelector('#faResults input');
  await p.locator('#faResults input').first().check();
  await p.ready();
  await p.locator('.card', { has: p.locator('#faQuery') }).screenshot({ path: `${OUT}/icons.png` });

  // 5. Virement SEPA avec test de lecture.
  p = await page();
  await p.goto(share({ kind: 'epc', icon: 'card', frame: 'bottom', frameText: 'PAYER ICI' }));
  await p.ready();
  await p.screenshot({ path: `${OUT}/sepa.png` });

  // 6. Mobile.
  p = await page({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true });
  await p.goto(share({ dots: 'dots', cornerSquare: 'leaf', cornerDot: 'leaf' }));
  await p.ready();
  await p.screenshot({ path: `${OUT}/mobile.png` });

  // 7. Galerie : rendus réels de huit styles.
  p = await page();
  await p.goto(share({ logo: 'icon', icon: 'star' }));
  await p.ready();
  const names = [
    'Papyrus',
    'Art déco',
    'Seventies',
    'Vaporwave',
    'Néon',
    'Botanique',
    'Terminal',
    'Médaillon',
  ];
  const tiles = [];
  for (const name of names) {
    await p.preset(name);
    const scan = await p.locator('#scanBadge').getAttribute('data-state');
    if (scan !== 'ok') console.warn(`⚠ ${name} : non relu par le décodeur avec ce logo`);
    tiles.push({ name, src: await p.locator('#preview').evaluate((c) => c.toDataURL()) });
  }
  const g = await page({ viewport: { width: 1200, height: 640 } });
  await g.setContent(`<style>
      body{margin:0;padding:28px;background:#f3f4f8;font:600 15px system-ui;color:#14162b}
      .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:22px}
      figure{margin:0;display:flex;flex-direction:column;gap:8px;align-items:center}
      img{width:100%;border-radius:10px;box-shadow:0 8px 24px rgb(20 22 43/.14)}
    </style><div class="grid">${tiles
      .map((t) => `<figure><img src="${t.src}"><figcaption>${t.name}</figcaption></figure>`)
      .join('')}</div>`);
  await g.locator('.grid').screenshot({ path: `${OUT}/gallery.png` });

  console.log(`Captures écrites dans ${OUT}/`);
} finally {
  await browser.close();
  server.kill();
}
