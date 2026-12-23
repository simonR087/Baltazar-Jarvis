// Svět: poskládá scénu, přepíná hologramy a řeší otáčení, zoom a rozklad.
import * as T from '../lib/three.js';
import { G, initGfx, camUpdate, render, view, shock, flash, shake, glitch } from './gfx.js';
import { HU, THEMES, Morph, PX } from './holo.js';
import { studioEnv } from './armor.js';
import { loadSuit } from './suit.js';
import { buildStage } from './stage.js';
import * as S from './subjects.js';
import { blackhole, tree } from './subjects2.js';
import { bus } from './bus.js';

export const W = { subs: {}, cur: null, root: new T.Group(), yaw: 0, pitch: 0, vy: 0, vp: 0, zoom: 1, zoomT: 1, exT: 0, mode: 'dilna', theme: 'klasik', c1: new T.Color(0x4fd2ff), c2: new T.Color(0xff9a3c), spec: null, tick: [] };
const D = new Date(), ADVENT = D.getMonth() === 11 || (D.getMonth() === 0 && D.getDate() < 7);
export const ORDER = ['jadro', 'zbroj', 'reaktor', 'kepler', 'dira', 'zeme', 'teserakt', 'mesto', ...(ADVENT ? ['strom'] : [])]; // stromeček jen o Vánocích

export async function initWorld(canvas, prog = () => { }) {
  initGfx(canvas); const N = G.mobile ? 9000 : 17000; W.N = N; prog(.05, 'renderer');
  G.scene.environment = studioEnv(G.renderer); G.scene.environmentIntensity = .85;
  const [eb] = await Promise.all([fetch('assets/earth.bin').then(r => r.arrayBuffer()), loadSuit()]); prog(.45, 'zbroj');
  const nap = () => new Promise(r => setTimeout(r, 0));
  W.stage = buildStage(); await nap(); await W.stage.dressPods(nap); prog(.6, 'hangár'); W.morph = new Morph(N); G.scene.add(W.root); W.root.add(W.morph.o);
  for (const [k, f] of [['jadro', S.core], ['reaktor', S.reactor], ['kepler', S.kepler], ['zeme', n => S.earth(n, eb)], ['mesto', S.city], ['teserakt', S.tesseract], ['toustovac', S.toaster], ['dira', n => blackhole(n, G.mobile)], ['strom', tree], ['zbroj', S.armor]]) { const s = W.subs[k] = f(N); W.root.add(s.group); await nap(); prog(.6 + .35 * Object.keys(W.subs).length / 10, k); }
  G.onResize = () => { PX.value = G.H * G.renderer.getPixelRatio() / (2 * Math.tan(17 * Math.PI / 180)); }; G.onResize(); W.applyView(true);
  return W;
}
/** předkompiluje shadery, aby první přeměna necukala */
export async function warm() { const vis = []; for (const k in W.subs) { const s = W.subs[k]; vis.push([s, s.group.visible]); s.group.visible = true; } try { await G.renderer.compileAsync(G.scene, G.cam); } catch { } vis.forEach(([s, v]) => s.group.visible = v || s === W.cur); }

W.applyView = cut => {
  const s = W.cur, v = s ? s.view : { pos: [0, 1.7, 8.5], look: [0, 1.3, 0], fov: 34 }, l = new T.Vector3(...v.look), p = new T.Vector3(...v.pos).sub(l).multiplyScalar(1 / (W.zoomT * (W.fit || 1))).add(l);
  view([p.x, p.y, p.z], v.look, v.fov, 2.4, cut);
};
W.show = (name, { quick = false } = {}) => {
  const s = W.subs[name]; if (!s || W.cur === s) return false; const o = W.cur; W.cur = s; W.exT = 0; W.zoomT = 1; if (W.mode === 'dilna' || W.overlay) W.applyView();
  if (o) { o.out = 1; } W.morph.to(s.pts, o ? 1 : .5); s.group.visible = true; s.in = quick ? 1 : 0; s.wait = o ? .62 : .5; s.out = 0; s.u.uRev.value = 0; if (s.a) s.a.u.uRev.value = 0; W.yawT = null; W.yaw = s.spin ? W.yaw : 0; W.pitch = 0;
  W.stage.coneT = s.solidFloor ? .3 : 1; W.stage.glowT = s.glowK ?? 1; W.stage.pods.forEach(p => p.want = name === 'zbroj' ? .8 : .42); bus.emit('subject', name, o?.name); shock(.5, .5, .35, .9); return true;
};
W.hide = () => { if (W.cur) { W.cur.out = 1; W.cur = null; } };
W.explode = v => { W.exT = v === undefined ? (W.exT > .5 ? 0 : 1) : v; bus.emit('explode', W.exT); return W.exT; };
W.setTheme = n => { const t = THEMES[n]; if (!t) return; W.theme = n; W.c1.set(t[0]); W.c2.set(t[1]); bus.emit('theme', n, t); };
W.rot = (dx, dy) => { W.vy = dx * 60; W.vp = dy * 60; W.yaw += dx; W.pitch += dy; W.touchT = G.time; };
/** výstřel do hologramu */
W.hit = (x = .5, y = .5, k = 1) => { shock(x, y, 1.1 * k, 1.5); flash(.30 * k); shake(.5 * k); glitch(.35 * k); W.morph.blast = Math.max(W.morph.blast, 1.1 * k); W.morph.u.uA.value = 1; if (W.cur) { W.cur.hurt = 1; } };

W.frame = dt => {
  G.dt = dt; G.time += dt; const t = G.time; HU.uTime.value = t; HU.uC1.value.lerp(W.c1, 1 - Math.exp(-dt * 3)); HU.uC2.value.lerp(W.c2, 1 - Math.exp(-dt * 3)); HU.uGl.value += ((W.gl || 0) - HU.uGl.value) * (1 - Math.exp(-dt * 5));
  if (W.mode === 'dilna' || W.overlay) {
    const idle = t - (W.touchT || -9) > 2.5; W.yaw += W.vy * dt; W.pitch += W.vp * dt; const f = Math.exp(-dt * 2.6); W.vy *= f; W.vp *= f; const sp = W.cur?.spin ?? .1; if (idle && !W.held) { W.yaw += dt * sp * (W.cur?.solidFloor ? 1.4 : 1); W.pitch *= Math.exp(-dt * 1.2); }
    const lim = W.cur?.solidFloor ? .0 : W.cur?.name === 'mesto' ? .35 : 1.2; W.pitch = Math.max(-lim, Math.min(lim, W.pitch));
    const cy = W.cur?.cy ?? 1.3; W.zoom += (W.zoomT - W.zoom) * (1 - Math.exp(-dt * 6)); W.root.position.set(0, 0, 0); W.root.rotation.set(W.pitch, W.yaw, 0, 'XYZ'); const p = new T.Vector3(0, cy, 0), q = p.clone().applyEuler(W.root.rotation); W.root.position.copy(p).sub(q); W.root.updateMatrixWorld();
    for (const k in W.subs) {
      const s = W.subs[k]; if (!s.group.visible) continue; const r = s.u.uRev;
      if (s === W.cur) { s.wait -= dt; if (s.wait <= 0) s.in = Math.min(1, s.in + dt / (s.solidFloor ? 1.5 : .95)); r.value = s.in; if (s.a) s.a.u.uRev.value = s.in; s.solid?.(s.in); s.ex += (W.exT - s.ex) * (1 - Math.exp(-dt * 3.6)); if (s.hurt > 0) { s.hurt -= dt * 1.2; s.ex += Math.max(0, s.hurt) * dt * 3.2; r.value = s.in; } }
      else { s.in = Math.max(0, s.in - dt / .42); r.value = s.in; if (s.a) s.a.u.uRev.value = s.in; s.solid?.(s.in); if (s.in <= 0) { s.group.visible = false; s.ex = 0; } }
      s.update(t, dt, G, W.spec);
    }
    W.morph.update(dt, W.cur ? (W.pk ?? (W.cur.name === 'zbroj' ? .03 : .10)) : W.quiet ? 0 : .5); W.stage.update(t, dt);
  }
  for (const f of W.tick) f(t, dt); camUpdate(dt); G.bkT = W.cur?.bk ?? 1; if (W.stage.root.visible && !G.skip) W.stage.mirror(); render(dt);
};
