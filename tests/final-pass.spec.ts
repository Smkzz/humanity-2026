import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { MAX_BYTES, importedText, parseImportedYear, spotlight } from '../src/bringYear';

const ARTIFACTS = path.resolve('artifacts');
fs.mkdirSync(ARTIFACTS, { recursive: true });

// ---------- parser unit-like coverage ----------

const base = {
  version: 1,
  events: [
    { date: '2026-01-10', title: 'One', description: 'first' },
    { date: '2026-05-10', title: 'Two', description: 'second' },
    { date: '2026-09-10', title: 'Three', description: 'third' },
  ],
};
const json = (x: unknown) => JSON.stringify(x);

test('parser rejects invalid inputs with explicit errors', () => {
  const bad: [unknown, RegExp, string][] = [
    ['{not json', /not valid JSON/, 'invalid JSON'],
    [json({ version: 2, events: base.events }), /version: 1/, 'wrong version'],
    [json({ version: 1, events: base.events, extra: 1 }), /version: 1 and an events array/, 'extra top-level key'],
    [json({ version: 1, events: base.events.slice(0, 2) }), /between 3 and/, 'too few events'],
    [json({ version: 1, events: Array.from({ length: 61 }, (_, i) => ({ date: `2026-01-${String((i % 28) + 1).padStart(2, '0')}`, title: `t${i}`, description: 'd' })) }), /between 3 and/, 'too many events'],
    // date rollover: 31 February is not a real date, nor is 29 Feb in a non-leap year
    [json({ version: 1, events: [{ date: '2026-02-31', title: 'a', description: 'b' }, ...base.events.slice(1)] }), /real calendar date/, 'rollover date'],
    [json({ version: 1, events: [{ date: '2026-02-29', title: 'a', description: 'b' }, ...base.events.slice(1)] }), /real calendar date/, 'non-leap 29 Feb'],
    [json({ version: 1, events: [{ date: '2026-1-1', title: 'a', description: 'b' }, ...base.events.slice(1)] }), /real calendar date/, 'non-padded date'],
    // control / bidi characters
    [json({ version: 1, events: [{ date: '2026-01-10', title: 'bad‪title', description: 'x' }, ...base.events.slice(1)] }), /single line/, 'bidi control in title'],
    [json({ version: 1, events: [{ date: '2026-01-10', title: 'a', description: 'line\nbreak' }, ...base.events.slice(1)] }), /single line/, 'newline in description'],
    // length
    [json({ version: 1, events: [{ date: '2026-01-10', title: 'x'.repeat(61), description: 'x' }, ...base.events.slice(1)] }), /1–60/, 'long title'],
    [json({ version: 1, events: [{ date: '2026-01-10', title: 'a', description: 'x'.repeat(241) }, ...base.events.slice(1)] }), /1–240/, 'long description'],
    [json({ version: 1, events: [{ date: '2026-01-10', title: '', description: 'x' }, ...base.events.slice(1)] }), /single line/, 'empty title'],
    // mixed years
    [json({ version: 1, events: [...base.events.slice(0, 2), { date: '2027-01-01', title: 'a', description: 'b' }] }), /same calendar year/, 'mixed year'],
    // unsafe urls
    [json({ version: 1, events: [{ date: '2026-01-10', title: 'a', description: 'b', sourceUrl: 'javascript:alert(1)' }, ...base.events.slice(1)] }), /HTTPS or HTTP/, 'javascript url'],
    [json({ version: 1, events: [{ date: '2026-01-10', title: 'a', description: 'b', sourceUrl: 'https://user:pw@example.com/x' }, ...base.events.slice(1)] }), /without credentials/, 'credentials in url'],
    [json({ version: 1, events: [{ date: '2026-01-10', title: 'a', description: 'b', sourceUrl: 'notaurl' }, ...base.events.slice(1)] }), /absolute/, 'relative url'],
    [json({ version: 1, events: [{ date: '2026-01-10', title: 'a', description: 'b', sourceUrl: 'ftp://x.example' }, ...base.events.slice(1)] }), /HTTPS or HTTP/, 'ftp url'],
    // unknown event key
    [json({ version: 1, events: [{ date: '2026-01-10', title: 'a', description: 'b', mood: 'x' }, ...base.events.slice(1)] }), /use date, title, description/, 'extra event key'],
  ];
  for (const [input, pattern, label] of bad) {
    expect(() => parseImportedYear(String(input)), label).toThrow(pattern);
  }
  // a CSV is never accepted as a year file
  expect(() => parseImportedYear('date,title,description\n2026-01-01,a,b'), 'csv rejected').toThrow(/not valid JSON/);
});

test('parser accepts unordered valid input, sorts stably, exports honestly', () => {
  const unordered = {
    version: 1,
    events: [
      { date: '2024-11-02', title: 'Last', description: 'the end', sourceUrl: 'https://example.com/proof' },
      { date: '2024-02-29', title: 'Leap day', description: 'leap' },
      { date: '2024-06-15', title: 'Middle', description: 'mid' },
      { date: '2024-01-05', title: 'First', description: 'start' },
    ],
  };
  const year = parseImportedYear(JSON.stringify(unordered));
  expect(year.events.map((e) => e.title)).toEqual(['First', 'Leap day', 'Middle', 'Last']);
  // spotlight: first, lower-middle index floor((n-1)/2), last
  const spots = spotlight(year.events);
  expect(spots.map((m) => m.title)).toEqual(['First', 'Leap day', 'Last']);
  const text = importedText(year);
  expect(text).toContain('My year · 2024');
  expect(text).toContain('User-supplied events · not independently verified');
  expect(text).toContain('Source (user supplied): https://example.com/proof');
  expect(text).toContain('2024-02-29 — Leap day');
  expect(text.endsWith('\n')).toBe(true);
  // BOM tolerated
  expect(parseImportedYear('﻿' + JSON.stringify(base)).events.length).toBe(3);
});

// ---------- e2e import flow ----------

test('bring-your-own-year end to end: template, errors, four screens, artifacts, no leaks', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL, acceptDownloads: true });
  const origin = new URL(baseURL!).origin;
  const requests: string[] = [];
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin || url.protocol === 'data:' || url.protocol === 'blob:') return route.continue();
    requests.push(route.request().url());
    return route.abort();
  });
  const page = await context.newPage();

  // keyboard path from the opening hero's discreet link
  await page.goto('/');
  const navLink = page.getByRole('navigation', { name: 'Edition' }).getByRole('link', { name: 'Bring your own year' });
  await navLink.focus();
  await navLink.press('Enter');
  await expect(page).toHaveURL(/#\/bring/);
  await expect(page.locator('h1')).toHaveText('A year only you could tell.');

  // the template downloads as .json and parses through the real contract
  const tplDownloadPromise = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download JSON template' }).click();
  const tplDownload = await tplDownloadPromise;
  expect(tplDownload.suggestedFilename()).toMatch(/\.json$/);
  const tplPath = path.join(ARTIFACTS, 'tpl-check.json');
  await tplDownload.saveAs(tplPath);
  const tplParsed = parseImportedYear(fs.readFileSync(tplPath, 'utf8'));
  expect(tplParsed.events.length).toBe(3);
  fs.unlinkSync(tplPath);

  // too-big file is rejected before reading, error announced and focused
  const bigPath = path.join(ARTIFACTS, 'too-big.json');
  fs.writeFileSync(bigPath, Buffer.alloc(MAX_BYTES + 1, 65));
  await page.locator('input[type=file]').setInputFiles(bigPath);
  await page.getByRole('button', { name: 'Import my year' }).click();
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('128 KiB');
  await expect(alert).toBeFocused();
  fs.unlinkSync(bigPath);
  await expect(page.locator('h1')).toHaveText('A year only you could tell.');

  // non-UTF-8 bytes are rejected with the encoding error and no screen change
  await page.locator('input[type=file]').setInputFiles({
    name: 'invalid-encoding.json',
    mimeType: 'application/json',
    buffer: Buffer.from([0x7b, 0xff, 0x7d]),
  });
  await page.getByRole('button', { name: 'Import my year' }).click();
  await expect(page.getByRole('alert')).toContainText('UTF-8');
  await expect(page.locator('h1')).toHaveText('A year only you could tell.');

  // valid file: 4 out-of-order same-year events incl. leap day, one https source
  const yearFile = {
    version: 1,
    events: [
      { date: '2024-12-30', title: 'Closed the year together', description: 'A long table, many hands.' },
      { date: '2024-02-29', title: 'Leap day planting', description: 'We put the first seeds in.' },
      { date: '2024-07-04', title: 'Midsummer repair day', description: 'Fixed the shared toolshed roof.' },
      { date: '2024-03-15', title: 'First sprout', description: 'Green in the cold frame.', sourceUrl: 'https://example.org/our-town-log' },
    ],
  };
  const validPath = path.join(ARTIFACTS, 'valid-year.json');
  fs.writeFileSync(validPath, JSON.stringify(yearFile));
  await page.locator('input[type=file]').setInputFiles(validPath);
  await page.getByRole('button', { name: 'Import my year' }).click();

  // three moment screens in order with focus on headings
  await expect(page.locator('h1')).toHaveText('Opening moment');
  await expect(page.locator('h1')).toBeFocused();
  await expect(page.locator('.bring-spotlight h2')).toHaveText('Leap day planting');
  await expect(page.locator('time[datetime="2024-02-29"]').first()).toBeVisible();
  await expect(page.getByText('USER SUPPLIED · NOT INDEPENDENTLY VERIFIED').first()).toBeVisible();
  expect(await page.getByRole('button', { name: 'Back' }).count()).toBe(0);

  await page.getByRole('button', { name: 'Next moment' }).click();
  await expect(page.locator('h1')).toHaveText('Middle moment');
  await expect(page.locator('h1')).toBeFocused();
  await expect(page.locator('.bring-spotlight h2')).toHaveText('First sprout');
  await expect(page.getByRole('button', { name: 'Back' })).toBeVisible();

  await page.getByRole('button', { name: 'Next moment' }).click();
  await expect(page.locator('h1')).toHaveText('Closing moment');
  await expect(page.locator('.bring-spotlight h2')).toHaveText('Closed the year together');
  // source link rendered but never fetched automatically
  expect(await page.getByRole('link', { name: 'https://example.org/our-town-log' }).count()).toBe(0); // closing moment carries no source
  await page.getByRole('button', { name: 'Back' }).click();
  const srcLink = page.getByRole('link', { name: 'https://example.org/our-town-log' });
  await expect(srcLink).toBeVisible();
  await expect(srcLink).toHaveAttribute('target', '_blank');
  await expect(srcLink).toHaveAttribute('rel', /noreferrer/);
  expect(requests.filter((u) => u.includes('example.org'))).toEqual([]);
  await page.getByRole('button', { name: 'Next moment' }).click();

  await page.getByRole('button', { name: 'Reveal my card' }).click();
  await expect(page.locator('h1')).toHaveText('Your year card');
  await expect(page.locator('h1')).toBeFocused();
  // accessible preview lists the three spotlight moments
  const items = page.locator('.year-preview li');
  await expect(items).toHaveCount(3);
  await expect(items.nth(0)).toContainText('2024-02-29');
  await expect(items.nth(1)).toContainText('First sprout');
  await expect(items.nth(2)).toContainText('Closed the year together');

  // no copy/share-link control exists anywhere on the bring page
  expect(await page.getByTestId('share-link').count()).toBe(0);
  expect(await page.getByRole('button', { name: /copy/i }).count()).toBe(0);

  // hash never carries the data
  expect(decodeURIComponent(page.url())).not.toContain('Leap day planting');
  expect(page.url()).toContain('#/bring');

  // downloads: text then PNG
  const textDlPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download text' }).click();
  const textDl = await textDlPromise;
  expect(textDl.suggestedFilename()).toBe('my-year.txt');
  const textPath = path.join(ARTIFACTS, 'import-year.txt');
  await textDl.saveAs(textPath);
  const textContent = fs.readFileSync(textPath, 'utf8');
  expect(textContent).toContain('My year · 2024');
  expect(textContent).toContain('2024-02-29 — Leap day planting');
  expect(textContent).toContain('Source (user supplied): https://example.org/our-town-log');

  const pngDlPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PNG' }).click();
  const pngDl = await pngDlPromise;
  expect(pngDl.suggestedFilename()).toBe('my-year.png');
  const pngPath = path.join(ARTIFACTS, 'final-pass-import.png');
  await pngDl.saveAs(pngPath);
  const buf = fs.readFileSync(pngPath);
  expect(buf.subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  expect(buf.readUInt32BE(16)).toBe(1200);
  expect(buf.readUInt32BE(20)).toBe(630);

  // import never fetched the optional source URL or anything cross-origin
  expect(requests).toEqual([]);

  // leaving the mode and reloading restores the blank import state — nothing persisted
  await page.goto('/#/year');
  await page.goto('/#/bring');
  await expect(page.locator('h1')).toHaveText('A year only you could tell.');
  const stored = await page.evaluate(() => {
    const out: string[] = [];
    try { for (let i = 0; i < localStorage.length; i++) out.push(localStorage.key(i) ?? ''); } catch { /* blocked ok */ }
    try { for (let i = 0; i < sessionStorage.length; i++) out.push(sessionStorage.key(i) ?? ''); } catch { /* blocked ok */ }
    return out;
  });
  expect(stored.filter((k) => k.toLowerCase().includes('year') || k.toLowerCase().includes('bring'))).toEqual([]);
  fs.unlinkSync(validPath);
  await context.close();
});

test('bring page at 360px: no horizontal overflow, long strings do not clip layout', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL, acceptDownloads: true });
  const page = await context.newPage();
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/#/bring');
  const longTitle = 'supercalifragilisticexpialidociousnessunbreakablelongstringxx';
  const file = {
    version: 1,
    events: [
      { date: '2026-01-01', title: longTitle.slice(0, 60), description: 'x'.repeat(200) },
      { date: '2026-06-01', title: 'b', description: 'y', sourceUrl: 'https://example.com/a-very-long-path-segment-that-keeps-going' },
      { date: '2026-12-01', title: 'c', description: 'z' },
    ],
  };
  const p = path.join(ARTIFACTS, 'long-year.json');
  fs.writeFileSync(p, JSON.stringify(file));
  await page.locator('input[type=file]').setInputFiles(p);
  await page.getByRole('button', { name: 'Import my year' }).click();
  await expect(page.locator('h1')).toHaveText('Opening moment');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  fs.unlinkSync(p);
  await context.close();
});

// ---------- native disclosure behavior ----------

test('related moments disclosure: collapsed by default, keyboard, focus, evidence inside', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL });
  const page = await context.newPage();
  await page.goto('/');
  await page.getByRole('link', { name: 'Begin your letter to 2126' }).click();
  await expect(page.locator('.journey h1')).toBeVisible();

  const details = page.locator('details.related').first();
  await expect(details).toBeVisible();
  // collapsed by default: content not visible, summary present
  expect(await details.evaluate((el) => (el as HTMLDetailsElement).open)).toBe(false);
  await expect(details.locator('.related-grid')).not.toBeVisible();

  // tabbing never lands on hidden controls inside the collapsed details
  const innerControl = details.locator('.related-grid a, .related-grid button').first();
  await expect(innerControl).not.toBeVisible();
  // and tabbing from the summary must not land inside the collapsed content
  await details.locator('summary').focus();
  await page.keyboard.press('Tab');
  const inside = await page.evaluate(() => {
    const detail = document.querySelector('details.related');
    return detail ? detail.contains(document.activeElement) && document.activeElement?.tagName !== 'SUMMARY' : false;
  });
  expect(inside).toBe(false);
  await details.locator('summary').focus();

  // Enter/Space on the summary opens it; focus stays on summary
  const summary = details.locator('summary');
  await summary.focus();
  await page.keyboard.press('Enter');
  expect(await details.evaluate((el) => (el as HTMLDetailsElement).open)).toBe(true);
  await expect(summary).toBeFocused();
  await expect(details.locator('.related-grid')).toBeVisible();

  // Home chapter always has related rows: evidence opens and Escape restores the exact opener
  const opener = details.locator('.evidence-open').first();
  await expect(opener).toBeVisible();
  await opener.press('Enter');
  await expect(page.locator('dialog[open]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(opener).toBeFocused();
  // the related rows still carry a visible evidence affordance and carry control
  await expect(details.locator('.evidence-open').first()).toBeVisible();
  await expect(details.locator('.related-grid .carry').first()).toBeVisible();

  // collapsing again returns/keeps focus on the summary
  await summary.focus();
  await page.keyboard.press('Space');
  expect(await details.evaluate((el) => (el as HTMLDetailsElement).open)).toBe(false);
  await expect(summary).toBeFocused();

  // lead evidence of the chapter itself remains visible regardless of disclosure state
  await expect(page.locator('.journey .lead-moment')).toBeVisible();
  await expect(page.locator('.journey .lead-moment .evidence-open, .journey section .evidence-open').first()).toBeVisible();
  await context.close();
});

// ---------- compact date basis in capsule + PNG fixture ----------

test('v2 capsule rubin/riemann/bci: concise date basis labels, qualifiers intact, PNG artifact', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ channel: 'msedge', reducedMotion: 'reduce', baseURL, acceptDownloads: true });
  const page = await context.newPage();
  await page.goto('/#/capsule?v=1&edition=2026-12-06-v2&m=rubin-lsst,riemann,speech-bci&h=understand-more');
  await expect(page.locator('.capsule h1')).toHaveText('Three moments carried forward');

  // v2 uses the natural hope sentence
  const letter = await page.getByTestId('letter-body').innerText();
  expect(letter).toContain('I hope we keep asking questions that change how we understand the world.');
  expect(letter).not.toContain('May we find more ways to understand more.');

  // item rows carry title + concise date basis; qualifiers preserved in evidence text
  const items = page.getByRole('listitem');
  const rubin = items.filter({ hasText: 'Beginning a movie of the changing sky' }).first();
  await expect(rubin).toContainText('Announced');
  await expect(rubin).toContainText('30 June 2026');
  const riemann = items.filter({ hasText: 'An inherited mathematical question' }).first();
  await expect(riemann).toContainText('Announced');
  await expect(riemann).toContainText('20 November 2026');
  const bci = items.filter({ hasText: 'An ordinary conversation' }).first();
  await expect(bci).toContainText('Study published');
  await expect(bci).toContainText('15 June 2026');

  // qualifiers survive in the letter body (ten-year survey not complete; one participant)
  expect(letter).toMatch(/ten[ -]year/i);
  expect(letter).toContain('brain–computer interface');

  // download PNG artifact and verify dimensions
  const dlPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PNG' }).click();
  const dl = await dlPromise;
  const pngPath = path.join(ARTIFACTS, 'final-pass-date-basis.png');
  await dl.saveAs(pngPath);
  const buf = fs.readFileSync(pngPath);
  expect(buf.readUInt32BE(16)).toBe(1200);
  expect(buf.readUInt32BE(20)).toBe(630);
  await page.screenshot({ path: path.join(ARTIFACTS, 'final-pass-capsule-screen.png') });
  await context.close();
});
