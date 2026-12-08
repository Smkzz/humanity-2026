// Regenerates public/social-preview.png (1200x630) using the real Earthset
// asset and editor typography. Self-contained: writes a temporary template
// into public/, screenshots it through the dev server, then removes it.
// Usage: dev server on :5173 must be running; `node scripts/shot-social.mjs`.
import { chromium } from '@playwright/test';
import fs from 'node:fs';

const TEMPLATE = `<!doctype html>
<html>
<head><meta charset="utf-8"><style>
  * { margin: 0; box-sizing: border-box; }
  body { width: 1200px; height: 630px; overflow: hidden; font-family: Georgia, 'Times New Roman', serif; }
  .frame { position: relative; width: 1200px; height: 630px; background: #0b1118; }
  img.bg { position: absolute; inset: 0; width: 1200px; height: 630px; object-fit: cover; object-position: center 38%; }
  .shade { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(11,17,24,0.95) 0%, rgba(11,17,24,0.72) 45%, rgba(11,17,24,0.25) 80%); }
  .text { position: absolute; left: 64px; bottom: 64px; color: #f5efe4; }
  .eyebrow { font-family: 'Courier New', monospace; font-size: 20px; letter-spacing: 6px; color: #eac791; margin-bottom: 14px; }
  h1 { font-size: 72px; line-height: 1.02; font-weight: 700; }
  .sub { font-style: italic; font-size: 38px; color: #eac791; margin-top: 10px; }
  .scope { font-family: 'Trebuchet MS', 'Segoe UI', sans-serif; font-size: 21px; color: #b5c2ce; margin-top: 14px; }
  .credit { position: absolute; right: 30px; bottom: 27px; font-family: 'Courier New', monospace; font-size: 13px; color: #b5c2ce; }
  .bezel { position: absolute; inset: 18px; border: 2px solid rgba(234,199,145,0.85); pointer-events: none; }
</style></head>
<body>
  <div class="frame">
    <img class="bg" src="earthset.webp" alt="">
    <div class="shade"></div>
    <div class="bezel"></div>
    <div class="text">
      <div class="eyebrow">HUMANITY, 2026 / LETTER TO 2126</div>
      <h1>What would you carry<br>into the next century?</h1>
      <div class="sub">Three moments. One line.</div>
      <div class="scope">1 January\u20136 December 2026</div>
    </div>
    <div class="credit">Earthset, 6 April 2026 \u00b7 NASA / Artemis II crew</div>
  </div>
</body>
</html>
`;

fs.writeFileSync('public/__social-template.html', TEMPLATE);
try {
  const browser = await chromium.launch({ channel: 'msedge' });
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto('http://localhost:5173/__social-template.html');
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'public/social-preview.png', clip: { x: 0, y: 0, width: 1200, height: 630 } });
  await browser.close();
  console.log('social shot done');
} finally {
  fs.rmSync('public/__social-template.html', { force: true });
}
