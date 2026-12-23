// Vypnutá gravitace: dílna se rozletí a po chvíli zase spadne.
import * as T from '../lib/three.js';
import { G, shake, shock } from './gfx.js';
import { W } from './world.js';
import { breadGeo } from './subjects.js';
import { sfx } from './audio.js';
import { FXM, sparks } from './fx.js';
import { bus } from './bus.js';
const V = (x, y, z) => new T.Vector3(x, y, z), rr = (a, b) => a + (b - a) * Math.random(); let S = null, GEO, MAT;
export const on = () => !!S && !S.fall;
function kit() {
  if (GEO) return; const st = (c, m, r, e = 1.5) => new T.MeshStandardMaterial({ color: c, metalness: m, roughness: r, envMapIntensity: e }), ex = (s, d, b = .012) => { const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 14 }); g.translate(0, 0, -d / 2); return g; };
  const nut = new T.Shape(); for (let i = 0; i < 6; i++) nut[i ? 'lineTo' : 'moveTo'](Math.cos(i * Math.PI / 3) * .12, Math.sin(i * Math.PI / 3) * .12); nut.closePath(); nut.holes.push(new T.Path().absarc(0, 0, .062, 0, 7, true));
  const gear = new T.Shape(), n = 14; for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * Math.PI * 2, r = i % 4 < 2 ? .21 : .17; gear[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } gear.closePath(); gear.holes.push(new T.Path().absarc(0, 0, .06, 0, 7, true));
  const wr = new T.Shape(); wr.moveTo(-.025, -.24); wr.lineTo(.025, -.24); wr.lineTo(.03, .16); wr.lineTo(.085, .22); wr.lineTo(.075, .32); wr.lineTo(.035, .34); wr.lineTo(.035, .26); wr.lineTo(-.035, .26); wr.lineTo(-.035, .34); wr.lineTo(-.075, .32); wr.lineTo(-.085, .22); wr.lineTo(-.03, .16); wr.closePath();
  const mug = T.mergeGeometries([new T.LatheGeometry([[0, -.12], [.10, -.12], [.112, -.10], [.125, .13], [.112, .13], [.10, -.08], [0, -.09]].map(p => new T.Vector2(...p)), 28), new T.TorusGeometry(.075, .018, 10, 22).translate(.14, .01, 0)]);
  GEO = [ex(nut, .07), ex(gear, .05), ex(wr, .025), mug, breadGeo().scale(.42, .42, .42)]; MAT = [st(0xb9c4cc, 1, .25), st(0xc88a4a, 1, .3), st(0xcfd8de, 1, .22), st(0xf1ece2, .05, .3), st(0xc98540, 0, .85, 1.1)];
}
export function start(sec = 26, onEnd) {
  if (S) return false; kit(); S = { it: [], t: 0, sec, onEnd, fall: 0, ck: 0 }; const n = G.mobile ? 18 : 34; for (let i = 0; i < n; i++) { const k = i % 5, m = new T.Mesh(GEO[k], MAT[k]), a = rr(0, 6.28), r = rr(.7, 3.2); m.position.set(Math.cos(a) * r, rr(-1.6, -.1), Math.sin(a) * r * .8 - .4); m.scale.setScalar(rr(.8, 1.25)); m.rotation.set(rr(0, 6), rr(0, 6), rr(0, 6)); G.scene.add(m); S.it.push({ m, y: rr(.6, 3.1), v: V(rr(-.05, .05), 0, rr(-.05, .05)), w: V(rr(-.7, .7), rr(-.7, .7), rr(-.7, .7)), b: 0 }); }
  S.pods = W.stage.pods.map(p => ({ p, k: rr(0, 6), v: 0 })); FXM.gravity = -.12; sfx('down'); setTimeout(() => sfx('holo'), 500); shock(.5, .3, .8, .7); return true;
}
export function stop() { if (!S || S.fall) return false; S.fall = 1e-3; FXM.gravity = 1.5; sfx('up'); return true; }
bus.on('vystrel', p => S?.it.forEach(o => { const d = o.m.position.clone().sub(p), l = d.length() + .25; o.v.addScaledVector(d.normalize(), 1.4 / l); o.w.multiplyScalar(1 + 2 / l); }));
W.tick.push((t, dt) => {
  if (!S) return; S.t += dt; if (!S.fall && S.t > S.sec) { stop(); S.auto = true; } const f = S.fall ? (S.fall += dt) : 0; S.ck -= dt;
  for (const o of S.it) { const p = o.m.position; if (!f) { o.v.y += ((o.y + Math.sin(t * .5 + o.y * 9) * .25 - p.y) * .5 - o.v.y * .8) * dt; o.v.x *= Math.exp(-dt * .15); o.v.z *= Math.exp(-dt * .15); if (Math.hypot(p.x, p.z) > 3.8) { o.v.x -= p.x * dt * .1; o.v.z -= p.z * dt * .1; } } else { o.v.y -= 9 * dt; } p.addScaledVector(o.v, dt); o.m.rotation.x += o.w.x * dt; o.m.rotation.y += o.w.y * dt; o.m.rotation.z += o.w.z * dt; if (f && p.y < .08) { p.y = .08; if (o.v.y < -.7) { if (S.ck <= 0) { S.ck = .05; sfx('clank', .5 + Math.random() * .6); shake(.12); } if (o.b < 1) sparks(p.clone(), 0xffd9a0, 6); } o.b++; o.v.y *= -.34; o.v.x = o.v.x * .6 + rr(-.3, .3) * (o.b < 3); o.v.z *= .6; o.w.multiplyScalar(.55); } if (f > 3.2) o.m.scale.multiplyScalar(Math.exp(-dt * 7)); }
  const lift = f ? 0 : Math.min(1, S.t / 3); for (const q of S.pods) { const s = q.p.su, h = q.p.home; q.v = f ? Math.max(0, q.v - dt * (1.2 + f * 6)) : q.v + (lift - q.v) * Math.min(1, dt); s.position.set(h.x, h.y + q.v * (.20 + .05 * Math.sin(t * .9 + q.k)), h.z + q.v * .10); s.rotation.set(Math.sin(t * .5 + q.k) * .10 * q.v, Math.sin(t * .3 + q.k) * .5 * q.v, Math.sin(t * .4 + q.k * 2) * .12 * q.v); }
  const a = W.subs.zbroj?.a; if (a) { S.g ??= 0; S.g = f ? Math.max(0, S.g - dt * (1.5 + f * 7)) : S.g + ((W.cur === W.subs.zbroj ? 1 : 0) - S.g) * Math.min(1, dt * .8); a.root.position.y = .14 + S.g * (.10 + .04 * Math.sin(t * .8)); a.root.rotation.set(Math.sin(t * .37) * .16 * S.g, 0, Math.sin(t * .29) * .2 * S.g); if (W.cur === W.subs.zbroj && !f && !S.hv) { S.hv = 1; a.to({ shR: [-.5, -.2, .8], elR: [-.6, 0, 0], shL: [-.3, .1, .95], elL: [-.8, 0, 0], hipR: [-.35, .1, .14], kneeR: [.7, 0, 0], hipL: [-.1, .1, .16], kneeL: [.45, 0, 0], ankR: [.4, 0, 0], ankL: [.4, 0, 0], head: [-.12, .2, .06] }, 1.6); } if (f && S.hv) { S.hv = 0; a.to('land', 9); setTimeout(() => a.to('stand', 3), 1300); } }
  const roll = f ? Math.exp(-f * 3) : lift; G.cam.up.set(Math.sin(t * .23) * .085 * roll, 1, 0).normalize(); if (f > 4) { S.it.forEach(o => G.scene.remove(o.m)); G.cam.up.set(0, 1, 0); const e = S; S = null; e.pods.forEach(q => { q.p.su.position.copy(q.p.home); q.p.su.rotation.set(0, 0, 0); }); e.onEnd?.(); }
  if (S?.auto && f > .1 && !S.said) { S.said = 1; S.onFall?.(); }
});
