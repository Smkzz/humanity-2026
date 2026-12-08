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

const DATE_BASIS: Readonly<Record<string, string>> = {
  'Crewed lunar flyby': 'Lunar flyby',
  'Study publication': 'Study published',
  'FDA regulatory decision': 'FDA decision',
  'Proof announcement': 'Announced',
  'Research announcement': 'Announced',
  'Catalogue release': 'Catalogue released',
  'Red List reassessment': 'Reassessed',
  'Treaty entry into force': 'Entered into force',
  'First generic shipments arrived': 'Shipments arrived',
  'WHO validation announced': 'Validation announced',
  'Observed solar eclipse': 'Eclipse observed',
  'Ember analysis published': 'Analysis published',
  'Provisional assessment': 'Provisional assessment',
  'Survey start announced': 'Announced',
  'On-site transport demonstration': 'On-site demonstration',
  'Joint public disclosure': 'Public disclosure',
  'Olympic sporting result': 'Olympic result',
  'Paralympic sporting result': 'Paralympic result',
  'Youth Olympic Games closing': 'Games closed',
  'Men’s World Cup final': 'World Cup final',
  'UNESCO announcement': 'Announced',
};

export function conciseDateBasis(reason: string): string {
  return DATE_BASIS[reason] ?? reason;
}
