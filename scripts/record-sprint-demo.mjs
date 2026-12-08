// Sprint demo recorder: captures the real built app in Edge while the browser
// believes it is on the public distribution URL (requests are served from the
// local preview). No fake UI, no overlay captions, no audio. Raw take is kept
// in a unique mkdtemp directory alongside timing marks and real downloads.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

// the exported portrait embeds a share URL derived from window.location, so the
// recording navigates the public distribution URL while serving every byte from
// the local preview build; nothing leaves the machine.
const BASE = 'https://smkzz.github.io/humanity-2026/';
const LOCAL = 'http://localhost:4173/';

const artifacts = path.resolve('artifacts');
fs.mkdirSync(artifacts, { recursive: true });
const OUT = fs.mkdtempSync(path.join(artifacts, 'sprint-demo-'));
console.log('out dir:', OUT);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now();
const marks = {};
const mark = (name) => {
  marks[name] = +(((Date.now() - t0) / 1000).toFixed(1));
  console.log(`mark ${name}: ${marks[name]}s`);
};

const browser = await chromium.launch({ channel: 'msedge' });
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  recordVideo: { dir: OUT, size: { width: 1280, height: 720 } },
  acceptDownloads: true,
  reducedMotion: 'reduce',
});

// nothing leaves the machine; fallback lets the BASE handler serve its urls
// serve the local build at the public distribution URL shape
await context.route(`${BASE}**`, async (route) => {
  const u = new URL(route.request().url());
  const local = new URL(u.pathname.slice(new URL(BASE).pathname.length) + u.search, LOCAL);
  if (local.origin !== new URL(LOCAL).origin) return route.abort();
  try {
    await route.fulfill({ response: await route.fetch({ url: local.href }) });
  } catch {
    return route.abort();
  }
});
// nothing leaves the machine; fallback lets the BASE handler serve its urls
await context.route('**/*', (route) => {
  const u = new URL(route.request().url());
  if (u.origin === new URL(BASE).origin || u.protocol === 'data:' || u.protocol === 'blob:') return route.fallback();
  return route.abort();
});

const page = await context.newPage();

// 0–6 opening: question + CTA visible
mark('start');
await page.goto(BASE, { waitUntil: 'load' });
await page.locator('.hero-img').evaluate((img) => (img.complete ? undefined : new Promise((r) => img.addEventListener('load', r, { once: true })))).catch(() => {});
await sleep(6200);

// 6–12 Home: real photograph, then carry the lead
mark('home');
await page.getByRole('link', { name: 'Begin your letter to 2126' }).click();
await sleep(4500);
mark('home-carry');
await page.locator('.lead-moment .carry').click();
await sleep(1600);

// 12–23 conversation: quote readable, then carry the lead
mark('conversation');
await page.goto(`${BASE}#/journey/conversation`);
await sleep(500);
await page.locator('.casey-quote').scrollIntoViewIfNeeded();
await sleep(9800);
mark('conversation-carry');
await page.locator('.lead-moment .carry').click();
await sleep(3000);

// 23–30 larger map: reconstruction with credit line visible, carry Gaia
mark('gaia');
await page.goto(`${BASE}#/journey/larger-map`);
await sleep(400);
await page.locator('.scene-figure').scrollIntoViewIfNeeded();
await sleep(5400);
mark('gaia-carry');
await page.locator('.lead-moment .carry').scrollIntoViewIfNeeded();
await page.locator('.lead-moment .carry').click();
await sleep(1400);

// 30–38 whale: explicit swap, hold the choices, replace the Gaia slot
mark('whale');
await page.goto(`${BASE}#/journey/what-we-protect`);
await sleep(2600);
mark('swap-open');
await page.locator('.lead-moment .carry').click();
await page.locator('dialog[open].swap-dialog').waitFor({ state: 'visible' });
await sleep(2500);
mark('swap-choose');
await page.getByRole('button', { name: 'Replace A larger map of our surroundings' }).click();
await sleep(1800);

// 38–48 closing recognition, then the capsule and the example line
mark('closing');
await page.goto(`${BASE}#/closing`);
await sleep(3000);
await page.getByRole('link', { name: 'Open your capsule' }).click();
await sleep(1000);
mark('personal-line');
await page.locator('#personal-line').scrollIntoViewIfNeeded();
await sleep(600);
await page.locator('#personal-line').fill('I hope you still make time to listen to the people who take longer to be heard.');
await sleep(5500);

// 48–62 reveal, portrait visible, real PNG download
mark('reveal');
await page.getByRole('button', { name: 'Reveal my letter' }).click();
await page.locator('.portrait-frame img').waitFor({ state: 'visible', timeout: 12000 });
await sleep(1500);
await page.locator('.portrait-frame').scrollIntoViewIfNeeded();
await sleep(3600);
mark('png-download');
const dlPromise = page.waitForEvent('download');
await page.getByRole('button', { name: 'Download PNG' }).click();
const dl = await dlPromise;
await dl.saveAs(path.join(OUT, 'actual-portrait.png'));
await sleep(5400);

// 62–72 bring your own year: real template download, import, picker
mark('bring');
await page.goto(`${BASE}#/bring`);
await sleep(2000);
const tplPromise = page.waitForEvent('download');
await page.getByRole('link', { name: 'Download JSON template' }).click();
const tpl = await tplPromise;
const tplPath = path.join(OUT, 'my-year-template.json');
await tpl.saveAs(tplPath);
await sleep(1200);
mark('import');
await page.locator('#bring-file').setInputFiles(tplPath);
await page.getByRole('button', { name: 'Import my year' }).click();
await sleep(1800);
mark('picker');
await page.getByRole('button', { name: 'Choose my three' }).first().click();
await sleep(2800);
await page.getByRole('button', { name: 'Use these highlights' }).click();
await sleep(1400);

// 72–82 closing shot: the actual downloaded portrait, nothing simulated
mark('finale');
const pngB64 = fs.readFileSync(path.join(OUT, 'actual-portrait.png')).toString('base64');
await page.setContent(`<!doctype html><html><body style="margin:0;background:#0b1118;display:flex;align-items:center;justify-content:center;gap:2.5rem;height:100vh;">
  <img src="data:image/png;base64,${pngB64}" alt="Downloaded portrait letter" style="max-height:642px;border:1px solid #354450;" />
  <p style="color:#b5c2ce;font-family:Georgia,serif;font-size:1.3rem;max-width:12em;line-height:1.6;">Three moments. One line. A century between them.<br><span style="font-size:0.85rem;color:#77879a;">The personal line and the imported year in this demo are illustrative examples.</span></p>
</body></html>`);
await sleep(7600);
mark('end');

fs.writeFileSync(path.join(OUT, 'marks.json'), JSON.stringify(marks, null, 1));
await page.close();
await context.close();
await browser.close();

// identify the real take by duration among the video artifacts
const { execSync } = await import('node:child_process');
const webms = fs.readdirSync(OUT).filter((f) => f.endsWith('.webm'));
for (const f of webms) {
  try {
    const probe = execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${path.join(OUT, f)}"`).toString().trim();
    console.log(`video ${f}: ${probe}s`);
    if (Math.abs(parseFloat(probe) - (marks.end ?? 0)) < 8) {
      fs.copyFileSync(path.join(OUT, f), path.join(OUT, 'take.webm'));
      console.log('take.webm selected');
    }
  } catch { /* skip */ }
}
console.log('marks:', JSON.stringify(marks));
