// Build projects/<p>/review/timeline.json from the project's HyperFrames composition, for the editing room.
//   node editing-room/timeline.mjs <project> [--html index.html]
// Reads data-start / data-duration / data-track-index on every timed element, <video>/<audio>/<img>,
// sub-compositions (data-composition-src, offset by their host), and zooms / transitions / camera moves
// from the GSAP timeline. No dependencies; ffprobe (optional) fills in media without a data-duration.
//
// Hints you can put in a composition (all optional):
//   data-room-label="פתיחה"              name shown in the room
//   data-room-track="scenes|captions|graphics|media|voice|sfx|music|moves"   force a track
//   caption / subtitle / subs / word-pill / karaoke in an id or class   puts it on the captions track
//   class="scene" or a sub-composition host                          marks a scene
//   data-room-source="higgsfield" or a src path containing "higgsfield"   marks a Higgsfield clip
//   // room: zoom|transition|camera "label"   comment on a GSAP tween line, puts it on the moves track
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';

const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname));
const STUDIO = path.resolve(HERE, '..');
const args = process.argv.slice(2), project = args.find(a => !a.startsWith('--'));
const htmlArg = args.includes('--html') ? args[args.indexOf('--html') + 1] : 'index.html';
if (!project || project.includes('/')) { console.error('usage: node editing-room/timeline.mjs <project> [--html index.html]'); process.exit(1); }
const PDIR = path.join(STUDIO, 'projects', project);
if (!fs.existsSync(PDIR)) { console.error('no such project: projects/' + project); process.exit(1); }

const TRACKS = [
  { id: 'scenes', label: 'סצנות' },
  { id: 'captions', label: 'כתוביות' },
  { id: 'graphics', label: 'כותרות וגרפיקה' },
  { id: 'media', label: 'וידאו ותמונות' },
  { id: 'voice', label: 'קול' },
  { id: 'sfx', label: 'אפקטים קוליים' },
  { id: 'music', label: 'מוזיקה' },
  { id: 'moves', label: 'מעברים וזומים' },
];
const MOVE_KINDS = { transition: 'מעבר', zoom: 'זום', camera: 'תנועת מצלמה' };
const PALETTE = ['#FFD23F', '#3FD7C6', '#FF7A59', '#8E9BFF', '#FF5FA2', '#35E08A', '#9ADCF0', '#F4A261'];

// ---------- a small tolerant HTML parser (elements, attributes, text, line numbers) ----------
const VOID = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
const RAW = new Set(['script', 'style', 'textarea', 'title']);
const ent = s => s.replace(/&(amp|lt|gt|quot|apos|nbsp|#\d+|#x[\da-f]+);/gi, (_, e) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1))
  : ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' })[e.toLowerCase()]);
function parseHTML(src) {
  const root = { tag: '#doc', attrs: {}, children: [], parent: null, line: 1 };
  const tagRe = /<!--[\s\S]*?-->|<![^>]*>|<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:\s+[^\s"'>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>/g;
  const attrRe = /([^\s"'>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let cur = root, last = 0, line = 1, m;
  const lineAt = i => { line += (src.slice(last, i).match(/\n/g) || []).length; last = i; return line; };
  const text = (a, b) => { if (b > a) cur.children.push({ tag: '#text', text: src.slice(a, b), parent: cur }); };
  let pos = 0;
  while ((m = tagRe.exec(src))) {
    text(pos, m.index); const ln = lineAt(m.index); pos = tagRe.lastIndex;
    if (m[0].startsWith('<!')) continue;
    if (m[1]) { // closing tag: pop to the matching open element, ignore strays
      const t = m[1].toLowerCase(); let n = cur; while (n && n.tag !== t) n = n.parent;
      if (n && n.parent) cur = n.parent; continue;
    }
    const tag = m[2].toLowerCase(), attrs = {}; let a;
    attrRe.lastIndex = 0; while ((a = attrRe.exec(m[3] || ''))) attrs[a[1].toLowerCase()] = ent(a[2] ?? a[3] ?? a[4] ?? '');
    const el = { tag, attrs, children: [], parent: cur, line: ln };
    cur.children.push(el);
    if (RAW.has(tag)) {
      const end = src.toLowerCase().indexOf('</' + tag, pos), stop = end < 0 ? src.length : end;
      el.children.push({ tag: '#text', text: src.slice(pos, stop), parent: el }); el.textLine = ln;
      const close = src.indexOf('>', stop); pos = tagRe.lastIndex = close < 0 ? src.length : close + 1; continue;
    }
    if (!VOID.has(tag) && !m[4]) cur = el;
  }
  text(pos, src.length);
  return root;
}
const walk = (n, fn) => { for (const c of n.children || []) { if (c.tag[0] !== '#') { if (fn(c) === false) continue; walk(c, fn); } } };
const find = (n, pred) => { let r = null; walk(n, c => { if (r) return false; if (pred(c)) { r = c; return false; } }); return r; };
const textOf = n => n.tag === '#text' ? n.text : RAW.has(n.tag) ? '' : (n.children || []).map(textOf).join('');
const classes = el => (el.attrs.class || '').split(/\s+/).filter(Boolean);

// ---------- media length (ffprobe, optional) ----------
const probed = new Map();
function mediaLength(file) {
  if (probed.has(file)) return probed.get(file);
  let d = null;
  try { d = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' })); } catch {}
  probed.set(file, Number.isFinite(d) ? d : null); return probed.get(file);
}

// ---------- collect timed elements, recursing into sub-compositions ----------
const items = [], scripts = [], warnings = [];
function collect(file, offset, windowEnd, depth, hostId) {
  const abs = path.join(PDIR, file);
  if (!fs.existsSync(abs)) { warnings.push('missing composition file: ' + file); return null; }
  const doc = parseHTML(fs.readFileSync(abs, 'utf8'));
  const root = find(doc, el => 'data-composition-id' in el.attrs && !('data-composition-src' in el.attrs));
  if (!root) { warnings.push('no data-composition-id root in ' + file); return null; }
  walk(doc, el => { if (el.tag === 'script' && !el.attrs.src) scripts.push({ file, offset, text: el.children[0]?.text || '', line: el.textLine || el.line }); });
  const local = [];
  walk(root, el => {
    if (!('data-start' in el.attrs)) return;
    let p = el.parent; while (p && p !== root && !('data-start' in p.attrs)) p = p.parent;
    local.push({ el, parentEl: p === root ? null : p });
  });
  // resolve numeric and relative ("intro + 2") starts inside this file
  const byId = new Map(local.map(x => [x.el.attrs.id, x]));
  const durOf = x => {
    const a = x.el.attrs, d = parseFloat(a['data-duration']);
    if (Number.isFinite(d)) return d;
    if (x.el.tag === 'img') return 3;
    if ((x.el.tag === 'video' || x.el.tag === 'audio') && a.src) {
      const len = mediaLength(path.resolve(path.dirname(abs), a.src)); const rate = parseFloat(a['data-playback-rate']) || 1;
      if (len != null) return Math.max(0, (len - (parseFloat(a['data-media-start']) || 0)) / rate);
    }
    return null;
  };
  const startOf = (x, seen = new Set()) => {
    if (x.start != null) return x.start;
    const raw = (x.el.attrs['data-start'] || '0').trim(); let s = parseFloat(raw);
    if (!/^-?[\d.]+$/.test(raw)) {
      const m = /^(\S+)(?:\s+([+-])\s+([\d.]+))?$/.exec(raw), ref = m && byId.get(m[1]);
      if (!ref || seen.has(ref)) { warnings.push(`${file}: data-start="${raw}" on #${x.el.attrs.id || x.el.tag} did not resolve, using 0`); s = 0; }
      else { seen.add(x); const rs = startOf(ref, seen), rd = durOf(ref); s = rs + (rd ?? 0) + (m[2] ? (m[2] === '+' ? 1 : -1) * parseFloat(m[3]) : 0); }
    }
    return (x.start = Number.isFinite(s) ? s : 0);
  };
  const rootDur = parseFloat(root.attrs['data-duration']);
  for (const x of local) {
    const a = x.el.attrs, start = offset + startOf(x);
    let dur = durOf(x); const localEnd = Number.isFinite(rootDur) ? offset + rootDur : windowEnd;
    if (dur == null) dur = Math.max(0, (localEnd ?? start) - start);
    let end = start + dur; if (windowEnd != null) end = Math.min(end, windowEnd);
    const item = { el: x.el, parentEl: x.parentEl, file, start: +start.toFixed(3), duration: +Math.max(0, end - start).toFixed(3), hostId, depth, topLevel: !x.parentEl && depth === 0 };
    items.push(item);
    if (a['data-composition-src'] && depth < 4) {
      item.sub = collect(path.posix.join(path.posix.dirname(file), a['data-composition-src']), start, end, depth + 1, a.id || hostId);
    }
  }
  return { root, file };
}
const main = collect(htmlArg, 0, null, 0, null);
if (!main) { console.error(warnings.join('\n')); process.exit(1); }
const R = main.root.attrs;
let duration = parseFloat(R['data-duration']);
if (!Number.isFinite(duration)) duration = Math.max(0, ...items.map(i => i.start + i.duration));
const fps = parseFloat(R['data-fps']) || 30;

// ---------- classify into tracks ----------
const MOVE_RE = /transition|wipe|whip|zoom|camera|\bcam\b|cam-|kenburns|ken-burns|punch|dolly|\bpan\b/i;
const CAPTION_RE = /caption|subtitle|\bsubs?\b|subs?-|word-?pill|karaoke|\bcc\b/i;
const label = (el, fallback) => {
  const a = el.attrs; if (a['data-room-label'] || a['data-label'] || a['aria-label'] || a.title) return a['data-room-label'] || a['data-label'] || a['aria-label'] || a.title;
  if (a.src) return path.parse(a.src).name;
  const t = ent(textOf(el)).replace(/\s+/g, ' ').trim(); if (t) return t.length > 32 ? t.slice(0, 31) + '…' : t;
  return a.id || fallback || el.tag;
};
const audioTrack = (el, dur) => {
  const s = ((el.attrs.src || '') + ' ' + (el.attrs.id || '')).toLowerCase();
  if (/sfx|whoosh|swoosh|click|boom|impact|tick|hit|riser|pop\b|ding|snap|swish/.test(s)) return 'sfx';
  if (/music|bed|bgm|song|track|beat/.test(s)) return 'music';
  if (/voice|\bvo\b|vo[._-]|narrat|take|dialog|speech|talk/.test(s)) return 'voice';
  return dur < 4 ? 'sfx' : 'music';
};
for (const it of items) {
  const el = it.el, a = el.attrs, forced = a['data-room-track'];
  if (forced && TRACKS.some(t => t.id === forced)) it.track = forced;
  else if (el.tag === 'audio') it.track = audioTrack(el, it.duration);
  else if (el.tag === 'video' || el.tag === 'img') it.track = 'media';
  else if (MOVE_RE.test((a.id || '') + ' ' + (a.class || '') + ' ' + (a['data-composition-src'] || ''))) it.track = 'moves';
  else if (CAPTION_RE.test((a.id || '') + ' ' + (a.class || ''))) it.track = 'captions';
  else if (a['data-composition-src'] || classes(el).includes('scene')) it.track = 'scenes';
}
// No explicit scenes: pick the group of top-level elements (same data-track-index) that best covers the video.
if (!items.some(i => i.track === 'scenes')) {
  const groups = new Map();
  for (const it of items) if (!it.track && it.topLevel) { const k = it.el.attrs['data-track-index'] ?? '-'; groups.set(k, [...(groups.get(k) || []), it]); }
  let best = null, bestScore = 0.3;
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const segs = g.map(i => [i.start, i.start + i.duration]).sort((x, y) => x[0] - y[0]); let cover = 0, overlap = 0, end = -1;
    for (const [s, e] of segs) { if (s < end) overlap += Math.min(e, end) - s; cover += Math.max(0, e - Math.max(s, end)); end = Math.max(end, e); }
    const score = (cover - overlap) / (duration || 1);
    if (score > bestScore) { bestScore = score; best = g; }
  }
  if (best) for (const it of best) it.track = 'scenes';
}
for (const it of items) if (!it.track) it.track = 'graphics';

// ---------- zooms, transitions and camera moves from the GSAP code ----------
const timedIds = new Set(items.map(i => i.el.attrs.id).filter(Boolean));
const moves = [];
function matchParen(s, i) { // s[i] === '(' ; returns index of matching ')'
  let depth = 0, q = null;
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (q) { if (c === '\\') j++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') q = c; else if ('([{'.includes(c)) depth++; else if (')]}'.includes(c) && --depth === 0) return j;
  }
  return -1;
}
function splitArgs(s) {
  const out = []; let depth = 0, q = null, start = 0;
  for (let j = 0; j < s.length; j++) {
    const c = s[j];
    if (q) { if (c === '\\') j++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') q = c; else if ('([{'.includes(c)) depth++; else if (')]}'.includes(c)) depth--;
    else if (c === ',' && depth === 0) { out.push(s.slice(start, j).trim()); start = j + 1; }
  }
  out.push(s.slice(start).trim()); return out.filter(x => x !== '');
}
const numProp = (obj, k) => { const m = new RegExp('\\b' + k + '\\s*:\\s*(-?[\\d.]+)').exec(obj || ''); return m ? parseFloat(m[1]) : null; };
const has = (obj, k) => new RegExp('\\b' + k + '\\s*:').test(obj || '');
const unq = s => (/^(["'`])(.*)\1$/.exec(s) || [])[2];
// Decide what kind of move a tween is, or null if it is an ordinary element animation.
function moveKind(sel, fromObj, toObj, dur, nameHint) {
  const target = (/#([\w-]+)/.exec(sel) || [])[1];
  const clipLevel = (target && timedIds.has(target)) || /\.inner\b|cam|camera|stage|world|frame|zoom|punch|whip|wipe|trans/i.test(sel);
  const hint = (nameHint || '') + ' ' + sel;
  if (/snap|cut|wipe|whip|trans/i.test(nameHint || '')) return 'transition';
  if (/push|zoom|punch|ken/i.test(nameHint || '')) return 'zoom';
  if (/\bcam|pan|dolly|orbit/i.test(nameHint || '')) return 'camera';
  if (!clipLevel) return null;
  if (has(toObj, 'clipPath') || has(fromObj, 'clipPath') || /wipe|whip|trans/i.test(hint)) return 'transition';
  if (has(toObj, 'rotationY') || has(toObj, 'rotationX') || has(toObj, 'z') || has(toObj, 'xPercent') || has(toObj, 'yPercent')) return 'camera';
  if (has(toObj, 'scale') || has(fromObj, 'scale')) {
    const from = numProp(fromObj, 'scale'), to = numProp(toObj, 'scale');
    if (from != null && to != null && from > to && dur <= 0.45) return 'transition';
    return dur >= 1 ? 'camera' : 'zoom';
  }
  if ((has(toObj, 'x') || has(toObj, 'y')) && /cam|camera|stage|world/i.test(sel)) return 'camera';
  return null;
}
const ROOM_TAG = /room:\s*(zoom|transition|camera)(?:\s+["“]([^"”]+)["”])?/i;
function addMove(kind, sel, t, dur, src, line, tag) {
  const start = +(src.offset + t).toFixed(3), d = Math.max(0.05, dur || 0.3);
  if (moves.some(m => m.target === sel && Math.abs(m.start - start) < 1e-3)) return;
  const target = (/#([\w-]+)/.exec(sel) || [])[1];
  moves.push({ kind, target: sel, start, duration: +d.toFixed(3), file: src.file, line, element: target || sel,
    label: tag?.[2] || MOVE_KINDS[kind] });
}
for (const src of scripts) {
  const s = src.text, lineOf = i => src.line + (s.slice(0, i).match(/\n/g) || []).length;
  const lineText = i => s.slice(s.lastIndexOf('\n', i) + 1, (s.indexOf('\n', i) + 1 || s.length + 1) - 1);
  // helpers such as  const push = (sel, t, d, from, to) => tl.fromTo(sel, {scale: from}, {...}, t)
  const helpers = new Map(); let m;
  const helperRe = /(?:const|let|var)\s+(\w+)\s*=\s*\(([^)]*)\)\s*=>|function\s+(\w+)\s*\(([^)]*)\)/g;
  while ((m = helperRe.exec(s))) {
    const name = m[1] || m[3], params = (m[2] ?? m[4]).split(',').map(p => p.split('=')[0].trim());
    const brace = m[3] ? s.indexOf('{', helperRe.lastIndex) : -1;
    const body = brace >= 0 ? s.slice(brace, matchParen(s, brace) + 1) : s.slice(helperRe.lastIndex, helperRe.lastIndex + 400).split('\n')[0];
    const tw = /\.(fromTo|to|from)\(/.exec(body); if (!tw) continue;
    const call = body.slice(tw.index + tw[0].length - 1), close = matchParen(call, 0);
    const targs = splitArgs(close > 0 ? call.slice(1, close) : call.slice(1));
    if (!/scale|clipPath|xPercent|yPercent|rotation|\bx\s*:|\by\s*:/.test(targs.join(','))) continue;
    const comment = lineText(Math.max(0, s.lastIndexOf('\n', m.index) - 1));
    helpers.set(name, { params, tw: tw[1], targs, hint: name + ' ' + (/\/[*/]/.test(comment) ? comment : '') });
  }
  for (const [name, h] of helpers) {
    const callRe = new RegExp('(?<![\\w.])' + name + '\\(', 'g');
    while ((m = callRe.exec(s))) {
      const open = m.index + m[0].length - 1, close = matchParen(s, open); if (close < 0) continue;
      if (/=>\s*$|function\s+$/.test(s.slice(Math.max(0, m.index - 20), m.index)) || /(?:const|let|var)\s+$/.test(s.slice(Math.max(0, m.index - 10), m.index))) continue;
      const cargs = splitArgs(s.slice(open + 1, close)), sel = unq(cargs[0] || ''); if (!sel) continue;
      const vals = {}; h.params.forEach((p, i) => { vals[p] = cargs[i]; });
      const tParam = h.params.find(p => /^(t|at|time|start|pos|position)$/i.test(p)), dParam = h.params.find(p => /^(d|dur|duration|len|length)$/i.test(p));
      const t = parseFloat(tParam ? vals[tParam] : NaN); if (!Number.isFinite(t)) continue;
      const lastObj = h.targs[h.targs.length - 2] || '', fromObj = h.tw === 'fromTo' ? h.targs[1] : '';
      const dur = parseFloat(dParam ? vals[dParam] : NaN) || numProp(lastObj, 'duration') || 0.3;
      const tag = ROOM_TAG.exec(lineText(m.index));
      const kind = tag ? tag[1].toLowerCase() : moveKind(sel, fromObj, lastObj, dur, h.hint);
      if (kind) addMove(kind, sel, t, dur, src, lineOf(m.index), tag);
    }
  }
  // direct tweens:  tl.to("#x", {...}, 1.2)   tl.fromTo("#x", {...}, {...}, 1.2)
  const twRe = /\b(\w+)\.(fromTo|to|from)\(/g;
  while ((m = twRe.exec(s))) {
    if (m[1] === 'gsap') continue;
    const open = m.index + m[0].length - 1, close = matchParen(s, open); if (close < 0) continue;
    const targs = splitArgs(s.slice(open + 1, close)), sel = unq(targs[0] || ''); if (!sel) continue;
    const pos = parseFloat(targs[targs.length - 1]); if (!/^-?[\d.]+$/.test(targs[targs.length - 1] || '')) continue;
    const toObj = m[2] === 'fromTo' ? targs[2] : targs[1], fromObj = m[2] === 'fromTo' ? targs[1] : m[2] === 'from' ? targs[1] : '';
    if (/^\s*\{?\s*(autoAlpha|opacity)\s*:[^,}]*\}?\s*$/.test(toObj || '')) continue;
    const dur = numProp(toObj, 'duration') ?? 0.5, tag = ROOM_TAG.exec(lineText(m.index));
    const kind = tag ? tag[1].toLowerCase() : moveKind(sel, fromObj, toObj, dur, '');
    if (kind) addMove(kind, sel, pos, dur, src, lineOf(m.index), tag);
  }
}

// ---------- output ----------
const out = items.map((it, i) => {
  const el = it.el, a = el.attrs, o = {
    id: a.id || `${el.tag}-${i + 1}`, track: it.track, kind: el.tag === 'audio' ? 'audio' : el.tag === 'video' ? 'video' : el.tag === 'img' ? 'image' : a['data-composition-src'] ? 'composition' : 'element',
    label: label(el), start: it.start, duration: it.duration, file: it.file, line: el.line,
  };
  if (a['data-track-index'] != null) o.trackIndex = +a['data-track-index'];
  if (a.src) o.src = path.posix.join(path.posix.dirname(it.file), a.src);
  if (a['data-composition-src']) o.composition = path.posix.join(path.posix.dirname(it.file), a['data-composition-src']);
  if (a['data-volume'] != null) o.volume = +a['data-volume'];
  if (a['data-media-start'] != null) o.mediaStart = +a['data-media-start'];
  if (it.hostId) o.parent = it.hostId; else if (it.parentEl?.attrs.id) o.parent = it.parentEl.attrs.id;
  if ((el.tag === 'video' || el.tag === 'img') && (/higgsfield/i.test(a.src || '') || /higgsfield/i.test(a['data-room-source'] || a['data-source'] || ''))) o.higgsfield = true;
  return o;
}).concat(moves.map((mv, i) => ({ id: 'move-' + (i + 1), track: 'moves', kind: mv.kind, label: mv.label, start: mv.start, duration: mv.duration,
  file: mv.file, line: mv.line, element: mv.element, target: mv.target })))
  .sort((x, y) => x.start - y.start || TRACKS.findIndex(t => t.id === x.track) - TRACKS.findIndex(t => t.id === y.track));

const sceneItems = out.filter(i => i.track === 'scenes' && i.duration > 0);
const scenes = (sceneItems.length ? sceneItems : [{ id: 'all', label: 'כל הסרטון', start: 0, duration }])
  .map((s, i) => ({ id: s.id, label: s.label, start: s.start, duration: s.duration, color: PALETTE[i % PALETTE.length], file: s.file, line: s.line }));
for (const it of out) if (it.track === 'scenes') it.color = scenes.find(s => s.id === it.id)?.color;

const timeline = { project, source: htmlArg, generated: new Date().toISOString(), fps, width: +R['data-width'] || null, height: +R['data-height'] || null,
  duration: +duration.toFixed(3), tracks: TRACKS, moveKinds: MOVE_KINDS, scenes, items: out, warnings };
const dest = path.join(PDIR, 'review', 'timeline.json');
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, JSON.stringify(timeline, null, 1));
const count = Object.fromEntries(TRACKS.map(t => [t.id, out.filter(i => i.track === t.id).length]));
console.log(`timeline: ${path.relative(STUDIO, dest)}  ·  ${duration.toFixed(2)}s @ ${fps}fps  ·  ` + Object.entries(count).map(([k, v]) => `${k} ${v}`).join(', '));
for (const w of warnings) console.warn('warning: ' + w);
