// Trailer footage recorder: continuous real session of the production build,
// intercepted at the public distribution URL so exported artifacts carry the
// canonical path. One continuous take; action marks are written for the edit.
// Usage: PLAYWRIGHT_BROWSERS_PATH=<repo>/.pw-cache node scripts/record-trailer.mjs
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'https://smkzz.github.io/humanity-2026/';
const LOCAL = 'http://localhost:4173/';
const SAMPLE_LINE = 'I hope you keep listening, even when the words take time.';

const artifacts = path.resolve('artifacts');
fs.mkdirSync(artifacts, { recursive: true });
const OUT = fs.mkdtempSync(path.join(artifacts, 'trailer-take-'));
console.log('out dir:', OUT);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now();
const marks = {};
const mark = (name) => {
  marks[name] = +(((Date.now() - t0) / 1000).toFixed(2));
  console.log(`mark ${name}: ${marks[name]}s`);
};

const browser = await chromium.launch({ channel: 'msedge' });
const context = await browser.newContext({
  viewport: { width: 1600, height: 900 },
  recordVideo: { dir: OUT, size: { width: 1600, height: 900 } },
  acceptDownloads: true,
  reducedMotion: 'reduce',
});

// serve the local build at the public distribution URL shape; nothing leaves the machine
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
await context.route('**/*', (route) => {
  const u = new URL(route.request().url());
  if (u.origin === new URL(BASE).origin || u.protocol === 'data:' || u.protocol === 'blob:') return route.fallback();
  return route.abort();
});

const page = await context.newPage();
mark('start');

// ---- Home: photograph framed, then the real carry action (count -> 1/3)
await page.goto(`${BASE}#/journey/home`, { waitUntil: 'load' });
await page.waitForTimeout(1200);
mark('home-in');
await sleep(3800);
await page.locator('.lead-moment .carry').click();
mark('home-carried');
await sleep(2600);

// ---- Conversation: quote readable, real carry (2/3), evidence panel open/close
await page.goto(`${BASE}#/journey/conversation`, { waitUntil: 'load' });
await page.waitForTimeout(700);
await page.locator('.casey-quote').scrollIntoViewIfNeeded().catch(() => {});
await sleep(600);
mark('conv-in');
await sleep(4200);
await page.locator('.lead-moment .carry').scrollIntoViewIfNeeded().catch(() => {});
await page.locator('.lead-moment .carry').click();
mark('conv-carried');
await sleep(2200);
await page.getByRole('button', { name: 'Evidence' }).first().click();
mark('evidence-open');
await sleep(4200);
await page.keyboard.press('Escape');
mark('evidence-closed');
await sleep(1400);

// ---- Larger map: Gaia reconstruction + full license line, real carry (3/3)
await page.goto(`${BASE}#/journey/larger-map`, { waitUntil: 'load' });
await page.waitForTimeout(900);
mark('gaia-in');
await sleep(4200);
await page.locator('.lead-moment .carry').scrollIntoViewIfNeeded().catch(() => {});
await sleep(400);
await page.locator('.lead-moment .carry').click();
mark('gaia-carried');
await sleep(2400);

// ---- What we protect: milestone tabs 2026 -> 1975/1979 -> 1985/86
await page.goto(`${BASE}#/journey/what-we-protect`, { waitUntil: 'load' });
await page.waitForTimeout(900);
mark('whale-in');
await sleep(3000);
await page.locator('.whale-milestones button').nth(1).click();
mark('whale-tab2');
await sleep(3200);
await page.locator('.whale-milestones button').nth(2).click();
mark('whale-tab3');
await sleep(3200);

// ---- Swap: carry the whale, real modal, replace the larger map
await page.locator('.lead-moment .carry').scrollIntoViewIfNeeded().catch(() => {});
await page.locator('.lead-moment .carry').click();
mark('swap-open');
await sleep(3400);
await page.locator('.swap-choice', { hasText: 'larger map' }).first().click();
mark('swap-chosen');
await sleep(2600);

// ---- Closing -> capsule: type the example visitor line for real
await page.goto(`${BASE}#/closing`, { waitUntil: 'load' });
await page.waitForTimeout(800);
mark('closing-in');
await sleep(2400);
await page.getByRole('link', { name: 'Open your capsule' }).click();
await page.waitForTimeout(900);
const ta = page.locator('#personal-line');
await ta.scrollIntoViewIfNeeded().catch(() => {});
await sleep(700);
mark('type-in');
await ta.click();
await ta.pressSequentially(SAMPLE_LINE, { delay: 32 });
mark('type-done');
await sleep(2200);

// ---- Reveal: real render in-app, real PNG download
await page.getByRole('button', { name: 'Reveal my letter' }).click();
mark('reveal-click');
await page.locator('.portrait-frame img').waitFor({ state: 'visible', timeout: 15000 });
await page.locator('.portrait-frame').scrollIntoViewIfNeeded().catch(() => {});
await sleep(500);
mark('reveal-shown');
await sleep(4200);
const [pngDownload] = await Promise.all([
  page.waitForEvent('download', { timeout: 15000 }),
  page.getByRole('button', { name: 'Download PNG' }).first().click(),
]);
await pngDownload.saveAs(path.join(OUT, 'actual-portrait.png'));
mark('png-downloaded');
await sleep(2000);

// ---- Bring your own year: real template download, real import, real picker
await page.goto(`${BASE}#/bring`, { waitUntil: 'load' });
await page.waitForTimeout(800);
mark('bring-in');
await sleep(2400);
const [tplDownload] = await Promise.all([
  page.waitForEvent('download', { timeout: 15000 }),
  page.getByRole('link', { name: 'Download JSON template' }).click(),
]);
await tplDownload.saveAs(path.join(OUT, 'my-year-template.json'));
mark('template-downloaded');
await sleep(1800);
await page.locator('input[type=file]').setInputFiles(path.resolve('artifacts/trailer-import.json'));
await sleep(400);
await page.getByRole('button', { name: 'Import my year' }).click();
mark('imported');
await sleep(2400);
await page.getByRole('button', { name: 'Choose my three' }).first().click();
mark('picker-open');
await sleep(2600);
// swap the selection: uncheck the first, check the illustrative fourth
const boxes = page.locator('input[type=checkbox]');
await boxes.nth(0).click();
mark('picker-uncheck');
await sleep(1200);
await boxes.nth(2).click();
mark('picker-check2');
await sleep(1600);
await page.getByRole('button', { name: 'Use these highlights' }).click();
mark('picker-done');
await sleep(2600);

mark('end');
fs.writeFileSync(path.join(OUT, 'marks.json'), JSON.stringify(marks, null, 2));
await context.close();
await browser.close();

// pick the longest recording as the take
const videos = fs.readdirSync(OUT).filter((f) => f.endsWith('.webm'));
let best = null;
let bestSize = -1;
for (const f of videos) {
  const s = fs.statSync(path.join(OUT, f)).size;
  if (s > bestSize) { bestSize = s; best = f; }
}
if (best && best !== 'take.webm') fs.renameSync(path.join(OUT, best), path.join(OUT, 'take.webm'));
console.log('take.webm selected from', videos.length, 'videos');
console.log('marks:', JSON.stringify(marks));
