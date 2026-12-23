// Ovládání rukama: štípnutí otáčí, dvě ruce rozkládají, otevřená dlaň střílí, mávnutí listuje.
import { G } from './gfx.js';
import { W } from './world.js';
import { sfx } from './audio.js';
import { H, rgba } from './hud.js';
import { camera, task } from './vision.js';
let K = null; const BONES = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 13, 17], [9, 10, 11, 12], [13, 14, 15, 16], [0, 17, 18, 19, 20]]; export const dbg = () => K;
export async function start(o) {
  if (K) return true; const [v, lm] = await Promise.all([camera(640, 480), task('HandLandmarker', 'hand_landmarker.task', { numHands: 2, minHandDetectionConfidence: .6, minTrackingConfidence: .55 }).catch(e => (console.error(e), null))]); if (!v || !lm) { v?.end(); lm?.close(); return false; }
  K = { o, v, lm, last: -1, hands: [], two: 0, ex0: 0, cool: 0, t: 0, id: 0 }; H.draw.push(draw); tick(); return true;
}
export function stop() { if (!K) return; const k = K; K = null; cancelAnimationFrame(k.id); H.draw.splice(H.draw.indexOf(draw), 1); H.charge = 0; W.held = false; k.v.end(); setTimeout(() => k.lm.close(), 60); }
const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** body ruky ve videu → plocha obrazovky (zrcadlově, výřez 80 % záběru, ať není nutné mávat až k okraji) */
const map = p => ({ x: ((1 - p.x) - .5) / .8 * G.W + G.W / 2, y: (p.y - .5) / .8 * G.H + G.H / 2 });
export function feed(list, now, asp = 4 / 3) { // oddělené kvůli testům: list = [[21 bodů {x,y}]]
  const k = K, dt = Math.min(.1, Math.max(.001, (now - (k.t || now - 33)) / 1000)); k.t = now; const old = k.hands, hs = list.map(l => { const s = l.map(p => ({ x: p.x * asp, y: p.y })), size = d2(s[0], s[9]) || .01, P = l.map(map), c = P[9], o = old.map(h => [Math.hypot(h.c.x - c.x, h.c.y - c.y), h]).sort((a, b) => a[0] - b[0])[0], prev = o && o[0] < G.W * .3 ? o[1] : null, pin = d2(s[4], s[8]) / size, up = [8, 12, 16, 20].filter(i => d2(s[i], s[0]) > d2(s[i - 2], s[0]) * 1.12).length; return { P, c, pt: { x: (P[4].x + P[8].x) / 2, y: (P[4].y + P[8].y) / 2 }, size, pinch: prev?.pinch ? pin < .46 : pin < .30, open: up === 4 && pin > .62, prev, hold: prev?.hold || 0, vx: prev ? (c.x - prev.c.x) / dt / G.W : 0, vs: prev?.vs || 0 }; }); k.hands = hs; k.cool -= dt; if (H.handHook) { k.two = 0; if (k.ch) { H.charge = 0; k.ch = false; } W.held = false; return H.handHook(hs); }
  const pin = hs.filter(h => h.pinch); if (pin.length) k.o.act && (W.touchT = G.time);
  if (pin.length === 2) { const d = Math.hypot(pin[0].pt.x - pin[1].pt.x, pin[0].pt.y - pin[1].pt.y); if (!k.two) { k.two = Math.max(60, d); k.ex0 = W.exT; k.z0 = W.zoomT; sfx('lockon'); } const r = d / k.two; if (W.cur && W.cur.name !== 'zeme') { const e = Math.max(0, Math.min(1, k.ex0 + (r - 1) * .75)); if ((e > .5) !== (W.exT > .5)) sfx(e > .5 ? 'explode' : 'implode'); W.exT = e; } else { W.zoomT = Math.max(.6, Math.min(2.6, k.z0 * r)); W.applyView(); } W.held = true; }
  else { if (k.two) { k.two = 0; W.explode(W.exT > .5 ? 1 : 0); } if (pin.length === 1) { const h = pin[0]; if (h.prev?.pinch) { W.held = true; W.rot((h.pt.x - h.prev.pt.x) * .0075, (h.pt.y - h.prev.pt.y) * .0055); } else sfx('tick'); } else W.held = false; }
  let ch = null; for (const h of hs) { h.vs += (h.vx - h.vs) * .5; if (h.open && Math.abs(h.vs) > 1.5 && k.cool <= 0 && hs.length === 1) { k.cool = 1.1; H.next(h.vs > 0 ? -1 : 1); sfx('whoosh'); h.hold = 0; continue; } if (h.open && !pin.length && Math.abs(h.vs) < .28 && k.cool <= 0) { h.hold += dt; if (h.hold > .35 && h.prev && h.prev.hold <= .35) sfx('charge', .8); if (h.hold > .35) ch = h; if (h.hold > 1.25) { k.cool = 1.3; const x = h.c.x, y = h.c.y; k.o.blast(Math.max(40, Math.min(G.W - 40, x)), Math.max(40, Math.min(G.H - 40, y)), 1); h.hold = 0; ch = null; } } else h.hold = 0; }
  if (ch) { H.charge = (ch.hold - .35) / .9; H.chargeP = [ch.c.x, ch.c.y]; } else if (k.ch) H.charge = 0; k.ch = !!ch;
}
function tick() { const k = K; if (!k) return; k.id = requestAnimationFrame(tick); if (k.v.readyState < 2 || k.v.currentTime === k.last || document.hidden) return; k.last = k.v.currentTime; try { const now = performance.now(), r = k.lm.detectForVideo(k.v, now); feed(r.landmarks || [], now, k.v.videoWidth / k.v.videoHeight); } catch (e) { if (!k.err) { k.err = 1; console.error(e); } } }
function draw(x) { // holografické ruce přes obraz
  if (!K) return; for (const h of K.hands) { const c = h.pinch ? 2 : 1; x.lineCap = x.lineJoin = 'round'; for (const [w, a] of [[9, .13], [2, .85]]) { x.lineWidth = w; x.strokeStyle = rgba(c, a); for (const b of BONES) { x.beginPath(); b.forEach((i, j) => x[j ? 'lineTo' : 'moveTo'](h.P[i].x, h.P[i].y)); x.stroke(); } } h.P.forEach((p, i) => { x.fillStyle = rgba([4, 8].includes(i) ? 2 : c, 1); x.beginPath(); x.arc(p.x, p.y, i % 4 || !i ? 2.6 : 4.4, 0, 6.283); x.fill(); }); if (h.pinch) { x.lineWidth = 2; x.strokeStyle = rgba(2, .9); x.beginPath(); x.arc(h.pt.x, h.pt.y, 17, 0, 6.283); x.stroke(); } }
  if (K.two) { const p = K.hands.filter(h => h.pinch); if (p.length === 2) { x.setLineDash([3, 8]); x.lineWidth = 2; x.strokeStyle = rgba(2, .8); x.beginPath(); x.moveTo(p[0].pt.x, p[0].pt.y); x.lineTo(p[1].pt.x, p[1].pt.y); x.stroke(); x.setLineDash([]); } }
}
