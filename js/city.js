// Noční Praha pro let: řeka, nábřeží, domy, mosty, hrad a obloha. Všechno se počítá za letu a nikdy nekončí.
import * as T from '../lib/three.js';
import { G } from './gfx.js';
import { HU } from './holo.js';
const PI = Math.PI, rr = (a, b) => a + Math.random() * (b - a);
export const BANK = 46, rx = z => 62 * Math.sin(z * .0021) + 30 * Math.sin(z * .0049 + 1), rdx = z => 62 * .0021 * Math.cos(z * .0021) + 30 * .0049 * Math.cos(z * .0049 + 1);
const MOON = new T.Vector3(-.42, .36, -1).normalize();
const GL = `uniform vec3 uCam;uniform float uTime;const vec3 MOON=vec3(${MOON.toArray().map(v => v.toFixed(5)).join(',')});
float h1(float n){return fract(sin(n*127.1)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float rx(float z){return 62.*sin(z*.0021)+30.*sin(z*.0049+1.);}
vec3 sky(vec3 d){float y=max(d.y,0.);vec3 c=mix(vec3(.026,.046,.098),vec3(.006,.012,.034),smoothstep(0.,.55,y))+vec3(.24,.115,.05)*exp(-y*10.)*.62;float m=max(dot(d,MOON),0.);return c+vec3(.30,.36,.46)*pow(m,14.)*.10;}
vec3 fog(vec3 c,vec3 w){vec3 v=w-uCam;float l=length(v);return mix(sky(v/l),c,exp(-pow(l*.00185,1.7)));}`;
export const CU = { uCam: { value: new T.Vector3() }, uTime: HU.uTime };
const VS = `attribute vec4 aS;varying vec3 vL,vNl,vN,vW;flat varying vec4 vS;void main(){vS=aS;
#ifdef USE_INSTANCING
mat4 M=modelMatrix*instanceMatrix;
#else
mat4 M=modelMatrix;
#endif
vL=position*aS.xyz;vNl=normal;mat3 m=mat3(M);vN=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));vec4 w=M*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS = `${GL}varying vec3 vL,vNl,vN,vW;flat varying vec4 vS;uniform float uK;uniform float uF;
void main(){vec3 n=normalize(vN);float s=vS.w,v=vL.y,moon=max(dot(n,MOON),0.);vec3 amb=vec3(.020,.032,.060),c;
 if(uK<.5){ // dům
  if(vNl.y>.3){vec3 r=mix(vec3(.30,.105,.055),vec3(.16,.09,.08),h1(s*7.));float t=.72+.28*step(.5,fract(vL.y*1.1+vL.x*.0));c=r*t*(amb*3.2+vec3(.42,.52,.70)*moon*.42)+vec3(.05,.022,.008)*.4;}
  else{float u=abs(vNl.x)>.5?vL.z:vL.x;vec2 g=vec2(u/2.7,v/3.3);vec2 id=floor(g),q=fract(g)-.5,fw=fwidth(g);float d=max(abs(q.x)-.20,abs(q.y)-.31),w=smoothstep(fw.y+fw.x,0.,d)*step(v,vS.y*.60)*step(2.8,v)+smoothstep(fw.y+fw.x,0.,max(abs(q.x)-.34,abs(q.y)-.4))*step(v,3.);
   float h=h2(id+s*91.),lit=step(.56,h),k=clamp(1.35-(fw.x+fw.y)*1.3,0.,1.);vec3 wc=mix(vec3(1.,.50,.17),vec3(1.,.80,.50),h1(h*31.));if(h>.965)wc=vec3(.35,.62,1.);
   vec3 f=mix(mix(vec3(.62,.47,.26),vec3(.60,.33,.27),step(.5,h1(s*3.))),mix(vec3(.34,.46,.40),vec3(.60,.56,.50),step(.5,h1(s*11.))),step(.55,h1(s*5.)));c=f*(amb+vec3(.36,.46,.62)*moon*.35+vec3(1.,.52,.20)*exp(-v/5.2)*.62+vec3(.05,.025,.01));c=mix(c,c*.35,w*k);c+=wc*mix(.075,w*lit*(.45+.75*h1(h*9.)),k)*1.35*step(v,vS.y*.62);}
 }else if(uK<1.5){ // kámen: mosty, věže, hrad
  vec2 g=vec2((abs(n.x)>.6?vW.z:vW.x)*.55,vW.y*.9);float bl=smoothstep(.0,.08,min(abs(fract(g.x+.5*mod(floor(g.y),2.))-.5),abs(fract(g.y)-.5)))*.25+.75;float up=uF*exp(-max(v,0.)/(vS.y*.75+4.))*(.55+.45*abs(n.z));c=vec3(.50,.44,.34)*bl*(amb*1.3+vec3(.4,.5,.68)*moon*.35+vec3(1.,.66,.34)*up);
  if(vS.x>30.&&abs(n.y)<.3){float u=abs(vNl.x)>.5?vL.z:vL.x;vec2 q=vec2(u/6.,v/7.),fq=fract(q)-.5;float w=smoothstep(.12,.0,max(abs(fq.x)-.16,abs(fq.y)-.24));c=mix(c,vec3(1.,.62,.26)*(.4+h2(floor(q)+s)),w*step(.35,h2(floor(q)+s*3.))*.85);}
 }else{c=mix(vec3(.13,.30,.25),vec3(.10,.10,.12),step(.5,h1(s*3.)))*(amb*2.6+vec3(.45,.58,.78)*moon*.5+vec3(1.,.6,.3)*uF*.22*exp(-v/9.));} // střecha věže
 float rim=pow(1.-abs(dot(n,normalize(uCam-vW))),3.);c+=vec3(.10,.15,.24)*rim*max(0.,n.y*.6+.4)*.35;gl_FragColor=vec4(fog(c,vW),1.);}`;
export const cmat = (k, f = .6) => new T.ShaderMaterial({ uniforms: { ...CU, uK: { value: k }, uF: { value: f } }, vertexShader: VS, fragmentShader: FS });
const houseGeo = (() => { const P = [[-.5, 0, -.5], [.5, 0, -.5], [.5, 0, .5], [-.5, 0, .5], [-.5, .62, -.5], [.5, .62, -.5], [.5, .62, .5], [-.5, .62, .5], [0, 1, -.5], [0, 1, .5]], q = [[0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0], [4, 7, 9, 8], [6, 5, 8, 9]], t = [[4, 8, 5], [6, 9, 7]], v = []; for (const f of q) v.push(...P[f[0]], ...P[f[1]], ...P[f[2]], ...P[f[0]], ...P[f[2]], ...P[f[3]]); for (const f of t) f.forEach(i => v.push(...P[i])); const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(v, 3)); b.computeVertexNormals(); return b; })();
const mk = (w, h, d, x, y, z, s = Math.random(), g = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0)) => { const k = (g.index ? g.toNonIndexed() : g.clone()); k.deleteAttribute('uv'); const n = k.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([1, h, 1, s], i * 4); k.scale(w, h, d); k.translate(x, y, z); /* vL = position·aS → chceme metry: výška od paty */ const p = k.attributes.position; for (let i = 0; i < n; i++) { a[i * 4] = w; a[i * 4 + 2] = y; } k.setAttribute('aS', new T.BufferAttribute(a, 4)); return k; };
const cone4 = new T.ConeGeometry(.7071, 1, 4).rotateY(PI / 4).translate(0, .5, 0), cone8 = new T.ConeGeometry(.55, 1, 8).translate(0, .5, 0);
/** kamenné stavby mají rozměry už v geometrii, proto vlastní vertex shader */
const VS2 = VS.replace('vL=position*aS.xyz;', 'vL=position-vec3(0.,aS.z,0.);'); const smat = (k, f) => { const m = cmat(k, f); m.vertexShader = VS2; return m; };

export class City {
  constructor(mobile) {
    this.root = new T.Group(); const CH = this.CH = 110, NC = this.NC = mobile ? 7 : 10; this.per = 92; this.pt = 5;
    this.sky = new T.Mesh(new T.SphereGeometry(1, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: CU, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*100.,1.);gl_Position=p.xyww;}', fragmentShader: `${GL}varying vec3 vD;float fb(vec2 p){return vn(p)*.5+vn(p*2.1+3.)*.27+vn(p*4.3+7.)*.14+vn(p*9.)*.07;}
void main(){vec3 d=normalize(vD);vec3 c=sky(d);float y=max(d.y,0.);vec3 q=floor(d*190.);float s=h2(q.xy+q.z*17.);vec3 f=fract(d*190.)-.5;c+=vec3(.8,.9,1.)*step(.9965,s)*smoothstep(.34,.0,length(f))*smoothstep(.04,.3,y)*(.6+.4*sin(uTime*3.+s*900.))*1.3;
vec3 u=normalize(cross(MOON,vec3(0,1,0))),w=cross(u,MOON);vec2 m=vec2(dot(d,u),dot(d,w))/.052;float r=length(m);if(dot(d,MOON)>0.){float t=fb(m*1.7+5.),k=smoothstep(1.,.97,r);c=mix(c,vec3(.96,.93,.84)*(1.55-.85*smoothstep(.42,.70,t))*(1.-.35*r*r),k);c+=vec3(.42,.50,.62)*exp(-max(r-1.,0.)*.55)*.22;}
if(d.y>.0){vec2 p=d.xz/(d.y+.10)*1.25+vec2(uTime*.006,0.);float cl=smoothstep(.46,.86,fb(p)),e=smoothstep(.46,.60,fb(p))-cl;float mm=pow(max(dot(d,MOON),0.),5.);c=mix(c,vec3(.022,.030,.052)+vec3(.15,.075,.035)*exp(-y*5.)*.6+vec3(.36,.42,.52)*mm*.62*vn(p*3.1+2.)*(.35+fb(p*2.+9.)),cl*.78*smoothstep(0.,.10,y));c+=vec3(.42,.50,.62)*e*mm*.35;}
gl_FragColor=vec4(c,1.);}` })); this.sky.frustumCulled = false; this.sky.renderOrder = -20; this.root.add(this.sky);
    // voda a země v jednom
    this.gr = new T.Mesh(new T.PlaneGeometry(1500, 1700).rotateX(-PI / 2), new T.ShaderMaterial({ uniforms: CU, vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `${GL}varying vec3 vW;float lamp(float z,float y){float q=(fract(z/26.)-.5)*26.;return exp(-q*q*.22-(y-6.)*(y-6.)*.16);}
void main(){vec3 V=uCam-vW;float l=length(V);V/=l;float a=vW.x-rx(vW.z),e=abs(a);vec3 c;
if(e<${BANK}.){float k=1./(1.+l*.010);vec2 p=vW.xz;float w1=vn(p*vec2(.35,.75)+uTime*vec2(.3,1.1)),w2=vn(p*vec2(1.3,2.3)-uTime*vec2(.9,.6)),w3=vn(p*.09+uTime*.12);vec3 N=normalize(vec3((w1-.5)*.13*k+(w2-.5)*.09*k,1.,(w1-.5)*.26*k+(w2-.5)*.18*k+(w3-.5)*.03));vec3 R=reflect(-V,N);R.y=abs(R.y)+.001;float F=.03+.97*pow(1.-max(dot(N,V),0.),4.);
 vec3 r=sky(R);r+=vec3(.95,.93,.85)*pow(max(dot(R,MOON),0.),900.)*7.+vec3(.5,.56,.66)*pow(max(dot(R,MOON),0.),60.)*.4;
 float sx=R.x>0.?1.:-1.,t=(sx*${BANK}.-a)/R.x;float zh=vW.z+R.z*t,yh=R.y*t;if(yh<34.&&t<900.){vec2 g=vec2(zh/2.7,yh/3.3);float top=13.+6.*h1(floor(zh/17.)+sx);float in_=smoothstep(top+2.,top-1.,yh);vec3 f=vec3(.060,.040,.026)*(.35+1.3*exp(-yh/6.))+vec3(1.,.56,.24)*step(.6,h2(floor(g)+sx))*smoothstep(3.,5.,yh)*.34;r=mix(r,f,in_*(.45+.5*smoothstep(20.,90.,l)));r+=vec3(1.,.60,.24)*lamp(zh,yh)*3.4;}
 c=mix(vec3(.004,.010,.018),r,F*.94+.05);c+=vec3(.20,.10,.04)*exp(-(${BANK}.-e)*.35)*.35;}
else{float b=e-${BANK}.;float z=(fract(vW.z/26.)-.5)*26.;float pool=exp(-(z*z*.02+(b-1.5)*(b-1.5)*.05));float cb=.7+.3*vn(vW.xz*1.6);c=vec3(.075,.050,.032)*cb*(.45+1.1*vn(vW.xz*.05))+vec3(1.,.55,.22)*pool*.42*cb;c+=vec3(.9,.8,.6)*smoothstep(.55,.0,abs(b-.35))*.10;}
gl_FragColor=vec4(fog(c,vW),1.);}` })); this.gr.frustumCulled = false; this.root.add(this.gr);
    // domy, věže a střechy věží
    const inst = (g, n, m) => { const k = g.clone(); if (k.attributes.uv) k.deleteAttribute('uv'); const a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(T.DynamicDrawUsage); k.setAttribute('aS', a); const o = new T.InstancedMesh(k, m, n); o.frustumCulled = false; o.instanceMatrix.setUsage(T.DynamicDrawUsage); o.a = a; this.root.add(o); return o; };
    this.hs = inst(houseGeo, NC * this.per, cmat(0)); this.tw = inst(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), NC * this.pt, cmat(1, .5)); this.sp = inst(cone4, NC * this.pt, cmat(2, .5)); this.slot = Array(NC).fill(null);
    // lampy na nábřeží: polohu počítá shader
    const nl = 78, lp = new Float32Array(nl * 3); for (let i = 0; i < nl; i++) { lp[i * 3] = i % 2 ? 1 : -1; lp[i * 3 + 2] = i >> 1; } const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(lp, 3)); this.lu = { ...CU, uB: { value: 0 }, uPx: { value: 1 } };
    this.lamps = new T.Points(lg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: this.lu, vertexShader: `${GL}uniform float uB,uPx;varying float vA;void main(){float z=(uB-position.z)*26.+13.;vec4 m=viewMatrix*vec4(rx(z)+position.x*${BANK + 1}.,6.,z,1.);gl_Position=projectionMatrix*m;vA=exp(m.z*.0032);gl_PointSize=clamp(uPx*3.4/-m.z,3.,90.);}`, fragmentShader: 'varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.62,.27)*(exp(-r*r*26.)*4.+exp(-r*4.)*.5*(1.-r))*vA,1.);}' })); this.lamps.frustumCulled = false; this.root.add(this.lamps);
    this.landmarks(); this.m = new T.Matrix4(); this.q = new T.Quaternion(); this.up = new T.Vector3(0, 1, 0); this.v = new T.Vector3(); this.s = new T.Vector3();
  }
  landmarks() {
    // kamenný most s pěti oblouky, sochami a dvěma věžemi
    const sh = new T.Shape(); sh.moveTo(-92, 0); sh.lineTo(-92, 16.5); sh.lineTo(92, 16.5); sh.lineTo(92, 0); for (let i = 2; i >= -2; i--) { const x = i * 18; sh.lineTo(x + 7, 0); sh.lineTo(x + 7, 4); sh.absarc(x, 4, 7, 0, PI, false); sh.lineTo(x - 7, 0); } sh.closePath(); const eg = new T.ExtrudeGeometry(sh, { depth: 9.5, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, -4.75); eg.clearGroups(); const n = eg.attributes.position.count; eg.deleteAttribute('uv'); eg.setAttribute('aS', new T.Float32BufferAttribute(Array.from({ length: n * 4 }, (_, i) => [1, 14, 0, .3][i % 4]), 4)); const P = [eg.index ? eg.toNonIndexed() : eg], R = [];
    P.push(mk(184, 1.1, .7, 0, 16.5, 4.4), mk(184, 1.1, .7, 0, 16.5, -4.4)); for (const e of [-1, 1]) { for (let i = -4; i <= 4; i++) { const x = i * 9 + (e > 0 ? 0 : 0); P.push(mk(1.5, 1.6, 1.2, x, 17.4, e * 4.4), mk(.75, 2.5, .6, x, 19, e * 4.4), mk(1.7, .5, .5, x, 20.6, e * 4.4)); } P.push(mk(11, 34, 11, e * 54, 0, 0)); R.push(mk(12.5, 13, 12.5, e * 54, 34, 0, .1, cone4)); for (const a of [-1, 1]) for (const b of [-1, 1]) { P.push(mk(1.8, 3.4, 1.8, e * 54 + a * 5.2, 34, b * 5.2)); R.push(mk(2.3, 6, 2.3, e * 54 + a * 5.2, 37.2, b * 5.2, .1, cone4)); } }
    const bg = T.mergeGeometries(P), br = T.mergeGeometries(R), bm = smat(1, .95), rm = smat(2, .7); this.br = [0, 1].map(i => { const g = new T.Group(); g.add(new T.Mesh(bg, bm), new T.Mesh(br, rm)); g.children.forEach(c => c.frustumCulled = false); g.z = 1e9; this.root.add(g); return g; });
    // hrad na kopci
    const C = [], K = [], H = 58; C.push(mk(34, 22, 190, 40, H, 0), mk(30, 19, 150, -34, H, -8), mk(100, 18, 24, 3, H, 88), mk(96, 18, 24, 3, H, -88), mk(26, 38, 92, 4, H, -4)); K.push(mk(30, 17, 94, 4, H + 38, -4, .1, new T.CylinderGeometry(.5, .5, 1, 3, 1).rotateX(PI / 2).rotateZ(0).rotateY(0).translate(0, .25, 0).rotateZ(PI)));
    K.length = 0; K.push((() => { const k = mk(28, 26, 94, 4, H + 38 - 26 * .62, -4, .1, houseGeo); return k; })()); for (const e of [-1, 1]) { C.push(mk(11, 60, 11, 4 + e * 8, H, 46)); K.push(mk(11, 34, 11, 4 + e * 8, H + 60, 46, .1, cone8)); } C.push(mk(13, 72, 13, 20, H, 2)); K.push(mk(14, 32, 14, 20, H + 72, 2, .1, cone8)); for (const [x, z, h] of [[52, 96, 40], [-46, 84, 36], [52, -96, 42], [-46, -84, 34]]) { C.push(mk(11, h, 11, x, H, z)); K.push(mk(13, 17, 13, x, H + h, z, .1, cone4)); }
    for (let i = 0; i < 7; i++) for (const e of [-1, 1]) C.push(mk(2.2, 26 - i % 2 * 4, 3, 4 + e * 17, H, -42 + i * 12)); const cg = this.castle = new T.Group(), hill = new T.Mesh(new T.SphereGeometry(1, 40, 20, 0, 2 * PI, 0, PI / 2), new T.ShaderMaterial({ uniforms: CU, vertexShader: 'varying vec3 vW,vN;void main(){vN=normal;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `${GL}varying vec3 vW,vN;void main(){float t=vn(vW.xz*.16)*.6+vn(vW.xz*.5+vW.y*.3)*.4;gl_FragColor=vec4(fog(mix(vec3(.004,.010,.009),vec3(.016,.030,.026),t*t)+vec3(.30,.17,.07)*smoothstep(.5,1.,vN.y)*.22*t,vW),1.);}` })); hill.scale.set(128, 60, 168); cg.add(hill, new T.Mesh(T.mergeGeometries(C), smat(1, 1.0)), new T.Mesh(T.mergeGeometries(K), smat(2, 1.1))); cg.children.forEach(c => c.frustumCulled = false); cg.z = 1e9; this.root.add(cg);
    // vysílač se třemi válci
    const tv = this.tv = new T.Group(), cy = (r, h, x, z) => mk(1, h, 1, 0, 0, 0, .3, new T.CylinderGeometry(r, r, 1, 20).translate(x, .5, z)); const V = [cy(4.8, 170, 0, 0), cy(3.2, 134, 11, 6), cy(3.2, 134, -11, 6), cy(1.4, 216, 0, 0)]; for (const h of [66, 78, 100, 112, 124]) V.push(mk(14, 7, 9, h > 90 ? 0 : 9, h, h > 90 ? 6 : 3), mk(14, 7, 9, h > 90 ? 0 : -9, h, h > 90 ? -2 : 3)); this.tl = new T.MeshBasicMaterial({ color: 0xff2211 }); const lg = T.mergeGeometries([[0, 217, 0], [11, 135, 6], [-11, 135, 6], [0, 171, 0]].map(p => new T.SphereGeometry(1.7, 8, 6).translate(...p))); tv.add(new T.Mesh(T.mergeGeometries(V), smat(1, .5)), new T.Mesh(lg, this.tl)); tv.children.forEach(c => c.frustumCulled = false); tv.z = 1e9; this.root.add(tv);
  }
  set(o, i, x, y, z, w, h, d, ry, s) { o.setMatrixAt(i, this.m.compose(this.v.set(x, y, z), this.q.setFromAxisAngle(this.up, ry), this.s.set(w, h, d))); o.a.setXYZW(i, w, h, d, s); }
  chunk(c) { // c: pořadí úseku podél řeky
    const i = ((c % this.NC) + this.NC) % this.NC; if (this.slot[i] === c) return; this.slot[i] = c; let n = i * this.per; const end = n + this.per, z0 = -c * this.CH; let t = i * this.pt; const te = t + this.pt;
    const clear = z => this.brz.some(b => Math.abs(z - b) < 15);
    for (let r = 0; r < 6; r++) for (const e of [-1, 1]) { let z = z0 - rr(0, 3); while (z > z0 - this.CH && n < end) { const w = rr(12, 19), zc = z - w / 2; z -= w + (Math.random() < .2 ? rr(3, 7) : .2); const off = BANK + 9 + r * 25 + (r ? rr(-2, 2) : 0), a = Math.atan(rdx(zc)); if (r < 2 && clear(zc)) continue; if (r > 1 && Math.random() < .10) continue; if (e < 0 && r > 3 && Math.abs(zc - this.castle.z) < 150) continue; const h = rr(15, 23) + (r === 0 ? 2 : 0), dp = rr(13, 17); this.set(this.hs, n++, rx(zc) + e * (off + dp / 2), 0, zc, w, h, dp, a + (Math.random() < .25 ? PI / 2 : 0) * (Math.abs(w - dp) < 3), Math.random()); } }
    for (; n < end; n++) this.set(this.hs, n, 0, -999, 0, 1, 1, 1, 0, 0);
    for (; t < te; t++) { const e = Math.random() < .5 ? -1 : 1, zc = z0 - rr(8, this.CH - 8), h = rr(26, 46), w = rr(5, 8), x = rx(zc) + e * (BANK + rr(34, 130)), s = Math.random(), a = Math.atan(rdx(zc)); this.set(this.tw, t, x, 0, zc, w, h, w, a, s); this.set(this.sp, t, x, h, zc, w * 1.15, rr(12, 26), w * 1.15, a, s); } this.dirty = true;
  }
  /** most nejblíž před hráčem; pro srážky */
  update(z, t) {
    const G0 = 780; this.brz = []; for (let k = 0; k < 2; k++) { const n = Math.floor((-z - 60) / G0) + k; const b = -(n * G0 + 520); this.brz.push(b); const g = this.br[((n % 2) + 2) % 2]; if (g.z !== b) { g.z = b; g.position.set(rx(b), 0, b); g.rotation.y = Math.atan(rdx(b)); } } { const n = Math.floor((-z - 60) / G0) + 2; this.brz.push(-(n * G0 + 520)); }
    for (const [o, x, per, off] of [[this.castle, -262, 2900, 900], [this.tv, 330, 3700, 1500]]) { const n = Math.floor((-z - 260) / per + (per - off) / per), c = -((n - 1) * per + off) - (((-z - 260) - ((n - 1) * per + off)) > 0 ? per : 0); if (o.z !== c) { o.z = c; o.position.set(rx(c) + x, 0, c); o.rotation.y = Math.atan(rdx(c)); } }
    const c0 = Math.floor(-(z + 30) / this.CH); for (let k = 0; k < this.NC; k++) this.chunk(c0 + k); if (this.dirty) { this.dirty = false; for (const o of [this.hs, this.tw, this.sp]) { o.instanceMatrix.needsUpdate = true; o.a.needsUpdate = true; } }
    CU.uCam.value.copy(G.cam.position); this.gr.position.set(rx(z), 0, z - 700); this.lu.uB.value = Math.floor((z + 20) / 26); this.lu.uPx.value = G.H * G.renderer.getPixelRatio() / Math.tan(G.cam.fov * PI / 360) * .5; this.tl.color.setRGB(Math.sin(t * 3) > 0 ? 6 : .4, .12, .06);
  }
}
