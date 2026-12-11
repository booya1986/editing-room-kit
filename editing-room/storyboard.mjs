// Step 1 of the editing room (works for a filmed take or a voice-over audio file): build projects/<p>/review/storyboard.json from a raw take and its transcript,
// one beat per spoken sentence, with a still from the take for each. Nothing is rendered.
//   node editing-room/storyboard.mjs <project> <video> <words.json> [--format 9:16|16:9] [--force]
// <words.json> is a word-level transcript: {"words":[{"text","start","end"}]} (editing-room/transcribe.mjs writes it).
// Afterwards Claude conceptualizes the take: groups sentences into visual ideas (concepts), one sentence or a whole passage each,
// and writes a short live sketch per idea in review/sketches/<id>.html (built on /kit/sketch.css + /kit/sketch.js). The user approves per idea.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';

const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname));
const STUDIO = path.resolve(HERE, '..');
const args = process.argv.slice(2), flag = k => { const i = args.indexOf(k); return i < 0 ? null : args.splice(i, 2)[1]; };
const format = flag('--format'), force = args.includes('--force') && args.splice(args.indexOf('--force'), 1);
const [project, videoArg, wordsArg] = args;
if (!project || !videoArg || !wordsArg || project.includes('/')) { console.error('usage: node editing-room/storyboard.mjs <project> <video> <words.json> [--format 9:16|16:9] [--force]'); process.exit(1); }
const find = p => [path.resolve(p), path.resolve(STUDIO, p)].find(f => fs.existsSync(f));
const video = find(videoArg), wordsFile = find(wordsArg);
if (!video || !wordsFile) { console.error('not found: ' + (!video ? videoArg : wordsArg)); process.exit(1); }
const PDIR = path.join(STUDIO, 'projects', project), out = path.join(PDIR, 'review', 'storyboard.json');
if (fs.existsSync(out) && !force) { console.error('projects/' + project + '/review/storyboard.json already exists. Edit it, or pass --force to start over (this drops the filled-in beats).'); process.exit(1); }

// Sentences: split after . ? ! or a pause longer than 0.6s, and keep each beat under ~14 words.
const words = (JSON.parse(fs.readFileSync(wordsFile, 'utf8')).words || []).filter(w => w.type !== 'spacing' && String(w.text || '').trim());
const beats = []; let cur = [];
words.forEach((w, i) => {
  cur.push(w); const next = words[i + 1];
  if (!next || /[.?!…]["״']?$/.test(w.text.trim()) || next.start - w.end > 0.6 || cur.length >= 14) { beats.push(cur); cur = []; }
});
if (!beats.length) { console.error('no words in ' + wordsArg); process.exit(1); }

// A voice-over is audio only: no stills then, and the sketches show graphics instead of a face.
let hasVideo = true;
try { hasVideo = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=codec_type', '-of', 'csv=p=0', video], { encoding: 'utf8' }).trim() === 'video'; } catch { hasVideo = false; }
let fmt = format;
if (!fmt && !hasVideo) fmt = '9:16';
if (!fmt) { try { const [w, h] = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', video], { encoding: 'utf8' }).trim().split(',').map(Number); fmt = w > h ? '16:9' : '9:16'; } catch { fmt = '9:16'; } }
const imgDir = path.join(PDIR, 'review', 'storyboard');
fs.rmSync(imgDir, { recursive: true, force: true }); fs.mkdirSync(imgDir, { recursive: true });
const sb = {
  title: project, format: fmt, source: path.relative(STUDIO, video), generated: new Date().toISOString(),
  _help: {
    concepts: 'Every beat belongs to exactly one concept, in order. A concept is one visual idea: one sentence, or a passage that tells one thing',
    concept: '{ id: "c01", beats: ["b01","b02"], title, idea, layout, sketch: "review/sketches/c01.html", text, graphic, higgsfield, transition, sound, music }',
    idea: 'what the viewer should understand here, and the visual metaphor that shows it (plain Hebrew, one or two sentences)',
    layout: 'face (he stays full screen) | pip (he shrinks into a circle, the graphic takes the screen) | takeover (graphic only) | split | screen (screen recording). A voice-over has no face: takeover or screen only',
    sketch: 'a 4-6s loop, 9:16 or 16:9, in review/sketches/<id>.html. Link /kit/sketch.css and /kit/sketch.js, use review/storyboard/<beat>.jpg for the speaker face (a voice-over has no stills, so no face). See editing-room/README.md',
    fields: 'text, graphic, higgsfield, transition, sound, music are plain Hebrew, one short sentence each. An empty field is not shown',
  },
  beats: beats.map((ws, i) => {
    const id = 'b' + String(i + 1).padStart(2, '0'), start = ws[0].start, end = ws[ws.length - 1].end;
    if (hasVideo) execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', ((start + end) / 2).toFixed(3), '-i', video, '-frames:v', '1', '-vf', 'scale=360:-2', '-q:v', '4', path.join(imgDir, id + '.jpg')]);
    return { id, start: +start.toFixed(2), end: +end.toFixed(2), said: ws.map(w => w.text.trim()).join(' '), image: hasVideo ? 'review/storyboard/' + id + '.jpg' : null,
    };
  }),
  concepts: [],
};
fs.writeFileSync(out, JSON.stringify(sb, null, 1));
console.log(`storyboard: ${path.relative(STUDIO, out)}  ·  ${sb.beats.length} sentences, ${fmt}${hasVideo ? '' : ', voice-over (no stills)'}. Now group them into concepts and write a sketch for each, then open the room.`);
