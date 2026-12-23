// Let vlastním tělem: z postoje před kamerou udělá řízení. Rozpažené ruce jsou křídla.
import { rgba } from './hud.js';
import { camera, task } from './vision.js';
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2, RAD = Math.PI / 180, BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24]];
/** mrtvé pásmo a plynulý náběh: malé nepřesnosti nic neudělají */
const curve = (v, dead, full) => { const a = Math.abs(v); return Math.sign(v) * cl((a - dead) / (full - dead), 0, 1) ** 1.25; };
export function blank() { return { seen: 9, arms: false, roll: 0, climb: 0, fire: 0, both: 0, turbo: 0, cross: 0, tee: 0, neutral: null, aL: 0, aR: 0, fL: 0, fR: 0, tT: 0, bT: 0, raw: 'nic' }; }
/** L = body v obraze, w = v metrech (x doleva od vás, y dolů). Levá ruka je na obrazovce vlevo jako v zrcadle. */
export function read(s, L, w, dt) {
  const vis = i => L[i].visibility ?? 1; if (vis(11) < .4 || vis(12) < .4) { s.seen += dt; return s; } s.seen = 0; const mx = (w[11].x + w[12].x) / 2, my = (w[11].y + w[12].y) / 2, arm = i => {
    const S = w[11 + i], E = w[13 + i], W = w[15 + i], ex = (E.x - S.x) * (i ? -1 : 1), ey = S.y - E.y, ez = E.z - S.z, fx = W.x - E.x, fy = E.y - W.y, fz = W.z - E.z, le = Math.hypot(ex, ey, ez) || 1, lf = Math.hypot(fx, fy, fz) || 1; return { ok: vis(13 + i) > .3, a: Math.atan2(ey, Math.hypot(ex, ez)), out: ex / le, up: fy / lf, bent: 1 - (ex * fx * (i ? -1 : 1) + ey * fy + ez * fz) / le / lf, wv: vis(15 + i) > .25, W };
  }; let l = arm(0), r = arm(1); if (!l.ok && r.ok) l = { ...l, a: -r.a }; if (!r.ok && l.ok) r = { ...r, a: -l.a };
  const k = 1 - Math.exp(-dt * 11), dn = -56 * RAD, none = !l.ok && !r.ok, wl = l.W, wr = r.W, hands = l.wv && r.wv;
  // ruce do X před obličejem = zpět; předpažené ruce = turbo
  const X = hands && wr.x - wl.x > .05 && l.up > .35 && r.up > .35 && wl.y < my + .15 && wr.y < my + .15; const front = hands && !X && [wl, wr].every(q => Math.abs(q.x - mx) < .33 && q.y > my - .34 && q.y < my + .24) && l.out < .72 && r.out < .72; s.tT = front ? Math.min(.3, s.tT + dt) : Math.max(0, s.tT - dt * 2); s.turbo = s.turbo ? +(s.tT > .02) : +(s.tT > .18);
  s.cross = X ? s.cross + dt : 0; s.arms = !none && (s.turbo > 0 || !(l.a < dn && r.a < dn)); let roll = 0, climb = 0; const n = s.neutral ?? 0;
  if (s.turbo) { roll = -((wl.x + wr.x) / 2 - mx) / .20 * 30 * RAD; climb = (my - (wl.y + wr.y) / 2 + .02) / .26 * 30 * RAD; } else if (s.arms && !X) { roll = (l.a - r.a) / 2; climb = (l.a + r.a) / 2 - n; }
  s.roll += (roll - s.roll) * k; s.climb += (climb - s.climb) * k; s.aL += ((s.arms ? l.a : -1.2) - s.aL) * k; s.aR += ((s.arms ? r.a : -1.2) - s.aR) * k;
  // zvednutá dlaň: loket od těla, předloktí svisle nahoru
  const pal = q => !X && !s.turbo && q.ok && q.wv && q.a > -50 * RAD && q.up > .62 && q.bent > .38; s.fL = cl(s.fL + (pal(l) ? dt : -dt) * 7, 0, 1); s.fR = cl(s.fR + (pal(r) ? dt : -dt) * 7, 0, 1); s.fire = +(s.fL > .5 || s.fR > .5); s.bT = s.fL > .5 && s.fR > .5 ? s.bT + dt : 0; s.both = s.bT;
  const tee = !none && hands && !s.turbo && Math.abs(l.a) < 34 * RAD && Math.abs(r.a) < 34 * RAD && l.out > .6 && r.out > .6 && l.bent < .45 && r.bent < .45; s.tee = tee ? s.tee + dt : Math.max(0, s.tee - dt * 2); if (tee) { const m = (l.a + r.a) / 2; s.neutral = s.neutral === null ? m : cl(s.neutral + (m - s.neutral) * Math.min(1, dt * (s.lock ? .05 : 3)), -.35, .35); }
  s.cx = curve(s.roll, 6 * RAD, 33 * RAD); s.cy = curve(s.climb, 8 * RAD, 36 * RAD); return s;
}
export async function track() {
  const v = await camera(960, 540); if (!v) return null; const pl = await task('PoseLandmarker', 'pose_landmarker_lite.task', { numPoses: 1, minPoseDetectionConfidence: .5, minPosePresenceConfidence: .5, minTrackingConfidence: .5 }).catch(e => (console.error(e), null)); if (!pl) { v.end(); return null; }
  const s = blank(), B = { v, s, L: null, last: -1, tl: 0, manual: false, box: null };
  /** jednou za snímek hry; vrací stav řízení */
  B.poll = dt => { if (B.manual) return s; if (v.readyState < 2 || v.currentTime === B.last || document.hidden) { s.seen += dt; return s; } const now = performance.now(), d = cl((now - (B.tl || now - 33)) / 1000, .005, .12); B.last = v.currentTime; B.tl = now; try { const r = pl.detectForVideo(v, now), L = r.landmarks?.[0]; if (L) { B.L = L; read(s, L, r.worldLandmarks[0], d); } else s.seen += d; r.close?.(); } catch (e) { if (!B.err) { B.err = 1; console.error(e); } } return s; };
  B.feed = (L, w, d) => { B.L = L; read(s, L, w, d); };
  B.end = () => { v.end(); setTimeout(() => pl.close(), 60); };
  /** vaše postava v rohu, ať je vidět, co kamera čte */
  B.draw = (x, X, Y, W_, t, label, ring) => {
    const va = v.videoWidth / v.videoHeight || 16 / 9, H_ = W_ / va; x.save(); x.globalAlpha *= .92; x.fillStyle = '#02060acc'; x.fillRect(X - 3, Y - 3, W_ + 6, H_ + 6); x.save(); x.beginPath(); x.rect(X, Y, W_, H_); x.clip(); x.translate(X + W_, Y); x.scale(-1, 1); x.globalAlpha *= .55; try { x.drawImage(v, 0, 0, W_, H_); } catch { } x.restore(); x.fillStyle = rgba(1, .10); x.fillRect(X, Y, W_, H_);
    const ok = B.L && s.seen < .5, col = ok ? s.fire ? rgba(2, 1) : rgba(1, 1) : 'rgba(255,90,60,.9)', P = i => [X + (1 - B.L[i].x) * W_, Y + B.L[i].y * H_]; if (ok) { x.save(); x.beginPath(); x.rect(X, Y, W_, H_); x.clip(); x.lineCap = 'round'; for (const [w, c] of [[7, '#02060a'], [3.2, col]]) { x.lineWidth = w * Math.max(1, W_ / 260); x.strokeStyle = c; for (const [a, b] of BONES) { if ((B.L[a].visibility ?? 1) < .3 || (B.L[b].visibility ?? 1) < .3) continue; x.beginPath(); x.moveTo(...P(a)); x.lineTo(...P(b)); x.stroke(); } } const h = P(0); x.lineWidth = 3; x.strokeStyle = col; x.beginPath(); x.arc(h[0], h[1], Math.abs(P(11)[0] - P(12)[0]) * .30 + 3, 0, TAU); x.stroke(); x.restore(); }
    x.strokeStyle = col; x.lineWidth = 2; const c = 12; for (const [a, b, sx, sy] of [[X, Y, 1, 1], [X + W_, Y, -1, 1], [X, Y + H_, 1, -1], [X + W_, Y + H_, -1, -1]]) { x.beginPath(); x.moveTo(a + sx * c, b); x.lineTo(a, b); x.lineTo(a, b + sy * c); x.stroke(); }
    if (ring > 0) { x.fillStyle = rgba(2, 1); x.fillRect(X, Y + H_ - 6, W_ * cl(ring, 0, 1), 6); } if (label) { x.font = `500 ${W_ > 300 ? 21 : 16}px Saira`; x.textAlign = 'left'; x.fillStyle = '#e2f6ff'; x.shadowColor = '#02060a'; x.shadowBlur = 6; x.fillText(label, X, Y - 11); } x.restore();
  };
  return B;
}
