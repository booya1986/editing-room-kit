// Editing room server: serves projects/ and exports/ (with Range, so videos scrub), the one room page
// (pick any project in it), and saves timecoded notes to projects/<p>/review/notes.json + notes.md.
//   node editing-room/server.mjs   ->  http://127.0.0.1:4477
// No dependencies. Port 4477 only: if it is busy, stop the old server (lsof -ti tcp:4477 -sTCP:LISTEN | xargs kill -9).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { execFile } from 'node:child_process';

const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname));
const STUDIO = path.resolve(HERE, '..'), PROJECTS = path.join(STUDIO, 'projects'), EXPORTS = path.join(STUDIO, 'exports');
const HOST = '127.0.0.1', PORT = +process.env.ROOM_PORT || 4477; // ROOM_PORT is only for running a second copy next to another room
const VIDEO = new Set(['.mp4', '.mov', '.webm', '.m4v']);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.woff2': 'font/woff2',
  '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' };

const readJSON = (f, fb = null) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return fb; } };
const writeAtomic = (f, data) => { fs.mkdirSync(path.dirname(f), { recursive: true }); const tmp = f + '.tmp'; fs.writeFileSync(tmp, data); fs.renameSync(tmp, f); };
const send = (res, code, body, type = 'text/plain; charset=utf-8') => res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }).end(body);
const json = (res, obj, code = 200) => send(res, code, JSON.stringify(obj), TYPES['.json']);
const inside = (base, p) => p === base || p.startsWith(base + path.sep);
const ls = d => { try { return fs.readdirSync(d, { withFileTypes: true }).filter(e => !e.name.startsWith('.')); } catch { return []; } };

// A project name is one folder under projects/, never a path.
function projectDir(name) {
  if (!name || name.includes('/') || name.includes('\\') || name.startsWith('.')) return null;
  const d = path.join(PROJECTS, name);
  return inside(PROJECTS, d) && fs.existsSync(d) && fs.statSync(d).isDirectory() ? d : null;
}

// Every video in renders/, newest first. The version id is the file name without its extension.
function renders(dir) {
  return ls(path.join(dir, 'renders')).filter(e => e.isFile() && VIDEO.has(path.extname(e.name).toLowerCase())).map(e => {
    const st = fs.statSync(path.join(dir, 'renders', e.name));
    return { version: path.parse(e.name).name, file: 'renders/' + e.name, mtime: st.mtimeMs, size: st.size };
  }).sort((a, b) => b.mtime - a.mtime);
}

function stills(dir, version) {
  const idx = readJSON(path.join(dir, 'review', 'stills-' + version, 'index.json'));
  return idx && Array.isArray(idx.stills) ? idx : null;
}

const fmt = t => { const m = Math.floor(t / 60), s = t - m * 60; return String(m).padStart(2, '0') + ':' + s.toFixed(2).padStart(5, '0'); };
const clean = (v, max = 4000) => typeof v === 'string' ? v.slice(0, max) : '';
const num = v => Number.isFinite(+v) ? +v : 0;

function cleanNote(n, fps) {
  const t = Math.max(0, num(n.t)), now = new Date().toISOString();
  return { id: clean(n.id, 64) || Math.random().toString(36).slice(2, 10), t: +t.toFixed(3), time: fmt(t), frame: Math.round(t * fps),
    scene: clean(n.scene, 200), track: clean(n.track, 40), trackLabel: clean(n.trackLabel, 80), element: clean(n.element, 200),
    elementLabel: clean(n.elementLabel, 200), file: clean(n.file, 300), line: Number.isInteger(n.line) ? n.line : null,
    text: clean(n.text), status: n.status === 'done' ? 'done' : 'open', created: clean(n.created, 40) || now, updated: clean(n.updated, 40) || now };
}

// notes.md: the same notes as notes.json, written for reading. Newest render first, open notes first.
function notesMarkdown(project, doc, order, ideas = []) {
  const out = ['# הערות עריכה · ' + project, '', 'עודכן: ' + new Date(doc.updated).toLocaleString('he-IL', { hour12: false }), ''];
  const versions = Object.keys(doc.versions || {}).sort((a, b) => (order.indexOf(a) + 1 || 1e9) - (order.indexOf(b) + 1 || 1e9));
  const sb = doc.storyboard;
  if (sb && (sb.notes?.length || sb.approved?.length)) { // step 1: the storyboard, before anything is built
    const approved = new Set(sb.approved || []), ok = ideas.filter(c => approved.has(c.id)).length, waiting = ideas.filter(c => !approved.has(c.id)).map(c => c.num);
    out.push('## סטוריבורד · אושרו ' + (ideas.length ? ok + ' מתוך ' + ideas.length + ' רעיונות' : approved.size), '');
    if (ideas.length && waiting.length) out.push('עוד לא אושרו: רעיונות ' + waiting.join(', '), '');
    const sorted = [...(sb.notes || [])].sort((a, b) => (a.status === b.status ? 0 : a.status === 'open' ? -1 : 1) || a.t - b.t);
    for (const n of sorted) {
      const c = ideas.find(x => x.id === (n.concept || n.beat)), what = c ? 'רעיון ' + c.num + (c.title ? ' · ' + c.title : '') + ' (`' + c.id + '`, ' + c.span + ')' : 'משפט ' + n.num + ' (`' + n.beat + '`)';
      out.push('- [' + (n.status === 'done' ? 'x' : ' ') + '] **' + what + '** ' + n.time + (n.said ? ' · ״' + n.said + '״' : ''));
      for (const line of n.text.split('\n')) out.push('  ' + line);
    }
    out.push('');
  }
  if (!versions.length && !sb?.notes?.length) out.push('אין עדיין הערות.');
  for (const v of versions) {
    const { render, notes } = doc.versions[v], open = notes.filter(n => n.status === 'open').length;
    out.push('## גרסה ' + v + (render ? ' (`' + render + '`)' : '') + ' · פתוחות: ' + open + ' · בוצעו: ' + (notes.length - open), '');
    const sorted = [...notes].sort((a, b) => (a.status === b.status ? 0 : a.status === 'open' ? -1 : 1) || a.t - b.t);
    for (const n of sorted) {
      const where = [n.scene && 'סצנה: ' + n.scene, n.trackLabel && n.trackLabel + ': ' + (n.elementLabel || n.element) + (n.element ? ' `#' + n.element + '`' : ''),
        n.file && '`' + n.file + (n.line ? ':' + n.line : '') + '`'].filter(Boolean).join(' · ');
      out.push('- [' + (n.status === 'done' ? 'x' : ' ') + '] **' + n.time + '** (פריים ' + n.frame + ')' + (where ? ' · ' + where : ''));
      for (const line of n.text.split('\n')) out.push('  ' + line);
    }
    out.push('');
  }
  return out.join('\n');
}

// Keep the room ready without anyone running commands: rebuild timeline.json when the composition changed,
// and extract stills for any render that has none (or older ones). Errors are shown in the room, not thrown.
const mtime = f => { try { return fs.statSync(f).mtimeMs; } catch { return 0; } };
const runScript = (script, args) => new Promise(resolve => execFile(process.execPath, [path.join(HERE, script), ...args], { cwd: STUDIO, timeout: 180000 },
  (err, stdout, stderr) => resolve(err ? (stderr || err.message).trim() : null)));
const preparing = new Map();
function prepare(name) {
  if (!preparing.has(name)) preparing.set(name, (async () => {
    const dir = projectDir(name), review = path.join(dir, 'review'), errors = [], ran = [];
    const comp = path.join(dir, 'index.html'), tlFile = path.join(review, 'timeline.json');
    if (fs.existsSync(comp)) {
      const compTime = Math.max(mtime(comp), ...ls(path.join(dir, 'compositions')).filter(e => e.name.endsWith('.html')).map(e => mtime(path.join(dir, 'compositions', e.name))));
      if (mtime(tlFile) < compTime) { const e = await runScript('timeline.mjs', [name]); e ? errors.push(e) : ran.push('timeline'); }
    }
    if (fs.existsSync(tlFile)) {
      const rs = renders(dir);
      for (const r of rs) {
        const idx = path.join(review, 'stills-' + r.version, 'index.json'), t = mtime(idx);
        if (t < r.mtime || (r === rs[0] && t < mtime(tlFile))) { const e = await runScript('stills.mjs', [name, r.version]); e ? errors.push(e) : ran.push('stills ' + r.version); }
      }
    }
    const nj = path.join(review, 'notes.json'), md = path.join(review, 'notes.md'), doc = readJSON(nj);
    if (doc && mtime(nj) > mtime(md)) { writeAtomic(md, notesMarkdown(name, { ...doc, updated: doc.updated || new Date().toISOString() }, renders(dir).map(r => r.version), ideasOf(dir))); ran.push('notes.md'); }
    return { ran, errors };
  })().finally(() => preparing.delete(name)));
  return preparing.get(name);
}

// The storyboard's ideas: each one covers one sentence or a passage. An older storyboard without concepts has one idea per sentence.
function ideasOf(dir) {
  const sb = readJSON(path.join(dir, 'review', 'storyboard.json')), beats = sb?.beats || [];
  const list = Array.isArray(sb?.concepts) && sb.concepts.length ? sb.concepts : beats.map(b => ({ id: b.id, beats: [b.id] }));
  return list.map((c, i) => { const n = (c.beats || []).map(id => beats.findIndex(b => b.id === id) + 1).filter(Boolean);
    return { id: c.id, title: c.title || '', num: i + 1, span: n.length > 1 ? 'משפטים ' + Math.min(...n) + '–' + Math.max(...n) : 'משפט ' + (n[0] || '?') }; });
}
// What is missing in the storyboard, for a notice in the room: sentences outside every idea, ideas without a sketch.
function storyboardIssues(dir) {
  const sb = readJSON(path.join(dir, 'review', 'storyboard.json'));
  if (!sb?.concepts?.length) return [];
  const used = new Set(sb.concepts.flatMap(c => c.beats || [])), out = [];
  const loose = (sb.beats || []).filter(b => !used.has(b.id)).map(b => b.id);
  if (loose.length) out.push('sentences in no concept: ' + loose.join(', '));
  const noSketch = sb.concepts.filter(c => !c.sketch || !fs.existsSync(path.join(dir, c.sketch))).map(c => c.id);
  if (noSketch.length) out.push('concepts without a sketch file: ' + noSketch.join(', '));
  return out;
}

function projectInfo(name) {
  const dir = projectDir(name), rs = renders(dir), review = path.join(dir, 'review');
  const tlFile = path.join(review, 'timeline.json'), timeline = readJSON(tlFile);
  const notes = readJSON(path.join(review, 'notes.json'), { versions: {} });
  const st = {}; for (const r of rs) st[r.version] = stills(dir, r.version);
  return { project: name, renders: rs, timeline, timelineMtime: timeline ? fs.statSync(tlFile).mtimeMs : null, stills: st, notes,
    storyboard: readJSON(path.join(review, 'storyboard.json')), sbIssues: storyboardIssues(dir), editor: readJSON(path.join(review, 'editor.json'), {}) };
}

function listProjects() {
  // a project can also be a shortcut (symlink) to a folder that lives elsewhere
  return ls(PROJECTS).filter(e => e.isDirectory() || (e.isSymbolicLink() && fs.statSync(path.join(PROJECTS, e.name), { throwIfNoEntry: false })?.isDirectory())).map(e => {
    const dir = path.join(PROJECTS, e.name), rs = renders(dir), notes = readJSON(path.join(dir, 'review', 'notes.json'), { versions: {} });
    const latest = rs[0], isOpen = n => n.status === 'open';
    const open = (latest ? (notes.versions?.[latest.version]?.notes || []).filter(isOpen).length : 0) + (notes.storyboard?.notes || []).filter(isOpen).length;
    const touched = Math.max(latest?.mtime || 0, mtime(path.join(dir, 'review', 'storyboard.json')), mtime(path.join(dir, 'review', 'notes.json')));
    return { name: e.name, renders: rs.length, latest: latest || null, open, touched, hasTimeline: fs.existsSync(path.join(dir, 'review', 'timeline.json')) };
  }).sort((a, b) => b.touched - a.touched || a.name.localeCompare(b.name));
}

function serveFile(req, res, file) {
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return send(res, 404, 'not found');
  const size = fs.statSync(file).size, type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (r && (r[1] || r[2])) {
    let s, e;
    if (r[1]) { s = +r[1]; e = r[2] ? Math.min(+r[2], size - 1) : size - 1; } else { s = Math.max(0, size - +r[2]); e = size - 1; }
    if (s > e || s >= size) return res.writeHead(416, { 'content-range': `bytes */${size}` }).end();
    res.writeHead(206, { 'content-type': type, 'content-range': `bytes ${s}-${e}/${size}`, 'accept-ranges': 'bytes', 'content-length': e - s + 1, 'cache-control': 'no-store' });
    return req.method === 'HEAD' ? res.end() : fs.createReadStream(file, { start: s, end: e }).pipe(res);
  }
  res.writeHead(200, { 'content-type': type, 'content-length': size, 'accept-ranges': 'bytes', 'cache-control': 'no-store' });
  req.method === 'HEAD' ? res.end() : fs.createReadStream(file).pipe(res);
}

function saveNotes(req, res, name) {
  let body = '';
  req.on('data', d => { body += d; if (body.length > 4e6) req.destroy(); });
  req.on('end', () => {
    let msg; try { msg = JSON.parse(body); } catch { return json(res, { error: 'bad json' }, 400); }
    const version = clean(msg.version, 200);
    if (!version || !Array.isArray(msg.notes)) return json(res, { error: 'need version and notes' }, 400);
    const dir = projectDir(name), review = path.join(dir, 'review'), file = path.join(review, 'notes.json');
    const fps = readJSON(path.join(review, 'timeline.json'))?.fps || 30;
    const doc = readJSON(file, null) || { project: name, versions: {} };
    doc.project = name; doc.updated = new Date().toISOString(); doc.versions ||= {};
    doc.versions[version] = { render: clean(msg.render, 300), updated: doc.updated, notes: msg.notes.map(n => cleanNote(n, fps)).sort((a, b) => a.t - b.t) };
    if (!doc.versions[version].notes.length) delete doc.versions[version];
    writeAtomic(file, JSON.stringify(doc, null, 1));
    writeAtomic(path.join(review, 'notes.md'), notesMarkdown(name, doc, renders(dir).map(r => r.version), ideasOf(dir)));
    json(res, doc);
  });
}

// Step 1: approvals (idea ids) and notes on the storyboard, saved next to the render notes in the same notes.json.
function saveStoryboard(req, res, name) {
  let body = '';
  req.on('data', d => { body += d; if (body.length > 4e6) req.destroy(); });
  req.on('end', () => {
    let msg; try { msg = JSON.parse(body); } catch { return json(res, { error: 'bad json' }, 400); }
    if (!Array.isArray(msg.notes) || !Array.isArray(msg.approved)) return json(res, { error: 'need notes and approved' }, 400);
    const dir = projectDir(name), review = path.join(dir, 'review'), file = path.join(review, 'notes.json'), ideas = ideasOf(dir), ids = new Set(ideas.map(c => c.id));
    const doc = readJSON(file, null) || { project: name, versions: {} };
    doc.project = name; doc.updated = new Date().toISOString(); doc.versions ||= {};
    doc.storyboard = { updated: doc.updated, approved: [...new Set(msg.approved.map(x => clean(x, 64)).filter(x => ids.has(x)))],
      notes: msg.notes.map(n => ({ ...cleanNote(n, 30), concept: clean(n.concept, 64), beat: clean(n.beat, 64), num: Number.isInteger(n.num) ? n.num : null, said: clean(n.said, 2000) })).sort((a, b) => a.t - b.t) };
    for (const n of doc.storyboard.notes) { delete n.frame; for (const k of ['scene', 'track', 'trackLabel', 'element', 'elementLabel', 'file', 'line', 'concept', 'beat']) if (!n[k]) delete n[k]; }
    writeAtomic(file, JSON.stringify(doc, null, 1));
    writeAtomic(path.join(review, 'notes.md'), notesMarkdown(name, doc, renders(dir).map(r => r.version), ideas));
    json(res, doc);
  });
}

http.createServer((req, res) => {
  let url; try { url = new URL(req.url, 'http://x'); } catch { return send(res, 400, 'bad url'); }
  const p = decodeURIComponent(url.pathname);
  try {
    if (p === '/' || p === '/index.html') return serveFile(req, res, path.join(HERE, 'room.html')); // one room for every video
    if (/^\/fonts\/[\w.-]+\.woff2$/.test(p) || /^\/kit\/[\w.-]+\.(css|js)$/.test(p)) return serveFile(req, res, path.join(HERE, p)); // fonts, and the sketch kit the storyboard sketches link
    if (p === '/api/projects') return json(res, { projects: listProjects() });
    let m = /^\/api\/p\/([^/]+)(\/notes|\/storyboard)?$/.exec(p);
    if (m) {
      if (!projectDir(m[1])) return json(res, { error: 'no such project' }, 404);
      if (m[2] && req.method === 'POST') return (m[2] === '/storyboard' ? saveStoryboard : saveNotes)(req, res, m[1]);
      if (m[2]) return json(res, readJSON(path.join(projectDir(m[1]), 'review', 'notes.json'), { versions: {} }));
      return prepare(m[1]).then(prep => json(res, { ...projectInfo(m[1]), prep }));
    }
    m = /^\/p\/([^/]+)\/?$/.exec(p);
    if (m) {
      return res.writeHead(302, { location: '/#p=' + encodeURIComponent(m[1]) }).end(); // old per-project links open the one room
    }
    for (const [prefix, base] of [['/projects/', PROJECTS], ['/exports/', EXPORTS]]) {
      if (p.startsWith(prefix)) { const f = path.resolve(base, '.' + p.slice(prefix.length - 1)); return inside(base, f) ? serveFile(req, res, f) : send(res, 403, 'no'); }
    }
    send(res, 404, 'not found');
  } catch (e) { console.error(e); send(res, 500, String(e.message || e)); }
}).on('error', e => {
  if (e.code === 'EADDRINUSE') console.error(`Port ${PORT} is busy. Stop the old server first:  lsof -ti tcp:${PORT} -sTCP:LISTEN | xargs kill -9`);
  else console.error(e); process.exit(1);
}).listen(PORT, HOST, () => console.log(`editing room: http://${HOST}:${PORT}  (pid ${process.pid})`));
