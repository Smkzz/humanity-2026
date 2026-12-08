import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import { approved } from '../src/content';
import { scenes } from '../src/edition';

const FIXTURE_HASH = '#/capsule?v=1&edition=2026-12-06-v1&m=artemis-ii,speech-bci,sei-whale&h=share-opportunity';
const ARTIFACTS = path.resolve('artifacts');

fs.mkdirSync(ARTIFACTS, { recursive: true });

function baseOrigin(baseURL: string): string {
  return new URL(baseURL).origin;
}

// A context where optional browser storage throws — the app must keep working.
async function brokenStorageContext(browser: Browser, baseURL: string): Promise<BrowserContext> {
  const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL });
  await context.addInitScript(() => {
    try {
      Object.defineProperty(Storage.prototype, 'getItem', { value() { throw new Error('blocked'); } });
      Object.defineProperty(Storage.prototype, 'setItem', { value() { throw new Error('blocked'); } });
      Object.defineProperty(Storage.prototype, 'removeItem', { value() { throw new Error('blocked'); } });
    } catch {
      /* best effort */
    }
  });
  const origin = baseOrigin(baseURL);
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin || url.protocol === 'data:' || url.protocol === 'blob:') return route.continue();
    return route.abort();
  });
  return context;
}

async function pressEnterOn(page: Page, locator: ReturnType<Page['locator']>) {
  await locator.focus();
  await page.keyboard.press('Enter');
}

test('opening renders and skip link focuses main with visible focus', async ({ browser, baseURL }) => {
  const context = await brokenStorageContext(browser, baseURL!);
  const page = await context.newPage();
  await page.goto('/');
  await expect(page).toHaveTitle(/HUMANITY, 2026/);
  await expect(page.locator('h1.hero-title')).toContainText('What would you carry into the next century?');
  // hero image loads (same-origin asset)
  const heroOk = await page.locator('.hero-img').evaluate((el) => {
    const img = el as HTMLImageElement;
    return img.tagName === 'IMG' ? img.complete && img.naturalWidth > 0 : false;
  });
  expect(heroOk).toBe(true);
  // Tab sequence: first stop is the skip link
  await page.keyboard.press('Tab');
  const active = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    return { cls: el?.className ?? '', focusVisible: el?.matches(':focus-visible') ?? false };
  });
  expect(active.cls).toContain('skip-link');
  expect(active.focusVisible).toBe(true);
  await page.keyboard.press('Enter');
  const focusedMain = await page.evaluate(() => document.activeElement?.id);
  expect(focusedMain).toBe('main');
  await context.close();
});

test('all six chapters are reachable by keyboard and steps change the figure', async ({ browser, baseURL }) => {
  const context = await brokenStorageContext(browser, baseURL!);
  const page = await context.newPage();
  await page.goto('/');
  await pressEnterOn(page, page.getByRole('link', { name: 'Begin your letter to 2126' }));
  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    await expect(page.locator('.journey h1')).toHaveText(scene.title);
    // calendar rail: 12 months, one active
    expect(await page.locator('.calendar-rail li').count()).toBe(12);
    expect(await page.locator('.calendar-rail li.active').count()).toBe(1);
    // step controls move forward and the step label changes
    if (scene.steps.length > 1) {
      const firstLabel = await page.locator('.scale-inspect h2').textContent();
      await pressEnterOn(page, page.getByRole('button', { name: 'Next detail →' }));
      const secondLabel = await page.locator('.scale-inspect h2').textContent();
      expect(secondLabel).not.toBe(firstLabel);
      expect(secondLabel).toBe(scene.steps[1].label);
    }
    if (i < scenes.length - 1) {
      await pressEnterOn(page, page.getByRole('link', { name: new RegExp(`^Next: `) }));
    }
  }
  // final chapter links to closing
  await pressEnterOn(page, page.getByRole('link', { name: 'Closing →' }));
  await expect(page.locator('.closing h1')).toBeVisible();
  await context.close();
});

test('chapter letter-ready: home lead precedes details, link only with full trio, ordered draft', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL });
  const page = await context.newPage();
  await page.goto('/#/journey/home');
  const lead = page.locator('.lead-moment');
  const inspect = page.locator('.scale-inspect');
  await expect(lead).toBeVisible();
  await expect(inspect).toBeVisible();
  const precedes = await lead.evaluate(
    (element, details) => Boolean(element.compareDocumentPosition(details!) & Node.DOCUMENT_POSITION_FOLLOWING),
    await inspect.elementHandle(),
  );
  expect(precedes).toBe(true);

  const titles: string[] = [];
  titles.push((await page.locator('.lead-moment h3').textContent())!.trim());
  await page.locator('.lead-moment .carry').click();
  expect(await page.getByRole('link', { name: 'Write my letter' }).count()).toBe(0);

  await page.goto('/#/journey/conversation');
  titles.push((await page.locator('.lead-moment h3').textContent())!.trim());
  await page.locator('.lead-moment .carry').click();
  expect(await page.getByRole('link', { name: 'Write my letter' }).count()).toBe(0);

  await page.goto('/#/journey/inherited-question');
  titles.push((await page.locator('.lead-moment h3').textContent())!.trim());
  await page.locator('.lead-moment .carry').click();
  const ready = page.getByRole('link', { name: 'Write my letter' });
  await expect(ready).toBeVisible();
  await expect(page.locator('.chapter-nav')).toBeVisible();
  await ready.click();
  await expect(page.locator('h1')).toHaveText('You chose these three moments.');
  const picks = (await page.locator('.capsule-item h3').allTextContents()).map((t) => t.trim());
  expect(picks).toEqual(titles);
  await context.close();
});

test('evidence opens, escape closes and focus returns to the opener', async ({ browser, baseURL }) => {
  const context = await brokenStorageContext(browser, baseURL!);
  const page = await context.newPage();
  await page.goto('/#/year');
  const opener = page.locator('.atlas-grid .evidence-open').first();
  await pressEnterOn(page, opener);
  const dialog = page.locator('dialog[open]');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('h2')).toContainText('Evidence —');
  expect(page.url()).toContain('e=');
  // limitations are not printed twice
  const limitationsCount = await dialog.locator('h3', { hasText: 'Limitations' }).count();
  const qualifierLists = await dialog.locator('.qualifiers').count();
  expect(limitationsCount + qualifierLists).toBeGreaterThanOrEqual(1);
  if (limitationsCount > 0 && qualifierLists > 0) {
    const qualText = (await dialog.locator('.qualifiers').allTextContent()).join('');
    const limText = (await dialog.locator('h3', { hasText: 'Limitations' }).locator('..').locator('li').allTextContent()).join('');
    for (const item of limText.split(/(?=[A-Z])/)) {
      if (item.trim()) expect(qualText.includes(item.trim())).toBe(false);
    }
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await page.waitForFunction(() => !window.location.hash.includes('e='));
  const focusBack = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    return el?.className ?? '';
  });
  expect(focusBack).toContain('evidence-open');
  expect(page.url()).not.toContain('e=');
  await context.close();
});

test('atlas evidence history survives back, forward and escape', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL });
  const page = await context.newPage();
  // build prior history so a mistaken extra back() would visibly leave the atlas
  await page.goto('/#/journey/what-reaches-people');
  await expect(page.locator('main h1')).toHaveText('What reaches people');
  await page.goto('/#/year');
  await expect(page.locator('main h1')).toHaveText('The year in 24 moments');
  for (let round = 0; round < 3; round++) {
    await pressEnterOn(page, page.locator('.atlas-grid .evidence-open').first());
    const dialog = page.locator('dialog[open]');
    await expect(dialog).toBeVisible();
    await page.goBack();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await page.goForward();
    await expect(page.locator('dialog[open]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(page.locator('main h1')).toHaveText('The year in 24 moments');
    expect(new URL(page.url()).hash).toBe('#/year');
    await expect(page.locator('.atlas-grid .moment-card')).toHaveCount(24);
  }
  await context.close();
});

test('atlas filters by month, theme and evidence type', async ({ browser, baseURL }) => {
  const context = await brokenStorageContext(browser, baseURL!);
  const page = await context.newPage();
  await page.goto('/#/year');
  const total = await page.locator('.atlas-grid .moment-card').count();
  expect(total).toBe(approved.length);
  await expect(page.locator('.year h1')).toHaveText(`The year in ${approved.length} moments`);

  const aprilCount = approved.filter((m) => m.displayDate.slice(5, 7) === '04').length;
  await page.locator('.filters select').nth(0).selectOption('4');
  expect(await page.locator('.atlas-grid .moment-card').count()).toBe(aprilCount);
  await page.locator('.filters select').nth(0).selectOption('all');

  const spaceCount = approved.filter((m) => m.theme === 'Space').length;
  await page.locator('.filters select').nth(1).selectOption('Space');
  expect(await page.locator('.atlas-grid .moment-card').count()).toBe(spaceCount);
  await page.locator('.filters select').nth(1).selectOption('all');

  await page.locator('.filters select').nth(2).selectOption('Peer-reviewed study');
  const peerCount = await page.locator('.atlas-grid .moment-card').count();
  expect(peerCount).toBeGreaterThan(0);
  expect(peerCount).toBeLessThan(approved.length);
  await context.close();
});

test('carrying a fourth moment opens an explicit swap, cancel keeps the trio', async ({ browser, baseURL }) => {
  const context = await brokenStorageContext(browser, baseURL!);
  const page = await context.newPage();
  await page.goto('/#/year');
  const carries = page.locator('.atlas-grid .moment-card .carry');
  for (let i = 0; i < 3; i++) {
    await pressEnterOn(page, carries.nth(i));
  }
  await expect(page.locator('.capsule-count')).toHaveText('3/3');
  // fourth press opens the swap dialog, does not change the selection
  const fourth = page.locator('.atlas-grid .moment-card .carry').nth(3);
  await expect(fourth).toHaveText('Swap into my letter');
  await pressEnterOn(page, fourth);
  const dialog = page.locator('dialog[open]');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('h2')).toHaveText('Swap into my letter');
  await expect(page.locator('.capsule-count')).toHaveText('3/3');
  // cancel leaves everything unchanged and focus returns to the invoking button
  await pressEnterOn(page, dialog.getByRole('button', { name: 'Cancel' }));
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.locator('.capsule-count')).toHaveText('3/3');
  await expect(fourth).toBeFocused();
  // escape cancels unchanged too
  await pressEnterOn(page, fourth);
  await expect(page.locator('dialog[open]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.locator('.capsule-count')).toHaveText('3/3');
  await expect(fourth).toBeFocused();
  // again, and this time confirm a swap: order preserved, explicit announcement
  await pressEnterOn(page, fourth);
  const replaceBtn = page.locator('dialog[open] .swap-choice').first();
  const replaceLabel = (await replaceBtn.textContent()) ?? '';
  await pressEnterOn(page, replaceBtn);
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.locator('.capsule-count')).toHaveText('3/3');
  await expect(page.locator('.sr-live')).toContainText('Swapped');
  expect(replaceLabel).toContain('Replace');
  // the swapped-in card now reads as carried
  const fourthCard = page.locator('.atlas-grid .moment-card').nth(3);
  await expect(fourthCard.locator('.carry')).toContainText('Carried');
  // order preserved: the incoming moment takes the exact slot of the outgoing one
  const incomingTitle = (await fourthCard.locator('h3').first().textContent())?.trim() ?? '';
  const firstTitle = (await page.locator('.atlas-grid .moment-card h3').nth(0).textContent())?.trim() ?? '';
  expect(incomingTitle).not.toBe(firstTitle);
  await page.goto('/#/capsule');
  await expect(page.locator('.capsule h1')).toHaveText('You chose these three moments.');
  const titles = await page.locator('.draft-slots .capsule-item h3').allTextContents();
  expect(titles[0]).toBe(incomingTitle);
  expect(titles).toHaveLength(3);
  await context.close();
});



test('capsule draft: suggested trio, personal line, reveal, portrait downloads and share link', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL, acceptDownloads: true });
  const origin = baseOrigin(baseURL!);
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin || url.protocol === 'data:' || url.protocol === 'blob:') return route.continue();
    return route.abort();
  });
  const page = await context.newPage();
  await page.goto('/#/capsule');
  // empty draft offers the suggested trio with visible titles
  await expect(page.getByText('A journey around the Moon').first()).toBeVisible();
  await pressEnterOn(page, page.getByRole('button', { name: 'Use suggested trio' }));
  await expect(page.locator('.capsule-count')).toHaveText('3/3');
  await expect(page.locator('.capsule h1')).toHaveText('You chose these three moments.');

  // private unicode line: typed into the textarea, counted, never in the link
  const personalText = 'I hope you still make time to listen to the people who take longer to be heard. — An example line';
  await page.locator('#personal-line').fill(personalText);
  const count = await page.locator('.personal-line-meta').textContent();
  expect(count).toContain(`${Array.from(personalText).length} / 180`);

  // hard cap: 179 W plus bang is exactly 180 and fully retained
  await page.locator('#personal-line').fill('W'.repeat(250));
  const capped = await page.locator('#personal-line').inputValue();
  expect(Array.from(capped).length).toBe(180);
  // restore the real sentence for the export assertions
  await page.locator('#personal-line').fill(personalText);

  // preset hopes live behind a collapsed disclosure; open, then pick
  await page.locator('.preset-hope summary').click();
  await page.getByRole('radio', { name: 'share opportunity' }).check();
  await pressEnterOn(page, page.getByRole('button', { name: 'Reveal my letter' }));
  const letter = page.getByTestId('letter-body');
  await expect(letter).toBeVisible();
  await expect(page.locator('#letter-heading')).toBeFocused();
  const letterTextContent = (await letter.innerText()).replace(/\r/g, '');
  expect(letterTextContent).toContain('Dear reader in 2126,');
  expect(letterTextContent).toContain('What we witnessed');
  expect(letterTextContent).toContain('A line from me');
  expect(letterTextContent).toContain(personalText.trim().replace(/\s+/g, ' '));
  expect(letterTextContent).toContain('What I hope follows');
  expect(letterTextContent).toContain('I hope more people get a real chance to shape the future.');
  expect(letterTextContent).toContain('How far can we reach, how freely can we speak, and what can we keep alive?');
  expect(letterTextContent).toContain('From 2026');
  // compact ordered entries: moon first, then bci, then whale
  const moonIdx = letterTextContent.indexOf('Artemis II');
  const bciIdx = letterTextContent.indexOf('Casey Harrell');
  expect(moonIdx).toBeGreaterThan(-1);
  expect(bciIdx).toBeGreaterThan(moonIdx);
  expect(letterTextContent.indexOf('Sei whale')).toBeGreaterThan(-1);

  // share link: v3 hash, moments + preset hope only — never the private line
  const shareValue = await page.getByTestId('share-link').inputValue();
  expect(shareValue).toContain('#/capsule?v=1&edition=2026-12-06-v3&m=artemis-ii,speech-bci,sei-whale&h=share-opportunity');
  expect(shareValue.startsWith(origin)).toBe(true);
  expect(decodeURIComponent(shareValue)).not.toContain('longer to be heard');
  // nothing personal in storage either
  const stored = await page.evaluate(() => {
    const out: string[] = [];
    try { for (let i = 0; i < localStorage.length; i++) out.push(localStorage.getItem(localStorage.key(i)!) ?? ''); } catch { /* blocked ok */ }
    return out.join(' ');
  });
  expect(stored).not.toContain('longer to be heard');

  // download text: contains the private line and v3 edition marker
  const textDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download text' }).click();
  const textDownload = await textDownloadPromise;
  expect(textDownload.suggestedFilename()).toBe('humanity-2026-letter.txt');
  const textPath = path.join(ARTIFACTS, 'draft-letter.txt');
  await textDownload.saveAs(textPath);
  const saved = fs.readFileSync(textPath, 'utf8');
  expect(saved).toContain('Edition: 2026-12-06-v3 · coverage through 6 December 2026');
  expect(saved).toContain('longer to be heard');
  expect(saved).toContain('Sources\n');
  expect(saved).not.toContain(origin);

  // portrait preview appears and matches the downloaded blob byte-for-byte
  const preview = page.locator('.portrait-frame img');
  await expect(preview).toBeVisible();
  const previewB64 = await preview.evaluate(async (img) => {
    const res = await fetch((img as HTMLImageElement).src);
    const buf = new Uint8Array(await res.arrayBuffer());
    let bin = '';
    for (const b of buf) bin += String.fromCharCode(b);
    return btoa(bin);
  });
  const pngDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PNG' }).click();
  const pngDownload = await pngDownloadPromise;
  const pngPath = path.join(ARTIFACTS, 'capsule-card.png');
  await pngDownload.saveAs(pngPath);
  const buf = fs.readFileSync(pngPath);
  expect(buf.subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  expect(buf.readUInt32BE(16)).toBe(1080);
  expect(buf.readUInt32BE(20)).toBe(1350);
  expect(buf.equals(Buffer.from(previewB64, 'base64'))).toBe(true);
  await context.close();
});

test('fixture share link renders identical letter in fresh contexts and text artifact matches', async ({ browser, baseURL }) => {
  const letters: string[] = [];
  for (let run = 0; run < 2; run++) {
    const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL, acceptDownloads: true });
    const page = await context.newPage();
    await page.goto(`/${FIXTURE_HASH}`);
    await expect(page.locator('.capsule h1')).toHaveText('Three moments carried forward');
    const letter = await page.getByTestId('letter-body').innerText();
    letters.push(letter.replace(/\r/g, ''));
    if (run === 0) {
      const dlPromise = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Download text' }).click();
      const dl = await dlPromise;
      await dl.saveAs(path.join(ARTIFACTS, 'final-pass-v1-letter.txt'));
    }
    await context.close();
  }
  expect(letters[0]).toBe(letters[1]);
  // v1 letters keep the legacy hope sentence verbatim
  expect(letters[0]).toContain('May we find more ways to share opportunity.');
  const fixture = fs.readFileSync(path.join(ARTIFACTS, 'final-pass-v1-letter.txt'), 'utf8');
  expect(Buffer.byteLength(fixture, 'utf8')).toBe(1939);
  expect(crypto.createHash('sha256').update(fixture, 'utf8').digest('hex')).toBe(
    'dd0d1b4d9e0c6aff790aa2315145fbd25d31f839e83fd75a081285250990b1b0',
  );
  expect(fixture).toContain('Dear reader in 2126,');
  expect(fixture).toContain('Sources\n');
  // letter body text reproduces the start of the downloadable fixture exactly
  expect(fixture.replace(/\r/g, '').startsWith(letters[0].split('\n').slice(0, 3).join('\n').slice(0, 40))).toBe(true);
});

test('v2 legacy golden exports reproduce their frozen bytes', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL, acceptDownloads: true });
  const page = await context.newPage();
  // same ids and hope as the v1 fixture, composed under v2
  await page.goto('/#/capsule?v=1&edition=2026-12-06-v2&m=artemis-ii,speech-bci,sei-whale&h=share-opportunity');
  await expect(page.getByTestId('letter-body')).toBeVisible();
  const dl1 = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download text' }).click();
  const p1 = path.join(ARTIFACTS, 'v2-legacy-letter.txt');
  await (await dl1).saveAs(p1);
  const b1 = fs.readFileSync(p1);
  expect(crypto.createHash('sha256').update(b1).digest('hex')).toBe('2e1aa08dd6fc561e5894a502f8451e7c83efe628e742a1e1cf739024a70ad9da');

  // rubin/riemann/bci with no hope
  await page.goto('/#/capsule?v=1&edition=2026-12-06-v2&m=rubin-lsst,riemann,speech-bci');
  await expect(page.getByTestId('letter-body')).toBeVisible();
  const dl2 = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download text' }).click();
  const p2 = path.join(ARTIFACTS, 'v2-legacy-nohope-letter.txt');
  await (await dl2).saveAs(p2);
  const b2 = fs.readFileSync(p2);
  expect(crypto.createHash('sha256').update(b2).digest('hex')).toBe('4a157d50473b7a768cdd783cd1a04c90e415c0b702e147480c245b041fce4ed6');

  // same trio and hope frozen under the current v3 composition
  await page.goto('/#/capsule?v=1&edition=2026-12-06-v3&m=artemis-ii,speech-bci,sei-whale&h=share-opportunity');
  await expect(page.getByTestId('letter-body')).toBeVisible();
  const dl3 = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download text' }).click();
  const p3 = path.join(ARTIFACTS, 'v3-letter.txt');
  await (await dl3).saveAs(p3);
  const b3 = fs.readFileSync(p3);
  expect(Buffer.byteLength(b3)).toBe(1643);
  expect(crypto.createHash('sha256').update(b3).digest('hex')).toBe('a508362f30dffdd6bf1de7e2b7421f3c58004bfda473d1c032c647433d6afd4a');
  await context.close();
});

test('malformed, oversized, duplicate and unknown capsule links recover explicitly', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL });
  const page = await context.newPage();
  const cases: { hash: string; expectUnsupported?: boolean }[] = [
    { hash: '#/capsule?v=1&edition=2026-12-06-v1&m=artemis-ii%20x' }, // malformed characters
    { hash: `#/capsule?v=1&edition=2026-12-06-v1&m=${'artemis-ii,'.repeat(60)}x` }, // oversized
    { hash: '#/capsule?v=1&edition=2026-12-06-v1&m=artemis-ii,artemis-ii,sei-whale' }, // duplicate id
    { hash: '#/capsule?v=1&v=1&edition=2026-12-06-v1&m=artemis-ii,speech-bci,sei-whale' }, // duplicate keys
    { hash: '#/capsule?v=1&edition=2026-12-06-v1&m=artemis-ii,speech-bci,no-such-moment' }, // unknown id
    { hash: '#/capsule?v=1&edition=2026-12-06-v2&m=constructor,speech-bci,sei-whale' }, // prototype key is not a moment
    { hash: '#/capsule?v=1&edition=2026-12-06-v1&m=toString,speech-bci,sei-whale' }, // prototype key is not a moment
    { hash: '#/capsule?v=1&edition=2026-12-06-v1&m=artemis-ii,speech-bci,sei-whale&h=no-such-hope' }, // unknown hope
    { hash: '#/capsule?v=2&edition=2026-12-06-v1&m=artemis-ii,speech-bci,sei-whale', expectUnsupported: true }, // unknown version
    { hash: '#/capsule?v=1&edition=1999-01-01-v1&m=artemis-ii,speech-bci,sei-whale', expectUnsupported: true }, // unknown edition
  ];
  for (const c of cases) {
    await page.goto(`/${c.hash}`);
    await expect(page.locator('.capsule h1')).toHaveText('This capsule link cannot be opened');
    await expect(page.getByRole('link', { name: 'Start a new capsule' })).toHaveAttribute('href', '#/capsule');
    // no silent fallback to a rendered letter
    expect(await page.getByTestId('letter-body').count()).toBe(0);
  }
  await context.close();
});

test('evidence over a shared capsule preserves the share hash on escape and back/forward', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL });
  const page = await context.newPage();
  await page.goto(`/${FIXTURE_HASH}`);
  await expect(page.getByTestId('letter-body')).toBeVisible();
  const opener = page.locator('.capsule-item .evidence-open').first();
  await pressEnterOn(page, opener);
  await expect(page.locator('dialog[open]')).toBeVisible();
  expect(decodeURIComponent(page.url())).toContain('&e=artemis-ii');
  expect(decodeURIComponent(page.url())).toContain('m=artemis-ii,speech-bci,sei-whale');
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await page.waitForFunction(() => !window.location.hash.includes('e='));
  // hash is back to the pure share link
  expect(page.url().endsWith(FIXTURE_HASH)).toBe(true);
  await expect(page.getByTestId('letter-body')).toBeVisible();
  // again, but close via browser Back instead of escape
  await pressEnterOn(page, page.locator('.capsule-item .evidence-open').first());
  await expect(page.locator('dialog[open]')).toBeVisible();
  await page.goBack();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await page.waitForFunction(() => !window.location.hash.includes('e='));
  expect(page.url().endsWith(FIXTURE_HASH)).toBe(true);
  // forward re-opens nothing harmful; capsule content intact either way
  await page.goForward();
  await expect(page.locator('.capsule h1')).toHaveText('Three moments carried forward');
  await context.close();
});

test('failed earth image shows the labeled fallback without misleading alt', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL });
  await context.route('**/earthset.webp', (route) => route.abort());
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('.hero-fallback, .earth-fallback').first()).toBeVisible();
  const fallbackText = await page.locator('.hero-fallback, .earth-fallback').first().innerText();
  expect(fallbackText).toContain('could not be loaded');
  await context.close();
});

test('fresh contexts do not restore drafts', async ({ browser, baseURL }) => {
  const contextA = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL });
  const pageA = await contextA.newPage();
  await pageA.goto('/#/year');
  await pressEnterOn(pageA, pageA.locator('.atlas-grid .moment-card .carry').first());
  await expect(pageA.locator('.capsule-count')).toHaveText('1/3');
  await contextA.close();

  const contextB = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL });
  const pageB = await contextB.newPage();
  await pageB.goto('/#/capsule');
  await expect(pageB.locator('.capsule-count')).toHaveText('0/3');
  await expect(pageB.getByRole('button', { name: 'Use suggested trio' })).toBeVisible();
  await contextB.close();
});

test('no horizontal overflow and readable layout at 360, 390, 768, 1440', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL });
  const page = await context.newPage();
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['/', '/#/year']) {
      await page.goto(route);
      await page.waitForTimeout(250);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `horizontal overflow at ${width} on ${route}`).toBeLessThanOrEqual(1);
      const name = `screen-${width}-${route === '/' ? 'opening' : 'year'}.png`;
      await page.screenshot({ path: path.join(ARTIFACTS, name) });
    }
  }
  await context.close();
});

test('built site works when served under a hosting subpath', async ({ browser }) => {
  const prefix = '/humanity-edition/';
  const mime: Record<string, string> = {
    '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
    '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json',
  };
  const server = http.createServer((req, res) => {
    const raw = (req.url ?? '/').split('?')[0].split('#')[0];
    if (!raw.startsWith(prefix)) {
      res.statusCode = 404;
      res.end('not found');
      return;
    }
    let rel = decodeURIComponent(raw.slice(prefix.length));
    if (rel === '' || rel.endsWith('/')) rel += 'index.html';
    const file = path.join(process.cwd(), 'dist', rel);
    if (!file.startsWith(path.join(process.cwd(), 'dist')) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.statusCode = 404;
      res.end('not found');
      return;
    }
    res.setHeader('content-type', mime[path.extname(file)] ?? 'application/octet-stream');
    res.end(fs.readFileSync(file));
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = (server.address() as { port: number }).port;
  try {
    const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${port}${prefix}`);
    await expect(page).toHaveTitle(/HUMANITY, 2026/);
    const heroOk = await page.locator('.hero-img').evaluate((el) => {
      const img = el as HTMLImageElement;
      return img.tagName === 'IMG' ? img.complete && img.naturalWidth > 0 : false;
    });
    expect(heroOk, 'earthset.webp must resolve relative to the subpath').toBe(true);
    // fixture letter composes identically under the subpath
    await page.goto(`http://127.0.0.1:${port}${prefix}${FIXTURE_HASH}`);
    await expect(page.getByTestId('letter-body')).toContainText('Dear reader in 2126,');
    const shareValue = await page.getByTestId('share-link').inputValue();
    expect(shareValue).toContain(prefix);
    expect(shareValue).toContain(FIXTURE_HASH);

    // public template resource resolves under the subpath and drives the import
    const tplResp = await page.request.get(`http://127.0.0.1:${port}${prefix}my-year-template.json`);
    expect(tplResp.ok()).toBe(true);
    const tpl = await tplResp.text();
    expect(JSON.parse(tpl).version).toBe(1);
    await page.goto(`http://127.0.0.1:${port}${prefix}#/bring`);
    await expect(page.locator('h1')).toHaveText('A year only you could tell.');
    const tmpFile = path.join(ARTIFACTS, 'tpl-upload.json');
    fs.writeFileSync(tmpFile, tpl);
    await page.locator('input[type=file]').setInputFiles(tmpFile);
    await page.getByRole('button', { name: 'Import my year' }).click();
    await expect(page.locator('h1')).toHaveText('Opening moment');
    await expect(page.locator('.bring-spotlight h2')).toHaveText('Opened the seed library');
    fs.unlinkSync(tmpFile);
    await context.close();
  } finally {
    server.close();
  }
});


test('capsule draft to shared to draft in one page: no hook errors, private line erased', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(String(err)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await page.goto('/#/capsule');
  await pressEnterOn(page, page.getByRole('button', { name: 'Use suggested trio' }));
  await page.locator('#personal-line').fill('I hope you still make time to listen to the people who take longer to be heard.');
  await pressEnterOn(page, page.getByRole('button', { name: 'Reveal my letter' }));
  await expect(page.getByTestId('letter-body')).toBeVisible();

  // same-page navigation to a v3 shared link: no remount, no hook error
  await page.goto('/#/capsule?v=1&edition=2026-12-06-v3&m=artemis-ii,speech-bci,sei-whale&h=share-opportunity');
  await expect(page.getByTestId('letter-body')).toBeVisible();
  // open evidence, close with Back, reload — the shared view survives intact
  await pressEnterOn(page, page.locator('.capsule-item .evidence-open').first());
  await expect(page.locator('dialog[open]')).toBeVisible();
  await page.goBack();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId('letter-body')).toBeVisible();

  // back to the draft: the private line is gone and nothing renders stale
  await page.goto('/#/capsule');
  await expect(page.locator('.capsule h1')).toHaveText('You chose these three moments.');
  expect(await page.locator('#personal-line').inputValue()).toBe('');
  expect(await page.getByTestId('letter-body').count()).toBe(0);
  expect(errors.filter((e) => !e.includes('favicon'))).toEqual([]);
  await context.close();
});

test('custom highlights: five-entry import, re-pick middle trio, cancel keeps order', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL, acceptDownloads: true });
  const page = await context.newPage();
  const five = {
    version: 1,
    events: [
      { date: '2026-01-10', title: 'First light in the new house', description: 'We opened the door.' },
      { date: '2026-03-02', title: 'The long walk', description: 'A day outside.' },
      { date: '2026-05-18', title: 'The letter arrived', description: 'News we waited for.' },
      { date: '2026-08-23', title: 'A shared meal', description: 'Everyone at one table.' },
      { date: '2026-11-30', title: 'First snow', description: 'Quiet street.' },
    ],
  };
  await page.goto('/#/bring');
  await page.locator('#bring-file').setInputFiles({
    name: 'five.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(five)),
  });
  await page.getByRole('button', { name: 'Import my year' }).click();
  await expect(page.locator('h1')).toHaveText('Opening moment');
  // default: first / middle / last of five
  await expect(page.locator('.bring-spotlight h2')).toHaveText('First light in the new house');

  // open the picker, cancel: nothing changes
  await page.getByRole('button', { name: 'Choose my three' }).first().click();
  await expect(page.locator('h1')).toHaveText('Choose my three');
  const boxes = page.locator('.picker-row input');
  expect(await boxes.count()).toBe(5);
  // defaults checked: indices 0, 2, 4
  expect(await boxes.nth(0).isChecked()).toBe(true);
  expect(await boxes.nth(2).isChecked()).toBe(true);
  expect(await boxes.nth(4).isChecked()).toBe(true);
  // at three picks the remaining boxes are disabled
  expect(await boxes.nth(1).isDisabled()).toBe(true);
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('h1')).toHaveText('Opening moment');
  await expect(page.locator('.bring-spotlight h2')).toHaveText('First light in the new house');

  // open again, move to indices 1,2,3: uncheck 0 and 4, check 1 and 3
  await page.getByRole('button', { name: 'Choose my three' }).first().click();
  await boxes.nth(0).click();
  await boxes.nth(4).click();
  await boxes.nth(1).click();
  await boxes.nth(3).click();
  await page.getByRole('button', { name: 'Use these highlights' }).click();
  // restarts at the opening, now the second entry
  await expect(page.locator('h1')).toHaveText('Opening moment');
  await expect(page.locator('.bring-spotlight h2')).toHaveText('The long walk');
  await expect(page.locator('.bring-moment .muted').first()).toContainText('first of your three choices');
  await page.getByRole('button', { name: 'Next moment' }).click();
  await expect(page.locator('.bring-spotlight h2')).toHaveText('The letter arrived');
  await page.getByRole('button', { name: 'Next moment' }).click();
  await expect(page.locator('.bring-spotlight h2')).toHaveText('A shared meal');
  await page.getByRole('button', { name: 'Reveal my card' }).click();
  // card lists the chosen trio, excluding first and last of the file
  const preview = await page.locator('.year-preview').innerText();
  expect(preview).toContain('The long walk');
  expect(preview).toContain('A shared meal');
  expect(preview).not.toContain('First light');
  expect(preview).not.toContain('First snow');
  // PNG still produced; text still carries all five events
  const pngDl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PNG' }).click();
  await (await pngDl).saveAs(path.join(ARTIFACTS, 'custom-highlights.png'));
  const txtDl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download text' }).click();
  const txtPath = path.join(ARTIFACTS, 'custom-highlights.txt');
  await (await txtDl).saveAs(txtPath);
  const txt = fs.readFileSync(txtPath, 'utf8');
  expect(txt).toContain('First light in the new house');
  expect(txt).toContain('First snow');
  await context.close();
});

test('mobile menu at 320px: keyboard toggle, tab into nav, escape returns focus', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL, viewport: { width: 320, height: 740 } });
  const page = await context.newPage();
  await page.goto('/');
  const menu = page.getByRole('button', { name: 'Menu' });
  await expect(menu).toBeVisible();
  // nav links hidden while collapsed
  await expect(page.getByRole('link', { name: 'THE YEAR' })).toBeHidden();
  // Enter opens, links become visible and reachable
  await menu.press('Enter');
  await expect(page.getByRole('link', { name: 'THE YEAR' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Close' })).toBeVisible();
  // Escape closes and focus returns to the menu button
  await page.keyboard.press('Escape');
  await expect(page.getByRole('link', { name: 'THE YEAR' })).toBeHidden();
  await expect(menu).toBeFocused();
  // open again and follow a link: the menu closes on navigation
  await menu.press('Enter');
  await pressEnterOn(page, page.getByRole('link', { name: 'THE YEAR' }));
  await expect(page.locator('.atlas-grid').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'THE YEAR' })).toBeHidden();
  await context.close();
});
