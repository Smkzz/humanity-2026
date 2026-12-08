import type { ImportedYear } from './bringYear';
import { spotlight } from './bringYear';

// PNG summary card for an imported year: three chronological moments,
// user-supplied, not verified. No descriptions, no source URLs, no images.

function fitTitle(
  ctx: CanvasRenderingContext2D,
  title: string,
  maxWidth: number,
  fontFor: (px: number) => string,
): { lines: string[]; px: number } {
  for (const px of [34, 26]) {
    ctx.font = fontFor(px);
    if (ctx.measureText(title).width <= maxWidth) return { lines: [title], px };
    if (px === 34) {
      // try a two-line measured wrap, splitting by grapheme clusters so no
      // user text is ever lost or truncated
      const segments =
        typeof Intl !== 'undefined' && 'Segmenter' in Intl
          ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(title)].map((s) => s.segment)
          : Array.from(title);
      const lines: string[] = [];
      let line = '';
      for (const g of segments) {
        const trial = line + g;
        if (ctx.measureText(trial).width <= maxWidth || !line) {
          line = trial;
        } else {
          lines.push(line);
          line = g;
          if (lines.length === 2) break;
        }
      }
      if (line && lines.length < 2) lines.push(line);
      if (lines.length <= 2 && lines.join('').length === title.length) {
        const joined = lines.join('');
        if (joined === title || joined.replace(/\s+/g, '') === title.replace(/\s+/g, '')) return { lines, px };
      }
    }
  }
  // fallback: smallest size, single measured line with canvas maxWidth fitting
  ctx.font = fontFor(26);
  return { lines: [title], px: 26 };
}

export async function makeYearPng(year: ImportedYear, indices?: readonly [number, number, number]): Promise<Blob> {
  await document.fonts?.ready;
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is unavailable in this browser.');

  // cream on near-black
  ctx.fillStyle = '#0b1118';
  ctx.fillRect(0, 0, 1200, 630);
  ctx.strokeStyle = '#eac791';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, 1152, 582);

  const mono = (px: number) => `${px}px ui-monospace, 'Courier New', monospace`;
  const georgia = (px: number) => `${px}px Georgia, 'Times New Roman', serif`;
  const body = (px: number) => `${px}px 'Trebuchet MS', 'Segoe UI', sans-serif`;

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#eac791';
  ctx.font = mono(20);
  ctx.fillText('BRING YOUR OWN YEAR · USER SUPPLIED', 64, 62);

  const yearLabel = year.events[0].date.slice(0, 4);
  ctx.fillStyle = '#f5efe4';
  ctx.font = georgia(54);
  ctx.fillText(`My year · ${yearLabel}`, 64, 135, 1072);

  ctx.fillStyle = '#b5c2ce';
  ctx.font = body(22);
  ctx.fillText(`${year.events.length} imported events · three chronological moments`, 64, 175);

  spotlight(year.events, indices).forEach((m, i) => {
    const y = 212 + 103 * i;
    ctx.strokeStyle = '#eac791';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(64, y - 12);
    ctx.lineTo(1136, y - 12);
    ctx.stroke();

    ctx.fillStyle = '#eac791';
    ctx.font = mono(20);
    ctx.fillText(m.date, 64, y + 31, 230);

    ctx.fillStyle = '#f5efe4';
    const fit = fitTitle(ctx, m.title, 806, georgia);
    ctx.font = georgia(fit.px);
    fit.lines.forEach((line, li) => {
      ctx.fillText(line, 330, y + 52 + li * (fit.px + 6), 806);
    });
  });

  ctx.fillStyle = '#b5c2ce';
  ctx.font = body(22);
  ctx.fillText('User supplied · not independently verified', 64, 552);
  ctx.font = mono(18);
  ctx.fillText('HUMANITY, 2026 · Bring your own year', 64, 592);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('The image could not be encoded.'));
    }, 'image/png');
  });
}
