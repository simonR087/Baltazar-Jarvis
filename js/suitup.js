// Oblékání zbroje čtyřmi způsoby a zbraně podle toho, co má Golem na sobě.
import * as T from '../lib/three.js';
import { G, shock, flash, shake, glitch } from './gfx.js';
import { W } from './world.js';
import { sfx } from './audio.js';
import { burst, sparks, beam } from './fx.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), sleep = ms => new Promise(r => setTimeout(r, ms)), PI = Math.PI;
export const STYLES = ['dily', 'kufr', 'nano', 'nebe'];
/** spustí f(t 0..1) v každém snímku po dobu s sekund */
export const tween = (s, f) => new Promise(r => { let t = 0; const k = (_, dt) => { t = Math.min(1, t + dt / s); f(t); if (t >= 1) { W.tick.splice(W.tick.indexOf(k), 1); r(); } }; W.tick.push(k); f(0); });
const io = t => t * t * (3 - 2 * t), clank = m => { sfx('clank', .8 + Math.random() * .4); if (Math.random() < .8) sparks(m.getWorldPosition(V()), 0xffb36a, 12); shake(.05); };
export async function dily(a, dur = 5.2, org = null) { a.assemble(dur, clank, 3.4, org); while (a.asm) await sleep(80); }

// ---------- z kufru
let CASE = null; function makeCase() {
  const g = new T.Group(), sh = (w, h, d) => { const r = .035, s = new T.Shape(); s.moveTo(-w / 2 + r, -d / 2); s.lineTo(w / 2 - r, -d / 2); s.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r); s.lineTo(w / 2, d / 2 - r); s.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2); s.lineTo(-w / 2 + r, d / 2); s.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r); s.lineTo(-w / 2, -d / 2 + r); s.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2); const e = new T.ExtrudeGeometry(s, { depth: h - .012, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2 }); e.rotateX(-PI / 2); e.translate(0, .006, 0); return e; };
  const st = (c, m, r) => new T.MeshStandardMaterial({ color: c, metalness: m, roughness: r, envMapIntensity: 1.5 }), red = st(0x6e1a16, .55, .32), met = st(0xc9b08a, 1, .25), dark = st(0x15191e, .6, .5), glow = new T.MeshBasicMaterial({ color: new T.Color(0xffb34d).multiplyScalar(3) }), W_ = .62, D = .42;
  const base = new T.Mesh(sh(W_, .085, D), red), lid = new T.Group(), top = new T.Mesh(sh(W_, .075, D), red); lid.position.set(0, .088, -D / 2); top.position.set(0, 0, D / 2); lid.add(top); g.add(base, lid); const inn = new T.Mesh(new T.PlaneGeometry(W_ - .06, D - .06).rotateX(-PI / 2), glow); inn.position.y = .093; inn.visible = false; g.add(inn);
  for (const x of [-.2, .2]) { const l = new T.Mesh(new T.BoxGeometry(.05, .05, .018), met); l.position.set(x, .088, D / 2 + .008); g.add(l); for (const z of [-1, 1]) { const b = new T.Mesh(new T.BoxGeometry(.022, .175, .012), met); b.position.set(x * 1.0, .083, z * (D / 2 + .003)); } } const han = new T.Mesh(new T.TorusGeometry(.065, .012, 10, 24, PI), dark); han.position.set(0, .078, D / 2 + .008); han.rotation.x = PI / 2; g.add(han); const seam = new T.Mesh(new T.BoxGeometry(W_ + .004, .008, D + .004), dark); seam.position.y = .086; g.add(seam);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const c = new T.Mesh(new T.SphereGeometry(.026, 12, 8), met); c.position.set(x * (W_ / 2 - .008), .02, z * (D / 2 - .008)); const e = c.clone(); e.position.y = .15; g.add(c); e.position.z += D / 2; e.position.y = .062; lid.add(e); }
  const L = new T.PointLight(0xffb34d, 0, 4, 1.6); L.position.y = .3; g.add(L); return { g, lid, inn, L };
}
export async function kufr(a) {
  const c = CASE ||= makeCase(); a.u.uRev.value = 1; a.meshes.forEach(m => m.visible = false); a.nocape = true; if (a.cape) a.cape.off = true; c.lid.rotation.x = 0; c.inn.visible = false; c.L.intensity = 0; c.g.position.set(0, 3.4, .62); c.g.rotation.set(0, .3, 0); G.scene.add(c.g); await tween(.55, t => { c.g.position.y = 3.4 + (.14 - 3.4) * t * t; }); sfx('clank', 1.5); sfx('boom', .35); shake(.3); burst(V(0, .16, .62), 0xb9c7cf, 60, 1.2, .7, { drag: 3 }); await tween(.22, t => { c.g.position.y = .14 + Math.sin(t * PI) * .07; }); await sleep(260); sfx('visor');
  c.inn.visible = true; await tween(.7, t => { const k = io(t); c.lid.rotation.x = -k * 1.95; c.L.intensity = k * 7; }); sfx('charge', .7); await sleep(240); sfx('explode'); const P = c.g.position.clone().add(V(0, .12, 0)); a.assemble(5, m => { clank(m); }, 1, P); const iv = setInterval(() => { if (a.asm) burst(P, 0xffc27a, 10, .9, .5, { vy: 1.4 }); }, 120); while (a.asm) await sleep(80); clearInterval(iv); a.nocape = false; if (a.cape) a.cape.off = false; c.inn.visible = false; tween(.35, t => { c.lid.rotation.x = -1.95 * (1 - io(t)); c.L.intensity = 7 * (1 - t); }).then(() => { sfx('clank', 1.2); return sleep(700); }).then(() => tween(.6, t => { c.g.position.z = .62 + io(t) * .5; c.g.position.y = .14 + t * t * -.5; c.g.rotation.x = t * .5; })).then(() => c.g.removeFromParent());
}
// ---------- nano: pancíř vyteče ze šému a obroste tělo
export async function nano(a, sec = 3) {
  const u = a.u; u.uRev.value = 1; u.uNano.value = 0; W.pk = .5; W.morph.u.uA.value = Math.max(W.morph.u.uA.value, .5); sfx('neon'); const h = [0, .25, .5, .75].map((t, i) => setTimeout(() => sfx('scan'), i * 900)); let s = 0;
  await tween(sec, t => { a.world('reactor', '', u.uNc.value); u.uNano.value = .02 + 1.75 * t ** 1.25; if ((s += 1) % 5 === 0) { const y = Math.random() * 2 - 1, q = Math.random() * 6.28, r = u.uNano.value, p = u.uNc.value.clone().add(V(Math.cos(q) * .22, -Math.abs(y) * r, Math.sin(q) * .2)); if (p.y > .15) sparks(p, 0x9fe6ff, 4); } if (s % 9 === 0) sfx('servo', .35); }); h.forEach(clearTimeout); u.uNano.value = -1; W.pk = null; sfx('lock'); flash(.3, [.7, .95, 1]);
}
// ---------- z nebe: prorazí stropem a přistane na pěst
export async function nebe(a, pose) {
  const y0 = a.root.position.y; a.u.uRev.value = 1; a.root.position.y = 6; a.to('hover', 20); a.apply(1); a.thrust = 1.3; W.stage.coneT = .1; sfx('missile'); await sleep(350); sfx('whoosh', 2); let fell = false; await tween(1.0, t => { const k = t * t; a.root.position.y = 6 + (y0 - 6) * k; if (t > .72 && !fell) { fell = true; a.to('land', 14); } if (Math.random() < .7) burst(V((Math.random() - .5) * .3, a.root.position.y + .1, 0), 0x9fd8ff, 5, .5, .5); });
  a.thrust = 0; sfx('boom', 1.1); sfx('clank', 1.6); shake(1.3); flash(.3, [1, .85, .6]); shock(.5, .72, 1.3, 1.2); glitch(.15); for (let i = 0; i < 26; i++) { const q = i / 26 * 6.283; burst(V(Math.cos(q) * .35, .16, Math.sin(q) * .35), i % 3 ? 0x8fa6b2 : 0xffb36a, 9, .4, .9, { vx: Math.cos(q) * 2.6, vz: Math.sin(q) * 2.6, vy: .5, drag: 2.4 }); } W.stage.coneT = .3; await sleep(1500); pose?.();
}

// ---------- zbraně
const rocketG = new T.ConeGeometry(.022, .12, 10).rotateX(PI / 2), rocketM = new T.MeshStandardMaterial({ color: 0xe6ebee, metalness: .8, roughness: .3 });
/** vystřelí z toho, co zbroj nese; dir je směr ve světě, hit(bod) se zavolá při zásahu */
export async function fire(a, to, hit, o = {}) {
  const c = a.cfg || {}, col = new T.Color(c.g || '#ffb34d').getHex(), dst = i => typeof to === 'function' ? to(i) : to.clone();
  const sh = a.meshes.some(m => m.userData.k === 'm_ramena' && m.parent && m.visible); // o ramena mohl přijít v souboji
  if (sh && c.ramena === 'rakety') { const n = o.n || 6; for (let i = 0; i < n; i++) { const p = a.world('m_ramena', i % 2 ? 'L' : 'R').add(V(0, .08, 0)), m = new T.Mesh(rocketG, rocketM), e = dst(i), mid = p.clone().lerp(e, .4).add(V((Math.random() - .5) * 1.6, .7 + Math.random() * .7, (Math.random() - .5) * .8)), q = V(); G.scene.add(m); sfx('missile'); shake(.12); tween(.62 + Math.random() * .2, t => { const u = 1 - t; q.copy(p).multiplyScalar(u * u).addScaledVector(mid, 2 * u * t).addScaledVector(e, t * t); m.lookAt(q.x * 2 - m.position.x, q.y * 2 - m.position.y, q.z * 2 - m.position.z); m.position.copy(q); burst(q, 0xffa04a, 3, .15, .4); }).then(() => { m.removeFromParent(); burst(e, 0xff8a3a, 90, 2.6, .8); burst(e, 0xffffff, 20, 1.2, .3); sfx('boom', .5); hit?.(e, i, n); }); await sleep(110); } await sleep(650); return; }
  if (sh && c.ramena === 'dela') { for (let k = 0; k < 2; k++) { for (const s of ['R', 'L']) { if (!a.meshes.some(m => m.userData.k === 'm_ramena')) return; const p = a.world('m_ramena', s), e = dst(k); p.addScaledVector(V().subVectors(e, p).normalize(), .2); beam(p, e, col, .035, .4); burst(p, col, 40, 1.4, .35); burst(e, col, 50, 2, .6); sfx('blast', .8); shake(.4); flash(.25, [1, .9, .7]); hit?.(e, k * 2 + (s === 'L'), 4); await sleep(130); } } await sleep(200); return; }
  const h = a.world('hand', 'R'), e = dst(0); beam(h, e, col, .05, .5); burst(h, 0xffd9a0, 60, 1.6, .5); burst(e, col, 60, 2, .6); sfx("blast"); flash(.3, [1, .85, .6]); shake(.7); shock(.5, .4, 1, 1.5); hit?.(e, 0, 1);
}
