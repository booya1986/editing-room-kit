// Extract one still per scene start from a render, for the editing room's stills strip.
//   node editing-room/stills.mjs <project> [render-file-or-version]
// Reads projects/<p>/review/timeline.json (run timeline.mjs first) and writes
// projects/<p>/review/stills-<version>/scene-01.jpg … plus index.json. Default render: the newest in renders/.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';

const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname));
const STUDIO = path.resolve(HERE, '..');
const [project, pick] = process.argv.slice(2);
if (!project || project.includes('/')) { console.error('usage: node editing-room/stills.mjs <project> [render-file-or-version]'); process.exit(1); }
const PDIR = path.join(STUDIO, 'projects', project), RDIR = path.join(PDIR, 'renders');
const tlFile = path.join(PDIR, 'review', 'timeline.json');
if (!fs.existsSync(tlFile)) { console.error('no timeline yet. Run first:  node editing-room/timeline.mjs ' + project); process.exit(1); }
const timeline = JSON.parse(fs.readFileSync(tlFile, 'utf8'));

const VIDEO = /\.(mp4|mov|webm|m4v)$/i;
const renders = (fs.existsSync(RDIR) ? fs.readdirSync(RDIR) : []).filter(f => VIDEO.test(f) && !f.startsWith('.'))
  .map(f => ({ f, mtime: fs.statSync(path.join(RDIR, f)).mtimeMs })).sort((a, b) => b.mtime - a.mtime);
if (!renders.length) { console.error('no renders in projects/' + project + '/renders/'); process.exit(1); }
const render = pick ? renders.find(r => r.f === path.basename(pick) || path.parse(r.f).name === pick) : renders[0];
if (!render) { console.error('render not found: ' + pick + '\navailable: ' + renders.map(r => r.f).join(', ')); process.exit(1); }
const version = path.parse(render.f).name, src = path.join(RDIR, render.f);

let length = timeline.duration;
try { length = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src], { encoding: 'utf8' })) || length; } catch {}
const fps = timeline.fps || 30;
const out = path.join(PDIR, 'review', 'stills-' + version);
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });

// Show each scene a moment after it starts (most scenes animate in), never past its own end or the video's end.
const stills = timeline.scenes.map((s, i) => {
  const t = Math.max(0, Math.min(s.start + Math.min(0.5, s.duration / 3), s.start + s.duration - 1 / fps, length - 1 / fps));
  const file = `scene-${String(i + 1).padStart(2, '0')}.jpg`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', t.toFixed(3), '-i', src, '-frames:v', '1', '-vf', 'scale=270:-2', '-q:v', '3', path.join(out, file)]);
  return { scene: s.id, label: s.label, start: s.start, t: +t.toFixed(3), color: s.color, file };
});
fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify({ project, version, render: 'renders/' + render.f, generated: new Date().toISOString(), stills }, null, 1));
console.log(`stills: ${path.relative(STUDIO, out)}/  ·  ${stills.length} scenes from renders/${render.f}`);
