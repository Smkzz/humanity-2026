import { Fragment, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EarthImage, SceneArt, earthCredit } from './art';
import { cancelCue, playCue, quietSound, setSoundEnabled } from './audio';
import { CarryButton, EvidenceDialog, MomentCard } from './components';
import { SwapDialog } from './SwapDialog';
import { SUGGESTED } from './selection';
import { approved, claimById, momentById, niceDate, sourceById } from './content';
import type { EvidenceType, Theme } from './contracts';
import { CUTOFF, SCOPE, VERSION, assets, caseyQuote, closing, opening, scenes } from './edition';

const Capsule = lazy(() => import('./Capsule'));
const BringYear = lazy(() => import('./BringYearPage'));

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const THEMES: readonly Theme[] = ['Space', 'Health', 'Ideas', 'Planet', 'Shared life'];
const EVIDENCE_TYPES: readonly EvidenceType[] = [
  'Mission record', 'Peer-reviewed study', 'Regulatory decision', 'Formal verification',
  'Institutional announcement', 'Assessment', 'Treaty record', 'Official result',
];

type Route =
  | { page: 'opening' }
  | { page: 'journey'; sceneId: string }
  | { page: 'closing' }
  | { page: 'read' }
  | { page: 'year' }
  | { page: 'capsule' }
  | { page: 'bring' }
  | { page: 'about' };

const HASH_SCAN_CAP = 480;

function parseHash(hash: string): { route: Route; evidenceId: string | null } {
  const raw = hash.replace(/^#/, '');
  const scan = raw.length > HASH_SCAN_CAP ? raw.slice(0, HASH_SCAN_CAP) : raw;
  const [pathPart, queryPart] = scan.split('?');
  const path = pathPart.replace(/^\//, '');
  let evidenceId: string | null = null;
  if (raw.length <= HASH_SCAN_CAP && queryPart !== undefined) {
    for (const part of queryPart.split('&')) {
      if (part.startsWith('e=')) {
        const candidate = part.slice(2);
        if (momentById.has(candidate)) evidenceId = candidate;
      }
    }
  }
  const segments = path.split('/').filter(Boolean);
  let route: Route = { page: 'opening' };
  if (segments[0] === 'journey' && segments[1]) route = { page: 'journey', sceneId: segments[1] };
  else if (segments[0] === 'closing') route = { page: 'closing' };
  else if (segments[0] === 'read') route = { page: 'read' };
  else if (segments[0] === 'year') route = { page: 'year' };
  else if (segments[0] === 'capsule') route = { page: 'capsule' };
  else if (segments[0] === 'bring') route = { page: 'bring' };
  else if (segments[0] === 'about') route = { page: 'about' };
  return { route, evidenceId };
}

// Removes only the e= evidence parameter, preserving every other raw
// parameter (including duplicates or malformed pieces the capsule
// validator needs to see for itself).
function stripEvidence(hash: string): string {
  const idx = hash.indexOf('?');
  if (idx === -1) return hash;
  const path = hash.slice(0, idx);
  const query = hash.slice(idx + 1);
  const parts = query.split('&').filter((p) => !p.startsWith('e='));
  return parts.length > 0 ? `${path}?${parts.join('&')}` : path;
}

function withEvidence(hash: string, id: string): string {
  return `${hash}${hash.includes('?') ? '&' : '?'}e=${id}`;
}

function loadCarried(): string[] {
  try {
    const raw = window.localStorage.getItem('humanity-2026-carried');
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const x of parsed) {
      if (typeof x !== 'string' || seen.has(x) || !momentById.has(x)) continue;
      seen.add(x);
      out.push(x);
      if (out.length >= 3) break;
    }
    return out;
  } catch {
    return [];
  }
}

function saveCarried(ids: readonly string[]): void {
  try {
    window.localStorage.setItem('humanity-2026-carried', JSON.stringify(ids));
  } catch {
    /* storage unavailable — selection lives in memory only */
  }
}

function HeroImage() {
  return (
    <>
      <EarthImage className="hero-img" />
      <HeroCredit />
    </>
  );
}

function HeroCredit() {
  const credit = earthCredit();
  return (
    <p className="hero-credit">
      {credit ? (
        <>
          {credit.credit} ·{' '}
          <a href={credit.licenseUrl} target="_blank" rel="noreferrer">
            reuse terms
          </a>
        </>
      ) : (
        'Image: NASA'
      )}
    </p>
  );
}

// displayDate is the edition-facing ISO date; it decides calendar placement.
function monthOfDisplay(displayDate: string): number | null {
  const month = Number(displayDate.slice(5, 7));
  return month >= 1 && month <= 12 ? month - 1 : null;
}

export default function App() {
  const [hash, setHash] = useState(() => window.location.hash);
  const [carried, setCarried] = useState<string[]>(loadCarried);
  const [sound, setSound] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const mainRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const firstLoadRef = useRef(true);
  const lastRouteKeyRef = useRef('');
  const carriedRef = useRef(carried);
  const evidenceDismissPending = useRef(false);

  const { route, evidenceId } = useMemo(() => parseHash(hash), [hash]);

  useEffect(() => {
    const sync = () => { evidenceDismissPending.current = false; setHash(window.location.hash); };
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);

  const routeKey = route.page === 'journey' ? `journey/${route.sceneId}` : route.page;

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (firstLoadRef.current) {
      firstLoadRef.current = false;
      lastRouteKeyRef.current = routeKey;
      return;
    }
    if (lastRouteKeyRef.current !== routeKey) {
      lastRouteKeyRef.current = routeKey;
      setSwapCandidate(null);
      setMenuOpen(false);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      mainRef.current?.focus();
    }
  }, [routeKey]);

  // The hash owns the dialog. Closing it to follow history must not navigate again.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (evidenceId) {
      if (!dialog.open) dialog.showModal();
      quietSound(true);
    } else if (dialog.open) {
      dialog.close();
      quietSound(false);
      cancelCue();
      const opener = openerRef.current;
      if (opener?.isConnected) opener.focus();
      else mainRef.current?.focus();
    }
  }, [evidenceId]);

  const dismissEvidence = useCallback(() => {
    const current = window.location.hash;
    if (!parseHash(current).evidenceId || evidenceDismissPending.current) return;
    const state = history.state as { humanityEvidence?: boolean } | null;
    if (state?.humanityEvidence) {
      evidenceDismissPending.current = true;
      history.back();
    } else {
      history.replaceState(null, '', stripEvidence(current) || '#/');
      setHash(window.location.hash);
    }
  }, []);

  const openEvidence = useCallback((id: string) => {
    if (!momentById.has(id)) return;
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    history.pushState({ humanityEvidence: true }, '', withEvidence(window.location.hash, id));
    setHash(window.location.hash);
  }, []);

  const commitCarried = useCallback((next: string[], message: string) => {
    carriedRef.current = next;
    setCarried(next);
    saveCarried(next);
    setAnnouncement(message);
    playCue();
  }, []);

  const [swapCandidate, setSwapCandidate] = useState<string | null>(null);
  const swapOpenerRef = useRef<HTMLElement | null>(null);

  const dismissSwap = useCallback(() => {
    setSwapCandidate(null);
  }, []);

  // focus returns to the invoking button only after the dialog has unmounted;
  // while the modal exists, outside focus is blocked by the browser
  const prevSwapRef = useRef<string | null>(null);
  useEffect(() => {
    if (prevSwapRef.current && !swapCandidate) {
      const opener = swapOpenerRef.current;
      swapOpenerRef.current = null;
      if (opener && opener.isConnected) {
        opener.focus();
      } else {
        mainRef.current?.focus();
      }
    }
    prevSwapRef.current = swapCandidate;
  }, [swapCandidate]);

  const chooseSwap = useCallback(
    (outgoing: string) => {
      const incoming = swapCandidate;
      setSwapCandidate(null);
      if (!incoming) return;
      const prev = carriedRef.current;
      if (prev.length !== 3 || !prev.includes(outgoing) || prev.includes(incoming)) return;
      const next = prev.map((x) => (x === outgoing ? incoming : x));
      const oldTitle = momentById.get(outgoing)?.title ?? outgoing;
      const newTitle = momentById.get(incoming)?.title ?? incoming;
      commitCarried(next, `Swapped “${oldTitle}” for “${newTitle}”. Three of three carried.`);
    },
    [swapCandidate, commitCarried],
  );


  const toggleCarry = useCallback(
    (id: string) => {
      if (!momentById.has(id)) return;
      const prev = carriedRef.current;
      const title = momentById.get(id)?.title ?? id;
      if (prev.includes(id)) {
        const next = prev.filter((x) => x !== id);
        commitCarried(next, `Removed “${title}” from your capsule. ${next.length} of three carried.`);
        return;
      }
      if (prev.length >= 3) {
        swapOpenerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setSwapCandidate(id);
        setAnnouncement(`Choose which moment “${title}” should replace.`);
        return;
      }
      const next = [...prev, id];
      commitCarried(next, `Carrying “${title}”. ${next.length} of three carried.`);
    },
    [commitCarried],
  );

  const suggestCarried = useCallback(() => {
    if (carriedRef.current.length !== 0) return;
    const trio = SUGGESTED.filter((id) => momentById.has(id));
    if (trio.length !== 3) return;
    commitCarried([...trio], 'Carrying the suggested trio. Three of three carried.');
  }, [commitCarried]);

  const toggleSound = useCallback(() => {
    const next = !sound;
    setSound(next);
    setSoundEnabled(next);
    setAnnouncement(next ? 'Sound on. Quiet cues play on some interactions.' : 'Sound off.');
    if (next) playCue();
  }, [sound]);

  const firstScene = scenes[0];
  const journeyHref = firstScene ? `#/journey/${encodeURIComponent(firstScene.id)}` : '#/';
  const capsuleHashProp = hash.length > HASH_SCAN_CAP ? hash : stripEvidence(hash);

  return (
    <div className="shell">
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          mainRef.current?.focus();
        }}
      >
        Skip to content
      </a>
      <header
        className="masthead"
        onKeyDown={(e) => {
          if (e.key === 'Escape' && menuOpen) {
            e.stopPropagation();
            setMenuOpen(false);
            menuRef.current?.focus();
          }
        }}
      >
        <a className="brand" href="#/">
          <svg className="orbital" viewBox="0 0 32 32" aria-hidden="true">
            <circle cx="16" cy="16" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <ellipse cx="16" cy="16" rx="13" ry="5.5" fill="none" stroke="currentColor" strokeWidth="1" transform="rotate(-24 16 16)" />
            <circle cx="26.5" cy="10.5" r="1.6" fill="currentColor" />
          </svg>
          <span>HUMANITY, 2026</span>
        </a>
        <div className="mast-actions">
          <a
            href="#/capsule"
            className="mast-capsule"
            aria-label={`Carry forward, ${carried.length} of three moments`}
          >
            <span className="mast-capsule-label">Carry forward</span>
            <span className="mast-capsule-mobile" aria-hidden="true">Letter</span>{' '}
            <span className="capsule-count">{carried.length}/3</span>
          </a>
          <button
            type="button"
            ref={menuRef}
            className="mast-menu"
            aria-expanded={menuOpen}
            aria-controls="edition-nav"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>
        <nav
          className="mastnav"
          id="edition-nav"
          aria-label="Edition"
          data-open={menuOpen}
          onClickCapture={(e) => {
            if ((e.target as HTMLElement).closest('a')) setMenuOpen(false);
          }}
        >
          <a href={journeyHref}>JOURNEY</a>
          <a href="#/year">THE YEAR</a>
          <a href="#/read">READ</a>
          <a href="#/bring" aria-current={route.page === 'bring' ? 'true' : undefined}>
            Bring your own year
          </a>
          <button type="button" className="sound-toggle" aria-pressed={sound} onClick={toggleSound}>
            Sound {sound ? 'on' : 'off'}
          </button>
        </nav>
      </header>

      <main id="main" ref={mainRef} tabIndex={-1}>
        {route.page === 'opening' && <OpeningPage />}
        {route.page === 'journey' && (
          <JourneyPage key={route.sceneId} sceneId={route.sceneId} carried={carried} onToggleCarry={toggleCarry} onOpenEvidence={openEvidence} />
        )}
        {route.page === 'closing' && <ClosingPage carried={carried} />}
        {route.page === 'read' && (
          <ReadPage carried={carried} onToggleCarry={toggleCarry} onOpenEvidence={openEvidence} />
        )}
        {route.page === 'year' && <YearPage carried={carried} onToggleCarry={toggleCarry} onOpenEvidence={openEvidence} />}
        {route.page === 'capsule' && (
          <Suspense fallback={<p className="loading">Loading capsule…</p>}>
            <Capsule ids={carried} toggle={toggleCarry} openEvidence={openEvidence} hash={capsuleHashProp} suggest={suggestCarried} />
          </Suspense>
        )}
        {route.page === 'bring' && (
          <Suspense fallback={<p className="loading">Loading…</p>}>
            <BringYear />
          </Suspense>
        )}
        {route.page === 'about' && <AboutPage />}
      </main>

      <footer className="footer">
        <p>
          HUMANITY, 2026 · Edition {VERSION} · Edition through {niceDate(CUTOFF)}
        </p>
        <p>
          <a href="#/about">About &amp; privacy</a> · Your capsule: {carried.length} of 3 moments · No account, no
          collection of personal data
        </p>
      </footer>

      <div className="sr-live" role="status" aria-live="polite">
        {announcement}
      </div>

      {swapCandidate && !evidenceId && (
        <SwapDialog incoming={swapCandidate} carried={carried} onChoose={chooseSwap} onDismiss={dismissSwap} />
      )}

      <EvidenceDialog momentId={evidenceId ?? ''} dialogRef={dialogRef} onDismiss={dismissEvidence} />
    </div>
  );
}

function OpeningPage() {
  return (
    <div className="opening">
      <section className="hero">
        <div className="hero-stage">
          <HeroImage />
          <div className="hero-text">
            <p className="eyebrow">HUMANITY, 2026 / A LETTER TO THE FUTURE</p>
            <h1 className="hero-title">What would you carry into the next century?</h1>
            <p className="hero-sub">
              Explore six stories from 2026. Choose three moments, leave a line if you like, and keep your
              letter to 2126.
            </p>
            <p className="hero-scope">1 January–6 December 2026</p>
            <div className="hero-cta">
              {scenes[0] && (
                <a className="btn primary" href={`#/journey/${encodeURIComponent(scenes[0].id)}`}>
                  Begin your letter to 2126
                </a>
              )}
            </div>
            <p className="bring-link">
              <a href="#/read">Read the story</a> · <a href="#/bring">bring your own year</a>
            </p>
          </div>
        </div>
        <div className="edition-strip">
          <span>Edition {VERSION}</span>
          {scenes.map((s, i) => (
            <a key={s.id} href={`#/journey/${encodeURIComponent(s.id)}`}>
              {String(i + 1).padStart(2, '0')} · {s.title}
            </a>
          ))}
        </div>
      </section>

      <section className="opening-narration">
        {opening.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </section>

      <section className="chapter-links" aria-label="Chapters">
        <h2 className="eyebrow">Chapters</h2>
        <ol>
          {scenes.map((s, i) => (
            <li key={s.id}>
              <a href={`#/journey/${encodeURIComponent(s.id)}`}>
                <span className="numeral">{String(i + 1).padStart(2, '0')}</span> {s.title}
              </a>
            </li>
          ))}
        </ol>
        {closing.length > 0 && (
          <p>
            <a className="text-link" href="#/closing">
              Closing notes
            </a>
          </p>
        )}
      </section>
    </div>
  );
}

function JourneyPage({
  sceneId,
  carried,
  onToggleCarry,
  onOpenEvidence,
}: {
  sceneId: string;
  carried: readonly string[];
  onToggleCarry: (id: string) => void;
  onOpenEvidence: (id: string) => void;
}) {
  const index = scenes.findIndex((s) => s.id === sceneId);
  const scene = index >= 0 ? scenes[index] : undefined;
  const [stepIndex, setStepIndex] = useState(0);

  if (!scene) {
    return (
      <div className="journey">
        <h1>Chapter not found</h1>
        <p>
          This chapter is not part of the edition. <a href="#/">Return to the opening</a>.
        </p>
      </div>
    );
  }

  const lead = momentById.get(scene.leadEventId);
  const activeMonth = lead ? monthOfDisplay(lead.displayDate) : null;
  const prev = index > 0 ? scenes[index - 1] : undefined;
  const next = index + 1 < scenes.length ? scenes[index + 1] : undefined;
  const step = scene.steps[Math.min(stepIndex, scene.steps.length - 1)];
  const relatedMoments = scene.related
    .map((id) => momentById.get(id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  const moveStep = (delta: number) => {
    setStepIndex((i) => {
      const nextIndex = Math.max(0, Math.min(scene.steps.length - 1, i + delta));
      if (nextIndex !== i) playCue();
      return nextIndex;
    });
  };

  const gaiaAsset = scene.visual === 'stars' ? assets.find((x) => x.path.endsWith('gaia-face-on.webp')) : undefined;

  const story = (
    <div className="chapter-story">
      {scene.narration.map((line, i) => (
        <Fragment key={i}>
          <p className="narration">{line}</p>
          {scene.id === 'conversation' && i === 0 && (
            <figure className="casey-quote">
              <blockquote>{caseyQuote}</blockquote>
              <figcaption>
                Casey Harrell,{' '}
                <a href={sourceById.get('bci-first-person')?.url} target="_blank" rel="noreferrer">
                  writing with the interface
                </a>
                , 15 June 2026
              </figcaption>
            </figure>
          )}
        </Fragment>
      ))}
    </div>
  );

  const figure = (
    <figure className="scene-figure">
      <SceneArt scene={scene} stepIndex={Math.min(stepIndex, Math.max(0, scene.steps.length - 1))} />
      <figcaption>
        {scene.description}
        {gaiaAsset && (
          <>
            {' '}
            {gaiaAsset.credit}; resized and re-encoded.{' '}
            <a href={gaiaAsset.licenseUrl} target="_blank" rel="noreferrer">
              CC BY-SA 3.0 IGO
            </a>{' '}
            ·{' '}
            <a href={gaiaAsset.url} target="_blank" rel="noreferrer">
              ESA source
            </a>
          </>
        )}
      </figcaption>
    </figure>
  );

  const inspect = scene.steps.length > 0 && step && (
    <section className="scale-inspect" aria-label="Chapter details">
      {scene.id === 'what-we-protect' && (
        <ol className="whale-milestones" aria-label="Conservation milestones">
          {['2026', '1975 / 1979', '1985 / 86'].map((label, i) => (
            <li key={label}>
              <button
                type="button"
                aria-current={i === stepIndex ? 'step' : undefined}
                onClick={() => {
                  if (i !== stepIndex) {
                    playCue();
                    setStepIndex(i);
                  }
                }}
              >
                {label}
              </button>
            </li>
          ))}
        </ol>
      )}
      <div className="scale-controls">
        <button type="button" onClick={() => moveStep(-1)} disabled={stepIndex === 0}>
          ← Previous detail
        </button>
        <span>
          Detail {stepIndex + 1} of {scene.steps.length}
        </span>
        <button type="button" onClick={() => moveStep(1)} disabled={stepIndex >= scene.steps.length - 1}>
          Next detail →
        </button>
      </div>
      <div aria-live="polite">
        <h2>{step.label}</h2>
        <p>{step.text}</p>
      </div>
    </section>
  );

  const leadSection = lead && (
    <section className="lead-moment" aria-label="Lead moment">
      <MomentCard
        moment={lead}
        carried={carried.includes(lead.id)}
        carryFull={carried.length >= 3}
        onToggleCarry={onToggleCarry}
        onOpenEvidence={onOpenEvidence}
      />
    </section>
  );

  const plate = (
    <div className="chapter-plate">
      {figure}
      {inspect}
    </div>
  );

  // each chapter arranges the same pieces in its own order: the photograph
  // leads Home, the words lead the conversation, the record closes the year
  const arrangement = (() => {
    switch (scene.id) {
      case 'home':
        return [figure, story, leadSection, inspect];
      case 'conversation':
        return [story, leadSection, plate];
      case 'what-reaches-people':
        return [story, leadSection, plate];
      default:
        return [story, plate, leadSection];
    }
  })();

  return (
    <div className={`journey journey--${scene.id}`}>
      <nav className="calendar-rail" aria-label="Edition calendar">
        <ol>
          {MONTHS.map((name, i) => (
            <li
              key={name}
              className={activeMonth === i ? 'active' : ''}
              aria-current={activeMonth === i ? 'true' : undefined}
            >
              <span className="rail-num">{i + 1}</span>
              <span className="rail-name">{name.slice(0, 3)}</span>
            </li>
          ))}
        </ol>
      </nav>

      <div className="chapter">
        <p className="eyebrow">
          Chapter {index + 1} of {scenes.length}
        </p>
        <h1>{scene.title}</h1>

        {arrangement.map((piece, i) => (
          <Fragment key={i}>{piece}</Fragment>
        ))}

        {relatedMoments.length > 0 && (
          <details className="related">
            <summary>
              Related moments <span className="related-count">({relatedMoments.length})</span>
            </summary>
            <div className="related-grid">
              {relatedMoments.map((m) => (
                <MomentCard
                  key={m.id}
                  moment={m}
                  compact
                  carried={carried.includes(m.id)}
                  carryFull={carried.length >= 3}
                  onToggleCarry={onToggleCarry}
                  onOpenEvidence={onOpenEvidence}
                />
              ))}
            </div>
          </details>
        )}

        {carried.length === 3 && (
          <p className="chapter-letter-ready">
            <a className="btn primary" href="#/capsule">Write my letter</a>
            <span>Or keep exploring. You can still swap a moment.</span>
          </p>
        )}

        <nav className="chapter-nav" aria-label="Chapter navigation">
          {prev ? (
            <a href={`#/journey/${encodeURIComponent(prev.id)}`}>← Back: {prev.title}</a>
          ) : (
            <a href="#/">← Opening</a>
          )}
          {next ? (
            <a href={`#/journey/${encodeURIComponent(next.id)}`}>Next: {next.title} →</a>
          ) : (
            <a href="#/closing">Closing →</a>
          )}
        </nav>

        <nav className="all-chapters" aria-label="All chapters">
          <ol>
            {scenes.map((s, i) => (
              <li key={s.id}>
                <a
                  href={`#/journey/${encodeURIComponent(s.id)}`}
                  aria-label={s.title}
                  aria-current={s.id === scene.id ? 'true' : undefined}
                  className={s.id === scene.id ? 'active' : ''}
                >
                  {i + 1}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </div>
  );
}

function ClosingPage({ carried }: { carried: readonly string[] }) {
  const full = carried.length === 3;
  return (
    <div className="closing">
      <p className="eyebrow">06 STORIES / YOUR TURN</p>
      <h1>{full ? 'You chose these three moments.' : 'What would you carry?'}</h1>
      {full ? (
        <ol className="closing-picks">
          {carried.map((id) => (
            <li key={id}>{momentById.get(id)?.title ?? id}</li>
          ))}
        </ol>
      ) : (
        <p className="narration">
          {carried.length === 0
            ? 'Nothing carried yet — the atlas and the journey are still open.'
            : `${carried.length} of three moments carried so far.`}
        </p>
      )}
      <p className="closing-question">What should someone in 2126 know about why you chose them?</p>
      <p>
        <a className="btn primary" href="#/capsule">
          Open your capsule
        </a>{' '}
        <a className="text-link" href="#/year">
          Revisit the year
        </a>
      </p>
    </div>
  );
}

function ReadPage({
  carried,
  onToggleCarry,
  onOpenEvidence,
}: {
  carried: readonly string[];
  onToggleCarry: (id: string) => void;
  onOpenEvidence: (id: string) => void;
}) {
  return (
    <div className="read">
      <p className="eyebrow">Read the story</p>
      <h1>HUMANITY, 2026 — What became possible</h1>
      {opening.map((line, i) => (
        <p key={i} className="narration">
          {line}
        </p>
      ))}
      {scenes.map((scene, i) => {
        const lead = momentById.get(scene.leadEventId);
        const leadClaims = lead
          ? lead.leadClaimIds.map((cid) => claimById.get(cid)).filter((c): c is NonNullable<typeof c> => Boolean(c))
          : [];
        const related = scene.related.filter((id) => momentById.has(id));
        return (
          <section key={scene.id} className="read-chapter">
            <h2>
              <span className="numeral">{String(i + 1).padStart(2, '0')}</span> {scene.title}
            </h2>
            {scene.narration.map((line, j) => (
              <Fragment key={j}>
                <p>{line}</p>
                {scene.id === 'conversation' && j === 0 && (
                  <figure className="casey-quote">
                    <blockquote>{caseyQuote}</blockquote>
                    <figcaption>
                      Casey Harrell,{' '}
                      <a href={sourceById.get('bci-first-person')?.url} target="_blank" rel="noreferrer">
                        writing with the interface
                      </a>
                      , 15 June 2026
                    </figcaption>
                  </figure>
                )}
              </Fragment>
            ))}
            {leadClaims.map((c) => (
              <div key={c.id} className="lead-claim">
                <p>{c.statement}</p>
              </div>
            ))}
            <p className="caption">Visual: {scene.description}</p>
            {scene.steps.length > 0 && (
              <ol className="read-steps">
                {scene.steps.map((step) => (
                  <li key={step.label}>
                    <strong>{step.label}</strong> — {step.text}
                  </li>
                ))}
              </ol>
            )}
            {lead && (
              <div className="card-actions">
                <button type="button" className="evidence-open" onClick={() => onOpenEvidence(lead.id)}>
                  Evidence &amp; sources for this chapter
                </button>
                <CarryButton
                  id={lead.id}
                  carried={carried.includes(lead.id)}
                  full={carried.length >= 3 && !carried.includes(lead.id)}
                  onToggle={onToggleCarry}
                />
              </div>
            )}
            {related.length > 0 && (
              <p className="related-links">
                Related:{' '}
                {related.map((id, j) => (
                  <span key={id}>
                    {j > 0 && ' · '}
                    <button type="button" className="linklike" onClick={() => onOpenEvidence(id)}>
                      {momentById.get(id)?.title}
                    </button>
                  </span>
                ))}
              </p>
            )}
          </section>
        );
      })}
      <h2>Closing</h2>
      {closing.map((line, i) => (
        <p key={i}>{line}</p>
      ))}
      <p>
        <a className="text-link" href="#/capsule">
          Carry three moments forward in your own capsule
        </a>
      </p>
    </div>
  );
}

function YearPage({
  carried,
  onToggleCarry,
  onOpenEvidence,
}: {
  carried: readonly string[];
  onToggleCarry: (id: string) => void;
  onOpenEvidence: (id: string) => void;
}) {
  const [monthFilter, setMonthFilter] = useState('all');
  const [themeFilter, setThemeFilter] = useState('all');
  const [evidenceFilter, setEvidenceFilter] = useState('all');

  const filtered = approved.filter((m) => {
    if (monthFilter !== 'all') {
      const month = monthOfDisplay(m.displayDate);
      if (month === null || String(month + 1) !== monthFilter) return false;
    }
    if (themeFilter !== 'all' && m.theme !== themeFilter) return false;
    if (evidenceFilter !== 'all') {
      const types = m.leadClaimIds.map((cid) => claimById.get(cid)?.evidenceType).filter(Boolean);
      if (!types.includes(evidenceFilter as EvidenceType)) return false;
    }
    return true;
  });

  return (
    <div className="year">
      <p className="eyebrow">The year</p>
      <h1>The year in {approved.length} moments</h1>
      <p className="atlas-intro">
        Follow the calendar or filter by theme and evidence. Each date says why the moment belongs to this edition.
      </p>

      <form className="filters" aria-label="Filter moments" onSubmit={(e) => e.preventDefault()}>
        <label>
          Month
          <select value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)}>
            <option value="all">All months</option>
            {MONTHS.map((name, i) => (
              <option key={name} value={String(i + 1)}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Theme
          <select value={themeFilter} onChange={(e) => setThemeFilter(e.target.value)}>
            <option value="all">All themes</option>
            {THEMES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label>
          Evidence type
          <select value={evidenceFilter} onChange={(e) => setEvidenceFilter(e.target.value)}>
            <option value="all">All evidence</option>
            {EVIDENCE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
      </form>

      {filtered.length === 0 ? (
        <p className="empty-note">No approved moments match these filters.</p>
      ) : (
        <div className="atlas-grid">
          {filtered.map((m) => (
            <MomentCard
              key={m.id}
              moment={m}
              carried={carried.includes(m.id)}
              carryFull={carried.length >= 3}
              onToggleCarry={onToggleCarry}
              onOpenEvidence={onOpenEvidence}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function AboutPage() {
  return (
    <div className="about">
      <p className="eyebrow">About &amp; privacy</p>
      <h1>How this edition is made</h1>
      <p>
        HUMANITY, 2026 is an interactive documentary edition of selected moments of discovery, resilience and shared
        life. Every moment shown here is an approved record: each lead claim carries dated sources you can open and
        check yourself, with the date we checked them and any corrections noted.
      </p>
      <h2>Composition and production</h2>
      <p>
        The letter and portrait are composed locally from checked summaries. Production used Devin Fusion (GPT-6.2
        Sol XHigh Thinking + SWE-2.1 Medium, as identified in the session) for source review, writing, implementation
        and checks. No deployed inference.
      </p>
      <h2>Your capsule</h2>
      <p>
        You may carry up to three moments forward. Shared links encode only the selected moment IDs, an optional
        hope, and the format and edition versions — anyone opening one sees the same frozen edition text, composed
        locally in their browser. Your optional line lives in memory and never appears in the link. Your picks and
        hope are stored only in this browser, in optional guarded local storage you can clear at any time; the
        edition works identically without it. There is no account, no app analytics, no collection of personal data,
        and nothing is asked of you to keep for a century — the letter travels as a link or a file you choose to
        pass on.
      </p>
      <h2>Bring your own year</h2>
      <p>
        The <a href="#/bring">bring-your-own-year page</a> reads a small JSON file you choose. The file is parsed in
        your browser and stays in page memory only: it is never uploaded, never written to browser storage, never
        put into a link, and leaving the page or reloading clears it. Optional source links in your file open only
        if you choose to open them.
      </p>
      <h2>Sound</h2>
      <p>
        Sound is off by default. If you turn it on, brief quiet cues accompany some interactions. No information is
        ever carried by sound alone.
      </p>
      <h2>Images &amp; credits</h2>
      <ul className="asset-credits">
        {assets.map((a) => (
          <li key={a.path}>
            {a.credit} —{' '}
            <a href={a.licenseUrl} target="_blank" rel="noreferrer">
              license &amp; reuse terms
            </a>
            . {a.reuse}
            {a.modification ? ` ${a.modification}` : ''}
          </li>
        ))}
      </ul>
      <p className="edition-note">
        Edition {VERSION} · Through 6 December 2026 · revised presentation
      </p>
    </div>
  );
}
