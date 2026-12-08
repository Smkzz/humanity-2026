import { useState } from 'react';
import type { Scene } from './contracts';
import { assets } from './edition';

// Companion illustrations only: original inline SVG (plus the NASA Earthset
// photograph for the Home chapter), decorative and static. Geometry is seeded
// per scene id so it is stable; step highlighting never represents measurements.

export function EarthImage({ className }: { className: string }) {
  const [failed, setFailed] = useState(false);
  const src = `${import.meta.env.BASE_URL}earthset.webp`;
  if (failed) {
    return (
      <div className={`${className} earth-fallback`} role="img" aria-label="The Earthset photograph could not be loaded">
        <p>The Earthset photograph could not be loaded.</p>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt="Earthset: a small, partly lit Earth low above the cratered lunar horizon"
      className={className}
      onError={() => setFailed(true)}
    />
  );
}

export function earthCredit(): { credit: string; licenseUrl: string } | null {
  const a = assets.find((x) => x.path.endsWith('earthset.webp'));
  return a ? { credit: a.credit, licenseUrl: a.licenseUrl } : null;
}

function seeded(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

function StepStrip({ steps, stepIndex }: { steps: readonly { label: string }[]; stepIndex: number }) {
  return (
    <div className="figure-strip" aria-hidden="true">
      {steps.map((s, i) => (
        <span key={s.label} className={i === stepIndex ? 'strip-dot active' : 'strip-dot'} />
      ))}
    </div>
  );
}

function EarthVisual({ scene, stepIndex }: { scene: Scene; stepIndex: number }) {
  return (
    <div className="earth-visual">
      <EarthImage className="art earth-photo" />
      <StepStrip steps={scene.steps} stepIndex={stepIndex} />
    </div>
  );
}

function SpeechArt({ seed, stepIndex, steps }: { seed: string; stepIndex: number; steps: number }) {
  const rnd = seeded(seed);
  const dots = Array.from({ length: 90 }, (_, i) => {
    const x = 40 + i * 8;
    const y = 160 + Math.sin(i / 6) * 40 + (rnd() - 0.5) * 18;
    return { x, y, key: i };
  });
  const bars = [110, 70, 130, 90, 55, 100, 76];
  const third = Math.min(2, stepIndex);
  return (
    <svg viewBox="0 0 800 450" role="img" aria-hidden="true" className="art">
      <rect width="800" height="450" fill="#0b1118" />
      {dots.map((d) => {
        const group = Math.min(2, Math.floor((d.x - 40) / 240));
        const active = group === third;
        return <circle key={d.key} cx={d.x} cy={d.y} r={active ? 2.6 : 2} fill="#a1d1e8" opacity={active ? 1 : 0.35} />;
      })}
      <path d="M40 225 H760" stroke="#354450" strokeDasharray="1 6" />
      {bars.map((h, i) => {
        const group = Math.min(2, Math.floor((i * 3) / bars.length));
        const active = group === third;
        return (
          <rect
            key={i}
            x={120 + i * 82}
            y={390 - h}
            width="46"
            height={h}
            rx="3"
            fill="#eac791"
            opacity={active ? 0.9 : 0.25}
          />
        );
      })}
      <text x="400" y="430" fill="#b5c2ce" fontSize="12" textAnchor="middle" fontFamily="monospace">
        signal becoming letters — illustrative, not measured
      </text>
      <StepStripSvg steps={steps} stepIndex={stepIndex} />
    </svg>
  );
}

function StepStripSvg({ steps, stepIndex }: { steps: number; stepIndex: number }) {
  return (
    <g>
      {Array.from({ length: steps }, (_, i) => (
        <circle key={i} cx={380 + i * 20} cy={20} r="4" fill={i === stepIndex ? '#eac791' : '#354450'} />
      ))}
    </g>
  );
}

function MathArt({ seed, stepIndex, steps }: { seed: string; stepIndex: number; steps: number }) {
  const rnd = seeded(seed);
  const ticks = Array.from({ length: 12 }, (_, i) => ({
    x: 70 + i * 60,
    h: 14 + rnd() * 26,
    key: i,
  }));
  return (
    <svg viewBox="0 0 800 450" role="img" aria-hidden="true" className="art">
      <rect width="800" height="450" fill="#0b1118" />
      <rect x="70" y="120" width="660" height="180" rx="10" fill="none" stroke="#a1d1e8" strokeWidth="1.5" />
      {ticks.map((t) => {
        const group = Math.min(2, Math.floor((t.key * 3) / ticks.length));
        const active = group === Math.min(2, stepIndex);
        return (
          <g key={t.key} opacity={active ? 1 : 0.35}>
            <line x1={t.x} y1="150" x2={t.x} y2={150 + t.h} stroke="#eac791" strokeWidth={active ? 4 : 3} />
            <line x1={t.x} y1="150" x2={t.x} y2="270" stroke="#354450" strokeDasharray="2 6" />
          </g>
        );
      })}
      <text x="400" y="340" fill="#b5c2ce" fontSize="13" textAnchor="middle" fontFamily="monospace">
        proof release timeline — illustrative composition
      </text>
      <StepStripSvg steps={steps} stepIndex={stepIndex} />
    </svg>
  );
}

function StarsArt({ seed, stepIndex, steps }: { seed: string; stepIndex: number; steps: number }) {
  const layerCount = Math.min(3, stepIndex + 1);
  const layers = [0, 1, 2]
    .slice(0, layerCount)
    .map((layer) => {
      const rnd = seeded(`${seed}-${layer}`);
      const count = [22, 14, 7][layer];
      const spread = [360, 240, 120][layer];
      return Array.from({ length: count }, (_, i) => ({
        x: 400 + (rnd() - 0.5) * spread * 2,
        y: 210 + (rnd() - 0.5) * spread,
        r: 0.5 + rnd() * (1 + layer * 0.5),
        key: `${layer}-${i}`,
        o: 0.25 + layer * 0.25,
        layer,
      }));
    })
    .flat();
  return (
    <svg viewBox="0 0 800 450" role="img" aria-hidden="true" className="art">
      <rect width="800" height="450" fill="#0b1118" />
      {layers.map((s) => (
        <circle key={s.key} cx={s.x} cy={s.y} r={s.r} fill="#f5efe4" opacity={s.layer === layerCount - 1 ? Math.min(1, s.o + 0.3) : s.o} />
      ))}
      <circle cx="400" cy="210" r={360 - layerCount * 120 > 0 ? 120 + (3 - layerCount) * 60 : 120} fill="none" stroke="#a1d1e8" strokeDasharray="3 9" opacity="0.5" />
      <text x="400" y="420" fill="#b5c2ce" fontSize="12" textAnchor="middle" fontFamily="monospace">
        three density layers — illustrative sparse field
      </text>
      <StepStripSvg steps={steps} stepIndex={stepIndex} />
    </svg>
  );
}

function WhaleArt({ stepIndex, steps }: { stepIndex: number; steps: number }) {
  return (
    <svg viewBox="0 0 800 450" role="img" aria-hidden="true" className="art">
      <rect width="800" height="450" fill="#0b1118" />
      <path
        d="M180 240 C 240 180, 380 165, 470 200 C 540 228, 590 225, 640 205 L 690 170 C 685 205, 672 232, 648 252 C 560 300, 420 320, 300 300 C 245 290, 200 268, 180 240 Z"
        fill="#141e28"
        stroke="#a1d1e8"
        strokeWidth={stepIndex === 0 ? 3 : 2}
      />
      <circle cx="300" cy="235" r={stepIndex === 1 ? 7 : 4} fill="#eac791" />
      <path
        d="M330 300 C 340 330, 330 352, 310 368"
        fill="none"
        stroke="#a1d1e8"
        strokeWidth={stepIndex === 2 ? 3.5 : 2}
        opacity={stepIndex === 2 ? 1 : 0.7}
      />
      <line x1="80" y1="400" x2="720" y2="400" stroke="#354450" strokeWidth="1.5" />
      {[0, 1, 2, 3, 4].map((i) => {
        const active = Math.min(2, Math.floor((i * 3) / 5)) === Math.min(2, stepIndex);
        return (
          <line key={i} x1={120 + i * 140} y1="392" x2={120 + i * 140} y2="408" stroke="#eac791" strokeWidth={active ? 4 : 2} opacity={active ? 1 : 0.5} />
        );
      })}
      <text x="400" y="432" fill="#b5c2ce" fontSize="12" textAnchor="middle" fontFamily="monospace">
        a life across time — illustrative silhouette
      </text>
      <StepStripSvg steps={steps} stepIndex={stepIndex} />
    </svg>
  );
}

function AccessArt({ seed, stepIndex, steps }: { seed: string; stepIndex: number; steps: number }) {
  const rnd = seeded(seed);
  const stops = Array.from({ length: 5 }, (_, i) => ({
    x: 110 + i * 145 + (rnd() - 0.5) * 30,
    y: 210 + (rnd() - 0.5) * 90,
    key: i,
  }));
  const activeStop = Math.min(stops.length - 1, Math.floor((stepIndex * stops.length) / Math.max(1, steps)));
  return (
    <svg viewBox="0 0 800 450" role="img" aria-hidden="true" className="art">
      <rect width="800" height="450" fill="#0b1118" />
      {stops.map((s, i) =>
        i < stops.length - 1 ? (
          <line key={`l${i}`} x1={s.x} y1={s.y} x2={stops[i + 1].x} y2={stops[i + 1].y} stroke="#a1d1e8" strokeDasharray="4 7" strokeWidth={i < activeStop ? 2.5 : 1.5} opacity={i < activeStop ? 1 : 0.5} />
        ) : null,
      )}
      {stops.map((s, i) => (
        <circle key={s.key} cx={s.x} cy={s.y} r={i === activeStop ? 10 : 7} fill="#0b1118" stroke="#eac791" strokeWidth={i === activeStop ? 3 : 2} opacity={i <= activeStop ? 1 : 0.5} />
      ))}
      <rect x="92" y="330" width="120" height="80" rx="4" fill="none" stroke="#b5c2ce" strokeWidth="1.5" />
      <path d="M92 334 L152 376 L212 334" fill="none" stroke="#b5c2ce" strokeWidth="1.5" />
      <rect x="588" y="330" width="120" height="80" rx="4" fill="none" stroke="#b5c2ce" strokeWidth="1.5" />
      <path d="M648 350 v40 M628 370 h40" stroke="#eac791" strokeWidth="3" />
      <text x="400" y="60" fill="#b5c2ce" fontSize="12" textAnchor="middle" fontFamily="monospace">
        envelope to clinic — illustrative route schematic
      </text>
      <StepStripSvg steps={steps} stepIndex={stepIndex} />
    </svg>
  );
}

export function SceneArt({ scene, stepIndex = 0 }: { scene: Scene; stepIndex?: number }) {
  const steps = Math.max(1, scene.steps.length);
  switch (scene.visual) {
    case 'earth':
      return <EarthVisual scene={scene} stepIndex={stepIndex} />;
    case 'speech':
      return <SpeechArt seed={scene.id} stepIndex={stepIndex} steps={steps} />;
    case 'math':
      return <MathArt seed={scene.id} stepIndex={stepIndex} steps={steps} />;
    case 'stars':
      return <StarsArt seed={scene.id} stepIndex={stepIndex} steps={steps} />;
    case 'whale':
      return <WhaleArt stepIndex={stepIndex} steps={steps} />;
    case 'access':
      return <AccessArt seed={scene.id} stepIndex={stepIndex} steps={steps} />;
  }
}
