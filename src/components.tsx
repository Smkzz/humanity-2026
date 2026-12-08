import { useEffect, useRef } from 'react';
import type { Moment } from './contracts';
import { claimById, conciseDateBasis, momentById, niceDate, sourceById } from './content';

export function CarryButton({
  id,
  carried,
  full,
  onToggle,
}: {
  id: string;
  carried: boolean;
  full: boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <button
      type="button"
      className={carried ? 'carry carried' : 'carry'}
      aria-pressed={full && !carried ? undefined : carried}
      aria-haspopup={full && !carried ? 'dialog' : undefined}
      onClick={() => onToggle(id)}
    >
      {carried ? 'Carried — remove' : full ? 'Swap into my letter' : 'Carry forward'}
    </button>
  );
}

export function MomentCard({
  moment,
  compact = false,
  carried,
  carryFull,
  onToggleCarry,
  onOpenEvidence,
}: {
  moment: Moment;
  compact?: boolean;
  carried: boolean;
  carryFull: boolean;
  onToggleCarry: (id: string) => void;
  onOpenEvidence: (id: string) => void;
}) {
  const leadClaims = moment.leadClaimIds
    .map((cid) => claimById.get(cid))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  return (
    <article className={compact ? 'moment-card compact' : 'moment-card'}>
      <p className="eyebrow">
        {moment.theme} · <time dateTime={moment.displayDate}>{niceDate(moment.displayDate)}</time>
      </p>
      <h3>{moment.title}</h3>
      <p className="date-reason">{compact ? conciseDateBasis(moment.dateReason) : moment.dateReason}</p>
      <p>{moment.short}</p>
      {leadClaims.length > 0 && (
        <div className="lead-claim">
          {leadClaims.map((c) => (
            <p key={c.id}>{c.statement}</p>
          ))}
        </div>
      )}
      {!compact && <p className="why">{moment.why}</p>}
      <div className="card-actions">
        <button type="button" className="evidence-open" onClick={() => onOpenEvidence(moment.id)}>
          Evidence &amp; sources
        </button>
        <CarryButton id={moment.id} carried={carried} full={carryFull && !carried} onToggle={onToggleCarry} />
      </div>
    </article>
  );
}

export function EvidenceDialog({
  momentId,
  dialogRef,
  onDismiss,
}: {
  momentId: string;
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  onDismiss: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const moment = momentById.get(momentId);

  useEffect(() => {
    closeRef.current?.focus();
  }, [momentId]);

  if (!moment) {
    return (
      <dialog ref={dialogRef} aria-labelledby="evidence-title" className="evidence" onCancel={(event) => { event.preventDefault(); onDismiss(); }}>
        <h2 id="evidence-title">Evidence</h2>
        <p>This record is not part of the approved edition.</p>
        <button type="button" ref={closeRef} onClick={onDismiss} className="close-btn">
          Close
        </button>
      </dialog>
    );
  }

  const claims = moment.leadClaimIds
    .map((cid) => claimById.get(cid))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const shownQualifiers = new Set(claims.flatMap((c) => [...c.qualifiers]));
  const unshownLimitations = moment.limitations.filter((l) => !shownQualifiers.has(l));

  return (
    <dialog ref={dialogRef} aria-labelledby="evidence-title" className="evidence" onCancel={(event) => { event.preventDefault(); onDismiss(); }}>
      <div className="evidence-head">
        <h2 id="evidence-title">Evidence — {moment.title}</h2>
        <button type="button" ref={closeRef} onClick={onDismiss} className="close-btn" aria-label="Close evidence panel">
          Close ✕
        </button>
      </div>

      <h3 className="sources-heading">Sources &amp; checks</h3>
      <dl className="evidence-dates">
        {moment.eventDate && (
          <>
            <dt>Event date</dt>
            <dd>
              {niceDate(moment.eventDate)} ({moment.datePrecision} precision)
            </dd>
          </>
        )}
        {moment.publicationDate && (
          <>
            <dt>Publication date</dt>
            <dd>{niceDate(moment.publicationDate)}</dd>
          </>
        )}
        {moment.observationPeriod && (
          <>
            <dt>Observation period</dt>
            <dd>{moment.observationPeriod}</dd>
          </>
        )}
        <dt>Basis for the date shown</dt>
        <dd>{moment.dateReason}</dd>
      </dl>

      {claims.map((claim) => (
        <section key={claim.id} className="evidence-claim">
          <p className="claim-statement">{claim.statement}</p>
          <p className="claim-meta">
            Stage: {claim.stage} · Evidence: {claim.evidenceType} · Role: {claim.role}
          </p>
          {claim.qualifiers.length > 0 && (
            <ul className="qualifiers">
              {claim.qualifiers.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          )}
          <ul className="source-links">
            {claim.sourceIds.map((sid) => {
              const source = sourceById.get(sid);
              if (!source) return null;
              return (
                <li key={sid}>
                  <a href={source.url} target="_blank" rel="noreferrer">
                    {source.institution}
                    {source.publicationDate ? ` — published ${niceDate(source.publicationDate)}` : ''}
                  </a>
                  <span className="check-note">
                    Checked {niceDate(source.checkedOn)} · {source.retrieval}. {source.note}
                    {source.correction ? ` Correction: ${source.correction}` : ''}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {unshownLimitations.length > 0 && (
        <section>
          <h3>Limitations</h3>
          <ul>
            {unshownLimitations.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </section>
      )}
    </dialog>
  );
}
