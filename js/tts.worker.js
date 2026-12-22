// Neuronový český hlas (Piper „jirka“, CC0) běžící celý v prohlížeči. Vstup: fonémy z g2p.js, výstup: PCM 22 kHz.
import * as ort from '../lib/ort/ort.wasm.min.mjs';
import { phonemize } from './g2p.js';
let S = null, MAP = null;
const post = (m, t) => self.postMessage(m, t);

async function fetchProg(url, k0, k1) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const len = +r.headers.get('content-length') || 16.5e6;
  if (!r.body) return new Uint8Array(await r.arrayBuffer()); const rd = r.body.getReader(), ch = []; let n = 0;
  for (; ;) { const { done, value } = await rd.read(); if (done) break; ch.push(value); n += value.length; post({ t: 'prog', v: k0 + (k1 - k0) * Math.min(1, n / len) }); }
  const o = new Uint8Array(n); let p = 0; for (const c of ch) { o.set(c, p); p += c.length; } return o;
}
async function load() {
  ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false; ort.env.logLevel = 'error'; ort.env.wasm.wasmPaths = new URL('../lib/ort/', import.meta.url).href;
  const [b, map] = await Promise.all([fetchProg(new URL('../assets/voice/jirka.bin', import.meta.url), 0, .85), fetch(new URL('../assets/voice/map.json', import.meta.url)).then(r => r.json())]); MAP = map;
  const dv = new DataView(b.buffer, b.byteOffset), n = dv.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))); let p = 4 + n; const graph = b.slice(p, p + h.graph); p += h.graph; p += -p & 3;
  const base = b.byteOffset + p, buf = b.buffer, w = new Float32Array(h.size / 4);
  for (const t of h.t) { const d = t.d / 4; if (t.k === 'f') { w.set(new Float32Array(buf, base + t.o, t.n), d); continue; } const q = new Int8Array(buf, base + t.o, t.n), s = new Float32Array(buf, base + t.s, t.c); let i = 0; while (i < t.n) for (let c = 0; c < t.c; c++) { const k = s[c]; for (let e = i + t.i; i < e; i++) w[d + i] = q[i] * k; } }
  S = await ort.InferenceSession.create(graph, { executionProviders: ['wasm'], graphOptimizationLevel: 'all', externalData: [{ path: 'w', data: new Uint8Array(w.buffer) }] });
  await synth('ˈano.', { ls: 1 }); post({ t: 'ready' });
}
async function synth(ph, o) {
  const id = [1n, 0n]; for (const c of ph.normalize('NFD')) if (MAP[c]) id.push(BigInt(MAP[c]), 0n); id.push(2n);
  const r = await S.run({ input: new ort.Tensor('int64', BigInt64Array.from(id), [1, id.length]), input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(id.length)]), [1]), scales: new ort.Tensor('float32', Float32Array.from([o.noise ?? .5, o.ls ?? 1, o.nw ?? .65]), [3]) });
  const out = r[S.outputNames[0]], d = out.data; let m = 1e-3; for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > m) m = v; } const g = .88 / m, a = new Float32Array(d.length); for (let i = 0; i < d.length; i++) a[i] = d[i] * g; out.dispose?.(); return a;
}
let q = Promise.resolve();
self.onmessage = e => {
  const m = e.data; q = q.then(async () => {
    try { if (m.t === 'load') return await load(); if (m.t === 'say') { const t0 = performance.now(), a = await synth(m.ph || phonemize(m.text), m); post({ t: 'pcm', id: m.id, a, ms: performance.now() - t0 }, [a.buffer]); } }
    catch (err) { post({ t: 'err', id: m.id, load: m.t === 'load', e: String(err?.message || err) }); }
  });
};
