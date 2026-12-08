import type { CapsuleRecord, Source } from './contracts';
import { claimById, momentById, sourceById } from './content';
import { VERSION, fragments } from './edition';

export const SUGGESTED = ['artemis-ii', 'speech-bci', 'sei-whale'] as const;

// v1 remains the curated content edition; v2 distinguishes the composition
// edition whose hopes carry full sentences. Schema v=1 format is unchanged.
export const CURRENT_CAPSULE_VERSION = '2026-12-06-v2';
export type CapsuleVersion = typeof VERSION | typeof CURRENT_CAPSULE_VERSION;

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
  if (version !== '1' || (edition !== VERSION && edition !== CURRENT_CAPSULE_VERSION)) return { kind: 'unsupported' };
  const record = createCapsule(raw.split(','), hope, edition);
  return record ? { kind: 'shared', record } : { kind: 'invalid' };
}

export function createCapsule(
  ids: readonly string[],
  hopeId: string | null,
  contentVersion: CapsuleVersion = CURRENT_CAPSULE_VERSION,
): CapsuleRecord | null {
  const [a, b, c] = ids;
  if (
    ids.length !== 3 ||
    !a || !b || !c ||
    new Set(ids).size !== 3 ||
    !ids.every((id) => momentById.has(id)) ||
    (hopeId !== null && !HOPES.some((h) => h.id === hopeId))
  )
    return null;
  return { schemaVersion: 1, contentVersion, eventIds: [a, b, c], hopeId, layoutVersion: 1 };
}

export function capsuleHash(r: CapsuleRecord): string {
  return `#/capsule?v=${r.schemaVersion}&edition=${r.contentVersion}&m=${r.eventIds.join(',')}${r.hopeId ? `&h=${r.hopeId}` : ''}`;
}

export type LetterParagraph = { kind: 'text' | 'heading'; text: string };
export type Composed = { paragraphs: readonly LetterParagraph[]; sources: readonly Source[]; contentVersion: string };

// Fixed composition for this frozen edition. Do not paraphrase.
export function compose(r: CapsuleRecord): Composed {
  const paragraphs: LetterParagraph[] = [
    { kind: 'text', text: 'Dear reader in 2126,' },
    {
      kind: 'text',
      text: 'I am writing from a year I can only see in pieces. I chose three moments, not because they tell the whole story, but because each changes the scale at which I notice the world.',
    },
    { kind: 'heading', text: 'What we witnessed' },
  ];
  const seen = new Set<string>();
  const sources: Source[] = [];
  for (const id of r.eventIds) {
    const fragment = fragments.find((f) => f.eventId === id);
    if (!fragment) continue;
    paragraphs.push({ kind: 'text', text: fragment.text });
    for (const cid of fragment.claimIds) {
      const claim = claimById.get(cid);
      if (!claim) continue;
      for (const sid of claim.sourceIds) {
        if (seen.has(sid)) continue;
        const source = sourceById.get(sid);
        if (!source) continue;
        seen.add(sid);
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

// Identical on any host: no origin or URL is appended.
export function letterText(c: Composed): string {
  return (
    c.paragraphs.map((p) => p.text).join('\n\n') +
    `\n\nEdition: ${c.contentVersion} · coverage through 6 December 2026\nSources\n${c.sources.map((s) => `${s.institution} — ${s.url}`).join('\n')}\n`
  );
}
