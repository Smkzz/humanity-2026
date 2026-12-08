import { expect, test } from '@playwright/test';
import { approved, claimById, momentById, sourceById } from '../src/content';
import { CUTOFF, claims, fragments, moments, scenes, sources } from '../src/edition';

test.describe('edition data integrity', () => {
  test('ids are unique within each collection', () => {
    for (const [name, ids] of [
      ['sources', sources.map((s) => s.id)],
      ['claims', claims.map((c) => c.id)],
      ['moments', moments.map((m) => m.id)],
      ['scenes', scenes.map((s) => s.id)],
      ['fragments', fragments.map((f) => f.id)],
    ] as const) {
      expect(new Set(ids).size, `${name} ids must be unique`).toBe(ids.length);
    }
  });

  test('approved moments are sorted by displayDate then id', () => {
    const keys = approved.map((m) => `${m.displayDate}/${m.id}`);
    expect(keys).toEqual([...keys].sort());
    expect(keys.length).toBeGreaterThan(0);
  });

  test('all dates are valid and nothing is after the cutoff', () => {
    const cutoff = new Date(CUTOFF + 'T23:59:59Z').getTime();
    for (const m of moments) {
      expect(Number.isNaN(Date.parse(m.displayDate)), `${m.id} displayDate`).toBe(false);
      expect(Date.parse(m.displayDate), m.id).toBeGreaterThanOrEqual(Date.parse('2026-01-01'));
      expect(Date.parse(m.displayDate), m.id).toBeLessThanOrEqual(cutoff);
      expect(m.dateReason.trim(), m.id).not.toBe('');
      for (const d of [m.eventDate, m.publicationDate]) {
        if (d) {
          expect(Number.isNaN(Date.parse(d)), `${m.id} date ${d}`).toBe(false);
          expect(new Date(d).getTime(), `${m.id} ${d} after cutoff`).toBeLessThanOrEqual(cutoff);
        }
      }
    }
    for (const s of sources) {
      expect(Number.isNaN(Date.parse(s.checkedOn)), `${s.id} checkedOn`).toBe(false);
      // source checks are at least as recent as the coverage cutoff
      expect(new Date(s.checkedOn).getTime(), `${s.id} checked before cutoff`).toBeGreaterThanOrEqual(
        new Date(CUTOFF + 'T00:00:00Z').getTime(),
      );
      if (s.publicationDate) {
        expect(new Date(s.publicationDate).getTime(), `${s.id} published after cutoff`).toBeLessThanOrEqual(cutoff);
      }
    }
  });

  test('reference integrity across claims, moments, fragments and scenes', () => {
    for (const c of claims) {
      for (const sid of c.sourceIds) expect(sourceById.has(sid), `claim ${c.id} source ${sid}`).toBe(true);
    }
    for (const m of moments) {
      for (const cid of m.leadClaimIds) expect(claimById.has(cid), `moment ${m.id} claim ${cid}`).toBe(true);
    }
    for (const f of fragments) {
      expect(momentById.has(f.eventId), `fragment ${f.id} event ${f.eventId} approved`).toBe(true);
      for (const cid of f.claimIds) expect(claimById.has(cid), `fragment ${f.id} claim ${cid}`).toBe(true);
    }
    expect(scenes.length).toBe(6);
    for (const s of scenes) {
      expect(momentById.has(s.leadEventId), `scene ${s.id} lead`).toBe(true);
      for (const rid of s.related) expect(momentById.has(rid), `scene ${s.id} related ${rid}`).toBe(true);
      expect(s.steps.length).toBeGreaterThan(0);
      for (const step of s.steps) {
        expect(step.label.length).toBeGreaterThan(0);
        expect(step.text.length).toBeGreaterThan(0);
      }
    }
  });

  test('fragment text begins with the exact text of its lead claim', () => {
    for (const f of fragments) {
      const firstClaim = claimById.get(f.claimIds[0]);
      expect(firstClaim, `fragment ${f.id} first claim`).toBeTruthy();
      expect(
        f.text.startsWith(firstClaim!.statement),
        `fragment ${f.id} must begin with its claim text`,
      ).toBe(true);
    }
  });

  test('sources were checked on or after their publication date', () => {
    for (const s of sources) {
      if (!s.publicationDate) continue;
      expect(
        new Date(s.checkedOn).getTime() >= new Date(s.publicationDate).getTime(),
        `${s.id} checked ${s.checkedOn} before publication ${s.publicationDate}`,
      ).toBe(true);
    }
  });
});
