import { claims, moments, sources } from './edition';

export const approved = moments
  .filter((m) => m.status === 'approved')
  .sort((a, b) => a.displayDate.localeCompare(b.displayDate) || a.id.localeCompare(b.id));

export const momentById = new Map(approved.map((m) => [m.id, m]));
export const sourceById = new Map(sources.map((s) => [s.id, s]));
export const claimById = new Map(claims.map((c) => [c.id, c]));

export function niceDate(date: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(date));
}
