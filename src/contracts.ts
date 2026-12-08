export type Theme = 'Space' | 'Health' | 'Ideas' | 'Planet' | 'Shared life';
export type EvidenceType =
  | 'Mission record'
  | 'Peer-reviewed study'
  | 'Regulatory decision'
  | 'Formal verification'
  | 'Institutional announcement'
  | 'Assessment'
  | 'Treaty record'
  | 'Official result';
export type Source = {
  id: string;
  url: string;
  institution: string;
  publicationDate: string | null;
  checkedOn: string;
  retrieval: 'retrieved' | 'alternate';
  note: string;
  correction?: string;
};
export type Claim = {
  id: string;
  statement: string;
  sourceIds: readonly string[];
  evidenceType: EvidenceType;
  stage: 'Established' | 'Independently checked' | 'Reported' | 'Preliminary' | 'Unresolved';
  role: 'Observation' | 'Measured result' | 'Inference' | 'Editorial reflection';
  qualifiers: readonly string[];
};
export type Moment = {
  id: string;
  title: string;
  theme: Theme;
  eventDate: string | null;
  publicationDate: string | null;
  observationPeriod: string | null;
  datePrecision: 'day' | 'month' | 'year';
  displayDate: string;
  dateReason: string;
  leadClaimIds: readonly string[];
  limitations: readonly string[];
  geography: string;
  placement: string;
  status: 'approved' | 'candidate' | 'held';
  why: string;
  short: string;
};
export type Fragment = {
  id: string;
  eventId: string;
  text: string;
  claimIds: readonly string[];
  qualifiers: readonly string[];
};
export type Scene = {
  id: string;
  title: string;
  leadEventId: string;
  narration: readonly string[];
  related: readonly string[];
  visual: 'earth' | 'speech' | 'math' | 'stars' | 'whale' | 'access';
  description: string;
  seconds: number;
  steps: readonly { label: string; text: string }[];
};
export type Asset = {
  path: string;
  url: string;
  creator: string;
  credit: string;
  reuse: string;
  licenseUrl: string;
  modification: string;
  depiction: 'actual event' | 'archival' | 'illustrative';
  depictedDate: string | null;
  outcome: string;
};
export type CapsuleRecord = {
  schemaVersion: 1;
  contentVersion: string;
  eventIds: readonly [string, string, string];
  hopeId: string | null;
  layoutVersion: 1 | 2;
};
