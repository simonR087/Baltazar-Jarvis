// Odpadlé díly zbroje: odletí, odrážejí se od podlahy a dají se vrátit zpátky.
import * as T from '../lib/three.js';
import { G } from './gfx.js';
import { sfx } from './audio.js';
import { sparks } from './fx.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rr = (a, b) => a + (b - a) * Math.random(), q = new T.Quaternion(), ax = V();
export const bits = []; const root = new T.Group(); let ck = 0;
export const floorY = p => Math.hypot(p.x, p.z) < 1.5 ? .14 : .0;
/** díly, které visí na dílu k (ruka na předloktí a podobně) */
const DOWN = { upperarm: ['upperarm', 'forearm', 'hand', 'fingers', 'thumb'], forearm: ['forearm', 'hand', 'fingers', 'thumb'], hand: ['hand', 'fingers', 'thumb'], thigh: ['thigh', 'shin', 'boot'], shin: ['shin', 'boot'], helmet: ['helmet', 'mask'] };
const JOF = { upperarm: ['sh', 'el', 'wr', 'kn'], forearm: ['el', 'wr', 'kn'], hand: ['wr', 'kn'], pauldron: ['pad'], helmet: ['head'], thigh: ['hip', 'knee', 'ank'], shin: ['knee', 'ank'], boot: ['ank'], chest: ['chest'] };
export function chain(a, m) { const u = m.userData, d = DOWN[u.k] || [u.k], js = (JOF[u.k] || []).map(j => a.j[j + u.s] || a.j[j]); return a.meshes.filter(x => x.visible && (x === m || !x.userData.mod && x.userData.s === u.s && d.includes(x.userData.k) || x.userData.mod && js.includes(x.parent))); }
export function shed(a, m, vel = V(), spin = 7) {
  if (!m.visible) return null; m.updateWorldMatrix(true, false); const o = new T.Mesh(m.geometry, m.material); m.matrixWorld.decompose(o.position, o.quaternion, o.scale); if (m.matrixWorld.determinant() < 0) { o.matrixAutoUpdate = true; } o.frustumCulled = false; m.children.forEach(c => { if (c.userData.decal) o.add(c.clone()); }); if (!root.parent) G.scene.add(root); root.add(o); m.visible = false; m.userData.off = true;
  const c = m.geometry.boundingSphere?.center.clone() || V(), r = Math.max(.03, (m.geometry.boundingSphere?.radius || .1) * .5); const b = { o, a, m, c, r, v: vel.clone().add(V(rr(-.7, .7), rr(.2, 1.4), rr(-.7, .7))), w: V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).multiplyScalar(spin), rest: 0, back: 0 }; bits.push(b); if (m.userData.k === 'chest' && a.cape) a.cape.off = true; return b;
}
const cw = V();
export function tick(dt) {
  ck -= dt; for (let i = bits.length; i--;) {
    const b = bits[i], o = b.o; if (b.back) { b.back = Math.min(1, b.back + dt / .7); const k = 1 - (1 - b.back) ** 3; b.m.updateWorldMatrix(true, false); const p = V(), qq = new T.Quaternion(), s = V(); b.m.matrixWorld.decompose(p, qq, s); o.position.lerpVectors(b.p0, p, k); o.position.y += Math.sin(k * Math.PI) * .35; o.quaternion.slerpQuaternions(b.q0, qq, k); if (b.back >= 1) { attach(b, i); } continue; }
    if (b.rest > .5) continue; b.v.y -= 7.5 * dt; o.position.addScaledVector(b.v, dt); const l = b.w.length(); if (l > .01) { ax.copy(b.w).divideScalar(l); q.setFromAxisAngle(ax, l * dt); cw.copy(b.c).multiply(o.scale).applyQuaternion(o.quaternion); o.position.add(cw); o.quaternion.premultiply(q); cw.copy(b.c).multiply(o.scale).applyQuaternion(o.quaternion); o.position.sub(cw); }
    cw.copy(b.c).applyMatrix4(o.matrixWorld.compose(o.position, o.quaternion, o.scale)); const f = floorY(cw) + b.r * .8; if (cw.y < f) { o.position.y += f - cw.y; const hit = -b.v.y; b.v.y = hit > .5 ? hit * .34 : 0; b.v.x *= .62; b.v.z *= .62; b.w.multiplyScalar(hit > .5 ? .55 : .2); if (hit > 1.1 && ck < 0) { ck = .05; sfx('clank', Math.min(1, hit * .25)); if (Math.random() < .4) sparks(cw, 0xffb36a, 6); } if (b.v.lengthSq() < .02) b.rest += dt * 4; else b.rest = 0; }
  }
}
function attach(b, i = bits.indexOf(b)) { bits.splice(i, 1); root.remove(b.o); b.m.visible = !b.m.userData.hid; b.m.userData.off = false; if (b.m.userData.k === 'chest' && b.a.cape) b.a.cape.off = false; sfx('clank', .7); b.done?.(); }
export function recall(b, done) { if (b.back) return; b.back = 1e-4; b.p0 = b.o.position.clone(); b.q0 = b.o.quaternion.clone(); b.done = done; }
/** nejbližší ležící díl pod bodem na obrazovce */
export function pickBit(x, y, toScreen) { let best = null, d = 70; for (const b of bits) { if (b.back) continue; cw.copy(b.c).applyMatrix4(b.o.matrixWorld); const s = toScreen(cw), e = Math.hypot(s[0] - x, s[1] - y); if (s[2] < 1 && e < d) { d = e; best = b; } } return best; }
export function clear(restore = true) { while (bits.length) { const b = bits.pop(); root.remove(b.o); if (restore) { b.m.visible = !b.m.userData.hid; b.m.userData.off = false; if (b.a.cape) b.a.cape.off = false; } } root.removeFromParent(); }
