// Renderer, kamera, postprocessing (bloom + finální průchod s glitchem, rázovými vlnami a zrnem).
import * as T from '../lib/three.js';

const FINAL = {
  uniforms: {
    tDiffuse: { value: null }, uRes: { value: new T.Vector2(1, 1) }, uTime: { value: 0 }, uExp: { value: 1.05 }, uGlitch: { value: 0 }, uCA: { value: .0007 },
    uFlash: { value: new T.Vector4(1, 1, 1, 0) }, uFade: { value: 1 }, uVig: { value: 1 }, uTint: { value: new T.Vector4(1, 1, 1, 0) },
    uShock: { value: [0, 1, 2].map(() => new T.Vector4(.5, .5, -1, 0)) },
  },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `
varying vec2 vUv;uniform sampler2D tDiffuse;uniform vec2 uRes;uniform float uTime,uExp,uGlitch,uCA,uFade,uVig;uniform vec4 uFlash,uTint,uShock[3];
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
void main(){vec2 uv=vUv;float asp=uRes.x/uRes.y;
 for(int i=0;i<3;i++){vec4 s=uShock[i];if(s.z<0.)continue;vec2 d=(uv-s.xy)*vec2(asp,1.);float r=length(d),w=r-s.z;float k=exp(-w*w*260.)*s.w;uv-=normalize(d+1e-5)*k*.05/vec2(asp,1.);}
 float g=uGlitch;vec2 off=vec2(0.);
 if(g>.001){float t=floor(uTime*18.);float row=floor(uv.y*mix(9.,40.,h(vec2(t,2.))));float n=h(vec2(row,t));if(n>1.-g*.55)off.x=(h(vec2(row,t+3.))-.5)*.16*g;uv.x+=off.x;uv.y+=(h(vec2(t,9.))-.5)*.012*g*step(.8,h(vec2(t,5.)));}
 vec2 c=uv-.5;float r2=dot(c,c);float ca=uCA*(1.+r2*4.)+g*.011;vec2 d=c*ca*2.+vec2(g*.006,0.);
 vec3 col=vec3(texture2D(tDiffuse,uv+d).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv-d).b);
 col*=1.-uVig*smoothstep(.16,.95,r2*1.35)*.9;
 col=mix(col,vec3(dot(col,vec3(.3,.6,.1)))*uTint.rgb*1.4,uTint.a);
 col+=uFlash.rgb*uFlash.a;
 col=aces(col*uExp);
 col=mix(col*12.92,1.055*pow(max(col,1e-5),vec3(1./2.4))-.055,step(.0031308,col));
 float gr=h(vUv*uRes+fract(uTime)*61.7)-.5;col+=gr*(.034+g*.12);
 if(g>.001)col*=1.-.25*g*step(.5,fract(gl_FragCoord.y*.25));
 gl_FragColor=vec4(col*uFade,1.);}`,
};

export const G = {
  time: 0, dt: .016, level: 0, q: 1, qmax: 1, W: 1, H: 1, portrait: false,
  fx: { glitch: 0, flash: 0, flashCol: [.7, .95, 1], shocks: [], bloom: 1, tint: 0, fade: 0, fadeTo: 1 },
  cam: null, scene: null, view: { pos: new T.Vector3(0, 1.4, 5), look: new T.Vector3(0, 1.1, 0), fov: 34, k: 2.6 }, shake: 0, par: new T.Vector2(), parT: new T.Vector2(), sideShift: 0,
};

export function initGfx(canvas) {
  const r = G.renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
  r.setClearColor(0x02060a, 1); r.info.autoReset = false;
  G.scene = new T.Scene(); G.cam = new T.PerspectiveCamera(34, 1, .05, 400); G.look = new T.Vector3(0, 1.1, 0); G.cam.position.set(0, 1.4, 7);
  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 });
  G.composer = new T.EffectComposer(r, rt);
  G.renderPass = new T.RenderPass(G.scene, G.cam); G.composer.addPass(G.renderPass);
  G.bloom = new T.UnrealBloomPass(new T.Vector2(256, 256), .55, .62, .82); G.composer.addPass(G.bloom);
  { const m = G.bloom.materialHighPassFilter; m.fragmentShader = m.fragmentShader.replace(/vec4 texel = texture2D\( ?tDiffuse, ?vUv ?\);/, 'vec4 texel = min(texture2D(tDiffuse, vUv), vec4(5.));'); }
  G.final = new T.ShaderPass(FINAL); G.composer.addPass(G.final); G.fu = G.final.uniforms;
  const coarse = matchMedia('(pointer:coarse)').matches; G.mobile = coarse && Math.min(screen.width, screen.height) < 820;
  G.qmax = G.mobile ? .8 : 1; G.q = G.qmax; const f = +new URLSearchParams(location.search).get('q'); if (f) { G.q = f; G.lockQ = true; }
  addEventListener('resize', resize); resize();
}
export function resize() {
  const W = G.W = Math.max(1, innerWidth), H = G.H = Math.max(1, innerHeight); G.portrait = H > W * 1.05;
  const pr = Math.min(devicePixelRatio || 1, 2) * G.q * (W * H * Math.min(devicePixelRatio, 2) ** 2 > 5e6 ? .8 : 1);
  G.renderer.setPixelRatio(pr); G.renderer.setSize(W, H, false); G.composer.setPixelRatio(pr); G.composer.setSize(W, H);
  G.bloom.setSize(W * pr * .5, H * pr * .5); G.fu.uRes.value.set(W * pr, H * pr); G.cam.aspect = W / H; G.cam.updateProjectionMatrix(); G.onResize?.();
}

/** Přesun kamery na pohled; na výšku se automaticky oddálí. */
export function view(pos, look, fov = 34, k = 2.6, cut = false) {
  G.view.pos.set(...pos); G.view.look.set(...look); G.view.fov = fov; G.view.k = k;
  if (cut) { G.cam.position.copy(G.view.pos); G.look.copy(G.view.look); G.cam.fov = fov; }
}
export const shock = (x = .5, y = .5, s = 1, v = 1.1) => { G.fx.shocks.push({ x, y, s, v, r: 0 }); if (G.fx.shocks.length > 3) G.fx.shocks.shift(); };
export const flash = (a = 1, col = [.7, .95, 1]) => { G.fx.flash = a; G.fx.flashCol = col; };
export const glitch = a => { G.fx.glitch = Math.max(G.fx.glitch, a); };
export const shake = a => { G.shake = Math.max(G.shake, a); };

const tmp = new T.Vector3(), tmp2 = new T.Vector3(); let slow = 0, fast = 0, avg = 16, warm = 0;
export function camUpdate(dt) {
  const v = G.view, e = 1 - Math.exp(-dt * v.k), t = G.time; G.par.lerp(G.parT, 1 - Math.exp(-dt * 3));
  if (!G.freeCam) {
    tmp.copy(v.pos); const fit = G.portrait ? Math.min(2.1, 1 + (G.H / G.W - 1.05) * .78) : 1; tmp.sub(v.look).multiplyScalar(fit).add(v.look);
    G.base ||= G.cam.position.clone(); G.base.lerp(tmp, e); G.look.lerp(v.look, e);
    G.cam.fov += (v.fov - G.cam.fov) * e; const d = G.base.distanceTo(G.look);
    tmp2.set(1, 0, 0).applyQuaternion(G.cam.quaternion);
    G.cam.position.copy(G.base).addScaledVector(tmp2, G.par.x * d * .07 + Math.sin(t * .23) * .012 * d); G.cam.position.y += G.par.y * d * .045 + Math.sin(t * .31) * .008 * d;
    if (G.cam.position.y < .12 && !G.outside) G.cam.position.y = .12;
    G.cam.lookAt(G.look);
  }
  if (G.shake > .0005) { const s = G.shake; G.cam.rotation.x += (Math.random() - .5) * .035 * s; G.cam.rotation.y += (Math.random() - .5) * .035 * s; G.cam.rotation.z += (Math.random() - .5) * .03 * s; G.shake *= Math.exp(-dt * 4.5); }
  const up = (G.outside ? 0 : G.portrait ? .07 : .028) + (G.upS = (G.upS || 0) + ((G.upShift || 0) - (G.upS || 0)) * e); G.sideS = (G.sideS || 0) + ((G.sideShift || 0) - (G.sideS || 0)) * e; if (Math.abs(up) > .0005 || Math.abs(G.sideS) > .0005) G.cam.setViewOffset(G.W, G.H, G.sideS * G.W, up * G.H, G.W, G.H); else if (G.cam.view) G.cam.clearViewOffset();
  G.cam.updateProjectionMatrix(); G.cam.updateMatrixWorld();
}
export function render(dt) {
  const f = G.fx, u = G.fu; u.uTime.value = G.time % 1000; u.uGlitch.value = f.glitch; f.glitch *= Math.exp(-dt * 5); if (f.glitch < .002) f.glitch = 0;
  u.uFlash.value.set(...f.flashCol, f.flash); f.flash *= Math.exp(-dt * 5.5);
  f.shocks.forEach(s => { s.r += dt * s.v; s.s *= Math.exp(-dt * 1.9); }); f.shocks = f.shocks.filter(s => s.s > .02 && s.r < 2.4);
  for (let i = 0; i < 3; i++) { const s = f.shocks[i]; u.uShock.value[i].set(s ? s.x : .5, s ? s.y : .5, s ? s.r : -1, s ? s.s : 0); }
  f.fade += (f.fadeTo - f.fade) * (1 - Math.exp(-dt * 3)); u.uFade.value = f.fade;
  G.bk = (G.bk ?? 1) + ((G.bkT ?? 1) - (G.bk ?? 1)) * Math.min(1, dt * 3); G.bloom.strength = .5 * f.bloom * G.bk * (G.portrait ? .72 : 1); u.uTint.value.w += (f.tint - u.uTint.value.w) * (1 - Math.exp(-dt * 4));
  if (G.skip) return; G.renderer.info.reset(); G.composer.render(dt); if (G.snap) { const f = G.snap; G.snap = null; f(G.renderer.domElement); } if (warm < 90) { warm++; return; }
  // adaptivní rozlišení
  if (G.lockQ || document.hidden) return; avg += (Math.min(dt * 1000, 120) - avg) * .05;
  if (avg > 27) { slow += dt; fast = 0; } else if (avg < 17.6) { fast += dt; slow = 0; } else slow = fast = 0;
  if (slow > 1.2 && G.q > .42) { G.q *= .84; slow = 0; avg = 20; resize(); } else if (fast > 14 && G.q < G.qmax * .97) { G.q = Math.min(G.qmax, G.q * 1.1); fast = 0; resize(); }
}
export const toScreen = v => { tmp.copy(v).project(G.cam); return [(tmp.x * .5 + .5) * G.W, (.5 - tmp.y * .5) * G.H, tmp.z]; };
