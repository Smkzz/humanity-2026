import { useEffect, useMemo, useState } from 'react';
import type { CapsuleRecord } from './contracts';
import { HOPES, PERSONAL_LIMIT, SUGGESTED, capsuleHash, compose, createCapsule, letterText, limitPersonalLine, parseCapsule } from './capsuleModel';
import PortraitLetter from './PortraitLetter';
import { conciseDateBasis, momentById, niceDate } from './content';
import { downloadBlob } from './download';
import { VERSION } from './edition';

const HOPE_KEY = `humanity-2026-hope-${VERSION}`;

function loadHope(): string | null {
  try {
    const raw = window.localStorage.getItem(HOPE_KEY);
    return raw && HOPES.some((h) => h.id === raw) ? raw : null;
  } catch {
    return null;
  }
}

function saveHope(id: string | null): void {
  try {
    if (id) window.localStorage.setItem(HOPE_KEY, id);
    else window.localStorage.removeItem(HOPE_KEY);
  } catch {
    /* optional storage only */
  }
}

function shareUrlFor(record: CapsuleRecord): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = capsuleHash(record);
  return url.toString();
}

function projectUrl(): string {
  return `${window.location.origin}${window.location.pathname}`;
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to textarea approach */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export function LetterView({ record }: { record: CapsuleRecord }) {
  const composed = useMemo(() => compose(record), [record]);
  const shareUrl = shareUrlFor(record);
  const [status, setStatus] = useState('');

  const text = letterText(composed);

  const copyLetter = async () => {
    const ok = await copyText(text);
    setStatus(
      ok
        ? 'Letter copied to the clipboard.'
        : 'Copying did not work here — the letter text above can be selected and copied manually.',
    );
  };

  const copyShare = async () => {
    const ok = await copyText(shareUrl);
    setStatus(
      ok
        ? 'Share link copied to the clipboard.'
        : 'Copying did not work here — the share link field can be copied manually.',
    );
  };

  const downloadText = () => {
    try {
      downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), 'humanity-2026-letter.txt');
      setStatus('Letter text download started.');
    } catch {
      setStatus('The download could not be prepared in this browser.');
    }
  };

  const downloadPng = async () => {
    try {
      const { makeCapsulePng } = await import('./exportCard');
      const blob = await makeCapsulePng(record, projectUrl());
      downloadBlob(blob, 'humanity-2026-letter.png');
      setStatus('Image download started.');
    } catch {
      setStatus('The image could not be prepared in this browser — the text version above remains available.');
    }
  };

  const shareNative = async () => {
    try {
      await navigator.share({
        title: 'HUMANITY, 2026 — A letter to 2126',
        text: 'Three moments to carry forward',
        url: shareUrl,
      });
    } catch {
      setStatus('Sharing was not completed — the link remains available to copy.');
    }
  };

  return (
    <section className="letter" aria-label="Composed letter">
      <h2 tabIndex={-1} id="letter-heading">
        A letter to 2126
      </h2>
      <div data-testid="letter-body" className="letter-body">
        {composed.paragraphs.map((p, i) =>
          p.kind === 'heading' ? <h3 key={i}>{p.text}</h3> : <p key={i}>{p.text}</p>,
        )}
      </div>
      <h3>Sources</h3>
      <ul className="letter-sources">
        {composed.sources.map((s) => (
          <li key={s.id}>
            <a href={s.url} target="_blank" rel="noreferrer">
              {s.institution} — {s.url}
            </a>
          </li>
        ))}
      </ul>

      <div className="share-row">
        <label htmlFor="share-link-input">Share link</label>
        <input
          id="share-link-input"
          data-testid="share-link"
          readOnly
          value={shareUrl}
          onFocus={(e) => e.target.select()}
        />
      </div>

      <div className="export-row">
        <button type="button" onClick={copyLetter}>
          Copy letter
        </button>
        <button type="button" onClick={downloadText}>
          Download text
        </button>
        <button type="button" onClick={downloadPng}>
          Download PNG
        </button>
        <button type="button" onClick={copyShare}>
          Copy share link
        </button>
        {typeof navigator.share === 'function' && (
          <button type="button" onClick={shareNative}>
            Share…
          </button>
        )}
      </div>
      <p className="capsule-status" role="status" aria-live="polite">
        {status}
      </p>
    </section>
  );
}

function CapsuleItem({
  id,
  readonly = false,
  compact = false,
  onToggle,
  onOpenEvidence,
}: {
  id: string;
  readonly?: boolean;
  compact?: boolean;
  onToggle?: (id: string) => void;
  onOpenEvidence: (id: string) => void;
}) {
  const m = momentById.get(id);
  if (!m) return null;
  return (
    <li className={compact ? 'capsule-item compact-pick' : 'capsule-item'}>
      {!compact && (
        <p className="eyebrow">
          {m.theme} · <time dateTime={m.displayDate}>{niceDate(m.displayDate)}</time> · {conciseDateBasis(m.dateReason)}
        </p>
      )}
      <h3>{m.title}</h3>
      {!compact && <p>{m.short}</p>}
      <div className="card-actions">
        <button type="button" className="evidence-open" onClick={() => onOpenEvidence(m.id)}>
          Evidence &amp; sources
        </button>
        {!readonly && onToggle && (
          <button
            type="button"
            className="carry carried"
            aria-label={`Remove ${m.title} from your capsule`}
            onClick={() => onToggle(m.id)}
          >
            Remove
          </button>
        )}
      </div>
    </li>
  );
}

export default function Capsule({
  ids,
  toggle,
  openEvidence,
  hash,
  suggest,
}: {
  ids: readonly string[];
  toggle: (id: string) => void;
  openEvidence: (id: string) => void;
  hash: string;
  suggest: () => void;
}) {
  const parsed = useMemo(() => parseCapsule(hash), [hash]);
  const [hopeId, setHopeId] = useState<string | null>(loadHope);
  const [personalLine, setPersonalLine] = useState('');
  const [revealedKey, setRevealedKey] = useState<string | null>(null);

  // the draft record is computed unconditionally so hook order never
  // depends on the link kind
  const record = useMemo(
    () => (ids.length === 3 ? createCapsule(ids, hopeId) : null),
    [ids.join(','), hopeId],
  );

  // the personal line lives only in this component's memory — never in the
  // link, storage, or anywhere else — and leaving the draft erases it
  useEffect(() => {
    if (parsed.kind !== 'draft') {
      setPersonalLine('');
      setRevealedKey(null);
    }
  }, [parsed.kind]);

  // editing anything after a reveal hides the stale render: neither text
  // nor pixels may transiently show a different note
  const draftKey = `${ids.join(',')}|${hopeId ?? ''}|${personalLine}`;
  const letterVisible = revealedKey !== null && revealedKey === draftKey && record !== null;

  // stable focus on reveal, no arbitrary timeout
  useEffect(() => {
    if (letterVisible) document.getElementById('letter-heading')?.focus();
  }, [letterVisible]);

  const pickHope = (id: string | null) => {
    setHopeId(id);
    saveHope(id);
  };

  if (parsed.kind === 'invalid' || parsed.kind === 'unsupported') {
    return (
      <div className="capsule">
        <h1>This capsule link cannot be opened</h1>
        <p>
          {parsed.kind === 'invalid'
            ? 'The link is malformed, incomplete, or does not name three distinct moments of this edition.'
            : 'The link was made for a different edition or version of this capsule format.'}
        </p>
        <p>
          <a className="btn primary" href="#/capsule">
            Start a new capsule
          </a>
        </p>
      </div>
    );
  }

  if (parsed.kind === 'shared') {
    const record = parsed.record;
    const hope = HOPES.find((h) => h.id === record.hopeId);
    const isV3 = record.layoutVersion === 2;
    return (
      <div className="capsule">
        <p className="eyebrow">A shared capsule</p>
        <h1>Three moments carried forward</h1>
        <p>
          This link carries three moments from the 2026 edition{hope ? `, with the hope to ${hope.label}` : ''}. This letter is
          composed locally in your browser — nothing was sent anywhere to open it.
        </p>
        {isV3 && (
          <p className="muted">
            This link shares choices and an optional preset hope. It does not include a personal message.
          </p>
        )}
        {isV3 && <PortraitLetter record={record} shareUrl={shareUrlFor(record)} copyText={copyText} />}
        <ul className="capsule-list">
          {record.eventIds.map((id) => (
            <CapsuleItem key={id} id={id} readonly onOpenEvidence={openEvidence} />
          ))}
        </ul>
        {hope && (
          <p className="hope-note">
            Hope carried with this capsule: <strong>{hope.label}</strong>
          </p>
        )}
        {!isV3 && (
          <>
            <p className="muted historical-note">
              This is a historical export. The evidence panels use the current, corrected source labels.
            </p>
            <LetterView record={record} />
          </>
        )}
        <p>
          <a className="text-link" href="#/capsule">
            Start my own capsule
          </a>
        </p>
      </div>
    );
  }

  // Draft
  const slots: (string | null)[] = [ids[0] ?? null, ids[1] ?? null, ids[2] ?? null];
  const suggestedTitles = SUGGESTED.map((id) => momentById.get(id)?.title ?? id);
  const full = ids.length === 3;
  const pickedHope = HOPES.find((h) => h.id === hopeId);

  return (
    <div className="capsule">
      <p className="eyebrow">Carry forward</p>
      <h1>{full ? 'You chose these three moments.' : 'Your capsule'}</h1>
      {full ? (
        <p>
          These will go in your letter. You can still change them in the <a href="#/year">atlas</a>.
        </p>
      ) : (
        <p>
          Choose three moments to carry toward 2126. Revisit the <a href="#/year">atlas</a> or the{' '}
          <a href="#/">journey</a> to add or change your picks — they stay on this device unless you share the link.
        </p>
      )}

      {ids.length === 0 && (
        <section className="suggested" aria-label="Suggested trio">
          <h2 className="eyebrow">A suggested trio</h2>
          <p>A starting point, if you prefer to choose all three together:</p>
          <ul>
            {suggestedTitles.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <button type="button" className="btn primary" onClick={suggest}>
            Use suggested trio
          </button>
        </section>
      )}

      <ol className={full ? 'capsule-list draft-slots complete' : 'capsule-list draft-slots'}>
        {slots.map((id, i) =>
          id ? (
            <CapsuleItem key={id} id={id} compact={full} onToggle={toggle} onOpenEvidence={openEvidence} />
          ) : (
            <li key={`empty-${i}`} className="capsule-item empty-slot">
              <p>Slot {i + 1} — empty. Carry a moment from the atlas or journey to fill it.</p>
            </li>
          ),
        )}
      </ol>

      <div className="personal-line-block">
        <label htmlFor="personal-line">
          What should someone in 2126 know about why you chose them?
        </label>
        <textarea
          id="personal-line"
          rows={3}
          value={personalLine}
          aria-describedby="personal-line-privacy"
          onChange={(e) => setPersonalLine(limitPersonalLine(e.target.value))}
        />
        <p className="muted personal-line-meta" id="personal-line-privacy">
          {Array.from(personalLine).length} / {PERSONAL_LIMIT} — Optional. This stays on this page. It appears in
          your downloaded card and letter, never in the share link.
        </p>
      </div>

      <details className="preset-hope">
        <summary>
          Choose a preset hope (optional)
          {pickedHope && <span className="preset-hope-current"> — {pickedHope.label}</span>}
        </summary>
        <fieldset className="hope-picker">
          <legend>Is there a hope you would send with them?</legend>
          <label className="hope-option">
            <input type="radio" name="hope" checked={hopeId === null} onChange={() => pickHope(null)} />
            Skip the hope
          </label>
          {HOPES.map((h) => (
            <label key={h.id} className="hope-option">
              <input type="radio" name="hope" checked={hopeId === h.id} onChange={() => pickHope(h.id)} />
              {h.label}
            </label>
          ))}
        </fieldset>
      </details>

      <button
        type="button"
        className="btn primary compose-btn"
        disabled={!record}
        onClick={() => setRevealedKey(draftKey)}
      >
        Reveal my letter
      </button>
      {!record && <p className="empty-note">The letter can be composed once all three slots are filled.</p>}

      {letterVisible && record && (
        <PortraitLetter record={record} personalLine={personalLine} shareUrl={shareUrlFor(record)} copyText={copyText} />
      )}
    </div>
  );
}
