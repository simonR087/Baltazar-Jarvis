// Holografické materiály, prstence, čáry a částicová přeměna mezi objekty.
import * as T from '../lib/three.js';

export const rnd = (s => () => (s = Math.imul(s ^ s >>> 15, 1 | s), s ^= s + Math.imul(s ^ s >>> 7, 61 | s), ((s ^ s >>> 14) >>> 0) / 4294967296))(1337);
export const rr = (a, b) => a + (b - a) * rnd();
export const HU = { uTime: { value: 0 }, uLevel: { value: 0 }, uGl: { value: 0 }, uC1: { value: new T.Color(0x4fd2ff) }, uC2: { value: new T.Color(0xff9a3c) }, uDim: { value: 1 } };
export const THEMES = { klasik: [0x4fd2ff, 0xff9a3c], vzpoura: [0xff2a1c, 0xff7a4a], smrk: [0x3dffb0, 0xffe27a], jantar: [0xffb54a, 0x7fe0ff], serik: [0xb77bff, 0xff7ad0], jinovatka: [0xbfeaff, 0x6fa8ff] };

const H = `float hh(float n){return fract(sin(n)*43758.5453);}
float h21(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}`;
const REV = `uniform float uRev;uniform vec2 uRange;uniform float uTime,uGl,uDim;varying float vWY;
float revealK(out float edge){float y=mix(uRange.x-.02,uRange.y+.06,uRev);float d=y-vWY;edge=exp(-abs(d)*26.)*step(uRev,.995)*step(.004,uRev);return step(0.,d);}`;
const VCOM = `uniform float uTime,uGl;varying float vWY;varying vec3 vWP;
vec3 gli(vec3 p){float r=floor(p.y*22.),t=floor(uTime*14.);float n=hh(r*1.7+t*3.1);p.x+=(n>1.-uGl*.5?(hh(r+t)-.5)*.35*uGl:0.);return p;}`;

export class Sub { // společné uniformy jednoho hologramu
  constructor(name, y0, y1, o = {}) { this.name = name; this.group = new T.Group(); this.u = { uRev: { value: 0 }, uRange: { value: new T.Vector2(y0, y1) } }; this.group.visible = false; this.ex = 0; this.exT = 0; Object.assign(this, o); }
  update() {}
}
export { H as GH, REV, VCOM };
export const U = (s, x) => ({ ...HU, uRev: s.u.uRev, uRange: s.u.uRange, ...x });

/** plocha s okrajovým svitem */
export function meshMat(s, { c = 1, op = .5, base = .06, pow = 2.2, scan = .3, side = T.DoubleSide, depth = false } = {}) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: depth, blending: T.AdditiveBlending, side, uniforms: U(s, { uOp: { value: op }, uP: { value: new T.Vector3(base, pow, scan) } }),
    vertexShader: H + VCOM + `varying vec3 vN,vV;void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
 p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
 vec4 w=modelMatrix*p;w.xyz=gli(w.xyz);vWY=w.y;vWP=w.xyz;vec4 mv=viewMatrix*w;vN=normalMatrix*n;vV=-mv.xyz;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform vec3 uC${c},uP;uniform float uOp;varying vec3 vN,vV;${REV}
void main(){float e;if(revealK(e)<.5)discard;float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),uP.y);float sc=1.-uP.z*(.5+.5*sin(vWY*260.-uTime*7.));
 vec3 c=uC${c}*(uP.x+f*1.5)*sc*uOp+mix(uC${c},vec3(1.),.5)*e*.9*uOp;gl_FragColor=vec4(c*uDim,1.);}` });
}
/** neprůhledné tmavé bloky (město) */
export function solidMat(s, { c = 1, op = .3, base = .05 } = {}) { const m = meshMat(s, { c, op, base, pow: 1.6, scan: .25, side: T.FrontSide, depth: true }); m.transparent = false; m.blending = T.NoBlending; m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1; return m; }
/** tenké čáry */
export function lineMat(s, { c = 1, op = .7, pulse = 0 } = {}) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: U(s, { uOp: { value: op }, uPu: { value: pulse } }),
    vertexShader: H + VCOM + `attribute float aK;varying float vK;void main(){vec4 w=modelMatrix*vec4(position,1.);w.xyz=gli(w.xyz);vWY=w.y;vK=aK;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform vec3 uC${c};uniform float uOp,uPu;varying float vK;${H}${REV}
void main(){float e;if(revealK(e)<.5)discard;float p=uPu>0.?pow(max(0.,1.-abs(fract(vK*.5-uTime*.35)*2.-1.)),18.)*uPu:0.;gl_FragColor=vec4((uC${c}*uOp*(.85+.15*sin(vWY*190.-uTime*5.))+mix(uC${c},vec3(1.),.55)*(e+p))*uDim,1.);}` });
}
/** kulaté body */
export function pointMat(s, { c = 1, op = .9, size = .014, noise = 0, hot = 0 } = {}) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: U(s, { uOp: { value: op }, uSize: { value: size }, uN: { value: noise }, uHot: { value: hot }, uPx: PX }),
    vertexShader: H + VCOM + SN + `uniform float uSize,uN,uLevel,uPx;varying float vA;attribute float aK;void main(){vec3 p=position;float d=0.;
 if(uN>0.){d=sn(p*3.2+uTime*.35)*.55+sn(p*7.+uTime*.8)*.45;p*=1.+d*uN*(.45+uLevel*2.4);}
 vec4 w=modelMatrix*vec4(p,1.);w.xyz=gli(w.xyz);vWY=w.y;vec4 mv=viewMatrix*w;gl_Position=projectionMatrix*mv;vA=.45+.55*hh(aK*91.7+floor(uTime*2.+aK*9.)*.13)+d*.5;gl_PointSize=max(1.2,uSize*uPx/-mv.z*(.7+.6*hh(aK*7.)));}`,
    fragmentShader: `uniform vec3 uC1,uC2;uniform float uOp,uHot;varying float vA;${REV}void main(){float e;if(revealK(e)<.5)discard;float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.0,r);a*=a;vec3 c=mix(uC${c},vec3(1.),clamp(vA*uHot,0.,1.));gl_FragColor=vec4(c*(a*uOp*max(vA,.05)*1.6+e*a)*uDim,1.);}` });
}
export const PX = { value: 800 };
export const SN = `vec3 md(vec3 x){return x-floor(x*(1./289.))*289.;}vec4 md(vec4 x){return x-floor(x*(1./289.))*289.;}vec4 pm(vec4 x){return md(((x*34.)+1.)*x);}
float sn(vec3 v){const vec2 C=vec2(1./6.,1./3.);vec3 i=floor(v+dot(v,C.yyy)),x0=v-i+dot(i,C.xxx),g=step(x0.yzx,x0.xyz),l=1.-g,i1=min(g.xyz,l.zxy),i2=max(g.xyz,l.zxy),x1=x0-i1+C.xxx,x2=x0-i2+C.yyy,x3=x0-.5;i=md(i);
vec4 p=pm(pm(pm(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));vec4 j=p-49.*floor(p*.0204081633),x_=floor(j*.142857143),y_=floor(j-7.*x_),x=x_*.285714286-.928571429,y=y_*.285714286-.928571429,h=1.-abs(x)-abs(y);
vec4 b0=vec4(x.xy,y.xy),b1=vec4(x.zw,y.zw),s0=floor(b0)*2.+1.,s1=floor(b1)*2.+1.,sh=-step(h,vec4(0.)),a0=b0.xzyw+s0.xzyw*sh.xxyy,a1=b1.xzyw+s1.xzyw*sh.zzww;
vec3 p0=vec3(a0.xy,h.x),p1=vec3(a0.zw,h.y),p2=vec3(a1.xy,h.z),p3=vec3(a1.zw,h.w);vec4 n=1.79284291-.85373472*vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3));p0*=n.x;p1*=n.y;p2*=n.z;p3*=n.w;
vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m*=m;return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}`;

export function lines(arr, mat, k) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(arr), 3)); const n = arr.length / 3; g.setAttribute('aK', new T.BufferAttribute(k ? new Float32Array(k) : new Float32Array(n), 1)); const l = new T.LineSegments(g, mat); l.frustumCulled = false; return l; }
export function points(arr, mat) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(arr instanceof Float32Array ? arr : new Float32Array(arr), 3)); const n = arr.length / 3; g.setAttribute('aK', new T.BufferAttribute(Float32Array.from({ length: n }, rnd), 1)); const p = new T.Points(g, mat); p.frustumCulled = false; return p; }
export const edges = (geo, mat, a = 25) => { const e = new T.EdgesGeometry(geo, a); return lines(Array.from(e.attributes.position.array), mat); };

/** Sada prstenců s čárkováním: list = [{r, w, n(počet), duty, sp, c(0/1), b(jas), a0, a1, m:Matrix4}] */
export function rings(s, list, op = 1) {
  const P = [], A = [], S = [], C = [], I = []; let v = 0; const p = new T.Vector3();
  for (const r of list) {
    const sd = r.sd ?? rnd(), seg = Math.max(24, Math.round((r.a1 ?? 1) * 160)), a0 = r.a0 || 0, a1 = r.a1 ?? 1;
    for (let i = 0; i <= seg; i++) for (let k = 0; k < 2; k++) {
      const u = a0 + (a1 - a0) * i / seg, an = u * Math.PI * 2, R = r.r + (k ? r.w : 0); p.set(Math.cos(an) * R, Math.sin(an) * R, r.z || 0); if (r.m) p.applyMatrix4(r.m);
      P.push(p.x, p.y, p.z); A.push(u, k); S.push(r.n || 1, r.duty ?? 1, r.sp || 0, sd); C.push(r.c || 0, r.b ?? 1);
      if (i < seg && !k) I.push(v, v + 1, v + 2, v + 2, v + 1, v + 3); v++;
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new T.Float32BufferAttribute(A, 2)); g.setAttribute('aS', new T.Float32BufferAttribute(S, 4)); g.setAttribute('aC', new T.Float32BufferAttribute(C, 2)); g.setIndex(I);
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: U(s, { uOp: { value: op } }),
    vertexShader: H + VCOM + `attribute vec2 aA,aC;attribute vec4 aS;varying vec2 vA,vC;varying vec4 vS;void main(){vA=aA;vC=aC;vS=aS;vec4 w=modelMatrix*vec4(position,1.);w.xyz=gli(w.xyz);vWY=w.y;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform vec3 uC1,uC2;uniform float uOp,uLevel;varying vec2 vA,vC;varying vec4 vS;${H}${REV}
void main(){float e;if(revealK(e)<.5)discard;float a=vA.x+uTime*vS.z*.05;float x=fract(a*vS.x+vS.w);float w=fwidth(a*vS.x)+1e-4;float d=vS.y>=1.?1.:smoothstep(0.,w,x)*(1.-smoothstep(vS.y-w,vS.y,x));
 float id=floor(a*vS.x+vS.w);float fl=.72+.28*hh(id*3.7+vS.w*50.+floor(uTime*3.+vS.w*7.)*.31);float ed=smoothstep(0.,.18,vA.y)*smoothstep(1.,.82,vA.y);
 vec3 c=mix(uC1,uC2,vC.x)*vC.y*(1.+uLevel*1.1)*fl*d*mix(.55,1.,ed)*uOp;c+=e*d*.8*mix(uC1,vec3(1.),.5)*uOp;gl_FragColor=vec4(c*uDim,1.);}` });
  const o = new T.Mesh(g, m); o.frustumCulled = false; return o;
}
/** plocha s texturou z plátna */
export function decal(s, w, h, draw, { c = 1, op = 1, size = 1024, geo } = {}) {
  const cv = document.createElement('canvas'); cv.width = size; cv.height = Math.round(size * h / w); const x = cv.getContext('2d'); x.fillStyle = x.strokeStyle = '#fff'; draw(x, cv.width, cv.height);
  const t = new T.CanvasTexture(cv); t.anisotropy = 8; t.wrapS = T.RepeatWrapping;
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: U(s, { uMap: { value: t }, uOp: { value: op }, uOff: { value: 0 } }),
    vertexShader: H + VCOM + 'varying vec2 vUv;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);w.xyz=gli(w.xyz);vWY=w.y;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform vec3 uC${c};uniform sampler2D uMap;uniform float uOp,uOff;varying vec2 vUv;${REV}void main(){float e;if(revealK(e)<.5)discard;float a=texture2D(uMap,vUv+vec2(uOff,0.)).r;gl_FragColor=vec4(uC${c}*a*uOp*uDim*(1.+e*2.),1.);}` });
  const o = new T.Mesh(geo || new T.PlaneGeometry(w, h), m); o.userData.ctx = x; o.userData.tex = t; return o;
}
/** odkrývání pevných (kovových) materiálů */
export function patchReveal(s, m) {
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U(s, {}));
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWY;').replace('#include <project_vertex>', `#include <project_vertex>
{vec4 wq=vec4(transformed,1.);
#ifdef USE_INSTANCING
wq=instanceMatrix*wq;
#endif
vWY=(modelMatrix*wq).y;}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uC1;${REV}`).replace('#include <clipping_planes_fragment>', 'float ed;if(revealK(ed)<.5)discard;').replace('#include <opaque_fragment>', 'outgoingLight=min(outgoingLight,vec3(3.5));\n#include <opaque_fragment>').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=mix(uC1,vec3(1.),.4)*ed*3.;'); };
  m.customProgramCacheKey = () => 'rev'; return m;
}

/** Částicový proud, který přenáší jeden objekt do druhého. */
export class Morph {
  constructor(n) {
    this.n = n; const g = this.g = new T.BufferGeometry(); this.a = new Float32Array(n * 3); this.b = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const r = .8 * Math.cbrt(rnd()), t = rnd() * 6.283, z = rnd() * 2 - 1, q = Math.sqrt(1 - z * z); this.b.set([Math.cos(t) * q * r, 1.35 + z * r, Math.sin(t) * q * r], i * 3); }
    g.setAttribute('position', new T.BufferAttribute(this.a, 3)); g.setAttribute('aB', new T.BufferAttribute(this.b, 3)); g.setAttribute('aK', new T.BufferAttribute(Float32Array.from({ length: n * 2 }, rnd), 2));
    this.u = { ...HU, uPx: PX, uT: { value: 0 }, uA: { value: 0 }, uBl: { value: new T.Vector4(0, 1.3, 0, 0) }, uSpin: { value: 0 } };
    this.m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: this.u,
      vertexShader: SN + `attribute vec3 aB;attribute vec2 aK;uniform float uT,uTime,uPx,uSpin;uniform vec4 uBl;varying float vH,vK;
void main(){float dl=aK.x*.38+clamp((position.y)/2.6,0.,1.)*.14;float t=clamp((uT*1.5-dl)/.98,0.,1.);float s=t*t*(3.-2.*t);float m=sin(3.14159*s);vec3 p=mix(position,aB,s);
 float an=m*(1.6+aK.y*2.4)*uSpin;vec2 q=p.xz;p.xz=vec2(q.x*cos(an)-q.y*sin(an),q.x*sin(an)+q.y*cos(an))*(1.+m*(.25+aK.y*.5));
 vec3 nq=p*1.7+uTime*.25;p+=vec3(sn(nq),sn(nq+17.),sn(nq+41.))*m*.34;
 if(uBl.w>.001){vec3 d=p-uBl.xyz;p+=normalize(d+vec3(.001))*uBl.w*(.5+aK.y*1.8)+vec3(sn(nq*2.),sn(nq*2.+9.),sn(nq*2.+23.))*uBl.w*.5;}
 vH=m+min(uBl.w,1.);vK=aK.y;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=max(1.3,(.0075+.012*aK.y*aK.y)*uPx/-mv.z*(1.+vH*.6));}`,
      fragmentShader: 'uniform vec3 uC1,uC2;uniform float uA;varying float vH,vK;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,r);vec3 c=mix(uC1,vK>.86?uC2:vec3(1.),clamp(vH*.45+step(.86,vK),0.,1.));gl_FragColor=vec4(c*a*a*uA*(.5+vH*.8),1.);}' });
    this.o = new T.Points(g, this.m); this.o.frustumCulled = false; this.on = false; this.blast = 0;
  }
  to(pts, spin = 1) { // pts: Float32Array n*3
    const { a, b, n } = this; a.set(b); for (let i = 0; i < n * 3; i++) b[i] = pts[i % pts.length];
    this.g.attributes.position.needsUpdate = this.g.attributes.aB.needsUpdate = true; this.u.uT.value = 0; this.u.uSpin.value = spin; this.on = true;
  }
  update(dt, idle) {
    const u = this.u; if (this.on) { u.uT.value = Math.min(1, u.uT.value + dt / 1.55); if (u.uT.value >= 1) this.on = false; }
    this.blast *= Math.exp(-dt * 1.7); u.uBl.value.w = this.blast; const t = u.uT.value, want = this.on ? (t < .12 ? 1 : t > .8 ? .5 : 1) : idle + Math.min(1, this.blast * 2);
    u.uA.value += (want - u.uA.value) * (1 - Math.exp(-dt * (this.on ? 14 : 3))); this.o.visible = u.uA.value > .01;
  }
}
/** náhodné body na povrchu geometrií */
export function sample(list, n) { // list: [geometry, Matrix4?]
  const tri = []; let tot = 0; const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), ab = new T.Vector3(), ac = new T.Vector3();
  for (const [g, m] of list) { const p = g.attributes.position, ix = g.index, cnt = ix ? ix.count : p.count; for (let i = 0; i < cnt; i += 3) { const j = k => ix ? ix.getX(k) : k; a.fromBufferAttribute(p, j(i)); b.fromBufferAttribute(p, j(i + 1)); c.fromBufferAttribute(p, j(i + 2)); if (m) { a.applyMatrix4(m); b.applyMatrix4(m); c.applyMatrix4(m); } const ar = ab.subVectors(b, a).cross(ac.subVectors(c, a)).length(); tot += ar; tri.push([tot, a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z]); } }
  const o = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const r = rnd() * tot; let lo = 0, hi = tri.length - 1; while (lo < hi) { const m = lo + hi >> 1; tri[m][0] < r ? lo = m + 1 : hi = m; } const t = tri[lo]; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v; for (let k = 0; k < 3; k++) o[i * 3 + k] = t[1 + k] * w + t[4 + k] * u + t[7 + k] * v; }
  return o;
}
export function sampleLines(arr, n) { const o = new Float32Array(n * 3), s = arr.length / 6; for (let i = 0; i < n; i++) { const k = Math.floor(rnd() * s) * 6, t = rnd(); for (let j = 0; j < 3; j++) o[i * 3 + j] = arr[k + j] * (1 - t) + arr[k + 3 + j] * t; } return o; }
