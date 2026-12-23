// Další hologramy: černá díra (trasování paprsků v zakřiveném prostoru) a vánoční stromeček.
import * as T from '../lib/three.js';
import { Sub, meshMat, solidMat, lineMat, pointMat, lines, points, edges, rings, sample, sampleLines, rnd, rr, HU, U, GH, REV, VCOM, PX, patchReveal } from './holo.js';
import { toasterParts } from './subjects.js';
const V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI, TAU = PI * 2;
const M = (px, py, pz, rx = 0, ry = 0, rz = 0, s = 1) => new T.Matrix4().compose(V(px, py, pz), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(s, s, s));
const plain = g => { const k = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(k.attributes)) if (!['position', 'normal'].includes(a)) k.deleteAttribute(a); return k; };

// ================= ČERNÁ DÍRA =================
const BH_R = 1.62, BH_S = .235; // poloměr spočítané oblasti a Schwarzschildův poloměr v metrech
export function blackhole(N, mobile) {
  const s = new Sub('dira', .1, 2.9, { title: 'Černá díra', glowK: .35, view: { pos: [0, 1.62, 4.7], look: [0, 1.42, 0], fov: 34 }, cy: 1.42, spin: .05, bk: .5 }), g = s.group, C = V(0, 1.42, 0);
  const u = { ...HU, uRev: s.u.uRev, uC: { value: C }, uM: { value: new T.Matrix3() }, uEx: { value: 0 }, uFl: { value: 0 }, uR: { value: BH_R }, uS: { value: BH_S } };
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, side: T.DoubleSide, uniforms: u, defines: { STEPS: mobile ? 54 : 84 },
    vertexShader: `uniform vec3 uC;uniform float uR,uRev;varying vec3 vW;void main(){vec3 d=normalize(cameraPosition-uC),r=normalize(cross(vec3(0.,1.,0.),d)),up=cross(d,r);vW=uC+(r*position.x+up*position.y)*uR*1.06*(.25+.75*uRev);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
    fragmentShader: `varying vec3 vW;uniform vec3 uC,uC1,uC2;uniform mat3 uM;uniform float uR,uS,uRev,uTime,uEx,uFl,uLevel,uDim;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.3+7.)*.3+vn(p*5.1+3.)*.15;}
float swirl(float r,vec2 q,float ph){float a=ph*(3.1/pow(r,1.5));mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a));vec2 k=m*q;float an=atan(k.y,k.x);float n=fb(vec2(r*5.2,0.)+k/r*2.6);float st=fb(vec2(r*17.,an*.9+4.*step(0.,k.x)*0.));return n*.62+st*.55;}
vec3 disk(vec3 p,vec3 v,float ro,out float al){float r=length(p.xz);float ri=2.05;al=0.;if(r<ri||r>ro)return vec3(0.);float e=smoothstep(ri,ri+.35,r)*(1.-smoothstep(ro*.52,ro,r));
 float T=16.,t1=mod(uTime,T),t2=mod(uTime+T*.5,T);float w=abs(t1/T*2.-1.);float n=mix(swirl(r,p.xz,t1-T*.5),swirl(r,p.xz,t2-T*.5),w);n=smoothstep(.30,1.05,n);
 vec3 tg=normalize(vec3(-p.z,0.,p.x));float beta=.62/sqrt(r-1.);float dop=1./(1.-beta*dot(tg,-v));dop=pow(clamp(dop,.3,2.6),2.6);
 float heat=pow(ri/r,2.1);vec3 c=mix(uC2*uC2*.55,uC2,smoothstep(0.,.45,heat));c=mix(c,vec3(1.,.93,.84),smoothstep(.42,1.05,heat*(.62+.38*n)*min(dop,1.7)));
 float I=e*(.10+1.5*n)*heat*dop*(1.45+uLevel*1.6+uFl*3.);al=clamp(e*(.35+.8*n),0.,.96);return c*I;}
vec3 stars(vec3 d){vec3 c=vec3(0.);for(int k=0;k<2;k++){vec3 a=abs(d);vec2 q=a.x>a.y&&a.x>a.z?d.yz/a.x:a.y>a.z?d.xz/a.y:d.xy/a.z;q=q*(k==0?26.:58.)+(a.x>a.y&&a.x>a.z?vec2(0.):a.y>a.z?vec2(31.):vec2(77.));vec2 i=floor(q),f=fract(q)-.5;float n=h2(i+float(k)*17.);if(n>.83){vec2 o=(vec2(h2(i+3.),h2(i+9.))-.5)*.6;float r=length(f-o);c+=mix(uC1,vec3(1.,.96,.9),h2(i+5.))*exp(-r*r*(k==0?210.:130.))*(k==0?2.4:1.)*(.6+.4*sin(uTime*2.+n*90.));}}
 float nb=fb(d.xy*2.2+d.z*1.7+4.);c+=uC1*.10*smoothstep(.42,.85,nb)+uC2*.035*smoothstep(.5,.9,fb(d.zy*2.6+9.));return c;}
void main(){float rs=uS*(uRev*uRev*(3.-2.*uRev))+1e-3;vec3 o=transpose(uM)*(cameraPosition-uC)/rs,v=transpose(uM)*normalize(vW-cameraPosition);float Rd=uR/uS*1.02;
 float b=dot(o,v),cc=dot(o,o)-Rd*Rd,D=b*b-cc;if(D<0.||uRev<.01)discard;vec3 p=o+v*(-b-sqrt(D));vec3 L=cross(p,v);float hh=dot(L,L),imp=sqrt(hh);float ro=mix(5.6,6.6,uEx);
 vec3 col=vec3(0.);float tr=1.,mr=99.,cap=0.;
 for(int i=0;i<STEPS;i++){float r2=dot(p,p),r=sqrt(r2);mr=min(mr,r);if(r<1.02){cap=1.;break;}if(r>Rd*1.01&&dot(p,v)>0.)break;
  float dt=clamp(.16*(r-.72),.035,.62);vec3 a=-1.5*hh*p/(r2*r2*r);v+=a*dt;vec3 q=p+v*dt;
  if(p.y*q.y<0.){vec3 h=mix(p,q,p.y/(p.y-q.y));float al;vec3 dc=disk(h,normalize(v),ro,al);col+=dc*tr;tr*=1.-al;}
  float jr=length(q.xz),jy=abs(q.y);float jk=uEx+uFl*1.4;if(jk>.01&&jy>1.&&jr<1.4){float w=.10+jy*.06;float n=.82+.18*sin(jy*3.-uTime*11.);col+=mix(uC1,vec3(1.),exp(-jr*jr/(w*w*.25)))*exp(-jr*jr/(w*w))*n*dt*jk*tr*1.5*smoothstep(Rd,Rd*.35,jy);}
  p=q;if(tr<.02)break;}
 float ring=exp(-pow((mr-1.5)*5.5,2.))*(1.-cap);col+=mix(uC2,vec3(1.),.6)*ring*tr*.55;
 float f=1.-smoothstep(.36,.97,imp/Rd);float bg=cap>.5?1.:f;if(cap<.5)col+=stars(normalize(v))*tr*f;
 float al=max(1.-tr,bg)*(1.-smoothstep(.93,1.,imp/Rd));col*=1.-smoothstep(.93,1.,imp/Rd);col=min(col,vec3(6.));float k=smoothstep(0.,.25,uRev);gl_FragColor=vec4(col*k*mix(.35,1.,uDim),al*k);}` }));
  q.frustumCulled = false; q.renderOrder = 6; g.add(q);
  const deco = new T.Group(); deco.position.copy(C); g.add(deco);
  const tilt = new T.Group(); tilt.rotation.x = .19; deco.add(tilt); const fl = rings(s, [{ r: 1.70, w: .005, b: .8 }, { r: 1.72, w: .03, n: 180, duty: .25, sp: .25, b: .55 }, { r: 1.79, w: .012, n: 5, duty: .35, sp: -.7, c: 1, b: 1 }], .8); fl.rotation.x = -PI / 2; tilt.add(fl);
  const orb = [], od = points(Array.from({ length: 900 }, () => { const a = rnd() * TAU, r = 1.66 + rnd() ** 2 * .6; return [Math.cos(a) * r, (rnd() - .5) * .05, Math.sin(a) * r]; }).flat(), pointMat(s, { c: 1, op: .7, size: .012 })); tilt.add(od);
  // předmět na poslední cestě
  const P = toasterParts(), snack = new T.Group(), inner = new T.Group(); inner.scale.setScalar(.24); snack.add(inner); inner.add(new T.Mesh(P.body, solidMat(s, { op: .9 })), edges(P.body, lineMat(s, { op: 1.2 }), 30), new T.Mesh(P.glow, meshMat(s, { c: 2, op: 2, base: 1, pow: 1, scan: 0 }))); snack.visible = false; tilt.add(snack); let fd = null;
  s.feed = cb => { if (fd) return false; fd = { t: 0, a: -.5, cb }; snack.visible = true; return true; };
  const tm = new T.Matrix4(), e = new T.Euler();
  s.update = (t, dt) => {
    e.set(.19, 0, 0); tm.makeRotationFromEuler(e); const m = new T.Matrix4().extractRotation(g.parent ? g.parent.matrixWorld : tm).multiply(tm); u.uM.value.setFromMatrix4(m); u.uC.value.copy(C).applyMatrix4(g.parent?.matrixWorld || m); if (!g.parent) u.uC.value.copy(C); u.uEx.value = s.ex; u.uFl.value *= Math.exp(-dt * .9); od.rotation.y = t * .16; fl.scale.setScalar(1 + s.ex * .08);
    if (fd) { fd.t += dt / 5.2; const k = Math.min(1, fd.t), r = 2.15 * (1 - k) ** .62 + .06; fd.a += dt * (.55 + 1.15 / Math.max(.16, r) ** 1.5); const x = Math.cos(fd.a) * r, z = Math.sin(fd.a) * r; snack.position.set(x, .34 * (1 - k) ** 1.5, z); snack.rotation.y = -fd.a; const st = 1 + 2.6 * Math.max(0, k - .45) ** 1.6 * 4, sh = Math.min(1, fd.t * 6) * (1 - .55 * k) * (k > .97 ? (1 - k) / .03 : 1); snack.scale.set(st * sh, sh / Math.sqrt(st), sh / Math.sqrt(st)); inner.rotation.set(t * 2.2 * (1 - k), t * 1.3 * (1 - k), .4); if (fd.t >= 1) { snack.visible = false; const cb = fd.cb; fd = null; u.uFl.value = 1.6; cb?.(); } }
  };
  const p = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const a = rnd() * TAU; if (i % 5) { const r = .48 + rnd() ** 1.6 * .86, y = Math.sin(.19) * -Math.sin(a) * r; p.set([Math.cos(a) * r, 1.42 + y, Math.sin(a) * r], i * 3); } else { const r = .6 + rr(-.02, .02); p.set([Math.cos(a) * r, 1.42 + Math.sin(a) * r, 0], i * 3); } } s.pts = p;
  const L = (x, y, z) => () => { const w = V(x, y, z).applyMatrix4(tilt.matrixWorld); return w; };
  s.L = [['Horizont událostí', 'odtud se nevracejí ani omluvenky', L(-.16, .06, .16)], ['Akreční disk', 'vesmírná ucpaná výlevka', L(1.05, 0, .35)], ['Fotonová sféra', 'světlo tu krouží dokola', L(.05, .60, 0)], ['Gravitační čočka', 'vidíte i to, co je za ní', L(-.62, .72, 0)], ['Výtrysk', 'zapne se, když díru rozložíte', L(.02, 1.18, 0)]]; s.at = f => f();
  return s;
}

// ================= STROMEČEK =================
const GREEN = 0x35e08a, GOLD = 0xffcf6a, BAUB = [0xff3b45, 0xffc04a, 0x54b8ff, 0xffffff, 0xff7ac0];
const tint = (m, c1, c2) => { if (c1) m.uniforms.uC1 = { value: new T.Color(c1) }; if (c2) m.uniforms.uC2 = { value: new T.Color(c2) }; return m; };
export function tree(N) {
  const s = new Sub('strom', .1, 2.95, { title: 'Stromeček', view: { pos: [.2, 1.45, 5.3], look: [0, 1.42, 0], fov: 34 }, cy: 1.35, spin: .16 }), g = s.group;
  const seg = [], tips = [], H0 = .52, H1 = 2.52, B = 230; let up = 0;
  for (let i = 0; i < B; i++) {
    const h = (i / B) ** 1.12, y = H0 + (H1 - H0) * h, a = i * 2.399963 + rr(-.12, .12), tier = 1 - .16 * ((h * 7) % 1), L = (.86 * (1 - h) ** .82 + .05) * tier * rr(.9, 1.06), dx = Math.cos(a), dz = Math.sin(a), n = Math.max(4, Math.round(L * 17)); let p = [dx * .02, y, dz * .02];
    for (let k = 1; k <= n; k++) { const t = k / n, r = L * t, q = [dx * r, y - L * .42 * t + L * .20 * t * t, dz * r]; seg.push(...p, ...q); const w = .115 * (1 - t * .55) * (.55 + L * .6); for (const e of [-1, 1]) for (const v of [.25, -.35]) { const c = Math.cos(a + e * .95), z = Math.sin(a + e * .95); seg.push(...q, q[0] + c * w, q[1] + v * w, q[2] + z * w); } p = q; }
    tips.push([p[0], p[1], p[2], a, h]);
  }
  const wood = []; for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; wood.push(Math.cos(a) * .055, .22, Math.sin(a) * .055, Math.cos(a) * .012, 2.5, Math.sin(a) * .012); }
  g.add(lines(seg, tint(lineMat(s, { op: .34 }), GREEN)), lines(wood, tint(lineMat(s, { op: .6 }), GOLD)));
  const nd = sampleLines(seg, 7000), needles = points(nd, tint(pointMat(s, { op: .75, size: .013, hot: .08 }), GREEN)); g.add(needles);
  const snowy = []; tips.forEach(t => { for (let k = 0; k < 7; k++) { const r = rnd() * .16; snowy.push(t[0] * (1 - r) + rr(-.02, .02), t[1] + .015 + rnd() * .012, t[2] * (1 - r) + rr(-.02, .02)); } }); g.add(points(snowy, tint(pointMat(s, { op: .9, size: .014, hot: .5 }), 0xdff4ff)));
  // baňky
  const pick = tips.filter((t, i) => t[4] < .93 && i % 3 === 0), nB = pick.length, bg = new T.SphereGeometry(1, 20, 14), bm = new T.ShaderMaterial({ transparent: true, uniforms: U(s, {}), vertexShader: GH + VCOM + 'varying vec3 vN,vV,vC;void main(){vC=instanceColor;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);w.xyz=gli(w.xyz);vWY=w.y;vec4 m=viewMatrix*w;vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);vV=-m.xyz;gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec3 vN,vV,vC;uniform float uLevel;${REV}void main(){float e;if(revealK(e)<.5)discard;vec3 n=normalize(vN),v=normalize(vV);float f=pow(1.-max(dot(n,v),0.),2.4);vec3 r=reflect(-v,n);float hi=pow(max(dot(r,normalize(vec3(.4,.8,.5))),0.),38.)*2.4;float band=smoothstep(.05,.0,abs(r.y-.1))*.35;vec3 c=vC*(.10+.32*max(dot(n,normalize(vec3(.3,.7,.6))),0.)+f*1.15+band)+hi+e*1.2;gl_FragColor=vec4(c*uDim*(1.+uLevel*.6),1.);}` });
  const balls = new T.InstancedMesh(bg, bm, nB), col = new T.Color(); balls.frustumCulled = false; g.add(balls); const bs = pick.map((t, i) => { const r = rr(.030, .052) * (1.15 - t[4] * .5); balls.setColorAt(i, col.set(BAUB[i * 7 % BAUB.length])); return { p: V(t[0] * .96, t[1] - r - .015, t[2] * .96), r, d: V(Math.cos(t[3]), rr(-.15, .5), Math.sin(t[3])).multiplyScalar(rr(.35, .75)), k: rnd() * TAU }; });
  // světýlka ve spirále
  const LN = 260, lp = [], lc = []; for (let i = 0; i < LN; i++) { const h = i / LN, y = H0 + .02 + (H1 - H0 - .12) * h, a = h * TAU * 6.5, r = (.80 * (1 - h) ** .82 + .06) * (.95 + .04 * Math.sin(i)); lp.push(Math.cos(a) * r, y - r * .16, Math.sin(a) * r); col.set(i % 4 ? 0xffdf9e : BAUB[(i >> 2) % 5]); lc.push(col.r, col.g, col.b); }
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); lg.setAttribute('aC', new T.Float32BufferAttribute(lc, 3)); lg.setAttribute('aK', new T.Float32BufferAttribute(Array.from({ length: LN }, (_, i) => i), 1));
  const lights = new T.Points(lg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: U(s, { uPx: PX }), vertexShader: GH + VCOM + 'attribute vec3 aC;attribute float aK;uniform float uPx,uLevel;varying vec3 vC;void main(){vec4 w=modelMatrix*vec4(position,1.);vWY=w.y;float tw=.5+.5*sin(uTime*2.6+aK*1.7);float ch=smoothstep(.9,1.,sin(aK*.16-uTime*2.2));vC=aC*(.55+tw*.9+ch*2.2+uLevel*2.);vec4 m=viewMatrix*w;gl_Position=projectionMatrix*m;gl_PointSize=(.052+.03*ch)*uPx/-m.z;}', fragmentShader: `varying vec3 vC;${REV}void main(){float e;if(revealK(e)<.5)discard;float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*16.)*1.6+exp(-r*r*3.6)*.28;a*=smoothstep(1.,.7,r);gl_FragColor=vec4(vC*a*uDim,1.);}` })); lights.frustumCulled = false; g.add(lights);
  // hvězda
  const st = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + PI / 2, r = i % 2 ? .068 : .165; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } st.closePath(); const sg = new T.ExtrudeGeometry(st, { depth: .03, bevelEnabled: true, bevelSize: .012, bevelThickness: .025, bevelSegments: 1 }); sg.translate(0, 0, -.015);
  const star = new T.Group(); star.position.y = 2.66; star.add(new T.Mesh(sg, tint(meshMat(s, { c: 2, op: 1.6, base: .55, pow: 1.2, scan: 0 }), 0, GOLD)), edges(sg, tint(lineMat(s, { c: 2, op: 1.2 }), 0, 0xfff1c9), 20)); g.add(star);
  const gl = points([0, 0, 0], tint(pointMat(s, { c: 2, op: .45, size: .8 }), 0, GOLD)); star.add(gl);
  // dárky a vláček
  const gifts = [[-.52, .30, .34, .22, 1], [.46, .36, .44, .30, 2], [.14, .24, .66, .18, 0], [-.16, .20, .72, .16, 3], [.72, .20, .10, .17, 4]].map(([x, w, z, h, c], i) => { const o = new T.Group(), C1 = BAUB[c], m = () => tint(solidMat(s, { op: .75 }), C1), l = () => tint(lineMat(s, { op: .9 }), C1); o.position.set(x, .15, z - .05); o.rotation.y = i * .7; const b = new T.BoxGeometry(w, h, w).translate(0, h / 2, 0), t = new T.BoxGeometry(w * 1.1, h * .22, w * 1.1).translate(0, h * .11, 0), rb = plain(T.mergeGeometries([new T.BoxGeometry(w * .16, h * 1.01, w * 1.012).translate(0, h / 2, 0), new T.BoxGeometry(w * 1.012, h * 1.01, w * .16).translate(0, h / 2, 0)])), bow = T.mergeGeometries([-1, 1].map(e => new T.TorusGeometry(w * .14, w * .035, 6, 20).rotateY(PI / 4).translate(e * w * .11, h * .36, e * w * -.11))); const lid = new T.Group(); lid.position.y = h; lid.add(new T.Mesh(t, m()), edges(t, l()), new T.Mesh(bow, tint(meshMat(s, { c: 2, op: 1.2, base: .5, pow: 1, scan: 0 }), 0, GOLD))); o.add(new T.Mesh(b, m()), edges(b, l()), new T.Mesh(rb, tint(meshMat(s, { c: 2, op: .9, base: .4, pow: 1, scan: 0, side: T.FrontSide }), 0, GOLD)), lid); g.add(o); return { o, lid, h }; });
  const bx = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z), cy = (r, l, x, y, z, ax = 'z') => { const q = new T.CylinderGeometry(r, r, l, 16); ax === 'z' ? q.rotateX(PI / 2) : ax === 'x' && q.rotateZ(PI / 2); return q.translate(x, y, z); }, wh = xs => xs.flatMap(x => [cy(.026, .012, x, .026, .052), cy(.026, .012, x, .026, -.052)]);
  const loco = T.mergeGeometries([bx(.20, .02, .09, 0, .045, 0), cy(.036, .13, .03, .092, 0, 'x'), bx(.065, .10, .085, -.065, .10, 0), bx(.08, .012, .10, -.065, .156, 0), cy(.013, .05, .075, .14, 0, 'y'), ...wh([-.06, 0, .06])].map(plain)), wag = T.mergeGeometries([bx(.15, .065, .085, 0, .08, 0), bx(.17, .012, .09, 0, .045, 0), ...wh([-.045, .045])].map(plain));
  const cars = [0, 1, 2, 3].map(i => { const G_ = i ? wag : loco, o = new T.Group(); o.add(new T.Mesh(G_, tint(solidMat(s, { op: .8 }), i ? BAUB[i] : 0xff4a4a)), edges(G_, tint(lineMat(s, { op: .8 }), i ? BAUB[i] : 0xff8a6a), 30)); g.add(o); return o; }), TR = 1.17;
  const rail = rings(s, [{ r: TR - .05, w: .008, b: .9 }, { r: TR + .042, w: .008, b: .9 }, { r: TR - .075, w: .15, n: 84, duty: .18, sp: 0, b: .35 }]); rail.rotation.x = -PI / 2; rail.position.y = .155; g.add(rail);
  const puff = []; for (let i = 0; i < 26; i++) puff.push(0, 0, 0); const sm = points(puff, tint(pointMat(s, { op: .55, size: .06 }), 0xffffff)); g.add(sm); const pk = Array.from({ length: 26 }, (_, i) => ({ t: i / 26, x: 0, y: -5, z: 0 }));
  const o = new T.Object3D(); s.update = (t, dt) => {
    const x = s.ex; bs.forEach((b, i) => { o.position.copy(b.p).addScaledVector(b.d, x); o.position.y += Math.sin(t * 1.4 + b.k) * .004 * (1 + x * 9); o.scale.setScalar(b.r * (1 + x * .25)); o.updateMatrix(); balls.setMatrixAt(i, o.matrix); }); balls.instanceMatrix.needsUpdate = true;
    star.rotation.y = t * .9; star.position.y = 2.66 + x * .22 + Math.sin(t * 2) * .006; lights.scale.set(1 + x * .35, 1, 1 + x * .35); gifts.forEach((q, i) => { q.lid.position.y = q.h + x * (.22 + .05 * Math.sin(t * 2 + i)); q.lid.rotation.set(x * .5 * Math.sin(t + i), x * t * .6 % TAU, x * .3); });
    cars.forEach((c, i) => { const a = -t * .55 + i * .185; c.position.set(Math.cos(a) * TR, .162, Math.sin(a) * TR); c.rotation.y = -a + PI / 2; }); const c = cars[0].position, p = sm.geometry.attributes.position; pk.forEach((k, i) => { k.t += dt * .62; if (k.t > 1) { k.t -= 1; const f = V(.075, .17, 0).applyAxisAngle(V(0, 1, 0), cars[0].rotation.y); k.x = c.x + f.x; k.y = c.y + f.y; k.z = c.z + f.z; } p.setXYZ(i, k.x + Math.sin(i + k.t * 3) * .03 * k.t, k.y + k.t * .26, k.z); }); p.needsUpdate = true;
  };
  s.pts = sampleLines(seg, N); s.at = f => f(); const at = (x, y, z) => () => V(x, y, z).applyMatrix4(g.matrixWorld);
  s.L = [['Hvězda', 'svítí i při výpadku proudu', () => star.getWorldPosition(V(0, 0, 0))], ['Jehličí', 'holografické, nemusí se luxovat', at(-.55, 1.3, .2)], ['Dárky', 'nahlédnout smíte až zítra', at(.46, .4, .44)], ['Expres Hradčany', 'zpoždění jen vánoční', () => cars[0].getWorldPosition(V(0, 0, 0))]];
  return s;
}

/** sníh po celé dílně; k = 0…1 */
export function snowfall(mobile) {
  const n = mobile ? 1500 : 3600, p = new Float32Array(n * 3), k = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const r = Math.sqrt(Math.random()) * 7.5, a = Math.random() * TAU; p.set([Math.cos(a) * r, Math.random() * 5.4, Math.sin(a) * r - .6], i * 3); k.set([Math.random(), Math.random()], i * 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aK', new T.BufferAttribute(k, 2)); const u = { uTime: HU.uTime, uPx: PX, uK: { value: 0 } };
  const o = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: u, vertexShader: 'attribute vec2 aK;uniform float uTime,uPx,uK;varying float vA;void main(){vec3 p=position;float v=.32+.4*aK.x;p.y=5.4-mod(5.4-p.y+uTime*v,5.4);p.x+=sin(uTime*(.5+aK.y)+aK.x*40.)*.22;p.z+=cos(uTime*(.4+aK.x)+aK.y*40.)*.22;vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;float d=-m.z;vA=step(aK.y,uK)*smoothstep(0.,.35,p.y)*smoothstep(.35,1.1,d)*(.5+.5*aK.x);gl_PointSize=clamp((.012+.018*aK.x*aK.x)*uPx/d,1.4,26.);}', fragmentShader: 'varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.1,r);gl_FragColor=vec4(vec3(.80,.92,1.)*a*vA*.62,1.);}' })); o.frustumCulled = false; o.visible = false; return { o, u };
}
/** čepice pro Golema: ohnutý kužel, lem a bambule */
export function santaHat(sub) {
  const h = new T.Group(), R = 26, S = 30, P = [], I = []; const pt = t => V(-.10 * t * t * 1.5, .235 * Math.sin(t * 2.2) * .86, -.085 * t * t), rad = t => .122 * (1 - t) ** .72 + .012;
  for (let i = 0; i <= R; i++) { const t = i / R, c = pt(t), d = pt(Math.min(1, t + .01)).sub(pt(Math.max(0, t - .01))).normalize(), x = V(0, 0, 1).cross(d).normalize().negate(), z = d.clone().cross(x).normalize(), r = rad(t) * (1 + .05 * Math.sin(t * 24)); for (let j = 0; j <= S; j++) { const a = j / S * TAU, q = c.clone().addScaledVector(x, Math.cos(a) * r).addScaledVector(z, Math.sin(a) * r * 1.1); P.push(q.x, q.y, q.z); if (i < R && j < S) { const v = i * (S + 1) + j; I.push(v, v + 1, v + S + 1, v + 1, v + S + 2, v + S + 1); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const red = patchReveal(sub, new T.MeshStandardMaterial({ color: 0xb01218, roughness: .82, metalness: 0, side: T.DoubleSide, envMapIntensity: 1.5 })), wh = patchReveal(sub, new T.MeshStandardMaterial({ color: 0xf2f4f6, roughness: 1, envMapIntensity: 1.25 }));
  const fluff = (geo, k) => { const p = geo.attributes.position, n = geo.attributes.normal; for (let i = 0; i < p.count; i++) { const f = (Math.sin(p.getX(i) * 190 + p.getY(i) * 70) * Math.sin(p.getZ(i) * 210 + p.getY(i) * 160)) * k; p.setXYZ(i, p.getX(i) + n.getX(i) * f, p.getY(i) + n.getY(i) * f, p.getZ(i) + n.getZ(i) * f); } geo.computeVertexNormals(); return geo; };
  const brim = fluff(new T.TorusGeometry(.124, .029, 18, 90).rotateX(PI / 2).scale(1, 1, 1.1), .0035), pom = fluff(new T.SphereGeometry(.04, 40, 28), .003), e = pt(1); pom.translate(e.x, e.y - .012, e.z); h.add(new T.Mesh(g, red), new T.Mesh(brim, wh), new T.Mesh(pom, wh)); return h;
}
