// Ovládání rukama: kurzor u konečků prstů, štípnutí kliká a tahá, stačí i chvíli podržet.
// V dílně jede přes velké ruční menu (handmenu.js) a jen jednou rukou; nad ním štípnutí otáčí hologram. Nic jiného ruce v dílně záměrně nedělají.
import { G } from './gfx.js';
import { W } from './world.js';
import { sfx } from './audio.js';
import { H, rgba } from './hud.js';
import { camera, task } from './vision.js';
import * as RM from './handmenu.js';
let K = null; const BONES = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 13, 17], [9, 10, 11, 12], [13, 14, 15, 16], [0, 17, 18, 19, 20]], TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)); export const dbg = () => K;
const HIT = 'button:not(:disabled),a[href],input:not(:disabled),select,[role=button]', body = document.body;
/** o = { blast, act, video?, cover? }; s cizím videem se kamera znovu neotvírá a kurzor sedí přesně na prstech v obraze */
export async function start(o) {
  if (K) return true; const [v, lm] = await Promise.all([o.video || camera(1280, 720), task('HandLandmarker', 'hand_landmarker.task', { numHands: 2, minHandDetectionConfidence: .45, minHandPresenceConfidence: .4, minTrackingConfidence: .4 }).catch(e => (console.error(e), null))]); if (!v || !lm || o.dead?.()) { if (!o.video) v?.end(); lm?.close(); return false; }
  const cv = document.createElement('canvas'); cv.id = 'hc'; cv.setAttribute('aria-hidden', 'true'); cv.popover = 'manual'; body.append(cv);
  K = { o, v, lm, cv, x: cv.getContext('2d'), last: -1, tr: [], hands: [], two: 0, ex0: 0, cool: 0, t: 0, id: 0, seen: 0, t0: performance.now(), clicks: 0, rects: [], rT: 0 }; raise(); size(); addEventListener('resize', size); body.classList.add('hands');
  if (!o.video) { const p = K.pv = document.createElement('div'); p.className = 'hv'; p.innerHTML = '<i></i><p></p>'; p.prepend(v); body.append(p); v.play?.().catch(() => { }); }
  H.draw.push(draw); tick(); return true;
}
export function stop() { if (!K) return; const k = K; k.tr.forEach(t => { t.tgt?.classList.remove('hh'); if (t.m) drop(t, true); }); K = null; RM.close(); cancelAnimationFrame(k.id); removeEventListener('resize', size); H.draw.splice(H.draw.indexOf(draw), 1); H.charge = 0; W.held = false; body.classList.remove('hands'); k.cv.remove(); k.pv?.remove(); if (!k.o.video) k.v.end(); setTimeout(() => k.lm.close(), 60); }
/** plátno s kurzorem patří nad všechno, i nad otevřený dialog */
function raise() { const c = K.cv; try { if (c.matches(':popover-open')) c.hidePopover(); c.showPopover(); } catch { } }
function size() { const k = K; if (!k) return; const d = Math.min(devicePixelRatio || 1, 2); k.cv.width = innerWidth * d; k.cv.height = innerHeight * d; k.x.setTransform(d, 0, 0, d, 0, 0); }

// ---------- z kamery na obrazovku
/** V dílně stačí pohyb v pohodlné části záběru. Spodek obrazovky je kousek pod středem záběru, aby u spodních dlaždic zůstalo vidět i zápěstí. */
function map(p) {
  if (!K.o.cover) return { x: (.5 - p.x) / Math.min(.64, .85 / (K.asp || 4 / 3)) * G.W + G.W / 2, y: (p.y - .40) / .50 * G.H + G.H / 2 };
  const va = K.v.videoWidth / K.v.videoHeight || 16 / 9, sa = G.W / G.H, sx = sa > va ? 1 : sa / va, sy = sa > va ? va / sa : 1; return { x: ((.5 - p.x) / sx + .5) * G.W, y: ((p.y - .5) / sy + .5) * G.H };
}
/** One Euro filtr: v klidu drží kurzor na místě, při rychlém pohybu nezdržuje */
class Euro { constructor() { this.v = null; this.d = 0; } step(v, dt) { if (this.v === null) return this.v = v; const a = f => 1 / (1 + 1 / (TAU * f * dt)), dv = (v - this.v) / dt; this.d += (dv - this.d) * a(1.2); return this.v += (v - this.v) * a(1.15 + .0065 * Math.abs(this.d)); } }
const dd = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
function observe(l, w, asp) { // prostorové body z modelu snesou i natočenou ruku, plochý obraz je jen záloha
  const s = w || l.map(p => ({ x: p.x * asp, y: p.y })), sz = dd(s[0], s[9]) || .01, up = [8, 12, 16, 20].map(i => dd(s[i], s[0]) > dd(s[i - 2], s[0]) * 1.10), P = l.map(map), pin = dd(s[4], s[8]) / sz;
  const fist = dd(s[8], s[0]) < dd(s[6], s[0]) * .8; // v pěsti jsou konečky taky u sebe, ale štípnutí to není
  return { P, c: P[9], pin: fist ? Math.max(pin, .6) : pin, open: up.every(Boolean) && pin > .62 && l[0].y > l[9].y, point: up[0] && !up[1] && !up[2] && !up[3] && pin > .55 };
}
/** jeden snímek; oddělené kvůli testům: list = [[21 bodů {x,y}]], world = totéž v metrech */
export function feed(list, now, asp = 4 / 3, world = []) {
  const k = K, dt = cl((now - (k.t || now - 33)) / 1000, .004, .1); k.t = now; k.now = now; k.asp = asp; k.cool -= dt; targets(now);
  const obs = list.map((l, i) => observe(l, world[i], asp)), free = new Set(obs), pairs = []; for (const t of k.tr) for (const o of obs) pairs.push([Math.hypot(t.c.x - o.c.x, t.c.y - o.c.y), t, o]); pairs.sort((a, b) => a[0] - b[0]); const done = new Set(); for (const [d, t, o] of pairs) if (d < G.W * .4 && !done.has(t) && free.has(o)) { done.add(t); free.delete(o); update(t, o, dt); }
  for (const t of [...k.tr]) if (!done.has(t)) { t.lost += dt; if (t.lost > (t.m ? .3 : .5)) { t.tgt?.classList.remove('hh'); t.tgt?.style.setProperty('--dw', 0); if (t.m) drop(t, t.m !== 'win'); k.tr.splice(k.tr.indexOf(t), 1); } }
  for (const o of free) { if (k.tr.length > 1) break; const t = { i: k.tr.some(t => t.i === 0) ? 1 : 0, fx: new Euro(), fy: new Euro(), ox: 0, oy: 0, s: 0, hold: 0, vs: 0, tr: 0, hist: [], pt: { x: 0, y: 0 }, c: o.c, rel: 0, dw: 0, pinch: false }; k.tr.push(t); update(t, o, dt); }
  k.tr.sort((a, b) => a.i - b.i); k.hands = k.tr; if (k.tr.length) k.seen = now; if (k.pv) preview(now); act(dt);
}
function update(t, o, dt) {
  const vx = (o.c.x - t.c.x) / dt / G.W; t.vs += (vx - t.vs) * .5; t.tr = Math.sign(vx) === Math.sign(t.tr) || !t.tr ? t.tr + vx * dt : vx * dt; t.lost = 0; t.P = o.P; t.c = o.c; t.pin = o.pin; t.open = o.open; t.point = o.point;
  t.s += ((o.point ? 1 : 0) - t.s) * (1 - Math.exp(-dt * 10)); const a = o.P[4], b = o.P[8], k = .5 + t.s * .5, x = t.fx.step(a.x + (b.x - a.x) * k, dt), y = t.fy.step(a.y + (b.y - a.y) * k, dt);
  // když se prsty zavírají, kurzor zpomalí, ať cíl neuteče; rozdíl se pak nenápadně dorovná
  const was = t.pinch, g = t.pinch || !t.hist.length ? 1 : cl((o.pin - .37) / .24, .15, 1), nx = t.hist.length ? t.pt.x + (x + t.ox - t.pt.x) * g : x, ny = t.hist.length ? t.pt.y + (y + t.oy - t.pt.y) * g : y; if (t.pinch) t.pt = { x: x + t.ox, y: y + t.oy }; else { t.pt = { x: nx, y: ny }; const f = Math.exp(-dt * 7); t.ox *= f; t.oy *= f; }
  t.rel = t.pinch && o.pin > .52 ? t.rel + 1 : 0; t.pinch = t.pinch ? t.rel < 2 : o.pin < .37; if (t.pinch && !was) { t.ox = t.pt.x - x; t.oy = t.pt.y - y; } t.was = was; t.pt.x = cl(t.pt.x, 4, G.W - 4); t.pt.y = cl(t.pt.y, 4, G.H - 4);
}

// ---------- co je pod kurzorem
const dlg = () => document.querySelector('dialog[open]');
function targets(now) { const k = K, d = dlg(); k.menu = !k.o.cover && !d && !H.handHook && k.o.idle?.() !== false && !body.matches('.making,.zen,.mirror,.flying,.off'); if (k.menu) { if (RM.sync(k.o.act)) k.rT = 0; } else if (!d) RM.close(); if (d !== k.dlg) { k.dlg = d; raise(); k.rT = 0; } if (now - k.rT < 110) return; k.rT = now; k.rects = []; for (const e of (d || document).querySelectorAll(HIT)) { const r = e.getBoundingClientRect(); if (r.width > 4 && r.height > 4 && r.right > 0 && r.bottom > 0 && r.left < G.W && r.top < G.H && e.id !== 'wake') k.rects.push([e, r]); } }
const far = (r, x, y) => Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
function pick(t) {
  if (K.menu) { t.under = null; t.direct = true; return t === K.main ? RM.at(t.pt.x, t.pt.y, t.tgt) : null; }
  const { x, y } = t.pt, u = t.under = document.elementFromPoint(x, y), hit = u?.closest(HIT); if (hit && hit.id !== 'wake') { t.direct = true; return hit; } t.direct = false;
  const rad = H.handHook ? 0 : u?.closest('.win') ? 12 : 44; if (!rad) return null; let b = null, bd = rad; for (const [e, r] of K.rects) { let d = far(r, x, y); if (e === t.tgt) d -= 14; if (d < bd) { const q = document.elementFromPoint(cl(x, r.left + 4, r.right - 4), cl(y, r.top + r.height / 2 - 3, r.top + r.height / 2 + 3)); if (q && (e === q || e.contains(q))) { b = e; bd = d; } } } return b;
}
const scroller = e => { for (; e && e !== body; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return e; return null; };
const send = (e, type, t, C = PointerEvent) => e.dispatchEvent(new C(type, { bubbles: true, cancelable: true, composed: true, clientX: t.pt.x, clientY: t.pt.y, pointerId: 90 + t.i, pointerType: 'touch', isPrimary: true, button: 0, buttons: type === 'pointerup' ? 0 : 1, detail: 1 }));
function click(e, t) { if (!e.isConnected) return; K.clicks++; t.ring = 1; K.rT = 0; if (e.matches('input[type=text],input[type=password]')) { e.focus(); if ((e.id === 'say' || e.hasAttribute('data-mic')) && H.mic !== 'on') document.querySelector('#orb').click(); return; } send(e, 'click', t, MouseEvent); }

// ---------- štípnutí: stisk, tah, puštění
function press(t) {
  if (K.menu) { const o = t.hist.find(h => K.now - h.t < 200 && K.now - h.t > 50 && h.e?.isConnected), e = K.now - t.ot < 450 && t.oe?.isConnected ? t.oe : o ? o.e : t.tgt; t.sx = t.lx = t.pt.x; t.sy = t.ly = t.pt.y; t.dT = K.now; t.far = 0; t.m = 'nic'; if (t !== K.main) return; if (e) { t.dw = 0; t.dwOff = true; e.classList.add('hp'); setTimeout(() => e.classList.remove('hp'), 220); click(e, t); } else { t.m = 'volno'; sfx('tick'); } return; }
  const past = t.hist.find(h => K.now - h.t < 170 && K.now - h.t > 60 && h.e?.isConnected), e = past && !(t.tgt && t.direct) ? past.e : t.tgt; t.sx = t.lx = t.pt.x; t.sy = t.ly = t.pt.y; t.dT = K.now; t.far = 0; t.fired = false;
  if (e) { t.el = e; if (e.type === 'range') { t.m = 'range'; slide(t); } else { t.m = 'ui'; e.classList.add('hp'); send(e, 'pointerdown', t); } sfx('tick'); return; }
  if (H.handHook) return; const u = t.under, g = u?.closest('[data-grab]'); if (g) { t.m = 'grab'; t.el = g; send(g, 'pointerdown', t); return; }
  const s = scroller(u), w = u?.closest('.win'); if (s && !u.closest('header')) { t.m = 'scroll'; t.el = s; sfx('tick'); return; } if (w && H.win) { t.m = 'win'; t.el = w; H.win.grab(w, 'h' + t.i, t.pt.x, t.pt.y); return; } if (dlg() || u && u !== document.querySelector('#gl') && u.closest('dialog,.ap,.hc,.lad')) { t.m = 'nic'; return; } t.m = 'volno'; sfx('tick');
}
const slide = t => { const r = t.el.getBoundingClientRect(), mn = +t.el.min || 0, mx = +t.el.max || 100, st = +t.el.step || 1, v = mn + cl((t.pt.x - r.left - 8) / (r.width - 16), 0, 1) * (mx - mn); t.el.value = Math.round(v / st) * st; t.el.dispatchEvent(new Event('input', { bubbles: true })); };
function drag(t) {
  const dx = t.pt.x - t.lx, dy = t.pt.y - t.ly; t.lx = t.pt.x; t.ly = t.pt.y; t.far = Math.max(t.far, Math.hypot(t.pt.x - t.sx, t.pt.y - t.sy));
  if (t.m === 'ui') {
    if (t.far > 38 && !t.fired) { const e = t.el, w = e.closest('.win'), s = scroller(e), arc = e.closest('#dial'), to = s && Math.abs(t.pt.y - t.sy) > 30 ? 'scroll' : w && H.win ? 'win' : arc ? 'dial' : null; if (to) { e.classList.remove('hp'); send(e, 'pointercancel', t); t.m = to; t.el = to === 'scroll' ? s : to === 'win' ? w : arc; if (to === 'win') H.win.grab(w, 'h' + t.i, t.pt.x, t.pt.y); return; } }
    else if (!t.fired && t.far < 20 && K.now - t.dT > 480 && !t.el.closest('.win,.ab,.tb')) { t.fired = true; t.el.classList.remove('hp'); send(t.el, 'pointerup', t); click(t.el, t); } // podržení platí taky jako klik
  } else if (t.m === 'range') slide(t); else if (t.m === 'grab') send(t.el, 'pointermove', t); else if (t.m === 'win') H.win?.move('h' + t.i, t.pt.x, t.pt.y); else if (t.m === 'scroll') { t.el.scrollTop -= dy * 1.35; if (Math.abs(dx) > Math.abs(dy)) t.el.scrollLeft -= dx * 1.35; }
  else if (t.m === 'dial') { const h = innerWidth <= 820 || innerHeight > innerWidth, d = h ? t.pt.x - t.sx : t.pt.y - t.sy; if (Math.abs(d) > 62) { t.sx = t.pt.x; t.sy = t.pt.y; act_next(d > 0 ? -1 : 1); } }
}
const act_next = d => { sfx('hover'); K.o.act.next(d); };
function drop(t, cancel) {
  const m = t.m, e = t.el; t.m = null; t.el = null; if (m === 'ui') { e.classList.remove('hp'); if (t.fired) return; const r = e.getBoundingClientRect(), ok = !cancel && e.isConnected && (t.far < 60 || far(r, t.pt.x, t.pt.y) < 30); send(e, ok ? 'pointerup' : 'pointercancel', t); if (ok) click(e, t); }
  else if (m === 'range') e.dispatchEvent(new Event('change', { bubbles: true })); else if (m === 'grab') send(e, 'pointerup', t); else if (m === 'win') H.win?.drop('h' + t.i);
}
function act(dt) {
  const k = K, hs = k.tr, hook = H.handHook; if (!hs.includes(k.main)) k.main = hs[0] || null; if (k.menu && hs.length > 1 && !k.main.m) { const o = hs.find(t => t !== k.main); if (o.c.y < k.main.c.y - G.H * .28) k.main = o; } for (const t of hs) {
    const p = t.tgt; if (!t.m) { t.tgt = pick(t); if (t.tgt !== p) { p?.classList.remove('hh'); p?.style.setProperty('--dw', 0); t.tgt?.classList.add('hh'); if (t.tgt && !hook) sfx('hover'); t.dw = 0; t.dwOff = false; } } t.hist.unshift({ t: k.now, e: t.tgt }); if (t.hist.length > 9) t.hist.pop();
    if (t.pinch && !t.was) press(t); else if (t.m && t.pinch) drag(t); else if (t.m && !t.pinch) { drop(t); k.cool = Math.max(k.cool, .35); }
    // komu štípnutí nejde: namířit ukazovákem na tlačítko a chvíli počkat
    t.age = (t.age || 0) + dt; const sp = t.lp ? Math.hypot(t.pt.x - t.lp.x, t.pt.y - t.lp.y) / dt : 0; t.lp = { ...t.pt }; t.sp = (t.sp || 0) + (sp - (t.sp || 0)) * .3; const wait = k.menu ? .95 : t.point ? 1.25 : (k.dlg || t.tgt?.matches('.bk,.hn')) ? 1.5 : 0;
    if (!t.m && wait && t.tgt && t.direct && !t.dwOff && !t.lost && t.age > .5 && t.sp < Math.max(90, G.W * .11)) { t.dw += dt / wait; if (t.dw >= 1) { t.dw = 0; t.dwOff = true; send(t.tgt, 'pointerdown', t); send(t.tgt, 'pointerup', t); click(t.tgt, t); } } else if (!t.m && !t.lost) t.dw = Math.max(0, t.dw - dt * 2); if (t.pin > .6) { t.oe = t.tgt; t.ot = k.now; } if (k.menu) t.tgt?.style.setProperty('--dw', t.dwOff ? 0 : cl(t.dw, 0, 1).toFixed(3));
  }
  if (hook) { k.two = 0; W.held = false; return hook(hs.map(t => ({ P: t.P, c: t.c, pt: t.pt, open: t.open, pinch: t.pinch && !t.m }))); }
  const pin = hs.filter(t => t.m === 'volno'); if (pin.length) W.touchT = G.time;
  if (pin.length === 2) { const d = Math.hypot(pin[0].pt.x - pin[1].pt.x, pin[0].pt.y - pin[1].pt.y); if (!k.two) { k.two = Math.max(60, d); k.z0 = W.zoomT; sfx('lockon'); } const r = d / k.two; W.zoomT = cl(k.z0 * r, .6, 2.6); W.applyView(); W.held = true; }
  else { if (k.two) { k.two = 0; pin.forEach(t => { t.rx = t.pt.x; t.ry = t.pt.y; }); } if (pin.length) { const t = pin[0]; if (t.was && t.rx !== undefined) { W.held = true; W.rot((t.pt.x - t.rx) * .0068, (t.pt.y - t.ry) * .005); } t.rx = t.pt.x; t.ry = t.pt.y; } else { if (k.held) W.held = false; } } k.held = pin.length > 0; hs.forEach(t => { if (t.m !== 'volno') t.rx = undefined; });
}
function preview(now) { const k = K, on = k.tr.length > 0, p = k.pv; p.classList.toggle('ok', on); p.classList.toggle('low', on && now - k.t0 > 9000); const s = on ? k.clicks ? '' : 'Namiřte a chvíli podržte' : now - k.t0 > 1500 ? 'Zvedněte ruku před kameru' : 'Hledám ruce'; const e = p.querySelector('p'); if (e.textContent !== s) e.textContent = s; }
function tick() { const k = K; if (!k) return; k.id = requestAnimationFrame(tick); if (k.v.readyState < 2 || k.v.currentTime === k.last || document.hidden) return; k.last = k.v.currentTime; try { const now = performance.now(), r = k.lm.detectForVideo(k.v, now); feed(r.landmarks || [], now, k.v.videoWidth / k.v.videoHeight, r.worldLandmarks); } catch (e) { if (!k.err) { k.err = 1; console.error(e); } } }

// ---------- kresba: ruka ze světla, kurzor a rámeček cíle
function draw(_, t, dt) {
  const k = K; if (!k) return; const x = k.x; x.clearRect(0, 0, G.W, G.H); x.lineCap = x.lineJoin = 'round';
  for (const h of k.tr) {
    const e = 1 - Math.exp(-dt * 38), d = h.d ||= { x: h.pt.x, y: h.pt.y }; d.x += (h.pt.x - d.x) * e; d.y += (h.pt.y - d.y) * e; const on = !!h.pinch, c = on ? 2 : 1, q = k.o.cover ? 1 : .42, m = .5 + h.s * .5, ax = h.P[4].x + (h.P[8].x - h.P[4].x) * m, ay = h.P[4].y + (h.P[8].y - h.P[4].y) * m, X = p => k.o.cover ? p.x : d.x + (p.x - ax) * q, Y = p => k.o.cover ? p.y : d.y + (p.y - ay) * q, al = (k.o.cover ? .5 : k.menu ? .2 : .62) * (h.lost ? .4 : 1);
    for (const [w, a] of [[8, .10], [1.6, al]]) { x.lineWidth = w; x.strokeStyle = rgba(c, a); for (const b of BONES) { x.beginPath(); b.forEach((i, j) => x[j ? 'lineTo' : 'moveTo'](X(h.P[i]), Y(h.P[i]))); x.stroke(); } } x.fillStyle = rgba(c, al); for (const i of [4, 8, 12, 16, 20]) { x.beginPath(); x.arc(X(h.P[i]), Y(h.P[i]), 3, 0, TAU); x.fill(); }
    const g = h.m === 'ui' || h.m === 'range' ? h.el : h.m ? null : h.tgt; if (g?.isConnected) { const r = g.getBoundingClientRect(), b = h.box ||= { l: d.x, t: d.y, r: d.x, b: d.y }, z = 1 - Math.exp(-dt * 22), o = on ? 2 : 7; b.l += (r.left - o - b.l) * z; b.t += (r.top - o - b.t) * z; b.r += (r.right + o - b.r) * z; b.b += (r.bottom + o - b.b) * z; const n = Math.min(14, (b.r - b.l) / 3, (b.b - b.t) / 3); x.fillStyle = rgba(2, on ? .22 : .09); x.fillRect(b.l, b.t, b.r - b.l, b.b - b.t); x.lineWidth = 2.5; x.strokeStyle = rgba(2, 1); for (const [cx, cy, sx, sy] of [[b.l, b.t, 1, 1], [b.r, b.t, -1, 1], [b.l, b.b, 1, -1], [b.r, b.b, -1, -1]]) { x.beginPath(); x.moveTo(cx + sx * n, cy); x.lineTo(cx, cy); x.lineTo(cx, cy + sy * n); x.stroke(); } } else h.box = null;
    // kroužek se stahuje, jak se prsty blíží k sobě
    const cR = on ? 7 : 8 + 15 * cl((h.pin - .37) / .5, 0, 1); x.lineWidth = 4.5; x.strokeStyle = '#02060acc'; x.beginPath(); x.arc(d.x, d.y, cR, 0, TAU); x.stroke(); x.lineWidth = 2.2; x.strokeStyle = on ? rgba(2, 1) : '#eafaff'; x.beginPath(); x.arc(d.x, d.y, cR, 0, TAU); x.stroke(); x.fillStyle = on ? rgba(2, 1) : '#fff'; x.beginPath(); x.arc(d.x, d.y, on ? 4.5 : 2.6, 0, TAU); x.fill();
    if (h.dw > .08) { x.lineWidth = 4; x.strokeStyle = rgba(2, 1); x.beginPath(); x.arc(d.x, d.y, 29, -Math.PI / 2, -Math.PI / 2 + TAU * h.dw); x.stroke(); } if (h.ring > 0) { x.lineWidth = 2.5 * h.ring; x.strokeStyle = rgba(2, h.ring); x.beginPath(); x.arc(d.x, d.y, 10 + (1 - h.ring) * 46, 0, TAU); x.stroke(); h.ring -= dt * 2.6; }
  }
  const p = k.tr.filter(h => h.m === 'volno'); if (p.length === 2) { x.setLineDash([3, 8]); x.lineWidth = 2; x.strokeStyle = rgba(2, .8); x.beginPath(); x.moveTo(p[0].d.x, p[0].d.y); x.lineTo(p[1].d.x, p[1].d.y); x.stroke(); x.setLineDash([]); }
}
