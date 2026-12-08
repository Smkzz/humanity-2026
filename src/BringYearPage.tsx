import { useEffect, useRef, useState } from 'react';
import { MAX_BYTES, MAX_EVENTS, importedText, parseImportedYear, spotlight, spotlightIndices } from './bringYear';
import type { ImportedYear } from './bringYear';
import { niceDate } from './content';
import { downloadBlob } from './download';

const STEP_TITLES = ['Opening moment', 'Middle moment', 'Closing moment'] as const;

const POSITION_WHY = [
  'This is the first event in your file, ordered by date.',
  'This is a middle event when ordered by date. With an even number of events, this is the earlier of the two middle entries.',
  'This is the last event in your file, ordered by date.',
];

const CUSTOM_WHY = [
  'The first of your three choices, in date order.',
  'The second of your three choices, in date order.',
  'The third of your three choices, in date order.',
];

export default function BringYear() {
  const [year, setYear] = useState<ImportedYear | null>(null);
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [highlights, setHighlights] = useState<readonly [number, number, number] | null>(null);
  const [draft, setDraft] = useState<number[] | null>(null);
  const pickerTrigger = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const mounted = useRef(false);

  // move focus to the screen heading whenever the screen changes after import;
  // never on the initial mount or on each checkbox toggle
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (restoreFocus.current) {
      restoreFocus.current = false;
      pickerTrigger.current?.focus();
      return;
    }
    heading.current?.focus();
  }, [step, year, draft !== null]);

  const onFile = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (!file || busy) return;
    setBusy(true);
    setError('');
    setStatus('');
    try {
      if (file.size === 0 || file.size > MAX_BYTES) {
        throw new Error('The file must be between 1 byte and 128 KiB.');
      }
      const buffer = await file.arrayBuffer();
      let text: string;
      try {
        text = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
      } catch {
        throw new Error('Save the file as UTF-8 JSON and try again.');
      }
      const parsed = parseImportedYear(text);
      setYear(parsed);
      setStep(0);
      setHighlights(null);
      setDraft(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The file could not be read.');
      input.value = '';
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  const reset = () => {
    setYear(null);
    setStep(0);
    setError('');
    setStatus('');
    setHighlights(null);
    setDraft(null);
    heading.current?.focus();
  };

  const openPicker = () => {
    if (!year) return;
    setDraft([...(highlights ?? spotlightIndices(year.events.length))]);
  };

  const cancelPicker = () => {
    restoreFocus.current = true;
    setDraft(null);
  };

  const commitPicker = () => {
    if (!draft || draft.length !== 3) return;
    const sorted = [...draft].sort((a, b) => a - b) as [number, number, number];
    setHighlights(sorted);
    setDraft(null);
    setStep(0);
  };

  const onText = () => {
    if (!year) return;
    try {
      downloadBlob(new Blob([importedText(year)], { type: 'text/plain' }), 'my-year.txt');
      setStatus('Text download started. Review the file before sharing — it may contain private details.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The text file could not be created.');
    }
  };

  const onPng = async () => {
    if (!year || busy) return;
    setBusy(true);
    setError('');
    try {
      const { makeYearPng } = await import('./exportYearCard');
      const blob = await makeYearPng(year, highlights ?? undefined);
      downloadBlob(blob, 'my-year.png');
      setStatus('Image download started. Review the file before sharing — it may contain private details.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The image could not be created.');
    } finally {
      setBusy(false);
    }
  };

  const spots = year ? spotlight(year.events, highlights ?? spotlightIndices(year.events.length)) : null;

  return (
    <div className="bring-page" aria-busy={busy || undefined}>
      {!year && (
        <section className="bring-import">
          <p className="eyebrow">BRING YOUR OWN YEAR · USER SUPPLIED · NOT INDEPENDENTLY VERIFIED</p>
          <h1 ref={heading} tabIndex={-1}>
            A year only you could tell.
          </h1>
          <p>
            Bring your moments, choose what matters, and leave with a card. Download the template or use your own
            JSON file. The file is parsed in your browser and stays in this page's memory. It is never uploaded,
            never stored, and never put into a link. Leaving this page or reloading clears it.
          </p>
          <p>
            There is no shareable link for what you import. If you want to pass it on, download the card or text and
            review it for private details first — what you share is your choice.
          </p>
          <p>
            <a href={`${import.meta.env.BASE_URL}my-year-template.json`} download>
              Download JSON template
            </a>
          </p>
          <p className="muted">The template uses illustrative examples. Replace them with your own events.</p>
          <details className="format-details">
            <summary>JSON format and limits</summary>
            <div className="format-body">
              <ul>
                <li>Top-level exactly <code>version</code> (the number 1) and <code>events</code>.</li>
                <li>Between 3 and {MAX_EVENTS} events, all in the same calendar year (years 1000–9999).</li>
                <li>Each event: <code>date</code> (YYYY-MM-DD, a real calendar date), <code>title</code> (up to 60 characters, one line), <code>description</code> (up to 240 characters, one line), optional <code>sourceUrl</code> (absolute http/https link, no credentials, up to 512 characters).</li>
                <li>File size up to 128 KiB, UTF-8 text.</li>
                <li>Use only data you have the right to use — your own moments.</li>
              </ul>
            </div>
          </details>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const input = e.currentTarget.querySelector<HTMLInputElement>('input[type=file]');
              if (input) void onFile(input);
            }}
          >
            <label className="file-label" htmlFor="bring-file">
              Your year file (.json)
            </label>
            <input
              id="bring-file"
              type="file"
              accept=".json,application/json"
              required
              disabled={busy}
            />
            <button className="btn primary" type="submit" disabled={busy}>
              Import my year
            </button>
          </form>
          {error && (
            <p ref={errorRef} role="alert" tabIndex={-1} className="import-error">
              {error}
            </p>
          )}
          {status && <p className="muted" role="status">{status}</p>}
        </section>
      )}

      {year && spots && draft === null && step < 3 && (
        <section className="bring-moment">
          <p className="eyebrow">USER SUPPLIED · NOT INDEPENDENTLY VERIFIED</p>
          <p className="eyebrow">{`0${step + 1} / 04`}</p>
          <h1 ref={heading} tabIndex={-1}>
            {STEP_TITLES[step]}
          </h1>
          <p className="muted">{highlights ? CUSTOM_WHY[step] : POSITION_WHY[step]}</p>
          <article className="bring-spotlight">
            <p className="eyebrow">
              <time dateTime={spots[step].date}>{niceDate(spots[step].date)}</time>
            </p>
            <h2>{spots[step].title}</h2>
            <p>{spots[step].description}</p>
            {spots[step].sourceUrl && (
              <p className="muted">
                Source (user supplied):{' '}
                <a href={spots[step].sourceUrl} target="_blank" rel="noreferrer noopener">
                  {spots[step].sourceUrl}
                </a>
              </p>
            )}
          </article>
          <p className="muted">
            {year.events.length} events in your file, from{' '}
            <time dateTime={year.events[0].date}>{niceDate(year.events[0].date)}</time> to{' '}
            <time dateTime={year.events[year.events.length - 1].date}>
              {niceDate(year.events[year.events.length - 1].date)}
            </time>
            .
          </p>
          <p className="muted">
            By default you get the first, a middle, and the last event.{' '}
            <button type="button" className="text-button" ref={pickerTrigger} onClick={openPicker}>
              Choose my three
            </button>{' '}
            any time.
          </p>
          <div className="hero-cta">
            {step > 0 && (
              <button type="button" className="btn secondary" onClick={() => setStep(step - 1)}>
                Back
              </button>
            )}
            {step < 2 ? (
              <button type="button" className="btn primary" onClick={() => setStep(step + 1)}>
                Next moment
              </button>
            ) : (
              <button type="button" className="btn primary" onClick={() => setStep(3)}>
                Reveal my card
              </button>
            )}
          </div>
          {status && <p className="muted" role="status">{status}</p>}
        </section>
      )}

      {year && spots && draft === null && step === 3 && (
        <section className="bring-card">
          <p className="eyebrow">USER SUPPLIED · NOT INDEPENDENTLY VERIFIED</p>
          <p className="eyebrow">04 / 04</p>
          <h1 ref={heading} tabIndex={-1}>
            Your year card
          </h1>
          <div className="year-preview" aria-label="Preview of your downloadable year card">
            <p className="year-preview-kicker">Bring your own year · user supplied</p>
            <p className="year-preview-title">My year · {year.events[0].date.slice(0, 4)}</p>
            <ol>
              {spots.map((m, i) => (
                <li key={i}>
                  <time dateTime={m.date}>{m.date}</time> <span>{m.title}</span>
                </li>
              ))}
            </ol>
            <p className="year-preview-foot">User supplied · not independently verified</p>
          </div>
          <p className="muted">
            The text file carries all {year.events.length} events with descriptions and any source links. The image
            carries the three moments above. Review either one for private details before sharing — nothing here is
            uploaded or linked automatically.
          </p>
          <p className="muted">
            By default you get the first, a middle, and the last event.{' '}
            <button type="button" className="text-button" ref={pickerTrigger} onClick={openPicker} disabled={busy}>
              Choose my three
            </button>{' '}
            any time.
          </p>
          <div className="hero-cta">
            <button type="button" className="btn primary" onClick={onText} disabled={busy}>
              Download text
            </button>
            <button type="button" className="btn primary" onClick={() => void onPng()} disabled={busy}>
              Download PNG
            </button>
            <button type="button" className="btn secondary" onClick={reset} disabled={busy}>
              Import another file
            </button>
          </div>
          {error && (
            <p ref={errorRef} role="alert" tabIndex={-1} className="import-error">
              {error}
            </p>
          )}
          {status && <p className="muted" role="status">{status}</p>}
        </section>
      )}

      {year && draft !== null && (
        <section className="bring-picker">
          <p className="eyebrow">USER SUPPLIED · NOT INDEPENDENTLY VERIFIED</p>
          <h1 ref={heading} tabIndex={-1}>
            Choose my three
          </h1>
          <p className="muted">
            By default you get the first, a middle, and the last event. Choose different highlights any time.
          </p>
          <fieldset className="picker-list">
            <legend>Pick three highlights</legend>
            {year.events.map((e, i) => {
              const checked = draft.includes(i);
              const disabled = !checked && draft.length >= 3;
              return (
                <label key={i} className={disabled ? 'picker-row disabled' : 'picker-row'}>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={() =>
                      setDraft((d) => {
                        if (!d) return d;
                        return checked ? d.filter((x) => x !== i) : [...d, i];
                      })
                    }
                  />
                  <time dateTime={e.date}>{e.date}</time> <span>{e.title}</span>
                </label>
              );
            })}
          </fieldset>
          {draft.length >= 3 && <p className="muted">Remove one choice to select another.</p>}
          <div className="hero-cta">
            <button type="button" className="btn primary" disabled={draft.length !== 3} onClick={commitPicker}>
              Use these highlights
            </button>
            <button type="button" className="btn secondary" onClick={cancelPicker}>
              Cancel
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
