// Records the final production preview (http://127.0.0.1:4173) through the
// release storyboard into artifacts/final-demo as a WebM take, using installed Edge.
// The raw take is converted/captioned into public/demo.mp4 with ffmpeg;
// caption timings derive from artifacts/final-demo/marks.json.
// Usage: build first, preview must serve the latest dist; `node scripts/record-final-demo.mjs`.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.HUMANITY_BASE_URL ?? 'http://127.0.0.1:4173';
const artifacts = path.resolve('artifacts');
fs.mkdirSync(artifacts, { recursive: true });
const OUT = fs.mkdtempSync(path.join(artifacts, 'final-demo-'));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ channel: 'msedge' });
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  recordVideo: { dir: OUT, size: { width: 1280, height: 720 } },
  acceptDownloads: true,
  reducedMotion: 'reduce',
});
const page = await context.newPage();
const t0 = Date.now();
const marks = [];
const mark = (label) => {
  marks.push({ label, at: ((Date.now() - t0) / 1000).toFixed(1) });
  console.log('mark', label, marks[marks.length - 1].at);
};

// opening: hero, 2026 cutoff note, discreet import link visible (6s)
await page.goto(BASE + '/');
mark('opening');
await sleep(3000);
await page.locator('.bring-link').scrollIntoViewIfNeeded().catch(() => {});
await sleep(3000);

// Home chapter: sense of scale (6s)
await page.getByRole('link', { name: 'Begin the journey' }).click();
mark('home');
await sleep(3000);
await page.getByRole('button', { name: 'Next →' }).click();
await sleep(3000);

// One conversation: speech BCI spotlight + real evidence dialog (9s)
await page.goto(BASE + '/#/journey/conversation');
mark('bci');
await sleep(3500);
await page.locator('.lead-moment .evidence-open, .journey .evidence-open').first().click();
mark('evidence');
await sleep(3500);
await page.keyboard.press('Escape');
await sleep(2200);

// atlas browse, then capsule suggested trio + share opportunity + compose (11s)
await page.goto(BASE + '/#/year');
mark('atlas');
await sleep(2500);
await page.goto(BASE + '/#/capsule');
await page.getByRole('button', { name: 'Use suggested trio' }).click();
await sleep(2200);
await page.getByRole('radio', { name: 'share opportunity' }).check();
await sleep(1500);
await page.getByRole('button', { name: 'Compose letter' }).click();
mark('composed');
await sleep(2500);
await page.getByText('What we witnessed', { exact: true }).scrollIntoViewIfNeeded().catch(() => {});
await sleep(2300);

// follow the actual generated v2 share link (5s)
const shareUrl = await page.getByTestId('share-link').inputValue();
mark('share-follow');
await page.goto(shareUrl);
await sleep(2500);
await page.getByText('What we witnessed', { exact: true }).scrollIntoViewIfNeeded().catch(() => {});
await sleep(2500);

// bring your own year via masthead nav; download the real template (7s)
await page.getByRole('navigation', { name: 'Edition' }).getByRole('link', { name: 'Bring your own year' }).click();
mark('bring');
await sleep(2200);
const tplDlPromise = page.waitForEvent('download');
await page.getByRole('link', { name: 'Download JSON template' }).click();
const tplDl = await tplDlPromise;
await tplDl.saveAs(path.join(OUT, 'my-year-template.json'));
await sleep(2500);
await page.locator('.format-details').scrollIntoViewIfNeeded().catch(() => {});
await sleep(2300);

// choose the actual downloaded template file and import (then 3 screens x 4s)
await page.locator('input[type=file]').setInputFiles(path.join(OUT, 'my-year-template.json'));
await sleep(1200);
await page.getByRole('button', { name: 'Import my year' }).click();
mark('imported');
await sleep(4000);
await page.getByRole('button', { name: 'Next moment' }).click();
mark('middle');
await sleep(4000);
await page.getByRole('button', { name: 'Next moment' }).click();
mark('closing-moment');
await sleep(4000);

// reveal card: preview + download buttons visible (6s)
await page.getByRole('button', { name: 'Reveal my card' }).click();
mark('card');
await sleep(3000);
await page.locator('.year-preview').scrollIntoViewIfNeeded().catch(() => {});
await sleep(3000);

// real PNG download, then show the actual bytes as a data URL on a neutral page (6s)
const pngDlPromise = page.waitForEvent('download');
await page.getByRole('button', { name: 'Download PNG' }).click();
const pngDl = await pngDlPromise;
const pngPath = path.join(OUT, 'my-year.png');
await pngDl.saveAs(pngPath);
mark('png-saved');
await sleep(1200);
const dataUrl = 'data:image/png;base64,' + fs.readFileSync(pngPath).toString('base64');
await page.setContent(`<!doctype html><html><head><style>
  body{margin:0;background:#0b1118;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;font-family:Georgia,serif}
  img{max-width:1100px;width:92%;border:1px solid #eac791}
  p{color:#b5c2ce;font-size:18px;max-width:1000px;text-align:center;margin-top:18px}
</style></head><body>
<img src="${dataUrl}" alt="Downloaded year card PNG"/>
<p>The actual downloaded PNG from the illustrative template. Imported events are not independently verified.</p>
</body></html>`);
mark('png-display');
await sleep(6000);

// return to the landing page (4s)
await page.goto(BASE + '/');
mark('landing-return');
await sleep(4000);

mark('end');
fs.writeFileSync(path.join(OUT, 'marks.json'), JSON.stringify(marks, null, 2));

// persist the take deterministically
const video = page.video();
await context.close();
await video.saveAs(path.join(OUT, 'take.webm'));
await browser.close();
console.log('video saved to', path.join(OUT, 'take.webm'));
console.log('total seconds', marks[marks.length - 1].at);
