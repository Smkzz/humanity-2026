import type { CapsuleRecord } from './contracts';
import { HOPES, personalLineForExport } from './capsuleModel';
import { conciseDateBasis, momentById, niceDate } from './content';

// Portrait letter card for the v3 composition: 1080x1350, drawn entirely
// locally. No images, no fetches — fonts fall back to local serif stacks.

function graphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].map((s) => s.segment);
  }
  return Array.from(text);
}

// Greedy wrap at spaces first; overlong tokens break by grapheme. Every
// grapheme of the input is preserved — nothing is ever truncated.
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const tokens = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  const pushToken = (token: string) => {
    if (ctx.measureText(token).width <= maxWidth) {
      // called only when appending would overflow: flush, then start fresh
      if (line) lines.push(line);
      line = token;
      return;
    }
    // token alone is too wide: flush the line, then split the token by grapheme
    if (line) {
      lines.push(line);
      line = '';
    }
    let piece = '';
    for (const g of graphemes(token)) {
      if (ctx.measureText(piece + g).width <= maxWidth || !piece) {
        piece += g;
      } else {
        lines.push(piece);
        piece = g;
      }
    }
    line = piece;
  };
  for (const token of tokens) {
    const trial = line ? `${line} ${token}` : token;
    if (ctx.measureText(trial).width <= maxWidth) {
      line = trial;
    } else {
      pushToken(token);
    }
  }
  if (line) lines.push(line);
  return lines;
}

// Pick the largest size that fits the sentence in at most five lines without
// crossing maxBaselineY; fall back to the smallest size and let the final
// line use the canvas maxWidth parameter rather than ellipsis.
function fitSentence(
  ctx: CanvasRenderingContext2D,
  sentence: string,
  maxWidth: number,
  fontFor: (px: number) => string,
  startY: number,
  maxBaselineY: number,
): { lines: string[]; px: number; step: number } {
  for (const px of [64, 58, 52, 46, 42, 38, 34, 30]) {
    ctx.font = fontFor(px);
    const lines = wrapText(ctx, sentence, maxWidth);
    if (lines.length > 5) continue;
    const step = Math.ceil(px * 1.16);
    const lastBaseline = startY + (lines.length - 1) * step;
    if (lastBaseline <= maxBaselineY) return { lines, px, step };
  }
  // Squeeze fallback: rewrap at a widened virtual width until the sentence
  // fits in five lines, then let the per-line maxWidth compress each line
  // horizontally. Every grapheme is drawn — nothing is truncated.
  ctx.font = fontFor(30);
  let virtual = maxWidth;
  let lines = wrapText(ctx, sentence, virtual);
  const maxVirtual = Math.max(maxWidth, Math.ceil(ctx.measureText(sentence).width));
  while (lines.length > 5 && virtual < maxVirtual) {
    virtual = Math.min(maxVirtual, Math.ceil(virtual * 1.08));
    lines = wrapText(ctx, sentence, virtual);
  }
  if (lines.length > 5) lines = [sentence];
  return { lines, px: 30, step: Math.ceil(30 * 1.16) };
}

export async function makePortraitPng(record: CapsuleRecord, personalLine: string, projectUrl: string): Promise<Blob> {
  await Promise.race([
    document.fonts?.ready ?? Promise.resolve(),
    new Promise((r) => setTimeout(r, 250)),
  ]);
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is unavailable in this browser.');

  const mono = (px: number) => `${px}px ui-monospace, 'Courier New', monospace`;
  const georgia = (px: number) => `${px}px Georgia, 'Times New Roman', serif`;
  const body = (px: number) => `${px}px 'Trebuchet MS', 'Segoe UI', sans-serif`;

  ctx.fillStyle = '#0b1118';
  ctx.fillRect(0, 0, 1080, 1350);
  // thin double bezel
  ctx.strokeStyle = '#eac791';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(28, 28, 1080 - 56, 1350 - 56);
  ctx.strokeStyle = '#354450';
  ctx.lineWidth = 1;
  ctx.strokeRect(38, 38, 1080 - 76, 1350 - 76);

  // restrained editorial orbit mark, bottom right, clear of text
  ctx.strokeStyle = '#354450';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(950, 1150, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(950, 1150, 52, 19, -0.42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#eac791';
  ctx.beginPath();
  ctx.arc(993, 1123, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.textBaseline = 'alphabetic';

  // kicker + title
  ctx.fillStyle = '#eac791';
  ctx.font = mono(24);
  ctx.fillText('HUMANITY, 2026 / THREE MOMENTS', 90, 100);

  ctx.fillStyle = '#f5efe4';
  ctx.font = georgia(68);
  ctx.fillText('A letter to 2126', 90, 180, 900);

  // focal sentence: the visitor's own line, else the preset hope
  const line = personalLineForExport(personalLine);
  const hope = HOPES.find((h) => h.id === record.hopeId);
  ctx.fillStyle = '#eac791';
  ctx.font = mono(20);
  ctx.fillText(line ? 'A LINE FROM ME' : hope ? 'A HOPE FOR 2126' : 'FROM 2026', 90, 254);

  const focal = line || hope?.sentence || 'These are the moments I wanted to put in your hands.';
  ctx.fillStyle = '#f5efe4';
  const fit = fitSentence(ctx, focal, 900, georgia, 325, 542);
  ctx.font = georgia(fit.px);
  fit.lines.forEach((ln, i) => {
    ctx.fillText(ln, 90, 325 + i * fit.step, 900);
  });

  // three ruled rows: date · basis, then compact factual short
  record.eventIds.forEach((id, i) => {
    const m = momentById.get(id);
    const y = 610 + i * 174;
    ctx.strokeStyle = '#354450';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(90, y - 18);
    ctx.lineTo(990, y - 18);
    ctx.stroke();

    ctx.fillStyle = '#a1d1e8';
    ctx.font = mono(25);
    const basis = m ? `${niceDate(m.displayDate)} · ${conciseDateBasis(m.dateReason)}` : id;
    ctx.fillText(basis, 90, y + 32, 900);

    if (m) {
      ctx.fillStyle = '#f5efe4';
      let px = 44;
      ctx.font = georgia(px);
      let lines = wrapText(ctx, m.short, 900);
      while (lines.length > 2 && px > 34) {
        px -= 2;
        ctx.font = georgia(px);
        lines = wrapText(ctx, m.short, 900);
      }
      const drawn = lines.length > 2 ? [lines[0], lines.slice(1).join(' ')] : lines;
      drawn.forEach((ln, li) => {
        ctx.fillText(ln, 90, y + 82 + li * Math.ceil(px * 1.2), 900);
      });
    }
  });

  // footer
  ctx.fillStyle = '#b5c2ce';
  ctx.font = body(27);
  ctx.fillText('Coverage: 1 January–6 December 2026', 90, 1174);
  ctx.font = mono(24);
  ctx.fillStyle = '#a1d1e8';
  ctx.fillText(`HUMANITY, 2026 / ${record.contentVersion}`, 90, 1214);
  let host = projectUrl;
  try {
    const u = new URL(projectUrl);
    host = u.host + u.pathname;
  } catch {
    /* keep the raw string */
  }
  ctx.fillStyle = '#b5c2ce';
  ctx.font = mono(22);
  ctx.fillText(host, 90, 1264, 900);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('The image could not be encoded.'));
    }, 'image/png');
  });
}
