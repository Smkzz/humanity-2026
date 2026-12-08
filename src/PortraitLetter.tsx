import { useEffect, useMemo, useRef, useState } from 'react';
import type { CapsuleRecord } from './contracts';
import { compose, letterText } from './capsuleModel';
import { momentById } from './content';
import { downloadBlob } from './download';

// The v3 letter view: portrait card first as the visual reward, then the
// readable letter text, sources in a disclosure, and the moments-only share
// link. The personal line never enters the link, storage, or telemetry.

export default function PortraitLetter({
  record,
  personalLine = '',
  shareUrl,
  copyText,
}: {
  record: CapsuleRecord;
  personalLine?: string;
  shareUrl: string;
  copyText: (text: string) => Promise<boolean>;
}) {
  const composed = useMemo(() => compose(record, personalLine), [record, personalLine]);
  const [pngUrl, setPngUrl] = useState<string | null>(null);
  const pngBlob = useRef<Blob | null>(null);
  const pngFile = useRef<File | null>(null);
  const [pngReady, setPngReady] = useState(false);
  const [canShareFile, setCanShareFile] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    setPngReady(false);
    setPngUrl(null);
    pngBlob.current = null;
    pngFile.current = null;
    setCanShareFile(false);
    (async () => {
      try {
        const { makePortraitPng } = await import('./exportPortrait');
        const url = new URL(window.location.href);
        url.hash = '';
        url.search = '';
        const blob = await makePortraitPng(record, personalLine, url.toString());
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        pngBlob.current = blob;
        pngFile.current = new File([blob], 'humanity-2026-letter.png', { type: 'image/png' });
        setPngUrl(objectUrl);
        setPngReady(true);
        try {
          const file = pngFile.current;
          setCanShareFile(
            typeof navigator.share === 'function' &&
              typeof navigator.canShare === 'function' &&
              navigator.canShare({ files: [file] }),
          );
        } catch {
          setCanShareFile(false);
        }
      } catch {
        if (!cancelled) setStatus('The portrait image could not be prepared — the letter text below remains available.');
      }
    })();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [record, personalLine]);

  const downloadText = () => {
    try {
      downloadBlob(new Blob([letterText(composed)], { type: 'text/plain;charset=utf-8' }), 'humanity-2026-letter.txt');
      setStatus('Letter text download started. Review it before sharing — it includes your own words if you wrote them.');
    } catch {
      setStatus('The download could not be prepared in this browser.');
    }
  };

  const downloadPng = () => {
    const blob = pngBlob.current;
    if (!blob) return;
    try {
      downloadBlob(blob, 'humanity-2026-letter.png');
      setStatus('Image download started. Review it before sharing — it includes your own words if you wrote them.');
    } catch {
      setStatus('The download could not be prepared in this browser.');
    }
  };

  const shareCard = async () => {
    const file = pngFile.current;
    if (!file) return;
    try {
      await navigator.share({
        files: [file],
        title: 'HUMANITY, 2026 — A letter to 2126',
      });
      setStatus('Card shared. It includes your personal sentence if you wrote one.');
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setStatus('Sharing was not completed — the download buttons remain available.');
    }
  };

  const copyShare = async () => {
    const ok = await copyText(shareUrl);
    setStatus(
      ok
        ? 'Moments link copied. It carries only the three moments and any preset hope — never your own words.'
        : 'Copying did not work here — the link field can be copied manually.',
    );
  };

  return (
    <section className="letter portrait-letter" aria-label="Composed letter">
      <h2 tabIndex={-1} id="letter-heading">
        A letter to 2126
      </h2>
      {pngUrl && (
        <div className="portrait-frame">
          <img
            src={pngUrl}
            width={1080}
            height={1350}
            alt={`Portrait letter to 2126, featuring ${record.eventIds.map((id) => momentById.get(id)?.title ?? id).join('; ')}. The letter below gives the text.`}
          />
        </div>
      )}
      <div className="export-row">
        <button type="button" onClick={downloadPng} disabled={!pngReady}>
          Download PNG
        </button>
        <button type="button" onClick={downloadText}>
          Download text
        </button>
        {canShareFile && (
          <button type="button" onClick={shareCard} disabled={!pngReady}>
            Share card…
          </button>
        )}
      </div>
      {canShareFile && <p className="muted share-note">Includes your personal sentence if you wrote one.</p>}

      <div className="share-row">
        <label htmlFor="share-link-input">Share these moments</label>
        <input
          id="share-link-input"
          data-testid="share-link"
          readOnly
          value={shareUrl}
          onFocus={(e) => e.target.select()}
        />
        <button type="button" onClick={copyShare}>
          Copy moments link
        </button>
      </div>
      <p className="muted share-note">
        This link includes only the three moments and any preset hope. It never includes your own words.
      </p>

      <div data-testid="letter-body" className="letter-body">
        {composed.paragraphs.map((p, i) =>
          p.kind === 'heading' ? <h3 key={i}>{p.text}</h3> : <p key={i}>{p.text}</p>,
        )}
      </div>

      <details className="letter-sources-details">
        <summary>Sources and evidence</summary>
        <ul className="letter-sources">
          {composed.sources.map((s) => (
            <li key={s.id}>
              <a href={s.url} target="_blank" rel="noreferrer">
                {s.institution} — {s.url}
              </a>
            </li>
          ))}
        </ul>
      </details>

      <p className="capsule-status" role="status" aria-live="polite">
        {status}
      </p>
    </section>
  );
}
