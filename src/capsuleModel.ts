import type { CapsuleRecord, Source } from './contracts';
import { claimById, momentById, sourceById } from './content';
import { VERSION } from './edition';
import { legacyMoments } from './legacyCapsuleEdition';
import type { LetterSource } from './legacyCapsuleEdition';
export { SUGGESTED } from './selection';

// v1 remains the curated content edition; v2 added full hope sentences; v3 is
// the letter-to-2126 composition. Schema v=1 format is unchanged. Historical
// editions compose from the frozen snapshot so their bytes never drift.
export const PREVIOUS_CAPSULE_VERSION = '2026-12-06-v2';
export const CURRENT_CAPSULE_VERSION = '2026-12-06-v3';
export type CapsuleVersion = typeof VERSION | typeof PREVIOUS_CAPSULE_VERSION | typeof CURRENT_CAPSULE_VERSION;

export const HOPES = [
  { id: 'reduce-suffering', label: 'reduce preventable suffering', sentence: 'I hope we prevent more of the suffering we know how to avoid.' },
  { id: 'understand-more', label: 'understand more', sentence: 'I hope we keep asking questions that change how we understand the world.' },
  { id: 'protect-life', label: 'protect life', sentence: 'I hope we protect the living world that makes our lives possible.' },
  { id: 'share-opportunity', label: 'share opportunity', sentence: 'I hope more people get a real chance to shape the future.' },
  { id: 'wise-tools', label: 'use powerful tools wisely', sentence: 'I hope we use powerful tools carefully and take responsibility for their effects.' },
  { id: 'explore-space', label: 'explore beyond Earth', sentence: 'I hope we keep exploring beyond Earth without losing sight of home.' },
] as const;

export function parseCapsule(
  hash: string,
): { kind: 'draft' } | { kind: 'invalid' | 'unsupported' } | { kind: 'shared'; record: CapsuleRecord } {
  if (hash === '#/capsule') return { kind: 'draft' };
  if (hash.length > 360 || !/^#\/capsule\?[a-zA-Z0-9=,&-]+$/.test(hash)) return { kind: 'invalid' };
  const q = hash.slice('#/capsule?'.length);
  if (!q.split('&').every((part) => /^(v|edition|m|h)=[a-zA-Z0-9,-]+$/.test(part))) return { kind: 'invalid' };
  const p = new URLSearchParams(q);
  for (const k of ['v', 'edition', 'm', 'h']) if (p.getAll(k).length > 1) return { kind: 'invalid' };
  const version = p.get('v'), edition = p.get('edition'), raw = p.get('m'), hope = p.get('h');
  if (!version || !/^[1-9][0-9]*$/.test(version) || !edition || !/^\d{4}-\d{2}-\d{2}-v[1-9][0-9]*$/.test(edition) || !raw)
    return { kind: 'invalid' };
  if (version !== '1' || (edition !== VERSION && edition !== PREVIOUS_CAPSULE_VERSION && edition !== CURRENT_CAPSULE_VERSION))
    return { kind: 'unsupported' };
  const record = createCapsule(raw.split(','), hope, edition as CapsuleVersion);
  return record ? { kind: 'shared', record } : { kind: 'invalid' };
}

export function createCapsule(
  ids: readonly string[],
  hopeId: string | null,
  contentVersion: CapsuleVersion = CURRENT_CAPSULE_VERSION,
): CapsuleRecord | null {
  const [a, b, c] = ids;
  const validIds =
    contentVersion === CURRENT_CAPSULE_VERSION
      ? ids.every((id) => momentById.has(id))
      : ids.every((id) => Object.hasOwn(legacyMoments, id));
  if (
    ids.length !== 3 ||
    !a || !b || !c ||
    new Set(ids).size !== 3 ||
    !validIds ||
    (hopeId !== null && !HOPES.some((h) => h.id === hopeId))
  )
    return null;
  return {
    schemaVersion: 1,
    contentVersion,
    eventIds: [a, b, c],
    hopeId,
    layoutVersion: contentVersion === CURRENT_CAPSULE_VERSION ? 2 : 1,
  };
}

export function capsuleHash(r: CapsuleRecord): string {
  return `#/capsule?v=${r.schemaVersion}&edition=${r.contentVersion}&m=${r.eventIds.join(',')}${r.hopeId ? `&h=${r.hopeId}` : ''}`;
}

export type LetterParagraph = { kind: 'text' | 'heading'; text: string };
export type Composed = { paragraphs: readonly LetterParagraph[]; sources: readonly LetterSource[]; contentVersion: string };

export const PERSONAL_LIMIT = 180;

// Strips control/bidi characters, replaces unpaired surrogates, and hard-caps
// at the code-point limit. Applied on input; whitespace is only collapsed at export time.
export function limitPersonalLine(value: string): string {
  return Array.from(
    value
      .slice(0, 2 * PERSONAL_LIMIT)
      .replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/g, ' ')
      .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '\ufffd'),
  )
    .slice(0, PERSONAL_LIMIT)
    .join('');
}

export function personalLineForExport(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

const SPECIAL_TRIO = ['artemis-ii', 'speech-bci', 'sei-whale'];

function composeV3(r: CapsuleRecord, personalLine: string): Composed {
  const paragraphs: LetterParagraph[] = [
    { kind: 'text', text: 'Dear reader in 2126,' },
    {
      kind: 'text',
      text: 'I chose three moments from an unfinished year. They do not tell you everything about 2026. They tell you where I stopped to look.',
    },
    { kind: 'heading', text: 'What we witnessed' },
  ];
  const seen = new Set<string>();
  const sources: LetterSource[] = [];
  for (const id of r.eventIds) {
    const m = momentById.get(id);
    if (!m) continue;
    const short =
      id === 'speech-bci'
        ? 'Casey Harrell used an investigational speech interface at home. The study followed one participant.'
        : m.short;
    paragraphs.push({ kind: 'text', text: short.endsWith('.') ? short : `${short}.` });
    for (const cid of m.leadClaimIds) {
      const claim = claimById.get(cid);
      if (!claim) continue;
      for (const sid of claim.sourceIds) {
        if (seen.has(sid)) continue;
        const source: Source | undefined = sourceById.get(sid);
        if (!source) continue;
        seen.add(sid);
        sources.push({ id: source.id, institution: source.institution, url: source.url });
      }
    }
  }
  paragraphs.push({
    kind: 'text',
    text: SPECIAL_TRIO.every((id) => r.eventIds.includes(id))
      ? 'How far can we reach, how freely can we speak, and what can we keep alive?'
      : 'What will you see in these moments that I cannot yet see from here?',
  });
  const line = personalLineForExport(personalLine);
  if (line) {
    paragraphs.push({ kind: 'heading', text: 'A line from me' });
    paragraphs.push({ kind: 'text', text: line });
  }
  const hope = HOPES.find((h) => h.id === r.hopeId);
  if (hope) {
    paragraphs.push({ kind: 'heading', text: 'What I hope follows' });
    paragraphs.push({ kind: 'text', text: hope.sentence });
  }
  paragraphs.push({ kind: 'text', text: 'These are the moments I wanted to put in your hands.' });
  paragraphs.push({ kind: 'text', text: 'From 2026' });
  return { paragraphs, sources, contentVersion: r.contentVersion };
}

// Fixed composition for the frozen historical editions. Do not paraphrase.
function composeLegacy(r: CapsuleRecord): Composed {
  const paragraphs: LetterParagraph[] = [
    { kind: 'text', text: 'Dear reader in 2126,' },
    {
      kind: 'text',
      text: 'I am writing from a year I can only see in pieces. I chose three moments, not because they tell the whole story, but because each changes the scale at which I notice the world.',
    },
    { kind: 'heading', text: 'What we witnessed' },
  ];
  const seen = new Set<string>();
  const sources: LetterSource[] = [];
  for (const id of r.eventIds) {
    if (!Object.hasOwn(legacyMoments, id)) continue;
    const frozen = legacyMoments[id];
    if (!frozen) continue;
    paragraphs.push({ kind: 'text', text: frozen.text });
    for (const source of frozen.sources) {
      if (!seen.has(source.id)) {
        seen.add(source.id);
        sources.push(source);
      }
    }
  }
  paragraphs.push({
    kind: 'text',
    text: 'These moments sit beside one another without a single cause or a shared ending.',
  });
  const hope = HOPES.find((h) => h.id === r.hopeId);
  if (hope) {
    paragraphs.push({ kind: 'heading', text: 'What I hope follows' });
    paragraphs.push({
      kind: 'text',
      text: r.contentVersion === VERSION ? `May we find more ways to ${hope.label}.` : hope.sentence,
    });
  } else {
    paragraphs.push({
      kind: 'text',
      text: 'That is why I keep the questions beside the results rather than behind them.',
    });
  }
  paragraphs.push({
    kind: 'text',
    text: 'Whatever became of these possibilities, this is the small part of our unfinished year I chose to carry toward you.',
  });
  paragraphs.push({ kind: 'text', text: 'From 2026' });
  return { paragraphs, sources, contentVersion: r.contentVersion };
}

export function compose(r: CapsuleRecord, personalLine = ''): Composed {
  if (r.contentVersion === CURRENT_CAPSULE_VERSION) return composeV3(r, personalLine);
  return composeLegacy(r);
}

// Identical on any host: no origin or URL is appended.
export function letterText(c: Composed): string {
  return (
    c.paragraphs.map((p) => p.text).join('\n\n') +
    `\n\nEdition: ${c.contentVersion} · coverage through 6 December 2026\nSources\n${c.sources.map((s) => `${s.institution} — ${s.url}`).join('\n')}\n`
  );
}
