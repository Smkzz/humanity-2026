// Records the real production preview (http://127.0.0.1:4173) through the
// release storyboard into artifacts/video as WebM, using installed Edge.
// The raw take is then converted/captioned into public/demo.mp4 with ffmpeg
// (see README / artifacts/stage3.md for the exact recipe).
// Usage: preview must serve the latest build; `node scripts/record-demo.mjs`.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.HUMANITY_BASE_URL ?? 'http://127.0.0.1:4173';
const OUT = path.resolve('artifacts/video');
const DOWNLOADS = path.resolve('artifacts/video-downloads');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(DOWNLOADS, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ channel: 'msedge' });
const context = await browser.newContext({
  viewport: { width: 1280, height: 760 },
  recordVideo: { dir: OUT, size: { width: 1280, height: 760 } },
  acceptDownloads: true,
  reducedMotion: 'reduce',
});
const page = await context.newPage();
const t0 = Date.now();
const marks = [];
const mark = (label) => marks.push({ label, at: ((Date.now() - t0) / 1000).toFixed(1) });

// 0-9 opening
await page.goto(BASE + '/');
mark('opening');
await sleep(9000);

// 9-21 Home: step through the distance inspection to the farthest point
await page.goto(BASE + '/#/journey/home');
mark('home');
await sleep(4500);
for (const name of ['Next →', 'Next →']) {
  await page.getByRole('button', { name }).click();
  await sleep(3000);
}
await sleep(3000);

// 21-32 One conversation
await page.goto(BASE + '/#/journey/conversation');
mark('conversation');
await sleep(5000);
await page.getByRole('button', { name: 'Next →' }).click();
await sleep(3000);
await page.getByRole('button', { name: 'Next →' }).click();
await sleep(3000);

// 32-43 An inherited question + evidence dialog
await page.goto(BASE + '/#/journey/inherited-question');
mark('riemann');
await sleep(3500);
await page.locator('.lead-moment .evidence-open').first().click();
mark('evidence');
await sleep(5500);
await page.keyboard.press('Escape');
await sleep(2000);

// 43-56 atlas browse + three carries
await page.goto(BASE + '/#/year');
mark('atlas');
await sleep(3000);
await page.locator('.filters select').nth(1).selectOption('Space');
await sleep(2200);
await page.locator('.filters select').nth(1).selectOption('all');
await sleep(1500);
const carries = page.locator('.atlas-grid .moment-card .carry');
await carries.nth(0).click();
await sleep(1300);
await carries.nth(1).click();
await sleep(1300);
await carries.nth(2).click();
await sleep(2200);

// 56-70 capsule: hope + compose + scroll letter
await page.goto(BASE + '/#/capsule');
mark('capsule');
await sleep(2200);
await page.getByRole('radio', { name: 'share opportunity' }).check();
await sleep(1500);
await page.getByRole('button', { name: 'Compose letter' }).click();
await sleep(2500);
await page.locator('.letter').scrollIntoViewIfNeeded();
await sleep(2500);
await page.getByText('What we witnessed', { exact: true }).scrollIntoViewIfNeeded();
await sleep(2500);

// capture the actual share link while the composed capsule is still open
const shareUrl = await page.getByTestId('share-link').inputValue();

// 70-78 download PNG and display the actual exported card
const dlPromise = page.waitForEvent('download');
await page.getByRole('button', { name: 'Download PNG' }).click();
const dl = await dlPromise;
const pngPath = path.join(DOWNLOADS, 'humanity-2026-letter.png');
await dl.saveAs(pngPath);
mark('png-downloaded');
await sleep(1500);
const fileUrl = 'file:///' + pngPath.replace(/\\/g, '/');
await page.goto(fileUrl);
mark('png-displayed-local-file');
await sleep(5000);

// 78-84 open the ACTUAL share link produced by the compose step to reproduce
mark('shared-link');
if (shareUrl) {
  await page.goto(shareUrl);
} else {
  await page.goto(BASE + '/#/capsule');
}
await sleep(3000);
await page.getByText('What we witnessed', { exact: true }).scrollIntoViewIfNeeded().catch(() => {});
await sleep(3000);

mark('end-desktop');
fs.writeFileSync(path.join(OUT, 'marks.json'), JSON.stringify(marks, null, 2));
console.log('marks', marks);
await context.close();

// 84-92 mobile read mode: separate, properly sized mobile take
const mcontext = await browser.newContext({
  viewport: { width: 390, height: 760 },
  recordVideo: { dir: OUT, size: { width: 390, height: 760 } },
  reducedMotion: 'reduce',
});
const mpage = await mcontext.newPage();
await mpage.goto(BASE + '/#/read');
await sleep(4000);
await mpage.evaluate(() => window.scrollBy(0, 520));
await sleep(2600);
await mpage.evaluate(() => window.scrollBy(0, 620));
await sleep(2600);
await mcontext.close();

await browser.close();

const videos = fs.readdirSync(OUT).filter((f) => f.endsWith('.webm'));
console.log('recorded:', videos.map((v) => path.join(OUT, v)).join('\n'));
