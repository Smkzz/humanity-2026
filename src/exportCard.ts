import type { CapsuleRecord } from './contracts';
import { HOPES } from './capsuleModel';
import { niceDate } from './content';
import { legacyMoments } from './legacyCapsuleEdition';

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width <= maxWidth) {
      line = trial;
    } else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function makeCapsulePng(r: CapsuleRecord, projectUrl: string): Promise<Blob> {
  await document.fonts?.ready;
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is unavailable in this browser.');

  // Base and warm bezel
  ctx.fillStyle = '#0b1118';
  ctx.fillRect(0, 0, 1200, 630);
  ctx.strokeStyle = '#eac791';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 1200 - 36, 630 - 36);
  ctx.strokeStyle = '#354450';
  ctx.lineWidth = 1;
  ctx.strokeRect(26, 26, 1200 - 52, 630 - 52);

  const mono = (px: number) => `${px}px ui-monospace, 'Courier New', monospace`;
  const georgia = (px: number) => `${px}px Georgia, 'Times New Roman', serif`;
  const body = (px: number) => `${px}px 'Trebuchet MS', 'Segoe UI', sans-serif`;

  // Header bands, x64..1136
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#eac791';
  ctx.font = mono(20);
  ctx.fillText('CAPSULE / EDITION 01', 64, 62);

  ctx.fillStyle = '#f5efe4';
  ctx.font = georgia(52);
  ctx.fillText('Three moments for 2126', 64, 125);

  ctx.fillStyle = '#b5c2ce';
  ctx.font = body(22);
  ctx.fillText('HUMANITY, 2026 • What became possible', 64, 164);

  // Three rows
  r.eventIds.forEach((id, i) => {
    const frozen = legacyMoments[id];
    const m = frozen
      ? { title: frozen.title, short: frozen.short, displayDate: frozen.displayDate, basis: frozen.dateBasis }
      : null;
    const y = 192 + i * 102;
    ctx.strokeStyle = '#354450';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(64, y - 12);
    ctx.lineTo(1136, y - 12);
    ctx.stroke();

    if (m) {
      ctx.fillStyle = '#a1d1e8';
      ctx.font = mono(18);
      ctx.fillText(`${i + 1} · ${niceDate(m.displayDate)}`, 64, y + 22, 223);
      ctx.fillStyle = '#eac791';
      ctx.font = body(18);
      ctx.fillText(m.basis, 64, y + 52, 226);
    }

    ctx.fillStyle = '#f5efe4';
    ctx.font = georgia(30);
    ctx.fillText(m ? m.title : id, 312, y + 34, 824);

    if (m) {
      ctx.fillStyle = '#b5c2ce';
      ctx.font = body(21);
      const lines = wrapLines(ctx, m.short, 824);
      (lines.length > 2 ? [m.short] : lines).forEach((line, li) => ctx.fillText(line, 312, y + 66 + li * 24, 824));
    }
  });

  // Footer
  const hope = HOPES.find((h) => h.id === r.hopeId);
  if (hope) {
    ctx.fillStyle = '#eac791';
    ctx.font = body(22);
    ctx.fillText(`Hope: ${hope.label}`, 64, 530, 1072);
  }
  ctx.fillStyle = '#b5c2ce';
  ctx.font = mono(18);
  ctx.fillText(`Edition through 6 December 2026 · ${r.contentVersion}`, 64, 564, 1072);

  ctx.fillStyle = '#a1d1e8';
  ctx.font = mono(18);
  ctx.fillText(projectUrl, 64, 598, 1072);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('The image could not be encoded.'));
    }, 'image/png');
  });
}
