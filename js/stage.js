// Dílna: lesklá podlaha s odrazy, projekční plošina, hangár se zbrojemi, prach a světla.
import * as T from '../lib/three.js';
import { G } from './gfx.js';
import { Sub, rings, HU, SN, rnd, rr, PX } from './holo.js';
import { armorMaterial } from './armor.js';
import { mergedSuit } from './suit.js';
import { dress, paintMat, SUITS } from './outfit.js';
const PI = Math.PI;
export const POD_SCHEMES = ['sumava', 'uhel', 'petrin', 'stribro', 'snezka', 'levandule'];

export function buildStage() {
  const S = { root: new T.Group(), pods: [] }; G.scene.add(S.root); const st = S.sub = new Sub('stage', -1, 9); st.u.uRev.value = 1; const add = (o, p = S.root) => { p.add(o); return o; };
  S.key = add(new T.DirectionalLight(0xe8f4ff, 1.6)); S.key.position.set(-3, 6, 5); S.rim = add(new T.DirectionalLight(0x6fcfff, 1.1)); S.rim.position.set(4, 3, -6); S.glow = add(new T.PointLight(0x55d0ff, 5, 7, 1.7)); S.glow.position.set(0, 1.4, .3);
  // ---- podlaha
  const rt = S.rt = new T.WebGLRenderTarget(16, 16, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, samples: 0 }), vc = S.vc = new T.PerspectiveCamera(), tm = new T.Matrix4();
  const fl = S.floor = new T.Mesh(new T.CircleGeometry(26, 64).rotateX(-PI / 2), new T.ShaderMaterial({ uniforms: { ...HU, tR: { value: rt.texture }, uTM: { value: tm }, uMix: { value: 1 }, uPow: { value: 1 } },
    vertexShader: 'uniform mat4 uTM;varying vec4 vR;varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vR=uTM*w;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform sampler2D tR;uniform float uMix,uTime,uLevel,uPow;uniform vec3 uC1,uC2;varying vec4 vR;varying vec3 vW;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float ln(float x,float w){float d=abs(fract(x-.5)-.5)/fwidth(x);return 1.-smoothstep(w,w+1.,d);}
void main(){vec2 p=vW.xz;float r=length(p),a=atan(p.y,p.x);float nz=n(p*2.3)*.6+n(p*9.)*.3+n(p*40.)*.1;
 vec3 V=normalize(cameraPosition-vW);float fr=.06+.94*pow(1.-max(V.y,0.),4.);
 float tile=max(ln(r/1.3,.6)*step(1.7,r),ln((a/6.28318)*(r<5.2?12.:24.),.6)*step(2.6,r));
 vec2 uv=vR.xy/vR.w;uv+=(vec2(n(p*30.),n(p*30.+9.))-.5)*.006;float lod=1.2+nz*2.4+r*.10;
 vec3 ref=(textureLod(tR,uv,lod).rgb*.4+textureLod(tR,uv+vec2(.0,.006),lod+.8).rgb*.3+textureLod(tR,uv-vec2(.0,.006),lod+.8).rgb*.3);
 vec3 c=vec3(.0055,.0085,.012)*(.6+nz*.8);c+=uC1*.020*exp(-r*.42)*uPow;c*=1.-tile*.6;
 c+=ref*(fr*.95+.10)*(1.-nz*.35)*uMix*(1.-tile*.55);
 float ring=smoothstep(.05,.0,abs(r-2.62))*.18+smoothstep(.012,.0,abs(r-2.62))*.9;c+=uC1*ring*(.35+uLevel*.8)*uPow*step(.12,abs(fract(a/6.28318*6.+.5)-.5)*2.);
 float pu=fract(uTime*.12);c+=uC1*exp(-abs(r-pu*9.)*7.)*(1.-pu)*.05*uPow;
 c*=smoothstep(17.,5.,r);gl_FragColor=vec4(c,1.);}` })); add(fl);
  const p0 = new T.Vector3(), tgt = new T.Vector3(), up = new T.Vector3();
  S.mirror = () => {
    const on = G.q > .5 && fl.visible; fl.material.uniforms.uMix.value = on ? 1 : 0; if (!on) return; const c = G.cam; const w = Math.round(G.W * .5 * Math.max(.7, G.q)), h = Math.round(G.H * .5 * Math.max(.7, G.q)); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    p0.setFromMatrixPosition(c.matrixWorld); vc.position.set(p0.x, -p0.y, p0.z); tgt.set(0, 0, -1).applyQuaternion(c.quaternion).add(p0); tgt.y *= -1; up.set(0, 1, 0).applyQuaternion(c.quaternion); up.y *= -1; up.negate(); up.set(-up.x * -1, up.y, up.z); up.set(0, 1, 0).applyQuaternion(c.quaternion).reflect(new T.Vector3(0, 1, 0)); vc.up.copy(up); vc.lookAt(tgt); vc.projectionMatrix.copy(c.projectionMatrix); vc.near = c.near; vc.far = c.far; vc.updateMatrixWorld();
    tm.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse); fl.visible = false; const r = G.renderer; r.setRenderTarget(rt); r.clear(); r.render(G.scene, vc); r.setRenderTarget(null); fl.visible = true;
  };
  // ---- plošina
  const metal = new T.MeshStandardMaterial({ color: 0x14191f, metalness: .95, roughness: .34 }), metal2 = new T.MeshStandardMaterial({ color: 0x2c343d, metalness: 1, roughness: .28 }), strip = S.strip = new T.MeshBasicMaterial({ color: 0x9fe6ff }); S.stripC = new T.Color(0x9fe6ff);
  const pf = add(new T.Mesh(new T.LatheGeometry([[0, .13], [1.02, .13], [1.03, .115], [1.09, .115], [1.10, .14], [1.42, .14], [1.5, .11], [1.56, .04], [1.56, 0]].map(p => new T.Vector2(...p)), 96), metal));
  add(new T.Mesh(new T.TorusGeometry(1.06, .012, 8, 128).rotateX(PI / 2), strip)).position.y = .122; add(new T.Mesh(new T.TorusGeometry(1.565, .008, 8, 128).rotateX(PI / 2), strip)).position.y = .025;
  const bolts = new T.InstancedMesh(new T.BoxGeometry(.2, .012, .07), metal2, 24), o = new T.Object3D(); for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; o.position.set(Math.cos(a) * 1.27, .144, Math.sin(a) * 1.27); o.rotation.y = -a; o.updateMatrix(); bolts.setMatrixAt(i, o.matrix); } add(bolts);
  const deck = S.deck = rings(st, [{ r: .30, w: .004, b: .6 }, { r: .32, w: .03, n: 60, duty: .3, sp: .5, b: .35 }, { r: .5, w: .004, n: 3, duty: .85, sp: -.6, b: .7 }, { r: .82, w: .05, n: 48, duty: .5, sp: .15, b: .22 }, { r: .9, w: .006, b: .7 }, { r: .93, w: .04, n: 8, duty: .06, sp: -.4, c: 1, b: .9 }, { r: 1.13, w: .02, n: 180, duty: .35, sp: 0, b: .35 }], .9); deck.rotation.x = -PI / 2; deck.position.y = .136; add(deck);
  // ---- světelný kužel
  const cone = S.cone = new T.Mesh(new T.CylinderGeometry(1.45, .62, 2.7, 72, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { ...HU, uP: { value: 1 } }, vertexShader: 'varying vec2 v;varying vec3 vN,vV;void main(){v=uv;vN=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);vV=-m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader: `${SN}varying vec2 v;varying vec3 vN,vV;uniform vec3 uC1;uniform float uTime,uP,uLevel,uDim;void main(){float f=pow(abs(dot(normalize(vN),normalize(vV))),1.4);float s=.5+.5*sn(vec3(v.x*38.,v.y*.6-uTime*.12,uTime*.15));float a=pow(1.-v.y,2.4)*(.20+.8*s*s)*f;gl_FragColor=vec4(uC1*a*.13*uP*(1.+uLevel*1.4)*uDim,1.);}` })); cone.position.y = 1.48; add(cone);
  // ---- prach
  const nd = G.mobile ? 260 : 620, dp = new Float32Array(nd * 3), dk = new Float32Array(nd); for (let i = 0; i < nd; i++) { dp.set([rr(-6, 6), rr(0, 4.2), rr(-6, 4)], i * 3); dk[i] = rnd(); } const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dp, 3)); dg.setAttribute('aK', new T.BufferAttribute(dk, 1));
  S.dust = add(new T.Points(dg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...HU, uPx: PX }, vertexShader: 'attribute float aK;uniform float uTime,uPx;varying float a;void main(){vec3 p=position;p.y=mod(p.y+uTime*(.02+aK*.05),4.2);p.x+=sin(uTime*.2+aK*40.)*.3;p.z+=cos(uTime*.17+aK*60.)*.3;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=(.006+.014*aK*aK)*uPx/-m.z;a=(.25+.75*sin(uTime*.7+aK*90.)*.5+.5*.75)*exp(-length(p.xz)*.28)*smoothstep(0.,.4,p.y)*smoothstep(4.2,3.,p.y);}', fragmentShader: 'varying float a;uniform vec3 uC1;uniform float uDim;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(uC1,vec3(1.),.4)*smoothstep(1.,0.,r)*a*.55*uDim,1.);}' }))); S.dust.frustumCulled = false;
  // ---- stěna a strop
  const wall = S.wall = add(new T.Mesh(new T.CylinderGeometry(12.5, 12.5, 7.5, 96, 1, true), new T.ShaderMaterial({ side: T.BackSide, uniforms: { ...HU, uPow: { value: 1 } }, vertexShader: 'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: `varying vec3 p;uniform vec3 uC1,uC2;uniform float uTime,uPow,uLevel;float h(vec2 q){return fract(sin(dot(q,vec2(12.99,78.23)))*43758.5);}
void main(){float a=atan(p.x,-p.z)/6.28318;float u=a*56.;vec2 c=vec2(u,p.y*.9+step(.5,fract(u*.5))*.5);vec2 f=fract(c),id=floor(c);float w=min(min(f.x,1.-f.x)*1.6,min(f.y,1.-f.y));float gap=smoothstep(.012,.035,w);float bv=smoothstep(.12,.03,w)*gap;
 float y=p.y;vec3 b=vec3(.010,.0145,.019)*(.55+h(id)*.8);b+=vec3(.03,.045,.055)*bv*smoothstep(4.5,1.,y);b*=gap;b+=uC1*.030*exp(-abs(y-.2)*1.3)*uPow;
 float col=smoothstep(.03,.0,abs(fract(a*16.+.5)-.5)/16.*8.);b+=uC1*col*.55*smoothstep(.2,1.2,y)*smoothstep(4.6,3.6,y)*uPow*.7;
 float led=step(.93,h(id+3.))*step(.8,f.y)*step(f.y,.84)*step(.3,f.x)*step(f.x,.7);b+=mix(uC1,uC2,step(.6,h(id+7.)))*led*(.5+.5*sin(uTime*(1.+h(id)*3.)+h(id)*9.))*.9*uPow;
 b*=smoothstep(7.,2.,y);gl_FragColor=vec4(b,1.);}` }))); wall.position.y = 3.6;
  const ceil = S.ceil = new T.Group(); ceil.position.y = 4.7; add(ceil); ceil.add(new T.Mesh(new T.TorusGeometry(2.7, .028, 8, 128).rotateX(PI / 2), strip), new T.Mesh(new T.TorusGeometry(4.6, .02, 8, 128).rotateX(PI / 2), strip));
  // ---- kruhová vrata vzadu uprostřed
  const door = S.door = new T.Group(); door.position.set(0, 1.75, -7.4); add(door); const lat = (p, m) => { const q = new T.Mesh(new T.LatheGeometry(p.map(v => new T.Vector2(...v)), 72).rotateX(PI / 2), m); door.add(q); return q; };
  lat([[1.62, 0], [1.62, .28], [1.7, .34], [1.98, .34], [2.06, .26], [2.06, 0]], metal); lat([[.0, .02], [.42, .02], [.46, .12], [.6, .12], [.64, .02], [1.5, .02], [1.56, .1], [1.62, .1]], metal2); const doorL = new T.Mesh(new T.TorusGeometry(1.6, .012, 8, 128), S.doorM = new T.MeshBasicMaterial({ color: 0x0a2a38 })); doorL.position.z = .2; door.add(doorL);
  const bl = new T.InstancedMesh(new T.BoxGeometry(.82, .10, .10), metal, 12); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; o.position.set(Math.cos(a) * 1.06, Math.sin(a) * 1.06, .05); o.rotation.set(0, 0, a + .35); o.updateMatrix(); bl.setMatrixAt(i, o.matrix); } o.rotation.set(0, 0, 0); door.add(bl);
  // ---- hangár
  const bx = (w, h, d, x, y, z, ry = 0) => { const g = new T.BoxGeometry(w, h, d); g.rotateY(ry); g.translate(x, y, z); return g; };
  const shellG = new T.CylinderGeometry(.78, .78, 2.6, 28, 1, true, PI / 2 + .25, PI - .5); shellG.rotateY(0); shellG.translate(0, 1.42, 0);
  const frame = T.mergeGeometries([bx(.12, 2.78, .2, -.86, 1.39, .12), bx(.12, 2.78, .2, .86, 1.39, .12), bx(1.84, .16, .34, 0, 2.84, .05), bx(1.84, .12, 1.1, 0, .06, 0), bx(.05, 2.5, .05, -.66, 1.4, -.52), bx(.05, 2.5, .05, .66, 1.4, -.52), bx(.4, .05, .5, 0, 2.72, 0)]);
  const lightsG = T.mergeGeometries([bx(.022, 2.5, .02, -.785, 1.42, .2), bx(.022, 2.5, .02, .785, 1.42, .2), bx(1.5, .018, .02, 0, 2.75, .2), bx(.5, .012, .3, 0, 2.69, .02), bx(1.2, .012, .02, 0, .125, .5)]);
  const suitG = S.suitG = mergedSuit('stand'); const shellM = new T.MeshStandardMaterial({ color: 0x1a222b, metalness: .9, roughness: .38, side: T.DoubleSide });
  const n = POD_SCHEMES.length; POD_SCHEMES.forEach((k, i) => {
    const sg = i < 3 ? -1 : 1, k3 = i < 3 ? 2 - i : i - 3, a = sg * (.36 + k3 * .40), R = 6.7, g = new T.Group(); g.position.set(Math.sin(a) * R, 0, -Math.cos(a) * R + 1.0); g.rotation.y = -a; S.root.add(g);
    const lm = new T.MeshBasicMaterial({ color: 0xffffff }), back = new T.Mesh(new T.PlaneGeometry(1.5, 2.6), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...HU, uK: { value: 0 }, uC: { value: new T.Color(0x7fdcff) } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float uK;uniform vec3 uC;void main(){vec2 p=(v-.5)*vec2(2.,2.);float a=exp(-dot(p,p)*1.6)*.32+pow(v.y,6.)*.35*exp(-p.x*p.x*2.);gl_FragColor=vec4(uC*a*uK,1.);}' })); back.position.set(0, 1.42, -.5);
    g.add(new T.Mesh(shellG, shellM), new T.Mesh(frame, metal), new T.Mesh(lightsG, lm), back);
    const m = armorMaterial(k, { lite: true }), su = new T.Mesh(suitG, m); su.position.set(0, .12, -.02); g.add(su);
    const glass = new T.Mesh(new T.CylinderGeometry(.80, .80, 2.55, 28, 1, true, -1.32, 2.64), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...HU, uK: { value: 0 } }, vertexShader: 'varying vec3 vN,vV;varying vec2 v;void main(){v=uv;vN=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);vV=-m.xyz;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 vN,vV;varying vec2 v;uniform float uK;uniform vec3 uC1;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),3.);float st=smoothstep(.02,.0,abs(v.x-.3-v.y*.12))*.10+smoothstep(.05,.0,abs(v.x-.38-v.y*.12))*.05;gl_FragColor=vec4(mix(uC1,vec3(1.),.4)*(f*.30+st)*uK,1.);}' })); glass.position.y = 1.42; g.add(glass);
    const pod = { g, su, m, lm, back, glass, k, on: 0, want: .5, home: su.position.clone(), a, cape: null, cfg: null };
    /** převlékne figurínu v kóji */
    pod.wear = c => { pod.cfg = c; if (pod.cape) { pod.cape.removeFromParent(); pod.cape.geometry.dispose(); pod.cape.material.dispose(); pod.cape = null; } if (su.geometry !== suitG) su.geometry.dispose(); su.geometry = mergedSuit('stand', q => { q.wing = .1; dress(q, c); }); paintMat(m, c); const cp = su.geometry.userData.cape; if (cp) { su.geometry.userData = {}; cp.position.copy(su.position); g.add(pod.cape = cp); } };
    S.pods.push(pod);
  });
  S.dressPods = async nap => { for (const p of S.pods) { p.wear(SUITS[p.k]); await nap(); } };
  S.power = 0; S.powT = 1; S.alarm = 0;
  S.update = (t, dt) => {
    S.power += (S.powT - S.power) * (1 - Math.exp(-dt * 1.8)); const p = S.power, al = S.alarm, w = al ? .55 + .45 * Math.sin(t * 7) : 1; fl.material.uniforms.uPow.value = p; wall.material.uniforms.uPow.value = p * (al ? w : 1); strip.color.copy(S.stripC).lerp(HU.uC1.value, .55).multiplyScalar(1.5 * p * w); cone.material.uniforms.uP.value = (S.coneT ?? 1) * p; S.glowK = (S.glowK ?? 1) + ((S.glowT ?? 1) - (S.glowK ?? 1)) * (1 - Math.exp(-dt * 2)); S.doorM.color.copy(HU.uC1.value).multiplyScalar(.16 * p * w); S.glow.intensity = 6 * S.glowK * p * (1 + HU.uLevel.value * 1.6); S.glow.color.copy(HU.uC1.value); ceil.rotation.y = t * .02; bl.rotation.z = t * .05;
    S.pods.forEach((q, i) => { q.on += (q.want * p - q.on) * (1 - Math.exp(-dt * 3)); q.m.envMapIntensity = .06 + q.on * .95; if (q.cape) { q.cape.visible = q.su.visible && q.m.userData.u.uRev.value > .75; q.cape.rotation.y = q.su.rotation.y; q.cape.material.envMapIntensity = .03 + q.on * .5; } q.m.userData.u.uGlow.value = q.on * 1.0 * (1 + HU.uLevel.value * .5); q.lm.color.copy(S.stripC).lerp(HU.uC1.value, .4).multiplyScalar(.12 + q.on * 1.7); q.back.material.uniforms.uK.value = q.on * 1.1; q.back.material.uniforms.uC.value.copy(HU.uC1.value); q.glass.material.uniforms.uK.value = q.on * (q.open ? 0 : 1); });
  };
  return S;
}
