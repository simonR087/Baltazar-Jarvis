// Souboj dvou hráčů před jednou kamerou: vlevo hráč 1, vpravo hráč 2, každý ve svém obleku.
import * as T from '../lib/three.js';
import { G, shock, flash, shake, glitch } from './gfx.js';
import { W } from './world.js';
import { Armor } from './suit.js';
import { dress } from './outfit.js';
import { C, list } from './closet.js';
import { A, sfx } from './audio.js';
import { H, big } from './hud.js';
import { camera, task } from './vision.js';
import { breadGeo } from './subjects.js';
import { burst, sparks, beam } from './fx.js';
import { backdrop, detach, lights, orb, lens, feed, rig, onBody, vec, at, s2 } from './tryon.js';
import { shieldMesh, RIP } from './duel.js';
import * as De from './debris.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rr = (a, b) => a + (b - a) * Math.random(), cl = (v, a, b) => Math.max(a, Math.min(b, v)), $ = s => document.querySelector(s), TAU = Math.PI * 2, t1 = V(), t2 = V(), t3 = V();
const COL = ['#4fd2ff', '#ff9a3c'], HEX = [0x4fd2ff, 0xff9a3c], NAME = ['Hráč 1', 'Hráč 2'], SIDE = ['L', 'P'], ROUND = 75, WINS = 2;
let D = null, BG, OG; export const dbg = () => D;

export async function start(o) {
  const v = await camera(1280, 720); if (!v) return null; const pl = await task('PoseLandmarker', 'pose_landmarker_lite.task', { numPoses: 2, minPoseDetectionConfidence: .5, minPosePresenceConfidence: .5, minTrackingConfidence: .5 }).catch(e => (console.error(e), null)); if (!pl) { v.end(); return null; }
  BG ||= breadGeo(); OG ||= new T.IcosahedronGeometry(1, 3); G.fx.fadeTo = 0; await new Promise(r => setTimeout(r, 450)); const root = new T.Group(); G.scene.add(root); const { tex, bg } = backdrop(v, root), pt = lights(root), lo = matchMedia('(pointer: coarse)').matches;
  D = { o, v, pl, root, tex, bg, pt, t: 0, last: -1, st: 'cekam', q: [], sho: [], pops: [], wins: [0, 0], round: 0, ts: 1, time: ROUND, env: G.scene.environmentIntensity, room: false }; D.p = [0, 1].map(i => player(i, lo));
  const l = list().map(x => x.c), a = l.find(c => c.n === C.cur.n) || l[0]; wear(D.p[0], a); wear(D.p[1], l[(l.indexOf(a) + 3) % l.length]);
  W.mode = 'zrcadlo'; W.stage.root.visible = false; D.hid = Object.values(W.subs).map(s => [s, s.group.visible]); D.hid.forEach(([s]) => s.group.visible = false); W.morph.o.visible = false; G.freeCam = G.outside = true; G.scene.environmentIntensity = .85; document.body.classList.add('mirror', 'tryon', 'verzus');
  const m = $('#mode'); m.hidden = false; m.innerHTML = '<button class="bk big" type="button">Zpět do dílny</button><div class="vs"><button class="big a" type="button">Další oblek</button><button class="big go" type="button">Začít</button><button class="big b" type="button">Další oblek</button></div>'; const on = (s, f) => m.querySelector(s).onclick = () => { sfx('click'); D && f(); }; on('.bk', () => stop()); on('.a', () => next(D.p[0])); on('.b', () => next(D.p[1])); on('.go', () => D.p.every(b => b.on) ? D.p.forEach(ready) : pop([G.W / 2, G.H * .5], 'Nejdřív se postavte oba před kameru', '#ffe2b8'));
  H.draw.push(draw); G.fx.fadeTo = 1; return { frame, stop, cmd };
}
function player(i, lo) {
  const a = new Armor(lo ? { lo: true } : undefined); a.u.uRev.value = 1; a.u.uGlow.value = 1.7; D.root.add(a.root); a.root.visible = false; const sm = shieldMesh({ value: new T.Color(COL[i]) }); D.root.add(sm);
  return { i, a, occ: detach(a), sm, v: D.v, o: { say() { }, win() { } }, room: false, t: 0, seg: {}, P: Array.from({ length: 33 }, () => V()), Q: Array.from({ length: 33 }, () => V()), vT: new Float32Array(33), s: 0, w: .9, first: 0, seen: -9, S: V(), U: V(0, 1, 0), XS: V(1, 0, 0), ZT: V(0, 0, 1), E: V(), hs: ['L', 'R'].map((s, k) => ({ s, i: k, c: 0, cool: 0, hot: 0, orb: orb(D.root), pos: V(), dir: V(), f: V(), up: V(), t: V() })), hp: 100, gh: 100, en: 100, lost: 0, shT: 9, shK: 0, brk: 0, inv: 0, kick: 0, both: 0, up2: 0, one: 0, x: 0 };
}
function wear(b, c) { b.c = c; dress(b.a, c); b.a.meshes.forEach(m => m.frustumCulled = false); }
function next(b) { if (D.st !== 'cekam') return; const l = list().map(x => x.c), o = D.p[1 - b.i].c; let k = l.findIndex(c => c.n === b.c.n); do k = (k + 1) % l.length; while (l[k].n === o.n && l.length > 2); wear(b, l[k]); b.ok = false; sfx('servo'); sfx('clank', .8); if (b.first) b.a.assemble(1.2, () => { if (Math.random() < .3) sfx('clank', .6); }, 1.1); }
function ready(b) { if (b.ok || D.st !== 'cekam') return; b.ok = true; sfx('ok'); pop(s2(b.E), 'Připraveno', COL[b.i]); if (D.p.every(x => x.ok)) { D.wins = [0, 0]; D.round = 0; D.o.say('verzusStart'); round(); } }
const later = (s, c) => D.q.push([D.t + s, c]), pop = (p, t, c = '#ffe2b8') => D.pops.push({ x: p[0] + rr(-10, 10), y: p[1], t, c, l: 1.15 }), ppm = b => G.H / (2 * Math.tan(G.cam.fov * Math.PI / 360) * Math.max(.4, -b.S.z));
const chest = b => t3.copy(b.S).addScaledVector(b.U, -.14).clone();
function clean() { D.sho.forEach(s => D.root.remove(s.m)); D.sho = []; D.p.forEach(b => b.ray = null); }

// ---------- kola
function round() {
  $('#mode .end')?.remove(); $('#mode .vs').hidden = true; clean(); De.clear(true); D.q = []; D.ts = 1; D.round++; D.time = ROUND; D.st = 'odpocet'; D.cd = 3.6; D.cdN = 9; for (const b of D.p) { Object.assign(b, { hp: 100, gh: 100, en: 100, lost: 0, brk: 0, inv: 0, both: 0, up2: 0, one: 0 }); b.cdB = b.cdT = 0; if (b.dead) { b.dead = false; b.a.assemble(1.6, () => { if (Math.random() < .3) sfx('clank', .7); }, 1.1); } } big(D.round + '. kolo');
}
function finish(w) {
  if (D.st !== 'boj') return; D.st = 'ko'; clean(); A.stop(); D.p.forEach(b => { b.want = false; }); if (w === null) { sfx('gong'); big('Nerozhodně'); D.round--; D.o.say('verzusRemiza'); return void later(2.4, round); }
  D.wins[w]++; const l = D.p[1 - w]; ko(l); const end = D.wins[w] >= WINS; later(2.4, () => { if (end) return result(w); big('Kolo pro hráče ' + (w + 1)); D.o.say('verzus' + SIDE[w]); later(2.2, round); });
}
function ko(b) { b.dead = true; D.ts = .2; const a = b.a, c = chest(b), p = s2(c), dx = b.i ? 1 : -1; a.root.updateMatrixWorld(true); burst(c, 0xffa04a, 260, 2.8, 1.1); burst(c, 0xffffff, 60, 2, .5); sfx('explode'); sfx('boom', 1.2); sfx('gong'); flash(.5, [1, .8, .5]); shake(1.2); glitch(.2); shock(p[0] / G.W, 1 - p[1] / G.H, 1, 1.8); for (const m of a.meshes) if (m.visible && m.parent.visible) De.shed(a, m, V(dx * rr(-.3, 1.7), rr(.4, 2.4), rr(-.6, 1.2)), 8); }
function result(w) {
  D.st = 'konec'; D.win = w; D.ts = 1; D.p.forEach(b => { b.up2 = b.x = 0; b.ok = false; }); D.o.say('verzusVitez' + SIDE[w]); D.o.win?.('dvojboj'); const l = D.p[1 - w]; De.clear(true); l.dead = false; l.a.assemble(1.6, () => { if (Math.random() < .3) sfx('clank', .7); }, 1.1); burst(D.p[w].E.clone().addScaledVector(D.p[w].U, .3), HEX[w], 200, 2, 1.4); sfx('dav', 1.5);
  const d = document.createElement('div'); d.className = 'end sm'; d.innerHTML = `<h2>Vyhrává hráč ${w + 1}</h2><b style="color:${COL[w]}">${D.wins[0]} : ${D.wins[1]}</b><p class="po">Oba zvedněte obě ruce: odveta. Ruce zkřížené do X: zpět do dílny.</p><div><button class="y" type="button">Odveta</button><button class="c" type="button">Jiné obleky</button><button class="n" type="button">Dost</button></div>`; $('#mode').append(d); d.querySelector('.y').onclick = () => { sfx('up'); again(); }; d.querySelector('.c').onclick = () => { sfx('click'); lobby(); }; d.querySelector('.n').onclick = () => { sfx('click'); stop(); };
}
const again = () => { D.wins = [0, 0]; D.round = 0; round(); };
function lobby() { $('#mode .end')?.remove(); $('#mode .vs').hidden = false; clean(); De.clear(true); D.q = []; D.st = 'cekam'; D.wins = [0, 0]; D.p.forEach(b => { b.ok = false; b.hp = b.gh = b.en = 100; b.lost = 0; b.up2 = b.one = 0; if (b.dead) { b.dead = false; b.a.assemble(1.4, null, 1.1); } }); }

// ---------- útoky
function fire(b, h) {
  const o = D.p[1 - b.i]; b.en -= 13; b.idle = .55; h.cool = .42; h.hot = 1; h.c = .3; shot(b, h.pos.clone(), s2(Math.random() < .7 ? o.E : chest(o)), { r: .10, d: 4, T: 1.05 }); sfx('pew'); burst(h.pos, HEX[b.i], 16, .9, .3);
}
function shot(b, from, p, q) { const m = q.toast ? new T.Mesh(BG, new T.MeshStandardMaterial({ color: 0xc98540, roughness: .8, emissive: HEX[b.i], emissiveIntensity: .7 })) : new T.Mesh(OG, new T.MeshBasicMaterial({ color: new T.Color(COL[b.i]).multiplyScalar(3.4) })); m.scale.setScalar(q.toast ? .12 : .052); m.position.copy(from); m.frustumCulled = false; D.root.add(m); D.sho.push({ m, from, by: b.i, x: p[0], y: p[1], t: 0, ...q }); }
function salvo(b) { if (b.cdT > 0 || b.en < 40) return void (b.cdT > 0 || no(b)); b.en -= 40; b.idle = 1; b.cdT = 7; sfx('missile'); pop(s2(b.E), 'Salva topinek', COL[b.i]); for (let i = 0; i < 4; i++) later(i * .32, () => { if (D.st !== 'boj') return; const o = D.p[1 - b.i], h = b.hs[i % 2]; shot(b, h.pos.clone(), s2(i % 2 ? chest(o) : o.E), { r: .12, d: 5, T: 1.45, toast: 1, arc: .55 }); sfx('visor'); }); }
function ray(b) { if (b.cdB > 0 || b.ray || b.en < 45) return void (b.cdB > 0 || b.ray || no(b)); b.en -= 45; b.idle = 1.4; b.cdB = 8; b.ray = { t: 0, y: s2(D.p[1 - b.i].E)[1] }; sfx('charge', 1); sfx('warn'); }
const no = b => { if ((b.noT || 0) > D.t) return; b.noT = D.t + 1.5; pop(s2(b.E), 'Málo energie', '#ff7a5a'); sfx('no'); };
function wound(b, d, p, from, s) {
  if (D.st !== 'boj' || b.hp <= 0) return; const c = chest(b).addScaledVector(b.ZT, .2);
  if (b.sh) { b.sm.material.uniforms.uH.value = 1; sfx('lock'); sfx('clank', 1.2); burst(c, HEX[b.i], 80, 1.8, .5); shock(p[0] / G.W, 1 - p[1] / G.H, .5, 1.3); if (s && b.shT < .38 && !s.back) { pop(p, 'Odraženo!', COL[b.i]); b.en = Math.min(100, b.en + 12); shot(b, c, s2(D.p[1 - b.i].E), { r: s.r, d: s.d + 2, T: .95, toast: s.toast, back: 1 }); D.o.win?.('kryt'); return; } b.en -= s ? 7 + d * .6 : 60; if (b.en <= 0) { b.en = 0; b.brk = 2; sfx('down'); pop(p, 'Štít padl', '#ff7a5a'); } else pop(p, 'Kryto', '#bfeeff'); if (s) return; d *= .4; }
  b.hp = Math.max(0, b.hp - d); b.kick = .22; b.a.u.uHit.value = .3; pop(p, '−' + Math.round(d), '#ff7a5a'); sfx('hit'); sfx('clank', 1.1); sparks(c, 0xffc27a, 34); burst(c, 0xff8a3a, 50, 1.5, .6); shake(.3); const n = Math.floor((100 - b.hp) / 25); if (n > b.lost && b.hp > 0) { b.lost = n; rip(b, n); } if (b.hp <= 0) finish(from.i);
}
function rip(b, n) { const a = b.a; for (const k of RIP[(n - 1) % 4]) { const m = a.meshes.find(m => m.userData.k === k && m.visible && m.parent.visible !== false); if (!m) continue; a.root.updateMatrixWorld(true); De.chain(a, m).forEach(q => De.shed(a, q, V((b.i ? 1 : -1) * rr(.4, 1.6), rr(1, 2), rr(.1, 1.1)))); sfx('boom', .4); return; } }

// ---------- postoje
function posture(b, dt) {
  const [L, R] = b.hs, w = b.w, both = L.on && R.on, m = (L.up + R.up) / 2, d = both ? L.C0.distanceTo(R.C0) / w : 9, x = both ? t2.subVectors(L.C0, R.C0).dot(b.XS) / w : -9, high = h => h.on && h.up > 1.5 && h.ext > .78, up2 = high(L) && high(R), fight = D.st === 'boj'; b.brk -= dt; b.cdB -= dt; b.cdT -= dt; b.idle = (b.idle || 0) - dt;
  const guard = both && m < 1.65 && L.ext < .95 && R.ext < .95 && (b.want ? m > .72 && d < .52 : x > .02 && m > .72 && d < .6 || d < .36 && m > .94); b.want = fight && guard; const cross = both && x > .05 && L.up > .75 && R.up > .75 && m < 1.6;
  const near = both && !guard && d < .32 && L.up > .3 && L.up < 1.1 && R.up > .3 && R.up < 1.1 && L.ext < .93 && R.ext < .93 && L.up + R.up > 1.18; b.near = near;
  const hold = (k, c, lim, f) => { b[k] = c ? b[k] + dt : 0; if (b[k] > lim) { b[k] = -1.2; f(); } }; b.ring = 0;
  if (D.st === 'cekam' && !b.a.asm) { const one = !up2 && (L.on && L.up > 1.15 && !(R.on && R.up > .7) || R.on && R.up > 1.15 && !(L.on && L.up > .7)); hold('up2', up2 && !b.ok, .9, () => ready(b)); if (D.st !== 'cekam') return; hold('one', one && !b.ok, 1, () => next(b)); b.ring = Math.max(b.up2 / .9, b.one / 1); b.lab = b.up2 > 0 ? 'Připravit' : 'Další oblek'; }
  if (D.st === 'konec') { hold('x', cross, 1.4, () => setTimeout(stop, 0)); if (up2 && !b.ok) { b.up2 += dt; if (b.up2 > .8) { b.ok = true; sfx('ok'); pop(s2(b.E), 'Odveta!', COL[b.i]); if (D.p.every(q => q.ok)) { D.p.forEach(q => q.ok = false); return again(); } } } else b.up2 = 0; b.ring = Math.max(b.x / 1.4, b.up2 / .8); b.lab = b.x > 0 ? 'Zpět do dílny' : 'Odveta'; }
  if (fight) { hold('both', near, .5, () => ray(b)); hold('up2', up2, .45, () => salvo(b)); }
  // štít
  const want = b.want && b.brk <= 0 && b.en > 2; if (want && !b.sh) { b.shT = 0; sfx('charge', .25); } b.sh = want; b.shT += dt; if (fight) b.en = cl(b.en + dt * (want ? -20 : b.idle > 0 ? 4 : 24), 0, 100); if (want && b.en <= 2) { b.brk = 1.6; sfx('down'); }
  for (const h of b.hs) { h.cool -= dt; h.hot = Math.max(0, h.hot - dt * 4); h.rz = h.on && h.up > (h.rz ? .30 : .44); const ok = fight && h.rz && !guard && !near && !up2 && !b.ray; if (ok && b.en >= 13) { h.c = Math.min(1, h.c + dt * 4.5); if (h.c >= 1 && h.cool <= 0) fire(b, h); } else h.c = Math.max(0, h.c - dt * 2); const g = Math.max(h.c * .42, h.hot * .8); h.orb.visible = g > .02 && h.on; h.orb.material.uniforms.uK.value = g; h.orb.position.copy(h.pos); h.orb.scale.setScalar(.34 * w * (.75 + .6 * g)); }
}

// ---------- kamera: kdo stojí vlevo, je hráč 1
export function people(r) {
  const c = r.map(([L, w]) => ({ L, w, x: 1 - (L[11].x + L[12].x) / 2, y: (L[11].y + L[12].y) / 2, k: Math.min(L[11].visibility ?? 1, L[12].visibility ?? 1), s: Math.abs(L[11].x - L[12].x) + Math.hypot(L[11].y - L[23].y) * .4 })).filter(q => q.k > .4).sort((a, b) => b.s - a.s), u = []; for (const q of c) if (u.length < 2 && !u.some(z => Math.hypot(z.x - q.x, z.y - q.y) < .30 * z.s)) u.push(q); let who; u.sort((a, b) => a.x - b.x);
  if (u.length === 2) who = [0, 1]; else if (u.length) { const q = u[0], e = D.p.map(b => b.lx === undefined ? Math.abs(q.x - (b.i ? .75 : .25)) + .15 : Math.abs(b.lx - q.x)); who = [e[0] <= e[1] ? 0 : 1]; } u.forEach((q, i) => { const b = D.p[who[i]]; b.lx = q.x; onBody(b, () => feed(q.L, q.w)); });
}
function detect() { const f = D; if (f.v.readyState < 2 || f.v.currentTime === f.last || document.hidden || f.manual) return; f.last = f.v.currentTime; try { const r = f.pl.detectForVideo(f.v, performance.now()); people(r.landmarks.map((L, i) => [L, r.worldLandmarks[i]])); r.close?.(); } catch (e) { if (!f.err) { f.err = 1; console.error(e); } } }
function frame(dt0) {
  const f = D; if (!f) return; f.ts += (1 - f.ts) * (1 - Math.exp(-dt0 * 3)); f.t += dt0; onBody(f, () => lens(dt0)); f.p.forEach(b => b.t = f.t); detect(); const slow = f.st === 'ko' ? Math.max(.3, f.ts) : 1; for (let i = f.q.length; i--;) if (f.q[i] && f.q[i][0] <= f.t) { f.q.splice(i, 1)[0][1](); if (D !== f) return; } De.tick(dt0 * slow); let hot = null;
  for (const b of f.p) {
    const a = b.a; b.on = !!b.first && f.t - b.seen < 1; a.root.visible = b.on; b.kick = Math.max(0, b.kick - dt0 * .9); a.ex = b.kick; a.u.uHit.value *= Math.exp(-dt0 * 7); b.gh += (b.hp - b.gh) * (1 - Math.exp(-dt0 * 4)); if (!b.on) { b.sh = b.want = false; b.sm.visible = false; b.hs.forEach(h => h.orb.visible = false); continue; }
    onBody(b, () => rig(dt0)); for (const k of ['S', 'U', 'XS', 'ZT', 'E']) b[k].copy(vec[k]); a.u.uGlow.value += ((b.ray ? 5 : 1.7) - a.u.uGlow.value) * Math.min(1, dt0 * 5); a.update(dt0); a.root.updateMatrixWorld(true); posture(b, dt0); if (D !== f) return; for (const h of b.hs) if (!hot || h.hot > hot.hot) hot = h;
    b.shK += ((b.sh ? 1 : 0) - b.shK) * (1 - Math.exp(-dt0 * 14)); const sm = b.sm, u = sm.material.uniforms; sm.visible = b.shK > .02; u.uK.value = b.shK; u.uH.value *= Math.exp(-dt0 * 5); if (sm.visible) { sm.scale.setScalar(.62 * b.w * (.85 + .15 * b.shK)); sm.position.copy(b.S).addScaledVector(b.U, -.06 * b.w).addScaledVector(b.ZT, -.16 * b.w); sm.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(b.XS, b.U, b.ZT)); }
  }
  f.pt.intensity = hot ? hot.hot * 1.8 : 0; if (hot) f.pt.position.copy(hot.pos); const all = f.p.every(b => b.on); f.gone = all ? 0 : (f.gone || 0) + dt0; const m = f.p.map(b => ppm(b)); f.close = all && Math.abs(s2(f.p[0].S)[0] - s2(f.p[1].S)[0]) / Math.min(...m) < .72;
  if (f.st === 'odpocet' && all) { f.cd -= dt0; const n = Math.ceil(f.cd - .6); if (n < f.cdN && n > 0 && n < 4) { f.cdN = n; sfx('lockon'); } if (f.cd <= .6) { f.st = 'boj'; big('Do boje!'); sfx('gong'); A.play('rock'); f.hintT = 5; } }
  if (f.st !== 'boj' || !all) return; f.hintT -= dt0; const n0 = Math.ceil(f.time); f.time -= dt0; if (Math.ceil(f.time) < n0 && f.time < 10) sfx('tick'); if (f.time <= 0) { const [a, b] = f.p; return finish(Math.abs(a.hp - b.hp) < 1 ? null : a.hp > b.hp ? 0 : 1); }
  for (const b of f.p) if (b.ray) { const r = b.ray, o = f.p[1 - b.i]; r.t += dt0; if (r.t > 1.25) { b.ray = null; const u = ppm(o), z = -o.S.z, y = 1 - r.y / G.H * 2, from = b.a.world('reactor', '', V()), mid = at(s2(o.S)[0] / G.W * 2 - 1, y, z).clone(), far = at(b.i ? -1.3 : 1.3, y, z).clone(); beam(from, mid, HEX[b.i], .05, .5); beam(mid, far, HEX[b.i], .05, .5); beam(from, mid, 0xffffff, .018, .5); beam(mid, far, 0xffffff, .018, .5); sfx('blast', .8); shake(.4); const e = s2(o.E); if (e[1] - .13 * u < r.y + .02 * u) wound(o, 16, e, b, null); else { pop(e, 'Podlezeno!', COL[o.i]); o.en = Math.min(100, o.en + 20); } if (f.st !== 'boj') return; } }
  for (const s of [...f.sho]) {
    if (!f.sho.includes(s)) continue; s.t += dt0; const o = f.p[1 - s.by], k = s.t / s.T, u = ppm(o), g = at(s.x / G.W * 2 - 1, 1 - s.y / G.H * 2, Math.max(.3, -o.S.z - .28)); if (k < 1) { s.m.position.lerpVectors(s.from, g, k); s.m.position.y += Math.sin(k * Math.PI) * (s.arc || .12); } else { f.sho.splice(f.sho.indexOf(s), 1); f.root.remove(s.m); s.m.material.dispose(); const e = s2(o.E), c = s2(chest(o)), hit = Math.min(Math.hypot(e[0] - s.x, e[1] - s.y) / u - .115, Math.hypot(c[0] - s.x, c[1] - s.y) / u - .17) < s.r; if (hit) { wound(o, s.d, [s.x, s.y], f.p[s.by], s); if (f.st !== 'boj') return; } else { pop([s.x, s.y], 'Vedle', COL[o.i]); burst(g, HEX[s.by], 24, 1, .4); sfx('whoosh', .7); o.en = Math.min(100, o.en + 5); } continue; }
    s.m.rotation.x += dt0 * 7; s.m.rotation.y += dt0 * 5; if (Math.random() < dt0 * 40) burst(s.m.position, HEX[s.by], 2, .2, .35);
  }
}
export function stop(q) {
  if (!D) return; const f = D; D = null; H.draw.splice(H.draw.indexOf(draw), 1); A.stop(); G.fx.fadeTo = 0;
  setTimeout(() => { f.v.end(); f.pl.close(); f.tex.dispose(); De.clear(true); f.p.forEach(b => b.a.undress()); G.scene.remove(f.root); G.freeCam = G.outside = false; G.scene.environmentIntensity = f.env; W.stage.root.visible = true; f.hid.forEach(([s, v]) => s.group.visible = v); W.morph.o.visible = true; W.mode = 'dilna'; document.body.classList.remove('tryon', 'verzus'); G.base = V(0, 2, 8); W.show('zbroj'); W.applyView(); G.fx.fadeTo = 1; f.o.onStop(q); }, 450);
}
function cmd(t) { if (/konec|stop|dost|zpet|domu|vypni|staci/.test(t)) stop(); else if (/odvet|znovu|jeste/.test(t) && D.st === 'konec') again(); else if (/oblek|prevlec/.test(t)) { if (D.st === 'konec') lobby(); else D.p.forEach(next); } else if (/zacit|zacni|start|pripraven|jdeme|bojuj/.test(t) && D.st === 'cekam' && D.p.every(b => b.on)) D.p.forEach(ready); return true; }

// ---------- obrazovka
function draw(x, t, dt) {
  const f = D; if (!f) return; const w = G.W, h = G.H, m = w < 760 || h < 480; x.save(); x.textAlign = 'center'; x.shadowColor = '#02060a'; const txt = (s, X, Y, z, c = '#e2f6ff', wt = 400, mw = w * .46) => { x.font = `${wt} ${z}px Saira`; x.fillStyle = c; x.shadowBlur = 12; x.fillText(s, X, Y, mw); x.shadowBlur = 0; }, by = h < 480 ? 82 : m ? 92 : 62;
  if (f.st === 'cekam') {
    x.fillStyle = 'rgba(190,235,255,.22)'; x.fillRect(w / 2 - 1, h * .16, 2, h * .62); for (const b of f.p) { const X = w * (b.i ? .75 : .25); txt(NAME[b.i], X, by, m ? 24 : 34, COL[b.i], 500); if (b.on) { txt(b.c.n, X, by + (m ? 24 : 32), m ? 16 : 21); if (!b.a.asm) txt(b.ok ? 'Připraveno, čeká se na druhého' : 'Obě ruce nahoru: jdu do toho', X, h - (m ? 116 : 148), m ? 17 : 25, b.ok ? COL[b.i] : '#ffe2b8'); if (!b.ok && !b.a.asm) txt('Jedna ruka nahoru: další oblek', X, h - (m ? 94 : 116), m ? 14 : 19); } else { txt('Postavte se sem', X, h * .46, m ? 21 : 30, '#e2f6ff', 300); x.strokeStyle = COL[b.i]; x.lineWidth = 2; const q = Math.min(w * .17, h * .3); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { x.beginPath(); x.moveTo(X + sx * q, h * .45 + sy * q - sy * 30); x.lineTo(X + sx * q, h * .45 + sy * q); x.lineTo(X + sx * q - sx * 30, h * .45 + sy * q); x.stroke(); } } }
    if (G.portrait) txt('Otočte telefon na šířku, ať se vejdete oba', w / 2, h * .70, 17, '#ffe2b8', 400, w * .92);
  } else {
    const bw = Math.min(430, m ? w * .40 : w / 2 - 250), gap = m ? 26 : 62; for (const b of f.p) { const l = !b.i, X = l ? w / 2 - bw - gap : w / 2 + gap, r = (y, hh, v, c) => { v = cl(v, 0, 1); x.fillStyle = c; x.fillRect(l ? X + bw * (1 - v) : X, y, bw * v, hh); }; r(by, 14, 1, '#02060ab0'); r(by, 14, b.gh / 100, 'rgba(255,240,210,.75)'); r(by, 14, b.hp / 100, b.hp < 30 ? '#ff4a3a' : COL[b.i]); r(by + 19, 6, 1, '#02060ab0'); r(by + 19, 6, b.en / 100, b.brk > 0 ? '#ff4a3a' : '#e2f6ff'); x.textAlign = l ? 'right' : 'left'; txt(m ? NAME[b.i] : `${NAME[b.i]}, ${b.c.n}`, l ? X + bw : X, by - 9, m ? 14 : 18, '#e2f6ff', 500, bw); for (let i = 0; i < WINS; i++) { const cx = l ? X + 8 + i * 20 : X + bw - 8 - i * 20; x.beginPath(); x.arc(cx, by - 14, 6, 0, TAU); x.lineWidth = 2; x.strokeStyle = COL[b.i]; x.stroke(); if (i < f.wins[b.i]) { x.fillStyle = COL[b.i]; x.fill(); } } x.textAlign = 'center'; }
    if (f.st === 'boj' || f.st === 'odpocet') txt(Math.max(0, Math.ceil(f.time)), w / 2, by + 18, m ? 26 : 42, f.time < 10 ? '#ff7a5a' : '#e2f6ff', 300, 90); if (f.st === 'odpocet' && f.cd < 3.6 && f.cd > .6 && f.cd < 2.9) txt(Math.ceil(f.cd - .6), w / 2, h * .58, h * .26, '#e2f6ff', 200);
    if (f.st === 'boj' && f.hintT > 0) { x.globalAlpha = Math.min(1, f.hintT); const z = m ? 14 : 20, y = h - (m ? 22 : 34); txt('Zvednutá ruka střílí. Ruce před obličej: štít. Dlaně u hrudi: paprsek. Obě ruce nahoru: salva.', w / 2, y, z, '#ffe2b8', 400, w * .95); x.globalAlpha = 1; }
    if (f.st === 'boj' && f.gone > .15) f.p.forEach(b => b.on || txt(`Nevidím hráče ${b.i + 1}, čekám`, w * (b.i ? .75 : .25), h * .46, m ? 20 : 30, COL[b.i], 300)); else if (f.st === 'odpocet' && f.gone > .3) txt('Čekám na oba hráče', w / 2, h * .46, m ? 22 : 34, '#e2f6ff', 300);
  }
  if (f.close && f.st !== 'konec') txt('Rozestupte se, ať se nepraštíte', w / 2, by + (m ? 56 : 84), m ? 17 : 24, '#ffe2b8', 400, w * .9);
  for (const s of f.sho) { const o = f.p[1 - s.by], u = ppm(o), k = cl(s.t / s.T, 0, 1), r = (s.r + .10) * u, R = r * (2.1 - 1.1 * k); x.globalAlpha = .35 + .65 * k; x.lineWidth = 3; x.strokeStyle = COL[s.by]; x.beginPath(); x.arc(s.x, s.y, R, 0, TAU); x.stroke(); x.globalAlpha = .08 + .16 * k; x.fillStyle = COL[s.by]; x.beginPath(); x.arc(s.x, s.y, r, 0, TAU); x.fill(); x.globalAlpha = 1; }
  for (const b of f.p) if (b.ray && f.st === 'boj') { const k = b.ray.t / 1.25, X0 = b.i ? 0 : w / 2; x.setLineDash([18, 12]); x.lineDashOffset = -t * 90; x.lineWidth = 2 + 3 * k; x.strokeStyle = COL[b.i]; x.beginPath(); x.moveTo(X0, b.ray.y); x.lineTo(X0 + w / 2, b.ray.y); x.stroke(); x.setLineDash([]); x.globalAlpha = .15 * k; x.fillStyle = COL[b.i]; x.fillRect(X0, 0, w / 2, b.ray.y); x.globalAlpha = 1; txt('Skrčte se!', X0 + w / 4, h - (m ? 60 : 84), m ? 24 : 38, COL[b.i], 500); }
  for (const b of f.p) if (b.on && b.ring > .08) { const p = s2(b.E), u = ppm(b), y = Math.max(by + 76, p[1] - .34 * u), r = m ? 20 : 26; x.lineWidth = 6; x.strokeStyle = '#02060acc'; x.beginPath(); x.arc(p[0], y, r, 0, TAU); x.stroke(); x.lineWidth = 4; x.strokeStyle = COL[b.i]; x.beginPath(); x.arc(p[0], y, r, -TAU / 4, -TAU / 4 + TAU * cl(b.ring, 0, 1)); x.stroke(); txt(b.lab, p[0], y - r - 10, m ? 15 : 19); }
  for (let i = f.pops.length; i--;) { const p = f.pops[i]; p.l -= dt * 1.1; p.y -= dt * 46; if (p.l <= 0) { f.pops.splice(i, 1); continue; } x.globalAlpha = Math.min(1, p.l * 2); txt(p.t, p.x, p.y, m ? 20 : p.t.length > 5 ? 24 : 32, p.c, 600); } x.restore();
}
