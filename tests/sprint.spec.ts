import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const ARTIFACTS = path.resolve('artifacts');
fs.mkdirSync(ARTIFACTS, { recursive: true });

async function pressEnterOn(page: Page, locator: ReturnType<Page['locator']>) {
  await locator.focus();
  await page.keyboard.press('Enter');
}

async function revealDraft(page: Page, personalLine: string) {
  await page.goto('/#/capsule');
  await pressEnterOn(page, page.getByRole('button', { name: 'Use suggested trio' }));
  if (personalLine) await page.locator('#personal-line').fill(personalLine);
  await pressEnterOn(page, page.getByRole('button', { name: 'Reveal my letter' }));
  await expect(page.getByTestId('letter-body')).toBeVisible();
  await expect(page.locator('.portrait-frame img')).toBeVisible({ timeout: 10000 });
}

test('share card: file payload only, no URL, AbortError leaves downloads functional', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL, acceptDownloads: true });
  await context.addInitScript(() => {
    (window as unknown as { __shareCalls: unknown[] }).__shareCalls = [];
    Object.defineProperty(navigator, 'share', {
      value: (opts: { files?: File[]; title?: string }) => {
        (window as unknown as { __shareCalls: unknown[] }).__shareCalls.push({
          files: (opts.files ?? []).map((f) => ({ name: f.name, type: f.type, size: f.size })),
          hasUrl: Object.hasOwn(opts, 'url'),
          hasText: Object.hasOwn(opts, 'text'),
          title: opts.title ?? null,
        });
        return Promise.reject(new DOMException('The user cancelled the share.', 'AbortError'));
      },
    });
    Object.defineProperty(navigator, 'canShare', { value: () => true });
  });
  const page = await context.newPage();
  await revealDraft(page, 'I hope you still make time to listen.');

  const shareBtn = page.getByRole('button', { name: 'Share card…' });
  await expect(shareBtn).toBeVisible();
  await shareBtn.click();
  await page.waitForFunction(() => (window as unknown as { __shareCalls: unknown[] }).__shareCalls.length === 1);
  const calls = await page.evaluate(() => (window as unknown as { __shareCalls: { files: { name: string; type: string; size: number }[]; hasUrl: boolean; hasText: boolean }[] }).__shareCalls);
  expect(calls).toHaveLength(1);
  expect(calls[0].files).toHaveLength(1);
  expect(calls[0].files[0].name).toBe('humanity-2026-letter.png');
  expect(calls[0].files[0].type).toBe('image/png');
  expect(calls[0].files[0].size).toBeGreaterThan(10000);
  expect(calls[0].hasUrl).toBe(false);
  expect(calls[0].hasText).toBe(false);
  // AbortError is a cancellation, not a failure: no error status, downloads still work
  const status = await page.locator('.capsule-status').textContent();
  expect(status ?? '').not.toContain('not completed');
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PNG' }).click();
  const pngPath = path.join(ARTIFACTS, 'sprint-share-after-abort.png');
  await (await dl).saveAs(pngPath);
  expect(fs.statSync(pngPath).size).toBeGreaterThan(10000);
  await context.close();
});

test('share card hidden when canShare rejects files', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL });
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { value: () => false });
  });
  const page = await context.newPage();
  await revealDraft(page, '');
  await expect(page.getByRole('button', { name: 'Share card…' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Download PNG' })).toBeVisible();
  await context.close();
});

test('unicode personal line: decomposed accents, emoji and punctuation survive export', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL, acceptDownloads: true });
  const page = await context.newPage();
  // decomposed e-acute (e + combining accent), family emoji ZWJ sequence, guillemets, dashes
  const line = 'Cafe\u0301 na\u00efve — « listening » takes time 👨\u200d👩\u200d👧 … yes';
  await revealDraft(page, line);
  const letterTextContent = (await page.getByTestId('letter-body').innerText()).replace(/\r/g, '');
  expect(letterTextContent).toContain('Cafe\u0301');
  expect(letterTextContent).toContain('👨\u200d👩\u200d👧');
  expect(letterTextContent).toContain('« listening »');
  // the share link never carries the line, even percent-encoded
  const shareValue = await page.getByTestId('share-link').inputValue();
  expect(decodeURIComponent(shareValue)).not.toContain('listening');
  // text download carries the normalized line
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download text' }).click();
  const txtPath = path.join(ARTIFACTS, 'sprint-unicode-letter.txt');
  await (await dl).saveAs(txtPath);
  const txt = fs.readFileSync(txtPath, 'utf8');
  expect(txt).toContain('Cafe\u0301 na\u00efve — « listening » takes time 👨\u200d👩\u200d👧 … yes');
  // control characters become spaces rather than vanishing or breaking the cap
  await page.goto('/#/capsule');
  await page.locator('#personal-line').fill('ab\u2028cd\u200e\u0007ef');
  const v = await page.locator('#personal-line').inputValue();
  expect(v).not.toContain('\u2028');
  expect(v).not.toContain('\u200e');
  expect(v).not.toContain('\u0007');
  await context.close();
});

test('portrait renders within bounded time when font loading never settles', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL, acceptDownloads: true });
  await context.addInitScript(() => {
    try {
      Object.defineProperty(document, 'fonts', { value: { ready: new Promise(() => {}) } });
    } catch {
      /* jsdom-like environments */
    }
  });
  const page = await context.newPage();
  const t0 = Date.now();
  await revealDraft(page, 'W'.repeat(179) + '!');
  const elapsed = Date.now() - t0;
  // the 250ms font race bounds the wait; generous ceiling covers render itself
  expect(elapsed).toBeLessThan(15000);
  // max-180 line still exports fully: download matches preview byte-for-byte
  const preview = page.locator('.portrait-frame img');
  const previewB64 = await preview.evaluate(async (img) => {
    const res = await fetch((img as HTMLImageElement).src);
    const buf = new Uint8Array(await res.arrayBuffer());
    let bin = '';
    for (const b of buf) bin += String.fromCharCode(b);
    return btoa(bin);
  });
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PNG' }).click();
  const pngPath = path.join(ARTIFACTS, 'sprint-font-pending-max180.png');
  await (await dl).saveAs(pngPath);
  expect(fs.readFileSync(pngPath).equals(Buffer.from(previewB64, 'base64'))).toBe(true);
  await context.close();
});

test('import picker cancel restores focus to the Choose my three button', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL });
  const page = await context.newPage();
  const three = {
    version: 1,
    events: [
      { date: '2026-02-01', title: 'A quiet morning', description: 'Coffee and sun.' },
      { date: '2026-06-15', title: 'The middle day', description: 'Halfway through.' },
      { date: '2026-10-20', title: 'The late walk', description: 'Leaves falling.' },
    ],
  };
  await page.goto('/#/bring');
  await page.locator('#bring-file').setInputFiles({
    name: 'three.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(three)),
  });
  await page.getByRole('button', { name: 'Import my year' }).click();
  await expect(page.locator('h1')).toHaveText('Opening moment');
  const trigger = page.getByRole('button', { name: 'Choose my three' }).first();
  await pressEnterOn(page, trigger);
  await expect(page.locator('h1')).toHaveText('Choose my three');
  await pressEnterOn(page, page.getByRole('button', { name: 'Cancel' }));
  await expect(page.locator('h1')).toHaveText('Opening moment');
  await expect(page.getByRole('button', { name: 'Choose my three' }).first()).toBeFocused();
  await context.close();
});
