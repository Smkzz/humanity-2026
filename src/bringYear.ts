export const MAX_BYTES = 128 * 1024;
export const MAX_EVENTS = 60;
export type ImportedMoment = { date: string; title: string; description: string; sourceUrl?: string };
export type ImportedYear = { version: 1; events: readonly ImportedMoment[] };
const plainObject = (x: unknown): x is Record<string, unknown> => x !== null && typeof x === 'object' && !Array.isArray(x);
function safeText(value: unknown, max: number, field: string): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max || /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/.test(value)) throw new Error(`${field} must be a single line of 1–${max} characters.`);
  return value.trim();
}
function isoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value;
}
export function parseImportedYear(text: string): ImportedYear {
  let raw: unknown;
  try { raw = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { throw new Error('The file is not valid JSON. Start with the template and try again.'); }
  if (!plainObject(raw) || raw.version !== 1 || !Array.isArray(raw.events) || Object.keys(raw).some((k) => k !== 'version' && k !== 'events')) throw new Error('Expected an object with version: 1 and an events array.');
  if (raw.events.length < 3 || raw.events.length > MAX_EVENTS) throw new Error(`Include between 3 and ${MAX_EVENTS} events.`);
  const events = raw.events.map((row: unknown, index: number): ImportedMoment => {
    const item = `Event ${index + 1}`;
    if (!plainObject(row) || Object.keys(row).some((k) => !['date', 'title', 'description', 'sourceUrl'].includes(k))) throw new Error(`${item}: use date, title, description and optional sourceUrl only.`);
    if (!isoDate(row.date)) throw new Error(`${item}: date must be a real calendar date in YYYY-MM-DD format.`);
    const title = safeText(row.title, 60, `${item} title`);
    const description = safeText(row.description, 240, `${item} description`);
    if (!Object.hasOwn(row, 'sourceUrl')) return { date: row.date, title, description };
    const value = safeText(row.sourceUrl, 512, `${item} sourceUrl`);
    let url: URL;
    try { url = new URL(value); } catch { throw new Error(`${item}: sourceUrl must be an absolute HTTPS or HTTP URL.`); }
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || !/^https?:\/\//i.test(value)) throw new Error(`${item}: sourceUrl must be an absolute HTTPS or HTTP URL without credentials.`);
    return { date: row.date, title, description, sourceUrl: value };
  });
  if (events.some((e) => e.date.slice(0, 4) !== events[0].date.slice(0, 4))) throw new Error('All events must have dates in the same calendar year.');
  return { version: 1, events: events.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)) };
}
export function spotlightIndices(length: number): readonly [number, number, number] {
  return [0, Math.floor((length - 1) / 2), length - 1];
}
export function spotlight(
  events: readonly ImportedMoment[],
  indices: readonly [number, number, number] = spotlightIndices(events.length),
) {
  return [events[indices[0]], events[indices[1]], events[indices[2]]] as const;
}
export function importedText(year: ImportedYear): string {
  return [
    `My year · ${year.events[0].date.slice(0, 4)}`,
    'User-supplied events · not independently verified',
    ...year.events.map((e) => [`${e.date} — ${e.title}`, e.description, ...(e.sourceUrl ? [`Source (user supplied): ${e.sourceUrl}`] : [])].join('\n')),
  ].join('\n\n') + '\n';
}
