// Načtení zbroje z binárky a její materiál: lakovaný kov, zlato, tmavá mechanika, světla + hologram.
import * as T from '../lib/three.js';

export async function loadParts(url) {
  const buf = await (await fetch(url)).arrayBuffer();
  const n = new Uint32Array(buf, 0, 1)[0], meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), base = 4 + n, parts = {};
  for (const p of meta.parts) {
    const P = new Uint16Array(buf, base + p.p, p.nv * 4), pos = new Float32Array(p.nv * 3), ac = new Uint8Array(p.nv * 2);
    const N = new Int8Array(buf, base + p.n, p.nv * 4), nor = new Int8Array(p.nv * 4);
    for (let i = 0; i < p.nv; i++) {
      for (let k = 0; k < 3; k++) { pos[i * 3 + k] = (p.lo[k] + P[i * 4 + k] / 65535 * p.sc) * .01; nor[i * 4 + k] = N[i * 4 + k]; }
      ac[i * 2] = N[i * 4 + 3] * 2; ac[i * 2 + 1] = P[i * 4 + 3] >> 8;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.BufferAttribute(nor, 4, true));
    g.setAttribute('aMat', new T.BufferAttribute(new Uint8Array(buf, base + p.m, p.nv * 4), 4, true));
    g.setAttribute('aAC', new T.BufferAttribute(ac, 2, true));
    g.setIndex(new T.BufferAttribute(p.big ? new Uint32Array(buf, base + p.i, p.ni) : new Uint16Array(buf, base + p.i, p.ni), 1));
    g.computeBoundingSphere(); g.userData = { ...p, pivot: p.pivot.map(v => v * .01) }; { const r = new Float32Array(p.nv * 3), v = g.userData.pivot; for (let i = 0; i < p.nv * 3; i++) r[i] = pos[i] + v[i % 3]; g.setAttribute('aRP', new T.BufferAttribute(r, 3)); } // klidová poloha ve světě: vzory na sebe přes díly navazují
    parts[p.name] = g;
  }
  return parts;
}

export const SCHEMES = {
  golem:   { name: 'Golem VII', a: 0x77695a, b: 0xb0582a, d: 0x171b1f, g: 0xffb34d, ra: .42, rb: .26, m: 0 },
  stribro: { name: 'Kutná Hora', a: 0xa9b1ba, b: 0x59626d, d: 0x1c2025, g: 0xa8ecff, ra: .17, rb: .22 },
  uhel:    { name: 'Ostrava', a: 0x24272b, b: 0x6d2a1a, d: 0x101214, g: 0xff4a1e, ra: .36, rb: .3 },
  petrin:  { name: 'Petřín v noci', a: 0x0d1626, b: 0x5d7fa8, d: 0x0b0d11, g: 0x7ac4ff, ra: .28, rb: .22 },
  snezka:  { name: 'Sněžka', a: 0x74808c, b: 0x2c6aa8, d: 0x2a2f36, g: 0xb7f0ff, ra: .34, rb: .24, m: 0 },
  sumava:  { name: 'Šumava', a: 0x0c4a33, b: 0xc9a067, d: 0x1b201e, g: 0xc4ff9e, ra: .26, rb: .27 },
  kaplicka:{ name: 'Zlatá kaplička', a: 0xe2a850, b: 0x3a4048, d: 0x201c18, g: 0xfff0c0, ra: .22, rb: .24 },
  levandule:{ name: 'Levandule', a: 0x4a2a86, b: 0xb9bec9, d: 0x1c1822, g: 0xe0a8ff, ra: .24, rb: .22 },
};

const NOISE = `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

let WT; const white = () => WT ||= (() => { const t = new T.DataTexture(new Uint8Array([255, 255, 255, 0]), 1, 1); t.needsUpdate = true; return t; })();
/** Materiál zbroje. uniformy: uA..uG barvy, uGlow síla světel, uRev odkrytí (0..1), uHolo 0=kov 1=hologram */
export function armorMaterial(scheme = 'golem', opt = {}) {
  const m = new T.MeshPhysicalMaterial({ metalness: 1, roughness: .3, clearcoat: opt.lite ? 0 : 1, clearcoatRoughness: .06, envMapIntensity: opt.env ?? 1 });
  if (opt.lite) { delete m.clearcoat; }
  const u = m.userData.u = {
    uA: { value: new T.Color() }, uB: { value: new T.Color() }, uD: { value: new T.Color() }, uG: { value: new T.Color() },
    uRo: { value: new T.Vector2() }, uMe: { value: 1 }, uGlow: { value: 1 }, uRev: { value: 1 }, uRevC: { value: new T.Color(0x7fe6ff) }, uTime: { value: 0 }, uHit: { value: 0 },
    uPat: { value: 0 }, uPc: { value: new T.Color(1, 1, 1) }, uPT: { value: white() }, uTk: { value: 1 }, uWear: { value: 0 }, uIri: { value: 0 }, uNano: { value: -1 }, uNc: { value: new T.Vector3(0, 1.4, 0) },
  };
  m.setScheme = s => { const c = SCHEMES[s] || s; u.uA.value.set(c.a); u.uB.value.set(c.b); u.uD.value.set(c.d); u.uG.value.set(c.g); u.uRo.value.set(c.ra, c.rb); u.uMe.value = c.m ?? 1; m.userData.scheme = s; };
  m.setScheme(scheme);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aMat;attribute vec2 aAC;attribute vec3 aRP;varying vec4 vM;varying vec2 vAC;varying vec3 vOP,vRP,vON,vWP;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vM=aMat;vAC=aAC;vOP=position;vRP=aRP;vON=normal;vWP=(modelMatrix*vec4(position,1.)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vM;varying vec2 vAC;varying vec3 vOP,vRP,vON,vWP;uniform float uPat,uWear,uIri,uNano,uTk;uniform vec3 uPc,uNc;uniform sampler2D uPT;uniform vec3 uA,uB,uD,uG,uRevC;uniform vec2 uRo;uniform float uMe,uGlow,uRev,uTime,uHit;${NOISE}
float gAO,gLit,gRev,gHot;`)
      .replace('#include <color_fragment>', `
 gRev=0.;gHot=0.;
 if(uNano>=0.){vec3 hc=floor(vOP*70.);float dd=distance(vWP,uNc)+h31(hc)*.16;if(dd>uNano)discard;gRev=smoothstep(.10,0.,uNano-dd)*(.5+.5*h31(hc+3.));}
 if(uRev<.999){ // skládání z šestiúhelníků
  vec3 q=vOP*46.;vec2 hq=vec2(q.x+q.z*.6,q.y);vec2 r=vec2(1.,1.732),hh=r*.5;vec2 a1=mod(hq,r)-hh,b1=mod(hq-hh,r)-hh;vec2 gv=dot(a1,a1)<dot(b1,b1)?a1:b1;vec2 id=hq-gv;
  float th=h31(vec3(floor(id*7.),1.))*.45+n3(vOP*9.)*.55;float e=uRev*1.25-th;if(e<0.)discard;
  gRev=smoothstep(.16,.0,e);}
 vec3 col;float mx=max(max(vM.r,vM.g),max(vM.b,vM.a));gLit=0.;float ro;float me=1.;
 if(vM.a>=mx){col=vec3(.02);gLit=1.;ro=.3;}
 else if(vM.b>=mx){col=uD;ro=.46;me=.85;}
 else if(vM.g>=mx){col=uB;ro=uRo.y;}
 else{col=uA;ro=uRo.x;me=uMe;}
 if(uPat>.5&&vM.r>=mx){vec3 q=vRP;float ax=abs(q.x),k=0.;
  if(uPat<1.5){k=ax<.20&&q.y>.98?1.-smoothstep(.0125,.0145,abs(ax-.032)):1.-smoothstep(.045,.055,abs(fract(q.y*2.7+.12)-.5));col=mix(col,uPc,k);}
  else if(uPat<2.5){k=smoothstep(.15,.4,sin(q.y*62.+n3(q*13.)*7.+ax*30.));col=mix(col,uPc,k);}
  else if(uPat<3.5){float a=n3(q*vec3(15.,19.,15.)+3.),b=n3(q*vec3(17.,22.,17.)+40.);col=mix(col,uPc,step(.54,a));col=mix(col,uPc*.22,step(.62,b));}
  else if(uPat<4.5){vec3 c=floor(q*21.+.5);k=mod(c.x+c.y+c.z,2.);col=mix(col,uPc,k);}
  else if(uPat<5.5){float h=ax>.205&&q.y>.82?(q.y-.84)*1.15:q.y>.98?9.:q.y*.72;if(q.y>1.55)h=(q.z+.02)*-1.6+.30;float f=h+(n3(vec3(q.x*22.,q.y*6.,q.z*22.))-.5)*.42+(n3(q*vec3(55.,18.,55.))-.5)*.10;k=1.-smoothstep(.215,.225,f);vec3 fc=mix(vec3(1.,.82,.25)*uTk,uPc,smoothstep(.02,.17,f));col=mix(col,fc,k);k=smoothstep(.0,.012,abs(f-.232));col=mix(vec3(1.,.9,.55)*uTk,col,k);}
  else if(uPat<6.5){float v=abs(n3(q*17.)-.5)+.35*abs(n3(q*41.)-.5);gHot=1.-smoothstep(.012,.05,v);}
  else if(uPat<7.5){vec2 c=vec2(q.x+q.z,q.y)*150.;float w=step(0.,sin(c.x+c.y)*sin(c.x-c.y));col*=mix(.55,1.25,w);ro+=mix(.12,-.05,w);}
  else{vec3 an=abs(vON);vec2 uv=an.z>an.x&&an.z>an.y?vec2(q.x,q.y):an.x>an.y?vec2(q.z,q.y):vec2(q.x,q.z);vec4 tx=texture2D(uPT,uv*(uPat>10.5?4.2:5.6)+.13);col=mix(col,tx.rgb*uTk,tx.a);}}
 if(uIri>0.&&vM.b<mx&&gLit<.5){float nv=abs(dot(normalize(vNormal),normalize(vViewPosition)));vec3 ir=.5+.5*cos(6.283*(nv*1.25+vRP.y*.55+vec3(0.,.33,.67)));col=mix(col,ir*ir*.62+.03,uIri*.6);}
 if(uWear>0.&&gLit<.5){float so=n3(vRP*8.+7.)*.6+n3(vRP*29.)*.4,sc=n3(vRP*vec3(150.,14.,150.));col=mix(col,vec3(.018,.016,.014),uWear*smoothstep(.42,.72,so)*.85);col=mix(col,vec3(.42,.40,.38),uWear*step(.80-uWear*.06,sc)*.8);ro+=uWear*(so-.2)*.7;}
 gAO=vAC.x*vAC.x;float wear=smoothstep(.62,.95,vAC.y);
 float sm=n3(vOP*31.)*.6+n3(vOP*90.)*.4;ro+=(sm-.45)*.16;
 if(me<.5){col*=.93+.14*n3(vOP*14.);col=mix(col,uB*1.1,wear*.42);}else col=mix(col,col*1.35+.03,wear*.55);ro=mix(ro,ro*.8,wear);
 col*=mix(.32,1.,gAO);
 diffuseColor.rgb=col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(ro,.06,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=me*.96;')
      .replace('#include <emissivemap_fragment>', `
 totalEmissiveRadiance+=uG*gLit*uGlow*2.6;
 totalEmissiveRadiance+=uRevC*gRev*3.;
 totalEmissiveRadiance+=uPc*gHot*(1.5+.6*sin(uTime*2.2+vRP.y*7.))*(.5+.5*uGlow);
 totalEmissiveRadiance+=vec3(1.,.35,.12)*uHit;`)
      .replace('#include <opaque_fragment>', 'outgoingLight=min(outgoingLight,vec3(4.5));\n#include <opaque_fragment>')
      .replace('#include <aomap_fragment>', `
 {float so=mix(.12,1.,gAO);reflectedLight.indirectSpecular*=so;reflectedLight.indirectDiffuse*=gAO;reflectedLight.directSpecular*=mix(.5,1.,gAO);
 #ifdef USE_CLEARCOAT
 clearcoatSpecularIndirect*=so*(1.-gLit)*step(vM.b,mx-.001);clearcoatSpecularDirect*=step(vM.b,mx-.001);
 #endif
 }`);
  };
  m.customProgramCacheKey = () => 'armor4' + (opt.lite ? 'L' : '');
  return m;
}

/** Studiové osvětlení pro kov: tmavá místnost se svítícími pásy. */
export function studioEnv(renderer, warm = .8) {
  const s = new T.Scene(), room = new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 v;void main(){float y=v.y*.5+.5;vec3 c=mix(vec3(.012,.02,.03),vec3(.05,.085,.12),smoothstep(.2,1.,y));c+=vec3(.10,.17,.22)*exp(-abs(v.y)*9.);gl_FragColor=vec4(c,1.);}' }));
  s.add(room);
  const strip = (x, y, z, w, h, c, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  strip(0, 11, 3, 9, 5, 0xffffff, 9);           // horní softbox
  strip(-9, 3, 7, 1.6, 12, 0xdff4ff, 15);       // levý pás
  strip(9.5, 2, 6, 1.1, 12, 0xffe2c4, 13 * warm);
  strip(12, 1, -6, 3, 11, 0x9fdcff, 10);        // modré protisvětlo
  strip(-12, 2, -6, 3, 11, 0xffc59a, 8 * warm);
  strip(3.5, 5, 11, 4.5, 1, 0xffffff, 10); strip(-3.5, 5, 11, 4.5, 1, 0xffffff, 10);
  strip(0, -7, 9, 14, .7, 0x7fdcff, 5);
  strip(0, 6, -12, 10, 1, 0xbfefff, 9);
  const g = new T.PMREMGenerator(renderer), rt = g.fromScene(s, .012); g.dispose(); return rt.texture;
}
