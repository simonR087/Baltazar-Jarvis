// TD-PSOLA: změní výšku hlasu a zachová jeho barvu (formanty). ratio < 1 = hlubší.
export function psola(x, ratio, sr = 22050) {
  const N = x.length, hop = 220, win = 882, lo = sr / 260 | 0, hi = sr / 75 | 0, F = Math.max(1, Math.floor((N - win - hi) / hop));
  const per = new Float32Array(F);
  for (let f = 0; f < F; f++) { // normalizovaná autokorelace
    const s = f * hop; let e0 = 1e-6; for (let i = 0; i < win; i += 2) e0 += x[s + i] ** 2; if (e0 / win * 2 < 2e-5) continue;
    let best = 0, bk = 0; const c = []; for (let k = lo; k <= hi; k++) { let a = 0, e = 1e-6; for (let i = 0; i < win; i += 2) { const v = x[s + i + k]; a += x[s + i] * v; e += v * v; } const r = a / Math.sqrt(e0 * e); c[k] = r; if (r > best) { best = r; bk = k; } }
    for (let k = lo + 1; k < bk * .7; k++) if (c[k] > best * .92 && c[k] > c[k - 1] && c[k] >= c[k + 1]) { bk = k; break; } // proti oktávovým chybám
    if (best > .55) per[f] = bk;
  }
  const P = per.slice(); for (let f = 0; f < F; f++) { const w = []; for (let j = -3; j <= 3; j++) { const v = per[f + j]; if (v) w.push(v); } w.sort((a, b) => a - b); P[f] = w.length >= 4 ? w[w.length >> 1] : 0; }
  const at = i => P[Math.max(0, Math.min(F - 1, Math.round((i - win / 2) / hop)))];
  // značky period: maxima vyhlazeného signálu
  const y = new Float32Array(N); { let l = 0; const a = .16; for (let i = 0; i < N; i++) y[i] = l += (x[i] - l) * a; }
  const M = []; let i = 0; while (i < N) { const p = at(i); if (!p) { M.push([i, 110, 0]); i += 110; continue; } const pr = M[M.length - 1]; let a, b; if (pr && pr[2]) { a = pr[0] + p * .8 | 0; b = pr[0] + p * 1.2 | 0; } else { a = i; b = i + p | 0; } b = Math.min(b, N - 1); let m = a; for (let k = a; k <= b; k++) if (y[k] > y[m]) m = k; if (m >= N - 1 || a >= N - 1) break; M.push([m, p, 1]); i = m + (p * .8 | 0) + 1; }
  // syntéza
  const o = new Float32Array(N), w = new Float32Array(N); let t = M.length ? M[0][0] : 0, j = 0;
  while (t < N && M.length) { while (j + 1 < M.length && Math.abs(M[j + 1][0] - t) <= Math.abs(M[j][0] - t)) j++; const [c, p, v] = M[j], L = v ? p * 1.0 | 0 : 110, R = Math.round(t); for (let k = -L; k <= L; k++) { const s = c + k, d = R + k; if (s < 0 || s >= N || d < 0 || d >= N) continue; const h = .5 + .5 * Math.cos(Math.PI * k / L); o[d] += x[s] * h; w[d] += h; } t += v ? p / ratio : 110; }
  for (let k = 0; k < N; k++) o[k] /= Math.max(.55, w[k]); return o;
}
