// Zbroj: kostra z tuhých dílů, pózy, rozklad, skládání, hledí a trysky.
import * as T from '../lib/three.js';
import { loadParts, armorMaterial, SCHEMES } from './armor.js';
import { HU } from './holo.js';

let HI, LO; const PI = Math.PI;
export const loadSuit = async () => { [HI, LO] = await Promise.all([loadParts('assets/suit.bin'), loadParts('assets/suit-lo.bin')]); };
export const parts = lo => lo ? LO : HI;

// klouby: jméno, rodič, pozice ve světě (m), zrcadlený
const J = [['pelvis', 0, 0, .97, 0], ['abdomen', 'pelvis', 0, 1.04, 0], ['chest', 'abdomen', 0, 1.12, 0], ['head', 'chest', 0, 1.63, -.01],
  ['sh', 'chest', .234, 1.53, -.015, 1], ['el', 'sh', .258, 1.25, -.02, 1], ['wr', 'el', .274, .982, -.01, 1], ['kn', 'wr', .273, .881, -.01, 1],
  ['hip', 'pelvis', .096, .95, 0, 1], ['knee', 'hip', .11, .53, .005, 1], ['ank', 'knee', .116, .12, -.02, 1]];
const ON = { pelvis: 'pelvis', abdomen: 'abdomen', chest: 'chest', neck: 'chest', reactor: 'chest', helmet: 'head', mask: 'visor', pauldron: 'pad', upperarm: 'sh', forearm: 'el', hand: 'wr', thumb: 'wr', fingers: 'kn', thigh: 'hip', shin: 'knee', boot: 'ank' };
// směr rozkladu dílu
const EX = { pelvis: [0, -.02, .16], abdomen: [0, .02, .3], chest: [0, .1, -.12], neck: [0, .1, -.05], reactor: [0, .02, .62], helmet: [0, .3, -.05], mask: [0, .3, .42], pauldron: [.26, .2, 0], upperarm: [.3, .06, 0], forearm: [.36, -.04, .08], hand: [.38, -.12, .12], thumb: [.36, -.1, .28], fingers: [.38, -.24, .16], thigh: [.16, -.06, .1], shin: [.22, -.08, .14], boot: [.26, -.14, .2] };
export const POSES = {
  stand: { shR: [.06, 0, .07], elR: [-.14, 0, 0], shL: [.06, 0, .07], elL: [-.14, 0, 0], hipR: [0, .1, .05], hipL: [0, .1, .05], knR: [0, 0, .1], knL: [0, 0, .1] },
  power: { chest: [-.05, 0, 0], head: [.04, 0, 0], shR: [.1, -.1, .2], elR: [-.35, 0, 0], shL: [.1, -.1, .2], elL: [-.35, 0, 0], hipR: [0, .16, .12], hipL: [0, .16, .12], knR: [0, 0, .75], knL: [0, 0, .75] },
  tpose: { shR: [0, 0, 1.15], elR: [0, 0, 0], shL: [0, 0, 1.15], elL: [0, 0, 0], hipR: [0, .1, .14], hipL: [0, .1, .14] },
  hover: { root: [.12, 0, 0], chest: [-.05, 0, 0], head: [.02, 0, 0], shR: [.12, -1.2, .5], elR: [-.35, 0, 0], wrR: [0, 0, 1.0], shL: [.12, -1.2, .5], elL: [-.35, 0, 0], wrL: [0, 0, 1.0], hipR: [.08, .1, .1], kneeR: [.28, 0, 0], ankR: [.5, 0, 0], hipL: [-.12, .1, .1], kneeL: [.5, 0, 0], ankL: [.5, 0, 0] },
  blast: { chest: [0, -.38, 0], head: [0, .34, 0], shR: [-1.5, -.15, .12], elR: [-.1, 0, 0], wrR: [0, 0, 1.45], knR: [0, 0, -.2], shL: [.25, 0, .35], elL: [-.7, 0, 0], hipR: [.18, .12, .16], kneeR: [.2, 0, 0], ankR: [-.1, 0, 0], hipL: [-.32, .2, .16], kneeL: [.4, 0, 0], ankL: [-.1, 0, 0] },
  fly: { root: [1.28, 0, 0], chest: [-.12, 0, 0], abdomen: [-.08, 0, 0], head: [-.85, 0, 0], shR: [.28, -.2, .2], elR: [-.12, 0, 0], shL: [.28, -.2, .2], elL: [-.12, 0, 0], hipR: [.06, .05, .05], hipL: [-.02, .05, .05], kneeR: [.1, 0, 0], kneeL: [.18, 0, 0], ankR: [.9, 0, 0], ankL: [.9, 0, 0], knR: [0, 0, .5], knL: [0, 0, .5] },
  fist: { root: [1.28, 0, 0], chest: [-.12, .2, 0], head: [-.85, 0, 0], shR: [-2.75, 0, .1], elR: [-.1, 0, 0], shL: [.28, -.2, .2], elL: [-.2, 0, 0], hipR: [.06, .05, .05], hipL: [-.02, .05, .05], kneeR: [.1, 0, 0], kneeL: [.5, 0, 0], ankR: [.9, 0, 0], ankL: [.9, 0, 0], knR: [0, 0, 1.5], knL: [0, 0, 1.2] },
  land: { y: -.42, root: [.5, 0, 0], chest: [.25, .3, 0], head: [.1, -.2, 0], shR: [-.55, 0, .1], elR: [-.1, 0, 0], shL: [.9, 0, .8], elL: [-.3, 0, 0], hipR: [-.35, .2, .2], kneeR: [1.75, 0, 0], ankR: [.6, 0, 0], hipL: [-2.0, .3, .3], kneeL: [1.7, 0, 0], ankL: [-.3, 0, 0], knR: [0, 0, 1.5] },
  dance: { shR: [-.4, 0, .5], elR: [-1.5, 0, 0], shL: [-.4, 0, .5], elL: [-1.5, 0, 0], hipR: [0, .2, .14], hipL: [0, .2, .14], knR: [0, 0, 1.2], knL: [0, 0, 1.2] },
};
const flameG = (() => { const g = new T.ConeGeometry(.05, 1, 20, 6, true); g.translate(0, -.5, 0); return g; })();
export const flameMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uTime: HU.uTime, uP: { value: 0 }, uC: { value: new T.Color(0x86dcff) } },
  vertexShader: 'varying vec3 vP;varying vec3 vN,vV;uniform float uTime,uP;void main(){vP=position;vec3 p=position;float k=-p.y;p.xz*=mix(1.,.35+.9*k,.7)*(1.+.12*sin(uTime*70.+k*18.));p.y*=uP;vN=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(p,1.);vV=-m.xyz;gl_Position=projectionMatrix*m;}',
  fragmentShader: 'varying vec3 vP,vN,vV;uniform vec3 uC;uniform float uP,uTime;void main(){float k=-vP.y;float f=pow(abs(dot(normalize(vN),normalize(vV))),1.6);float a=pow(1.-k,2.2)*f*min(1.,uP*2.);vec3 c=mix(uC,vec3(1.),pow(1.-k,5.));gl_FragColor=vec4(c*a*(2.6+.6*sin(uTime*90.+k*30.)),1.);}' });

export class Armor {
  constructor({ lo = false, scheme = 'golem' } = {}) {
    const P = parts(lo); this.lo = lo; this.jets = []; this.decals = []; this.cape = null; this.hm = null; this.root = new T.Group(); this.body = new T.Group(); this.root.add(this.body); this.mat = armorMaterial(scheme, { lite: lo }); this.u = this.mat.userData.u; this.j = {}; this.meshes = [];
    this.body.position.y = .97; const pos = { };
    const mk = (name, sfx, par, w, pw) => { const g = new T.Group(); g.position.set(w[0] - pw[0], w[1] - pw[1], w[2] - pw[2]); par.add(g); this.j[name + sfx] = g; pos[name + sfx] = w; return g; };
    for (const side of ['R', 'L']) for (const [n, par, x, y, z, mir] of J) {
      if (!mir) { if (side === 'L') continue; if (!par) { this.j[n] = this.body; pos[n] = [0, .97, 0]; continue; } mk(n, '', this.j[par], [x, y, z], pos[par]); continue; }
      let p = this.j[par + side], pw = pos[par + side]; if (!p) { p = this.j[par]; pw = pos[par]; if (side === 'L') { const k = par + '_m'; if (!this.j[k]) { const g = new T.Group(); g.scale.x = -1; p.add(g); this.j[k] = g; pos[k] = pw; } p = this.j[k]; } }
      mk(n, side, p, [x, y, z], pw); if (n === 'sh') { const g = mk('pad', side, p, [x, y, z], pw); g.name = 'pad'; }
    }
    { const g = new T.Group(); g.position.set(0, .215, .035); this.j.head.add(g); this.j.visor = g; pos.visor = [0, 1.845, .025]; }
    for (const k in P) { const g = P[k], ud = g.userData; for (const s of ud.mirror ? ['R', 'L'] : ['']) { const jn = ON[k] + s, w = pos[jn], m = new T.Mesh(g, this.mat), base = new T.Vector3(ud.pivot[0] - w[0], ud.pivot[1] - w[1], ud.pivot[2] - w[2]); m.position.copy(base); m.userData = { k, s, base, ex: new T.Vector3(...EX[k]), i: this.meshes.length, sc: new T.Vector3(1, 1, 1) }; this.j[jn].add(m); this.meshes.push(m); } }
    this.pose = {}; this.target = POSES.stand; this.speed = 4; this.ex = 0; this.vis = 0; this.visT = 0; this.asm = null; this.apply(1);
    // trysky
    this.fl = []; const fm = this.fm = flameMat(); for (const [jn, p, r, s] of [['wrR', [-.03, -.06, 0], [0, 0, -PI / 2], .8], ['wrL', [-.03, -.06, 0], [0, 0, -PI / 2], .8], ['ankR', [0, -.12, .005], [0, 0, 0], 1.25], ['ankL', [0, -.12, .005], [0, 0, 0], 1.25]]) { const f = new T.Mesh(flameG, fm); f.position.set(...p); f.rotation.set(...r); f.scale.set(s, .55 * s, s); f.frustumCulled = false; this.j[jn].add(f); this.fl.push(f); } this.thrust = 0; this.fl.forEach(f => f.visible = false);
  }
  holo(on, mat) { this.hm = on ? mat : null; this.meshes.forEach(m => m.material = on ? mat : this.mat); this.decals.forEach(d => d.visible = !on); }
  // ---- výměnné díly (viz outfit.js)
  undress() { this.meshes = this.meshes.filter(m => { if (!m.userData.mod) return true; m.removeFromParent(); return false; }); this.jets.forEach(f => { f.removeFromParent(); this.fl.splice(this.fl.indexOf(f), 1); }); this.jets = []; this.decals.forEach((d, i) => { d.removeFromParent(); d.geometry.dispose(); if (!i) { d.material.map.dispose(); d.material.dispose(); } }); this.decals = []; this.cape?.dispose(); this.cape = null; }
  addMod(j, m) { this.j[j].add(m); this.meshes.push(m); }
  addJet(p, at) { const f = new T.Mesh(flameG, this.fm); f.position.set(...at); f.scale.set(1.15, .6, 1.15); f.frustumCulled = false; f.visible = false; p.add(f); this.fl.push(f); this.jets.push(f); }
  to(p, speed = 4) { this.target = typeof p === 'string' ? POSES[p] : p; this.speed = speed; }
  apply(k) {
    const T_ = this.target; for (const n in this.j) { if (n.endsWith('_m') || n === 'visor') continue; const t = T_[n === 'pelvis' ? 'root' : n] || [0, 0, 0], c = this.pose[n] ||= [0, 0, 0]; for (let i = 0; i < 3; i++) c[i] += (t[i] - c[i]) * k; if (!n.startsWith('pad')) this.j[n].rotation.set(c[0], c[1], c[2]); }
    for (const s of ['R', 'L']) { const c = this.pose['sh' + s]; this.j['pad' + s].rotation.set(c[0] * .35, c[1] * .2, c[2] * .45); }
    this.py ||= 0; this.py += ((T_.y || 0) - this.py) * k; this.body.position.y = .97 + this.py;
  }
  /** rozlet dílů a postupné složení; cb(díl) při dosednutí */
  assemble(dur = 4.2, cb, far = 3.4, org = null) {
    this.root.updateMatrixWorld(true);
    const order = { boot: 0, shin: 1, thigh: 2, pelvis: 3, abdomen: 4, chest: 5, reactor: 6, neck: 6, upperarm: 7, forearm: 8, hand: 9, thumb: 9, fingers: 9, pauldron: 10, helmet: 11, mask: 13 };
    this.asm = { t: 0, dur, cb, it: this.meshes.map(m => { const o = order[m.userData.k] ?? 12, a = Math.random() * 6.283, r = far * (.7 + Math.random() * .6); return { m, d: o / 14 * .78 + Math.random() * .025, small: !!org, from: org ? m.parent.worldToLocal((typeof org === 'function' ? org(m) : org).clone()).sub(m.userData.base) : new T.Vector3(Math.cos(a) * r, (Math.random() - .3) * far, Math.sin(a) * r * .8 + 1), rot: new T.Vector3((Math.random() - .5) * 9, (Math.random() - .5) * 9, (Math.random() - .5) * 9), hit: false }; }) };
    this.update(0);
  }
  update(dt) {
    this.apply(1 - Math.exp(-dt * this.speed)); this.vis += (this.visT - this.vis) * (1 - Math.exp(-dt * 9)); const v = this.vis, e = v * v * (3 - 2 * v);
    this.j.visor.rotation.x = -e * 1.18; this.j.visor.position.set(0, .215 + e * .055, .035 + Math.sin(e * PI) * .05 - e * .02);
    if (this.asm) {
      const A = this.asm; A.t += dt; let done = true;
      for (const q of A.it) { const t = Math.min(1, Math.max(0, (A.t / A.dur - q.d) / .2)), k = 1 - (1 - t) ** 3, u = 1 - k; q.m.visible = t > 0 && !q.m.userData.hid; if (q.small) q.m.scale.copy(q.m.userData.sc).multiplyScalar(.12 + .88 * k); q.m.position.copy(q.m.userData.base).addScaledVector(q.from, u); q.m.rotation.set(q.rot.x * u, q.rot.y * u, q.rot.z * u); if (t >= 1) { if (!q.hit) { q.hit = true; A.cb?.(q.m); } } else done = false; }
      if (done) { this.asm = null; this.meshes.forEach(m => { m.position.copy(m.userData.base); m.rotation.set(0, 0, 0); m.scale.copy(m.userData.sc); m.visible = !m.userData.hid; }); }
    } else if (this.ex !== this._ex) { this._ex = this.ex; this.meshes.forEach(m => m.position.copy(m.userData.base).addScaledVector(m.userData.ex, this.ex)); }
    if (this.wing !== undefined) this.wing += ((this.wingT ?? .5 + Math.min(1, this.thrust) * .5) - this.wing) * (1 - Math.exp(-dt * 4)); this.clk = (this.clk || 0) + dt; if (!this.asm) for (const m of this.meshes) m.userData.an?.(m, this.clk, dt, this); this.cape?.update(dt, this.clk);
    this.fm.uniforms.uP.value += (this.thrust - this.fm.uniforms.uP.value) * (1 - Math.exp(-dt * 8)); const on = this.fm.uniforms.uP.value > .02; this.fl.forEach((f, i) => f.visible = on && (i > 1 || !this.noPalm));
  }
  world(k, s = '', out = new T.Vector3()) { const m = this.meshes.find(m => m.userData.k === k && m.userData.s === s); m.updateWorldMatrix(true, false); m.geometry.boundingSphere.center && out.copy(m.geometry.boundingSphere.center); return m.localToWorld(out); }
}
/** jedna slitá geometrie ve stoje pro hangár a letku */
export function mergedSuit(pose = 'stand', wear) { const a = new Armor({ lo: true }); wear?.(a); a.to(pose); a.apply(1); a.meshes.forEach(m => m.userData.an?.(m, .3, .01, a)); if (a.cape) { a.cape.bake(); } a.root.updateMatrixWorld(true); const gs = a.meshes.filter(m => m.visible).map(m => { const g = m.geometry.clone(); g.userData = {}; const n = g.attributes.normal, p = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) { p[i * 3] = n.getX(i); p[i * 3 + 1] = n.getY(i); p[i * 3 + 2] = n.getZ(i); } g.setAttribute('normal', new T.BufferAttribute(p, 3)); g.applyMatrix4(m.matrixWorld); if (m.matrixWorld.determinant() < 0) { const ix = g.index.array.slice(); for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.setIndex(new T.BufferAttribute(ix, 1)); } return g; }); const g = T.mergeGeometries(gs); if (a.cape) { const c = a.cape.m; c.removeFromParent(); g.userData.cape = c; } return g; }
export { SCHEMES };
