// assemble the trailer: card segments + real footage cuts -> concat -> pad/band/captions
// usage: node scripts/assemble-trailer.mjs <take-dir> [licence-take.webm]
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const dir = process.argv[2];
if (!dir) {
  console.error('Usage: node scripts/assemble-trailer.mjs <take-dir> [licence-take.webm]');
  process.exit(1);
}
// the licence closeup is a supplementary static shot of the real chapter
// (raw local asset); continuous app footage is never re-recorded
const licenceTake = process.argv[3] ?? 'artifacts/gaia-license-take/license.webm';
const marks = JSON.parse(fs.readFileSync(path.join(dir, 'marks.json'), 'utf8'));
const take = path.join(dir, 'take.webm');
const segs = path.join(dir, 'segs');
fs.mkdirSync(segs, { recursive: true });

const run = (cmd) => { execSync(cmd, { stdio: 'inherit' }); };
const q = (p) => `"${p}"`;

// ---- footage windows [start, duration] in take time, per output beat
// marks are wall-clock; the video clock starts late (browser+pipeline startup).
// OFFSET measured empirically from the swap-modal still evidence: 1.4 <= C <= 1.88
const OFFSET = 1.6;
const W = {
  home: [marks['home-in'] + 0.4 - OFFSET, 7],
  conv: [marks['conv-in'] - 0.5 - OFFSET, 7],
  evidence: [marks['evidence-open'] - OFFSET, 5],
  gaia: [marks['gaia-in'] + 0.1 - OFFSET, 7],
  whale: [marks['whale-in'] + 1.2 - OFFSET, 7],
  swap: [marks['swap-open'] - 0.35 - OFFSET, 7],
  typing: [marks['type-in'] - 3.4 - OFFSET, 8],
  reveal: [marks['reveal-click'] - 0.1 - OFFSET, 8],
  importA: [marks['bring-in'] + 0.2 - OFFSET, 4],
  importB: [marks['picker-uncheck'] - 1.8 - OFFSET, 5],
};

// 1. card segments (1600x900 stills looped)
run(`ffmpeg -hide_banner -loglevel error -y -loop 1 -t 3.6 -i ${q(path.join(dir, 'card-opening-plain.png'))} -vf "scale=1600:900" -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p -an ${q(path.join(segs, 's01-open-plain.mp4'))}`);
run(`ffmpeg -hide_banner -loglevel error -y -loop 1 -t 6 -i ${q(path.join(dir, 'card-opening-sentence.png'))} -vf "scale=1600:900" -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p -an ${q(path.join(segs, 's02-open-sentence.mp4'))}`);
// crossfade the sentence on: 3.6 + 6 - 0.6 overlap = 9s total for 0-9
run(`ffmpeg -hide_banner -loglevel error -y -i ${q(path.join(segs, 's01-open-plain.mp4'))} -i ${q(path.join(segs, 's02-open-sentence.mp4'))} -filter_complex "[0:v][1:v]xfade=transition=fade:duration=0.6:offset=3.0[v]" -map "[v]" -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p -an ${q(path.join(segs, 'seg01-opening.mp4'))}`);

// 2. footage cuts
const cut = (name, [ss, t]) =>
  run(`ffmpeg -hide_banner -loglevel error -y -ss ${ss} -i ${q(take)} -t ${t} -vf "scale=1600:900" -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p -an -r 30 ${q(path.join(segs, name))}`);

cut('seg02-home.mp4', W.home);
cut('seg03-conv.mp4', W.conv);
cut('seg04-evidence.mp4', W.evidence);
// gaia beat: main footage -> license closeup (supplementary take, same 2/3 state) -> carry
{
  const g = W.gaia[0];
  const lic = licenceTake;
  const p1 = path.join(segs, 'g1.mp4'), p2 = path.join(segs, 'g2.mp4'), p3 = path.join(segs, 'g3.mp4');
  run(`ffmpeg -hide_banner -loglevel error -y -ss ${g} -i ${q(take)} -t 2.5 -vf "scale=1600:900" -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p -an -r 30 ${q(p1)}`);
  run(`ffmpeg -hide_banner -loglevel error -y -ss 5 -i ${q(lic)} -t 2.5 -vf "scale=1600:900" -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p -an -r 30 ${q(p2)}`);
  run(`ffmpeg -hide_banner -loglevel error -y -ss ${g + 4.26} -i ${q(take)} -t 2 -vf "scale=1600:900" -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p -an -r 30 ${q(p3)}`);
  run(`ffmpeg -hide_banner -loglevel error -y -i ${q(p1)} -i ${q(p2)} -i ${q(p3)} -filter_complex "[0:v][1:v][2:v]concat=n=3:v=1:a=0[v]" -map "[v]" -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p -an ${q(path.join(segs, 'seg05-gaia.mp4'))}`);
}
cut('seg06-whale.mp4', W.whale);
cut('seg07-swap.mp4', W.swap);
cut('seg08-typing.mp4', W.typing);
cut('seg09-reveal.mp4', W.reveal);
cut('seg10-importA.mp4', W.importA);
cut('seg11-importB.mp4', W.importB);

// finale card: 12s still
run(`ffmpeg -hide_banner -loglevel error -y -loop 1 -t 6 -i ${q(path.join(dir, 'card-finale.png'))} -vf "scale=1600:900" -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p -an ${q(path.join(segs, 'seg12-finale.mp4'))}`);
run(`ffmpeg -hide_banner -loglevel error -y -loop 1 -t 6 -i ${q(path.join(dir, 'card-finale-title.png'))} -vf "scale=1600:900" -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p -an ${q(path.join(segs, 'seg13-finale-title.mp4'))}`);

// 3. concat all segments
const order = ['seg01-opening.mp4', 'seg02-home.mp4', 'seg03-conv.mp4', 'seg04-evidence.mp4', 'seg05-gaia.mp4', 'seg06-whale.mp4', 'seg07-swap.mp4', 'seg08-typing.mp4', 'seg09-reveal.mp4', 'seg10-importA.mp4', 'seg11-importB.mp4', 'seg12-finale.mp4', 'seg13-finale-title.mp4'];
const list = path.join(segs, 'concat.txt');
fs.writeFileSync(list, order.map((f) => `file '${path.resolve(segs, f).replace(/\\/g, '/')}'`).join('\n'));
const ins = order.map((f) => `-i ${q(path.join(segs, f))}`).join(' ');
const cplx = order.map((_, i) => `[${i}:v]`).join('') + `concat=n=${order.length}:v=1:a=0[v]`;
run(`ffmpeg -hide_banner -loglevel error -y ${ins} -filter_complex "${cplx}" -map "[v]" -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p -an ${q(path.join(dir, 'joined.mp4'))}`);

// 4. captions: ASS timed to the OUTPUT timeline (beat boundaries)
const beats = [
  [9.4, 15.8, 'Beyond the Moon, the crew looked back.'],
  [16.4, 22.8, 'Casey Harrell wanted to use a mouse\\Nso he could work independently.'],
  [23.4, 27.7, 'One participant, using an investigational\\Ninterface at home.'],
  [28.4, 34.7, 'We live inside the Milky Way.\\NHow do you draw it from above?'],
  [35.4, 41.7, 'Sei whales were reassessed in 2026.\\NProtection began decades earlier.'],
  [42.4, 48.7, 'Only three moments fit.\\NYou can change your mind.'],
  [49.4, 56.7, 'Leave a line for whoever finds them.'],
  [57.4, 64.7, 'This is the card you keep.\\NYour line is not in the moments link.'],
  [65.4, 73.7, 'Bring your own year: edit the JSON template.\\NImport it locally and choose three highlights.'],
];
const t = (s) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return `${h}:${String(m).padStart(2, '0')}:${(s % 60).toFixed(2).padStart(5, '0')}`;
};
const tv = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(3).padStart(6, '0')}`;

// output frame: content 1600x900 at x=160,y=0 inside 1920x1080; band below is 180px
const ass = `[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Caption,Segoe UI,52,&H00F4EFE4,&H000B1118,&H000B1118,&H96000000,0,0,0,0,100,100,0,0,1,2,0,2,80,80,34,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${beats.map(([a, b, txt]) => `Dialogue: 0,${t(a)},${t(b)},Caption,,0,0,0,,${txt}`).join('\n')}
`;
fs.writeFileSync(path.join(dir, 'trailer-captions.ass'), ass);
const vttExtra = [
  [3.2, 8.8, 'A hundred years from now, what would you\nwant someone to know about this year?'],
  [74.5, 79.8, 'We get to decide what we carry into the future.'],
  [80.2, 85.5, 'What would you carry into the next century?'],
];
const vttCues = [...beats.map(([a, b, txt]) => [a, b, txt.replace(/\\N/g, '\n')]), ...vttExtra].sort((x, y) => x[0] - y[0]);
fs.writeFileSync(path.join(dir, 'trailer.vtt'), 'WEBVTT\n\n' + vttCues.map(([a, b, txt], i) => (i + 1) + '\n' + tv(a) + ' --> ' + tv(b) + '\n' + txt).join('\n\n') + '\n');

// 5. final encode: pad into 1920x1080 with caption band, no audio
const assPath = path.join(dir, 'trailer-captions.ass').replace(/\\/g, '/').replace(/:/g, '\\:');
run(`ffmpeg -hide_banner -loglevel error -y -i ${q(path.join(dir, 'joined.mp4'))} -vf "pad=1920:1080:160:0:color=0x0b1118,ass='${assPath}'" -c:v libx264 -preset fast -crf 21 -pix_fmt yuv420p -movflags +faststart -an ${q(path.join(dir, 'trailer-candidate.mp4'))}`);
fs.copyFileSync(path.join(dir, 'trailer-candidate.mp4'), 'public/trailer.mp4');
fs.copyFileSync(path.join(dir, 'trailer.vtt'), 'public/trailer.vtt');

// 6. stills at the requested output timestamps
for (const ts of [2, 6, 19, 31, 45, 53, 60, 68, 76, 83]) {
  run(`ffmpeg -hide_banner -loglevel error -y -ss ${ts} -i public/trailer.mp4 -frames:v 1 -update 1 ${q(path.join(dir, `still-${String(ts).padStart(2, '0')}s.png`))}`);
}

const probe = execSync('ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,pix_fmt -of json public/trailer.mp4').toString();
console.log('probe:', probe);
console.log('stills + trailer written');
