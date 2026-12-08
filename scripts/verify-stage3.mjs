// Stage 3 verification: real playback of demo.mp4 in Edge, first-screen
// network accounting, cheap audio-toggle and 200% zoom proxy checks.
import { chromium } from '@playwright/test';

const BASE = process.env.HUMANITY_BASE_URL ?? 'http://127.0.0.1:4173';
const browser = await chromium.launch({ channel: 'msedge' });
const out = {};

// 1. First-screen network accounting on the production opening page
{
  const context = await browser.newContext();
  const page = await context.newPage();
  const requests = [];
  page.on('request', (r) => requests.push({ url: r.url(), type: r.resourceType() }));
  const responses = [];
  page.on('response', async (r) => {
    try {
      const body = await r.body().catch(() => null);
      responses.push({ url: r.url(), status: r.status(), bytes: body ? body.length : -1 });
    } catch { /* ignore */ }
  });
  await page.goto(BASE + '/');
  await page.waitForTimeout(2500);
  out.firstScreenRequests = responses.map((r) => ({
    file: r.url.replace(BASE, '').split('?')[0] || '/',
    status: r.status,
    bytes: r.bytes,
  }));
  out.firstScreenTotalBytes = responses.reduce((a, r) => a + Math.max(0, r.bytes), 0);
  out.videoRequestedOnFirstScreen = requests.some((r) => r.url.includes('demo.mp4'));
  out.crossOriginRequests = requests.filter((r) => !r.url.startsWith(BASE) && !r.url.startsWith('data:')).map((r) => r.url);
  await context.close();
}

// 2. Real playback: load the video in Edge, play and seek, confirm frames advance
{
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(BASE + '/demo.html');
  await page.waitForSelector('video');
  const v = await page.evaluate(async () => {
    const video = document.querySelector('video');
    const result = { readyState0: video.readyState, duration: video.duration, videoWidth: video.videoWidth, videoHeight: video.videoHeight, poster: video.getAttribute('poster') };
    await video.play();
    await new Promise((r) => setTimeout(r, 1800));
    result.timeAfterPlay = video.currentTime;
    result.pausedAfterPlay = video.paused;
    video.currentTime = 70;
    await new Promise((r) => setTimeout(r, 900));
    result.timeAfterSeek = video.currentTime;
    video.pause();
    return result;
  });
  out.videoPlayback = v;
  // nonempty frame check: draw current frame to canvas and measure variance
  out.frameNonEmpty = await page.evaluate(() => {
    const video = document.querySelector('video');
    const c = document.createElement('canvas');
    c.width = 160; c.height = 90;
    const ctx = c.getContext('2d');
    ctx.drawImage(video, 0, 0, 160, 90);
    const data = ctx.getImageData(0, 0, 160, 90).data;
    let sum = 0, sq = 0, n = data.length / 4;
    for (let i = 0; i < data.length; i += 4) {
      const lum = (data[i] + data[i + 1] + data[i + 2]) / 3;
      sum += lum; sq += lum * lum;
    }
    const mean = sum / n;
    const variance = sq / n - mean * mean;
    return { mean: +mean.toFixed(1), variance: +variance.toFixed(1) };
  });
  await page.screenshot({ path: 'artifacts/demo-html-page.png' });
  await context.close();
}

// 3. Cheap check: sound toggle UI flips state text
{
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(BASE + '/');
  const before = await page.locator('.sound-toggle').textContent();
  await page.locator('.sound-toggle').click();
  const after = await page.locator('.sound-toggle').textContent();
  const pressed = await page.locator('.sound-toggle').getAttribute('aria-pressed');
  await page.locator('.sound-toggle').click();
  const restored = await page.locator('.sound-toggle').textContent();
  out.soundToggle = { before: before?.trim(), after: after?.trim(), pressedAfterOn: pressed, restored: restored?.trim() };
  await context.close();
}

// 4. Cheap 200% zoom proxy: 720 CSS px viewport approximating a 1440 display at 200%
{
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.setViewportSize({ width: 720, height: 900 });
  await page.goto(BASE + '/');
  await page.waitForTimeout(400);
  const overflowHome = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await page.goto(BASE + '/#/year');
  await page.waitForTimeout(400);
  const overflowYear = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  out.zoomProxy720 = { overflowHomePx: overflowHome, overflowYearPx: overflowYear };
  await context.close();
}

await browser.close();
console.log(JSON.stringify(out, null, 2));
