// Baltazarův hlas: předpřipravené repliky → neuronový hlas ve workeru → systémový hlas → jen titulky.
import { A } from './audio.js';
import { bus } from './bus.js';
import { psola } from './psola.js';
export const V = { state: 'off', prog: 0, speaking: false, rate: .95, pitch: .83, mode: 'baltazar', on: true };
let w = null, seq = 0, wait = new Map(), clips = null, packs = {}, cur = null, chain = Promise.resolve(), gen = 0; const cache = new Map();

/** mp3 repliky vyrobené předem stejným hlasem (tools/render_lines.py) */
export async function loadClips() { try { clips = await fetch('assets/voice/lines.json').then(r => r.json()); await pack(0); } catch { clips = null; } }
const pack = n => packs[n] ||= fetch(`assets/voice/lines${n}.bin`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { delete packs[n]; return null; });
async function clip(text) { const e = clips?.[text]; if (!e) return null; const b = await pack(e[0]); if (!b) return null; try { return await A.ctx.decodeAudioData(b.slice(e[1], e[1] + e[2])); } catch { return null; } }

/** neuronový hlas se stahuje na pozadí (asi 31 MB, potom z mezipaměti prohlížeče) */
export function loadNeural() {
  if (w || V.state === 'fail') return; V.state = 'load'; bus.emit('voice', V);
  try { w = new Worker(new URL('./tts.worker.js', import.meta.url), { type: 'module' }); } catch { return dead(); }
  w.onerror = () => dead(); w.onmessage = e => {
    const m = e.data; if (m.t === 'prog') { V.prog = m.v; bus.emit('voice', V); } else if (m.t === 'ready') { V.state = 'ready'; V.prog = 1; bus.emit('voice', V); }
    else if (m.t === 'pcm') { wait.get(m.id)?.(m.a); wait.delete(m.id); } else if (m.t === 'err') { if (m.load) dead(); else { wait.get(m.id)?.(null); wait.delete(m.id); } }
  };
  w.postMessage({ t: 'load' });
}
const dead = () => { V.state = 'fail'; w?.terminate(); w = null; wait.forEach(f => f(null)); wait.clear(); bus.emit('voice', V); };
const neural = text => new Promise(r => { if (V.state !== 'ready') return r(null); const id = ++seq; wait.set(id, r); w.postMessage({ t: 'say', id, text, ls: .93, noise: .5, nw: .6 }); setTimeout(() => { if (wait.has(id)) { wait.delete(id); r(null); } }, 20000); });
async function synth(text) {
  const k = text; if (cache.has(k)) return cache.get(k); let b = await clip(text);
  if (!b) { const a = await neural(text); if (a) { const o = psola(a, V.pitch); b = A.ctx.createBuffer(1, o.length, 22050); b.copyToChannel(o, 0); } }
  if (b) { cache.set(k, b); if (cache.size > 40) cache.delete(cache.keys().next().value); } return b;
}
/** rozdělí text na věty, aby první zazněla co nejdřív */
export function split(t) { const m = t.replace(/\s+/g, ' ').match(/[^.!?…]+(?:[.!?…]+["“”]?|$)(?=\s|$)|[^.!?…]+[.!?…]?/g) || [t], o = []; for (const s of m) { const x = s.trim(); if (!x || !/[\p{L}\d]/u.test(x)) continue; if (o.length && (o[o.length - 1] + x).length < 46) o[o.length - 1] += ' ' + x; else if (x.length > 190) { const c = x.split(/,\s/); let q = ''; for (const p of c) { if ((q + p).length > 150 && q) { o.push(q + ','); q = p; } else q = q ? q + ', ' + p : p; } if (q) o.push(q); } else o.push(x); } return o; }

const FX = { // barvy hlasu
  baltazar: { r: 1 }, toustovac: { r: 1.14, ring: 58, dist: 1 }, spanek: { r: .9 }, veverka: { r: 1.75 }, obr: { r: .68 },
};
function play(buf, at) {
  const c = A.ctx, s = c.createBufferSource(), f = FX[V.mode] || FX.baltazar; s.buffer = buf; s.playbackRate.value = V.rate * f.r; let n = s;
  if (f.ring) { const ws = c.createWaveShaper(), cv = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(x * 3.2) * .8; } ws.curve = cv; s.connect(ws); const g = c.createGain(), o = c.createOscillator(), og = c.createGain(); g.gain.value = .72; o.frequency.value = f.ring; og.gain.value = .3; o.connect(og); og.connect(g.gain); ws.connect(g); o.start(); s.addEventListener('ended', () => o.stop()); n = g; }
  n.connect(A.voiceIn); const t = Math.max(c.currentTime + .02, at); s.start(t); return { s, t, d: buf.duration / s.playbackRate.value };
}
function system(text) { // záloha: hlas zařízení
  return new Promise(res => { const S = window.speechSynthesis; if (!S) return res(false); const vs = S.getVoices().filter(v => /^cs/i.test(v.lang)); if (!vs.length && S.getVoices().length) return res(false); const u = new SpeechSynthesisUtterance(text); u.lang = 'cs-CZ'; u.voice = vs.find(v => /jan|jakub|antonin|natural|male/i.test(v.name)) || vs[0] || null; u.pitch = .8; u.rate = 1; let ok = 0; const end = r => { if (ok) return; ok = 1; A.fakeSpeak = false; res(r); }; u.onstart = () => A.fakeSpeak = true; u.onend = () => end(true); u.onerror = () => end(false); try { S.speak(u); } catch { return end(false); } setTimeout(() => { if (!S.speaking && !A.fakeSpeak) end(false); }, 1500); setTimeout(() => end(true), 1500 + text.length * 110); });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
/** Řekne text. Vrací promise, která skončí po domluvení (nebo přerušení). */
export function say(text, { now = false, quiet = false } = {}) {
  if (now) hush(); const g = gen; bus.emit('line', text); return chain = chain.then(async () => {
    if (g !== gen) return; const parts = split(text); V.speaking = true; bus.emit('speak', true, text); A.duck?.(true); let at = 0, whole = null;
    const live = A.ctx && A.ctx.state === 'running' && V.on && !quiet;
    if (live) { whole = clips?.[text] ? await synth(text) : null; } const list = whole ? [text] : parts; let pre = live && !whole ? synth(list[0]) : null;
    for (let i = 0; i < list.length && g === gen; i++) {
      const p = list[i]; let b = whole; if (!b && live) { b = await pre; pre = list[i + 1] ? synth(list[i + 1]) : null; } if (g !== gen) break;
      if (b) { cur = play(b, at); bus.emit('part', p, cur.d, i, list.length); const end = cur.t + cur.d; at = end + .09; while (g === gen && A.ctx.currentTime < end - .02) await sleep(30); }
      else { const d = Math.max(1.1, p.length * .062); bus.emit('part', p, d, i, list.length); if (!live || !await system(p)) { if (live && !A.muted) A.fakeSpeak = true; const t = performance.now(); while (g === gen && performance.now() - t < d * 1000) await sleep(40); A.fakeSpeak = false; } }
    }
    if (g === gen) { V.speaking = false; cur = null; A.duck?.(false); bus.emit('speak', false); }
  }).catch(e => { console.warn(e); V.speaking = false; A.duck?.(false); bus.emit('speak', false); });
}
export function hush() { gen++; if (cur) { try { cur.s.stop(); } catch { } cur = null; } try { speechSynthesis.cancel(); } catch { } A.fakeSpeak = false; if (V.speaking) { V.speaking = false; A.duck?.(false); bus.emit('speak', false); } chain = Promise.resolve(); }
