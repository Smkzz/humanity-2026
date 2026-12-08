// Optional short quiet synthesized ambient cue. Off by default; no autoplay,
// no loops, no information is ever carried by sound. Degrades silently when
// AudioContext is unavailable.

let ctx: AudioContext | null = null;
let active: { osc: OscillatorNode; gain: GainNode } | null = null;
let enabled = false;
let quieted = false;

function context(): AudioContext | null {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext ?? (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  } catch {
    return null;
  }
}

export function setSoundEnabled(on: boolean): void {
  enabled = on;
  if (!on) cancelCue();
}

export function isSoundEnabled(): boolean {
  return enabled;
}

export function quietSound(quiet: boolean): void {
  quieted = quiet;
  if (quiet) cancelCue();
}

export function cancelCue(): void {
  if (!active) return;
  try {
    active.gain.gain.cancelScheduledValues(0);
    active.gain.gain.setTargetAtTime(0, ctx?.currentTime ?? 0, 0.03);
    const osc = active.osc;
    window.setTimeout(() => {
      try {
        osc.stop();
      } catch {
        /* already stopped */
      }
    }, 180);
  } catch {
    /* ignore */
  }
  active = null;
}

// A brief, low-volume two-tone ambient breath (~1.2 s). Called only from
// explicit user interactions while sound is opted in.
export function playCue(): void {
  if (!enabled || quieted) return;
  if (document.visibilityState !== 'visible') return;
  const ac = context();
  if (!ac) return;
  try {
    if (ac.state === 'suspended') void ac.resume().catch(() => {});
    cancelCue();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(196, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(262, ac.currentTime + 0.9);
    gain.gain.setValueAtTime(0, ac.currentTime);
    gain.gain.linearRampToValueAtTime(0.045, ac.currentTime + 0.25);
    gain.gain.setTargetAtTime(0, ac.currentTime + 0.7, 0.2);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + 1.4);
    active = { osc, gain };
    osc.onended = () => {
      if (active?.osc === osc) active = null;
    };
  } catch {
    /* audio unavailable — carry on silently */
  }
}
