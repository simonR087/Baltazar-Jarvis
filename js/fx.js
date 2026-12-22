// Částicové efekty v dílně: ohňostroj, jiskry, výbuchy a paprsek pulzometu.
import * as T from '../lib/three.js';
import { G } from './gfx.js';
import { W } from './world.js';
import { sfx } from './audio.js';
const N = 5200, P = new Float32Array(N * 3), C = new Float32Array(N * 3), A = new Float32Array(N), V = new Float32Array(N * 3), L = new Float32Array(N * 3); // L: život, délka, odpor
let head = 0, geo, pts, live = 0; const rk = [], TAU = Math.PI * 2, beams = [];
export const FXM = { gravity: 1.5, size: 1 };
export function initFx() {
  geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('aC', new T.BufferAttribute(C, 3)); geo.setAttribute('aA', new T.BufferAttribute(A, 1));
  pts = new T.Points(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uS: { value: 1 }, uM: { value: 99 } }, vertexShader: 'attribute vec3 aC;attribute float aA;varying vec3 vC;uniform float uS,uM;void main(){vC=aC*aA;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=aA<=0.?0.:clamp(uS*(.35+.65*aA)/-m.z,1.5,uM);}', fragmentShader: 'varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,r);gl_FragColor=vec4(vC*a*a*2.4,1.);}' }));
  pts.frustumCulled = false; pts.visible = false; G.scene.add(pts); W.tick.push(tick);
}
export function burst(p, col, n = 120, sp = 2.4, life = 1.5, o = {}) {
  const c = col.isColor ? col : new T.Color(col); for (let i = 0; i < n; i++) { const k = head = (head + 1) % N, a = Math.random() * TAU, z = Math.random() * 2 - 1, q = Math.sqrt(1 - z * z), v = sp * (o.shell ? .92 + Math.random() * .16 : .25 + Math.random() * .85); P.set([p.x, p.y, p.z], k * 3); V.set([Math.cos(a) * q * v + (o.vx || 0), z * v + (o.vy || 0), Math.sin(a) * q * v + (o.vz || 0)], k * 3); const w = Math.random() < .18 ? .7 : 0; C.set([c.r + (1 - c.r) * w, c.g + (1 - c.g) * w, c.b + (1 - c.b) * w], k * 3); L.set([life * (.6 + Math.random() * .7), life, o.drag ?? 1.7], k * 3); A[k] = 1; } live = Math.max(live, life * 1.5); pts.visible = true;
}
const PAL = [0x4fd2ff, 0xff9a3c, 0xff4f7a, 0xb8ff6a, 0xc58bff, 0xffe27a, 0xffffff];
export function fireworks(n = 7) { for (let i = 0; i < n; i++) { const t = i * .42 + Math.random() * .3; sfx('firework', t); setTimeout(() => rk.push({ p: new T.Vector3((Math.random() - .5) * 2.4, .15, -1.2 + (Math.random() - .5) * 2), v: new T.Vector3((Math.random() - .5) * 1.2, 4.1 + Math.random() * .8, (Math.random() - .5) * .8), t: .74, c: PAL[Math.random() * PAL.length | 0] }), t * 1000); } }
export function sparks(p, col = 0xffc27a, n = 26) { burst(p, col, n, 1.9, .55, { drag: 1.2 }); }
const beamG = new T.CylinderGeometry(1, 1, 1, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5);
/** paprsek z bodu do bodu, zhasne sám */
export function beam(a, b, col = 0xbfeeff, r = .035, life = .34) { const m = new T.Mesh(beamG, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uC: { value: new T.Color(col) }, uK: { value: 1 } }, vertexShader: 'varying vec3 vN,vV;void main(){vN=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);vV=-m.xyz;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 vN,vV;uniform vec3 uC;uniform float uK;void main(){float f=abs(dot(normalize(vN),normalize(vV)));gl_FragColor=vec4(mix(uC,vec3(1.),f*f)*f*uK*5.,1.);}' })); m.position.copy(a); m.lookAt(b); m.scale.set(r, r, a.distanceTo(b)); m.frustumCulled = false; G.scene.add(m); beams.push({ m, r, t: life, l: life }); return m; }
function tick(t, dt) {
  for (let i = beams.length; i--;) { const b = beams[i]; b.t -= dt; const k = Math.max(0, b.t / b.l); b.m.material.uniforms.uK.value = k; b.m.scale.x = b.m.scale.y = b.r * (.4 + k); if (b.t <= 0) { G.scene.remove(b.m); b.m.material.dispose(); beams.splice(i, 1); } }
  for (let i = rk.length; i--;) { const r = rk[i]; r.t -= dt; r.v.y -= 1.5 * dt; r.p.addScaledVector(r.v, dt); burst(r.p, 0xffc27a, 3, .15, .45); if (r.t <= 0) { burst(r.p, r.c, 260, 2.5, 1.5, { shell: Math.random() < .5 }); burst(r.p, 0xffffff, 30, 1, .5); rk.splice(i, 1); } }
  if (live <= 0) { if (pts.visible) pts.visible = false; return; } live -= dt; pts.material.uniforms.uM.value = G.H * G.renderer.getPixelRatio() * .028; pts.material.uniforms.uS.value = G.H * G.renderer.getPixelRatio() * .021 * FXM.size; const gr = FXM.gravity;
  for (let k = 0; k < N; k++) { if (A[k] <= 0) continue; const i = k * 3, l = L[i] -= dt; if (l <= 0) { A[k] = 0; continue; } const d = Math.exp(-dt * L[i + 2]); V[i] *= d; V[i + 1] = V[i + 1] * d - gr * dt; V[i + 2] *= d; P[i] += V[i] * dt; P[i + 1] += V[i + 1] * dt; P[i + 2] += V[i + 2] * dt; if (P[i + 1] < .02 && gr > 0 && !G.outside) { P[i + 1] = .02; V[i + 1] *= -.4; } const q = l / L[i + 1]; A[k] = Math.min(1, q * 1.6) * (q < .5 ? .55 + .45 * Math.random() : 1); }
  geo.attributes.position.needsUpdate = geo.attributes.aC.needsUpdate = geo.attributes.aA.needsUpdate = true;
}
