// compose static trailer cards at exact content size 1600x900:
// 1. opening Earthset alone with small credit (no app chrome)
// 2. same frame with the question sentence (ffmpeg xfade makes the fade-on)
// 3. finale: the actual exported portrait large, with closing lines
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
if (!dir || !fs.existsSync(path.join(dir, 'actual-portrait.png'))) {
  console.error('usage: node compose-trailer-cards.mjs <trailer-take-dir>');
  process.exit(1);
}

const earthset = fs.readFileSync('public/earthset.webp').toString('base64');
const portrait = fs.readFileSync(path.join(dir, 'actual-portrait.png')).toString('base64');

const cssReset = '*{margin:0;box-sizing:border-box}body{width:1600px;height:900px;overflow:hidden;background:#0b1118;font-family:Georgia,\'Times New Roman\',serif;color:#f5efe4}';

const openingPlain = `<!doctype html><html><head><meta charset="utf-8"><style>${cssReset}
  img.bg{width:1600px;height:900px;object-fit:cover;object-position:center 62%;display:block}
  .credit{position:absolute;left:48px;bottom:36px;font-family:'Courier New',monospace;font-size:24px;letter-spacing:0.12em;color:#cfd8de;background:rgba(11,17,24,0.55);padding:6px 12px;border-radius:3px}
</style></head><body>
  <img class="bg" src="data:image/webp;base64,${earthset}" alt="">
  <div class="credit">Earthset &nbsp;/&nbsp; 6 April 2026 &nbsp;/&nbsp; NASA &middot; Artemis II crew</div>
</body></html>`;

const openingSentence = `<!doctype html><html><head><meta charset="utf-8"><style>${cssReset}
  img.bg{width:1600px;height:900px;object-fit:cover;object-position:center 62%;display:block}
  .credit{position:absolute;left:48px;bottom:36px;font-family:'Courier New',monospace;font-size:24px;letter-spacing:0.12em;color:#cfd8de;background:rgba(11,17,24,0.55);padding:6px 12px;border-radius:3px}
  .sentence{position:absolute;left:0;right:0;top:118px;text-align:center;font-size:58px;line-height:1.32;color:#f5efe4;text-shadow:0 2px 18px rgba(11,17,24,0.9),0 0 4px rgba(11,17,24,0.9);padding:0 180px}
</style></head><body>
  <img class="bg" src="data:image/webp;base64,${earthset}" alt="">
  <div class="sentence">A hundred years from now,<br>what would you want someone to know<br>about this year?</div>
  <div class="credit">Earthset &nbsp;/&nbsp; 6 April 2026 &nbsp;/&nbsp; NASA &middot; Artemis II crew</div>
</body></html>`;

const finaleLine = `<!doctype html><html><head><meta charset="utf-8"><style>${cssReset}
  .wrap{display:flex;align-items:center;height:900px;padding:0 90px;gap:80px}
  img.card{height:780px;border:1px solid rgba(234,199,145,0.4);box-shadow:0 12px 60px rgba(0,0,0,0.55)}
  .side{flex:1}
  .line{font-size:52px;line-height:1.35;font-style:italic;color:#f5efe4;margin-bottom:44px}
  .note{margin-top:40px;font-family:'Courier New',monospace;font-size:16px;color:#8fa0ac;letter-spacing:0.08em}
</style></head><body>
  <div class="wrap">
    <img class="card" src="data:image/png;base64,${portrait}" alt="Downloaded portrait letter">
    <div class="side">
      <div class="line">We get to decide what we carry into the future.</div>
      <div class="note">Example visitor line</div>
    </div>
  </div>
</body></html>`;

const finaleTitle = `<!doctype html><html><head><meta charset="utf-8"><style>${cssReset}
  .wrap{display:flex;align-items:center;height:900px;padding:0 90px;gap:80px}
  img.card{height:780px;border:1px solid rgba(234,199,145,0.4);box-shadow:0 12px 60px rgba(0,0,0,0.55)}
  .side{flex:1}
  .kicker{font-family:'Courier New',monospace;font-size:19px;letter-spacing:0.3em;color:#eac791;margin-bottom:30px}
  .brand{font-size:52px;line-height:1.18;color:#f5efe4}
</style></head><body>
  <div class="wrap">
    <img class="card" src="data:image/png;base64,${portrait}" alt="Downloaded portrait letter">
    <div class="side">
      <div class="kicker">HUMANITY, 2026</div>
      <div class="brand">What would you carry<br>into the next century?</div>
    </div>
  </div>
</body></html>`;

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
for (const [name, html] of [['card-opening-plain', openingPlain], ['card-opening-sentence', openingSentence], ['card-finale', finaleLine], ['card-finale-title', finaleTitle]]) {
  await page.setContent(html, { waitUntil: 'load' });
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(dir, `${name}.png`) });
  console.log(name, 'done');
}
await browser.close();
