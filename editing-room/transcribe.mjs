// Word-level transcript of a take, for storyboard.mjs. Runs on this computer, no API key.
//   node editing-room/transcribe.mjs <video-or-audio> <out.json> [lang]
// lang: he (default), en, auto, ... Writes {"words":[{"text","start","end","type":"word"}]}.
// Needs ffmpeg and whisper.cpp (brew install ffmpeg whisper-cpp) and a model file:
//   ~/.cache/whisper-cpp/ggml-large-v3-turbo.bin   (1.6 GB, one time; setup.sh downloads it)
//   or set WHISPER_MODEL to another ggml model.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';

const [srcArg, outArg, lang = 'he'] = process.argv.slice(2);
if (!srcArg || !outArg) { console.error('usage: node editing-room/transcribe.mjs <video-or-audio> <out.json> [lang]'); process.exit(1); }
const src = path.resolve(srcArg), out = path.resolve(outArg);
if (!fs.existsSync(src)) { console.error('not found: ' + srcArg); process.exit(1); }
const model = process.env.WHISPER_MODEL || path.join(os.homedir(), '.cache', 'whisper-cpp', 'ggml-large-v3-turbo.bin');
const MODEL_URL = 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo.bin';
if (!fs.existsSync(model)) { console.error(`whisper model missing: ${model}\nRun  bash setup.sh  (Windows: setup.ps1)  or download it:\n  mkdir -p "${path.dirname(model)}" && curl -L -o "${model}" ${MODEL_URL}`); process.exit(1); }
const has = bin => { try { execFileSync(process.platform === 'win32' ? 'where' : 'which', [bin], { stdio: 'ignore' }); return true; } catch { return false; } };
for (const [bin, pkg] of [['ffmpeg', 'ffmpeg'], ['whisper-cli', 'whisper-cpp']]) if (!has(bin)) { console.error(`${bin} is not installed. Run:  ${process.platform === 'win32' ? 'powershell -ExecutionPolicy Bypass -File setup.ps1' : 'brew install ' + pkg}`); process.exit(1); }

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'room-transcribe-'));
try {
  const wav = path.join(tmp, 'audio.wav');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-ac', '1', '-ar', '16000', '-af', 'highpass=f=80', wav]);
  const base = path.basename(model), dtw = base.includes('turbo') ? 'large.v3.turbo' : base.includes('large-v3') ? 'large.v3' : '';
  const args = ['-m', model, '-l', lang, '-ojf', '-of', path.join(tmp, 'res'), '-f', wav];
  if (dtw) args.push('-dtw', dtw); // token-level timestamps
  execFileSync('whisper-cli', args, { stdio: ['ignore', 'ignore', 'pipe'], maxBuffer: 1 << 28 });

  // whisper.cpp splits Hebrew tokens in the middle of a UTF-8 character, so read the file as raw bytes
  // (latin1 keeps every byte), join the tokens of a word as bytes, and only then decode the word.
  const doc = JSON.parse(fs.readFileSync(path.join(tmp, 'res.json')).toString('latin1'));
  const bytes = s => { const b = []; for (const ch of s) { const c = ch.codePointAt(0); c <= 0xff ? b.push(c) : b.push(...Buffer.from(ch, 'utf8')); } return Buffer.from(b); };
  const words = [];
  const push = (buf, s, e) => { const text = buf.toString('utf8').replace(/�/g, '').trim(); if (text) words.push({ text, start: +s.toFixed(3), end: +e.toFixed(3), type: 'word' }); };
  for (const seg of doc.transcription || []) {
    let buf = Buffer.alloc(0), s = null, e = null;
    for (const t of seg.tokens || []) {
      if (t.text.startsWith('[_')) continue; // [_BEG_], [_TT_123] and friends
      const b = bytes(t.text);
      if (b[0] === 0x20 && buf.length) { push(buf, s, e); buf = Buffer.alloc(0); s = null; }
      if (s === null) s = t.offsets.from / 1000;
      e = t.offsets.to / 1000; buf = Buffer.concat([buf, b]);
    }
    if (buf.length) push(buf, s, e);
  }
  if (!words.length) { console.error('no speech found in ' + srcArg); process.exit(1); }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify({ language_code: lang, text: words.map(w => w.text).join(' '), words }, null, 1));
  console.log(`transcript: ${outArg}  ·  ${words.length} words, ${words[words.length - 1].end.toFixed(1)}s`);
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
