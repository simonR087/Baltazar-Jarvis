// Protokol Legie: obleky vyletí z kójí, nastoupí za Golema, představí se, vypálí salvu a vrátí se.
import * as T from '../lib/three.js';
import { G, shock, flash, shake } from './gfx.js';
import { W } from './world.js';
import { Armor, POSES } from './suit.js';
import { sfx, A } from './audio.js';
import { burst, sparks } from './fx.js';
import { big } from './hud.js';
import { dress } from './outfit.js';
import { fire, tween } from './suitup.js';
import { toasterParts } from './subjects.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), io = t => t * t * (3 - 2 * t);
const HAIL = { ...POSES.stand, shR: [-1.25, -.35, .95], elR: [-2.25, 0, 0], head: [-.05, 0, 0], chest: [-.06, 0, 0] }, FISTUP = { ...POSES.power, shR: [-2.9, 0, .15], elR: [-.1, 0, 0], knR: [0, 0, 1.5], head: [-.15, 0, 0] };
let L = null;
export async function run({ w, s, golem }) {
  const pods = W.stage.pods.filter((p, i) => !G.mobile || i > 0 && i < 5), n = pods.length, me = golem(); L = { l: [], g: new T.Group(), v0: W.subs.zbroj.view }; G.scene.add(L.g); const SL = n === 6 ? [[-2.35, -.75], [-1.62, -.35], [-.86, -.75], [.86, -.75], [1.62, -.35], [2.35, -.75]] : [[-1.5, -.5], [-.75, -.85], [.75, -.85], [1.5, -.5]]; W.subs.zbroj.view = { pos: [0, 1.75, 6.9], look: [0, 1.28, -.2], fov: 36 }; W.applyView(); me.to('stand', 4); await s('legie'); L.on = true; W.tick.push(tick);
  pods.forEach((p, i) => { const a = dress(new Armor({ lo: true }), p.cfg); a.u.uGlow.value = 1.3; a.wing = .1; a.root.position.copy(p.g.localToWorld(p.home.clone())); a.root.rotation.y = p.g.rotation.y; L.g.add(a.root); p.su.visible = false; p.open = true; p.want = 1.2; L.l.push({ a, p, from: a.root.position.clone(), r0: p.g.rotation.y, to: V(SL[i][0], Math.hypot(...SL[i]) < 1.45 ? .14 : .0, SL[i][1]) }); });
  const order = [...L.l.keys()].sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2)), land = []; for (const i of order) { const c = L.l[i]; sfx('missile'); land.push(fly(c, c.to, 0)); await w(.38); } await Promise.all(land); await w(.35);
  for (const c of [...L.l.map(c => c.a), me]) c.to(HAIL, 9); sfx('clank', 1.6); sfx('lock'); await s('legiePozor'); for (const c of L.l) { c.a.to('stand', 6); } me.to('stand', 5);
  for (const c of L.l) { c.a.to('power', 9); c.a.u.uGlow.value = 4; big(c.a.cfg.n); sfx('servo'); sfx('clank'); sparks(c.a.world('chest'), new T.Color(c.a.cfg.g).getHex(), 30); await w(.95); c.a.u.uGlow.value = 1.3; } me.to('power', 7); big(me.cfg.n); sfx('lock'); flash(.1, [1, .85, .6]); await w(1.2);
  // cvičný toustovač a salva
  const p = toasterParts(), t = L.t = new T.Group(); t.add(new T.Mesh(p.body, new T.MeshStandardMaterial({ color: 0xc8322e, metalness: .85, roughness: .25 })), new T.Mesh(p.dark, new T.MeshStandardMaterial({ color: 0x14181d })), new T.Mesh(p.glow, new T.MeshBasicMaterial({ color: new T.Color(0xff7a2a).multiplyScalar(3) }))); t.scale.setScalar(.5); t.position.set(0, 5, .4); L.g.add(t); sfx('servo'); await tween(1.1, k => { t.position.y = 5 - io(k) * 2.42; t.rotation.y = k * 3; }); say2(s, 'legiePal'); await w(1.3);
  const all = [...L.l.map(c => c.a), me]; all.forEach(a => a.to({ ...POSES.blast, shR: [-2.0, -.1, .12] }, 9)); sfx('charge', .8); await w(.85); all.forEach((a, i) => setTimeout(() => L && fire(a, () => t.position.clone().add(V((Math.random() - .5) * .4, (Math.random() - .5) * .3, 0)), null, { n: 4 }), i * 45)); await w(.5); t.visible = false; burst(t.position, 0xff8a3a, 420, 4.2, 1.5); burst(t.position, 0xffffff, 90, 2, .5); sfx('boom', 1.2); flash(1, [1, .85, .6]); shake(1.3); shock(.5, .75, 1.2, 1.4); await w(1.1); all.forEach(a => a.to(FISTUP, 9)); sfx('dav', 1.4); await w(2.2);
  all.forEach(a => a.to('dance', 5)); A.play('rock'); const beat = [POSES.dance, { ...POSES.dance, shR: [-2.4, 0, .4], shL: [.1, 0, .4], chest: [0, .3, .08], y: -.08, kneeR: [.5, 0, 0], hipR: [-.3, .2, .14] }, POSES.dance, { ...POSES.dance, shL: [-2.4, 0, .4], shR: [.1, 0, .4], chest: [0, -.3, -.08], y: -.08, kneeL: [.5, 0, 0], hipL: [-.3, .2, .14] }]; for (let i = 0; i < 22; i++) { all.forEach((a, k) => a.to(beat[(i + (k === n ? 0 : k & 1) * 2) % 4], 12)); await w(.476); } A.stop(); all.forEach(a => a.to(HAIL, 8)); await s('legieZpet'); me.to('stand', 4);
  await Promise.all(order.reverse().map((i, k) => w(k * .3).then(() => { sfx('missile'); return fly(L.l[i], L.l[i].from, L.l[i].r0, true); })));
}
const say2 = (s, k) => { s(k).catch(() => { }); };
async function fly(c, to, ry, home) { const a = c.a, p0 = a.root.position.clone(), y0 = a.root.rotation.y, h = 1.0 + Math.random() * .5; a.to('hover', 8); a.thrust = 1.2; a.wingT = 1; await tween(1.35, t => { const k = io(t); a.root.position.lerpVectors(p0, to, k); a.root.position.y += Math.sin(t * Math.PI) * h; a.root.rotation.y = y0 + (ry - y0) * k; }); a.wingT = home ? .1 : .3; a.thrust = 0; if (home) { a.to('stand', 9); sfx('lock'); } else { a.to('land', 20); sfx('clank', 1.5); sfx('boom', .35); shake(.3); burst(to.clone().setY(.2), 0x8fa6b2, 40, 1.8, .7, { drag: 2.5 }); setTimeout(() => a.to('stand', 5), 420); } }
const tick = (t, dt) => { L?.l.forEach(c => { c.a.u.uTime.value = t; c.a.update(dt); }); };
export function end() { if (!L) return; const l = L; L = null; const i = W.tick.indexOf(tick); if (i >= 0) W.tick.splice(i, 1); G.scene.remove(l.g); l.l.forEach(c => { c.p.su.visible = true; c.p.open = false; c.p.want = .8; c.a.undress(); }); W.subs.zbroj.view = l.v0; W.applyView(); }
