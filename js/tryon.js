// Oblek na tělo: celá zbroj sedí na postavě z kamery a střílí se skutečnýma rukama.
import { start as wardrobe } from './wardrobe.js';
import * as T from '../lib/three.js';
import { G, shock, flash, toScreen } from './gfx.js';
import { W } from './world.js';
import { Armor } from './suit.js';
import { dress } from './outfit.js';
import { C, list, match, wear, parse } from './closet.js';
import { A, sfx } from './audio.js';
import { HU } from './holo.js';
import { H, rgba, savePanel } from './hud.js';
import { mem } from './brain.js';
import { camera, task } from './vision.js';
import { toasterParts, breadGeo } from './subjects.js';
import { burst, sparks, beam } from './fx.js';
import { bus } from './bus.js';
import * as De from './debris.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), $ = s => document.querySelector(s), cl = (v, a, b) => Math.max(a, Math.min(b, v)), rr = (a, b) => a + (b - a) * Math.random(), pick = a => a[Math.random() * a.length | 0], TAU = Math.PI * 2, ez = v => v * v * (3 - 2 * v);
const TF = Math.tan(25 * Math.PI / 180), CY = 1.5, SD = ['L', 'R']; // oko kamery visí 1,5 m nad zemí; L = levá strana obrazu
let F = null, TP, BG; export const dbg = () => F;
// klidové směry kostí zbroje (strana R), viz klouby v suit.js
const REST = { sh: V(.024, -.28, -.005), el: V(.016, -.268, .01), hip: V(.014, -.42, .005), knee: V(.006, -.41, -.025) }, PRE = {}; for (const k in REST) PRE[k] = new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(REST[k].clone().normalize(), V(0, -1, 0)));

/** obraz z kamery přes celé pozadí */
export function backdrop(v, root) {
  const tex = new T.VideoTexture(v); tex.colorSpace = T.SRGBColorSpace;
  const bg = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: tex }, s: { value: new T.Vector2(1, 1) }, uTime: HU.uTime, uC1: HU.uC1, uF: { value: new T.Vector3(.5, .5, 0) }, uA: { value: 1 }, uB: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: `varying vec2 v;uniform sampler2D t;uniform vec2 s;uniform float uTime,uA,uB;uniform vec3 uC1,uF;void main(){vec2 u=(v-.5)*s+.5;u.x=1.-u.x;vec3 c=texture2D(t,u).rgb;float l=dot(c,vec3(.3,.6,.1));vec2 q=(v-uF.xy)*vec2(uA,1.);float d=length(q*vec2(1.,.62)),k=mix(1.,smoothstep(.85,.1,d),.5*uF.z);vec3 g=mix(vec3(l),c,.72)*mix(vec3(1.),uC1*1.5,.22)*(.34+.4*k);
if(uB>.001){float y=.40-v.y;vec3 n=uC1*(.012+.10*exp(-abs(y)*9.))+uC1*.05*smoothstep(.75,.0,length(q));if(y>0.){float z=.16/(y+.004);vec2 p=vec2((v.x-.5)*uA*z*2.2,z+uTime*.12);vec2 f=abs(fract(p*1.5)-.5);float w=.012*z*1.6+.006;float ln=max(smoothstep(w,.0,f.x),smoothstep(w,.0,f.y));n+=uC1*ln*.34*exp(-z*.34);}g=mix(g,n,uB);}
gl_FragColor=vec4(g,1.);}` })); bg.frustumCulled = false; bg.renderOrder = -30; root.add(bg);
  return { tex, bg };
}
/** klouby zbroje bez hierarchie: každý dostává matici rovnou z těla */
export function detach(a) {
  for (const n in a.j) { if (n.endsWith('_m') || /^(kn[RL]|visor)$/.test(n)) continue; const g = a.j[n]; a.root.add(g); g.matrixAutoUpdate = false; } a.target = { knR: [0, 0, .2], knL: [0, 0, .2] }; a.speed = 14;
  const occ = new T.Group(), om = new T.MeshBasicMaterial({ colorWrite: false }), og = new T.SphereGeometry(1, 32, 24); for (const [s, p] of [[[.0686, .0983, .0729], [0, .128, .011]], [[.051, .051, .055], [0, .075, .026]]]) { const m = new T.Mesh(og, om); m.scale.set(...s); m.position.set(...p); m.renderOrder = -10; m.frustumCulled = false; occ.add(m); } a.j.head.add(occ);
  return occ;
}
export function lights(root) {
  const k1 = new T.DirectionalLight(0xffffff, 2.3), k2 = new T.DirectionalLight(0x7fd8ff, 1.7), k3 = new T.DirectionalLight(0xffa25a, 1.4), pt = new T.PointLight(0xffd9a0, 0, 5, 1.6); k1.position.set(1, 4, 3); k2.position.set(-4, 2, -4); k3.position.set(4, .4, -2); for (const k of [k1, k2, k3]) { root.add(k, k.target); k.target.position.set(0, CY, -2.5); } root.add(pt);
  return pt;
}
export const orb = root => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: { uK: { value: 0 }, uTime: HU.uTime }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec2 v;uniform float uK,uTime;void main(){float d=length(v),a=atan(v.y,v.x);float c=exp(-d*d*22.)*2.6+.5*exp(-pow((d-.52)*13.,2.))*(.6+.4*sin(a*6.+uTime*9.))+.22*exp(-d*4.);c*=smoothstep(1.,.7,d)*uK;gl_FragColor=vec4(vec3(1.,.82,.52)*c*2.4,1.);}' })); m.frustumCulled = false; m.renderOrder = 30; m.visible = false; root.add(m); return m; };
/** zapůjčí výpočty postavy jinému tělu (souboj dvou hráčů) */
export function onBody(b, fn) { const k = F; F = b; try { return fn(); } finally { F = k; } }
export async function start(o) {
  const v = await camera(1280, 720); if (!v) return null; const mk = (k, f, p) => task(k, f, p).catch(e => (console.error(e), null)), pl = await mk('PoseLandmarker', 'pose_landmarker_lite.task', { numPoses: 1, minPoseDetectionConfidence: .5, minPosePresenceConfidence: .5, minTrackingConfidence: .5 }); if (!pl) { v.end(); return null; }
  const hl = await mk('HandLandmarker', 'hand_landmarker.task', { runningMode: 'IMAGE', numHands: 1, minHandDetectionConfidence: .35, minHandPresenceConfidence: .4 });
  TP ||= toasterParts(); BG ||= breadGeo(); G.fx.fadeTo = 0; await new Promise(r => setTimeout(r, 450)); const root = new T.Group(); G.scene.add(root); const { tex, bg } = backdrop(v, root);
  const a = new Armor(); a.u.uRev.value = 1; a.u.uGlow.value = 1.7; root.add(a.root); a.root.visible = false; // klouby bez hierarchie: každý dostává matici rovnou z těla
  const occ = detach(a), pt = lights(root);
  const st = (c, m, r) => new T.MeshStandardMaterial({ color: c, metalness: m, roughness: r, envMapIntensity: 1.5 }), add = (c, k) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  const hc = document.createElement('canvas'); hc.width = hc.height = 256; F = { hc, hx: hc.getContext('2d'), o, v, pl, hl, root, tex, bg, a, occ, occOn: true, pt, t: 0, last: -1, n: 0, ms: [12, 9], P: Array.from({ length: 33 }, () => V()), Q: Array.from({ length: 33 }, () => V()), vis: new Float32Array(33), vT: new Float32Array(33), s: 0, w: .9, first: 0, seen: -9, seg: {}, hand: [], hs: SD.map((s, i) => ({ s, i, c: 0, cool: 0, orb: orb(root), pos: V(), dir: V(), f: V(), up: V(), t: V(), hot: 0, dw: 0 })), foes: [], toast: [], rk: [], pops: [], bits: [], next: 6, score: 0, run: 0, best: mem.get('zkusebna', 0), aim: true, kick: 0, both: 0, sup: 0, supC: 0, rkC: 0, shots: 0, room: false, dark: st(0x14181d, .5, .5), bread: st(0xc98540, 0, .85), ora: add(0xff7a2a, 3), rot: add(0x9fdcff, .22), cur: null, env: G.scene.environmentIntensity, low: 0 };
  F.sprites = root; W.mode = 'zrcadlo'; W.stage.root.visible = false; F.hid = Object.values(W.subs).map(s => [s, s.group.visible]); F.hid.forEach(([s]) => s.group.visible = false); W.morph.o.visible = false; G.freeCam = G.outside = true; G.cam.position.set(0, CY, 0); G.cam.rotation.set(0, 0, 0); G.cam.up.set(0, 1, 0); G.scene.environmentIntensity = .85; document.body.classList.add('mirror', 'tryon'); put(C.cur); ui();
  H.draw.push(draw); const cb = bus.on('part', t => { if (F) { F.sub = t; F.subT = 5; } }); F.off = () => bus.off('part', cb); $('#gl').addEventListener('pointerdown', tap); G.fx.fadeTo = 1; if (o.duel) duel(); else if (o.ward) ward(true); return { frame, after, stop, cmd };
}
function put(c) { const f = F; f.cur = c; dress(f.a, c); f.a.meshes.forEach(m => m.frustumCulled = false); $('#mode')?.querySelectorAll('.paint').forEach(b => b.setAttribute('aria-pressed', b.title === c.n)); }
function ui() {
  const m = $('#mode'); m.hidden = false; m.innerHTML = `<button class="bk big" type="button">Zpět do dílny</button><div class="tr"><button class="nx big" type="button">Další oblek</button><button class="wb big" type="button">Zbrojnice</button><button class="ph2 big" type="button">Vyfotit</button><button class="du big" type="button">Souboj</button><button class="vz big" type="button">Dva hráči</button></div><ul class="lg"><li><b>Zvednutá ruka</b>pálí</li><li><b>Zvednutá pěst</b>rakety</li><li><b>Dlaně u hrudi</b>velký paprsek</li><li><b>Obě ruce rovně nahoru</b>další oblek</li><li><b>Ruce v bok</b>fotka</li><li><b>Rozpažit</b>zbrojnice na sobě</li><li><b>Ruce zkřížené do X</b>zpět do dílny</li></ul><div class="mb"><div class="pal"></div><div class="seg"><button type="button" class="ci" aria-pressed="true">Toustovače</button><button type="button" class="ro" aria-pressed="false">Skrýt pokoj</button><button type="button" class="mi">Mluvit</button></div></div>`;
  const on = (s, f) => m.querySelector(s).onclick = () => { sfx('click'); F && f(); }; on('.bk', () => stop()); on('.nx', () => next(1)); on('.ph2', photo); on('.du', () => duel()); on('.vz', two); on('.wb', () => ward(true)); on('.ci', () => aim(!F.aim)); on('.ro', () => room(!F.room)); on('.mi', () => $('#orb').click()); 
  for (const { c } of list()) { const b = document.createElement('button'); b.type = 'button'; b.className = 'paint'; b.title = c.n; b.setAttribute('aria-label', 'Oblek ' + c.n); b.setAttribute('aria-pressed', c.n === F.cur.n); b.style.cssText = `--a:${c.a};--b:${c.b}`; b.innerHTML = '<i></i>'; b.onclick = () => change(c); m.querySelector('.pal').append(b); }
}
const aim = q => { F.aim = q; $('#mode .ci').setAttribute('aria-pressed', q); if (!q) { F.foes.forEach(e => F.root.remove(e.m)); F.toast.forEach(e => F.root.remove(e.m)); F.foes = []; F.toast = []; } else F.next = .5; };
const room = q => { F.room = q; $('#mode .ro').setAttribute('aria-pressed', q); };
function change(c) { if (!F) return; put(c); F.label = 3; sfx('servo'); sfx('clank', .8); flash(.16); if (F.first) { F.a.assemble(1.5, m => { if (Math.random() < .4) sfx('clank', .6 + Math.random() * .3); }, 1.1); } }
function next(d) { const l = list(), i = l.findIndex(x => x.c.n === F.cur.n); change(l[(i + d + l.length) % l.length].c); }
/** souboj: soupeř se postaví vedle vás do pokoje */
async function duel() { ward(false);
  const f = F; if (!f || f.duel || f.du) return; f.du = true; const M = await import('./duel.js').catch(e => (console.error(e), null)); if (F !== f || !M) return void (f.du = false); if (!f.first || f.t - f.first < 4.8 || f.a.asm) { setTimeout(() => { f.du = false; if (F === f) duel(); }, 300); return; }
  f.was = f.aim; aim(false); f.next = 1e9; document.body.classList.add('duel'); f.duel = M.start({ F: f, S, U, XS, ZT, E, s2, at, o: f.o, end: endDuel }); f.du = false;
}
function endDuel() { const f = F; if (!f?.duel) return; f.duel.end(); f.duel = null; document.body.classList.remove('duel'); f.ps = null; f.pt0 = f.t + 4; aim(f.was); f.next = 2; f.o.say('soubojKonec'); }
/** zbrojnice na těle: dokud je otevřená, ruce jen vybírají */
function ward(on) {
  const f = F; if (!f || f.duel || (on && f.du) || !!f.ward === !!on) return; if (on) { f.wasA = f.aim; aim(false); f.ward = wardrobe({ F: f, put, close: () => ward(false) }); f.psT = 0; f.o.say('satnik'); sfx('lock'); } else { f.ward.end(); f.ward = null; aim(f.wasA); f.next = 2; f.pt0 = f.t + 4; }
}
/** „dej mi křídla“, „zeleně“, „bez rohů“ rovnou na sobě */
function dressSay(t) { const p = parse(t); if (!p || !/dej|pridej|chci|nasad|\bbez\b|sundej|odeber|barv|povrch|vzor|postav|oblek|zbroj|^\S+$/.test(t)) return false; put(wear({ ...F.cur, ...p })); F.label = 3; sfx('clank', 1.2); sfx('servo'); flash(.12); F.ward?.refresh(); return true; }
const two = () => { const a = F.o.act; stop('quiet'); setTimeout(() => a.versus(), 650); };
function photo() { if (!F || F.cd > 0) return; F.cd = 3; F.cdN = 9; }
export function stop(q) {
  if (!F) return; const f = F; f.duel?.end(); f.duel = null; f.ward?.end(); f.ward = null; document.body.classList.remove('duel'); F = null; f.off(); $('#gl').removeEventListener('pointerdown', tap); H.draw.splice(H.draw.indexOf(draw), 1); if (f.score > f.best) mem.set('zkusebna', f.score); wear(f.cur); G.fx.fadeTo = 0;
  setTimeout(() => { f.v.end(); f.pl.close(); f.hl?.close(); f.tex.dispose(); f.a.undress(); G.scene.remove(f.root); G.freeCam = G.outside = false; G.scene.environmentIntensity = f.env; W.stage.root.visible = true; f.hid.forEach(([s, v]) => s.group.visible = v); W.morph.o.visible = true; W.mode = 'dilna'; document.body.classList.remove('tryon'); G.base = V(0, 2, 8); W.show('zbroj'); W.applyView(); G.fx.fadeTo = 1; f.o.onStop(q); }, 450);
}
function cmd(t) {
  if (/\bdv(a|ou|e)\b|\bdvou hrac|kamarad|proti sobe/.test(t)) return two(), true;
  if (!F.duel) { if (/zbrojnic|satn/.test(t)) return ward(!/zavri|konec|hotovo|vypni|zpet/.test(t)), true; if (F.ward && /hotovo|zavri|zpet|stacilo|konec/.test(t)) return ward(false), true; if (!list().some(s => match(s, t)) && dressSay(t)) return true; }
  if (F.duel) { if (F.duel.cmd(t)) return true; } else if (/souboj|bojuj|duel|zapas|souper|vyzvi|poper/.test(t)) return duel(), true;
  if (/dalsi|jiny oblek|prevlec|zmen oblek/.test(t)) next(1); else if (/predchozi|minuly/.test(t)) next(-1); else if (/raket/.test(t)) rockets(); else if (/paprsek|hrud|reaktor/.test(t)) chest(); else if (/hledi|oblicej|maska/.test(t)) { F.a.visT = F.a.visT ? 0 : 1; sfx('visor'); } else if (/vyfot|foto|selfie|snimek/.test(t)) photo(); else if (/skryj|schovej|pozadi|pokoj/.test(t)) room(!F.room); else if (/toustov|cil[eu]?\b|nepratel/.test(t)) aim(!/bez|vypni|zadn|pryc|schov/.test(t)); else if (/^pal|strel|ohen|bum/.test(t)) F.hs.forEach(h => h.on && shoot(h, true)); else if (/konec|stop|svlek|svlec|sundej|zpet|domu|vypni|staci/.test(t)) stop(); else { const s = list().find(s => match(s, t)) || (/golem/.test(t) && list()[0]); if (s) change(s.c); else { F.sub = 'Tady umím: další oblek, rakety, paprsek, hledí, vyfoť, bez toustovačů a zpět.'; F.subT = 5; } } return true;
}

// ---------- z obrazu do prostoru
const cover = () => { const va = F.v.videoWidth / F.v.videoHeight || 16 / 9, sa = G.W / G.H; return [va, sa, sa > va ? 1 : sa / va, sa > va ? va / sa : 1]; };
const scr = (p, k) => ({ x: ((.5 - p.x) / k[2] + .5) * G.W, y: ((p.y - .5) / k[3] + .5) * G.H });
const FIT = [11, 12, 23, 24, 13, 14, 0, 25, 26];
/** výsledek modelu: L = body v obraze, w = totéž v metrech, hands = [{l, w}] */
export function feed(L, w, hands) {
  const f = F, va = cover()[0]; if (!L) return; let mx = 0, my = 0, wx = 0, wy = 0, n = 0; const px = i => (.5 - L[i].x) * va, py = i => .5 - L[i].y, vis = i => L[i].visibility ?? 1, use = FIT.filter(i => vis(i) > .4); if (use.length < 3) return;
  for (const i of use) { mx += px(i); my += py(i); wx -= w[i].x; wy -= w[i].y; n++; } mx /= n; my /= n; wx /= n; wy /= n; let a = 0, b = 0; for (const i of use) { const X = -w[i].x - wx, Y = -w[i].y - wy; a += (px(i) - mx) * X + (py(i) - my) * Y; b += X * X + Y * Y; } const s = cl(a / (b || 1), .08, 3); f.s = f.first ? f.s + (s - f.s) * .25 : s; const d = 1 / (2 * TF * f.s);
  for (let i = 0; i < 33; i++) { const D = Math.max(.25, d + w[i].z); f.Q[i].set(2 * TF * px(i) * D, CY + 2 * TF * py(i) * D, -D); const q = L[i], arm = i > 12 && i < 17, e = arm ? .14 : .06, ok = vis(i) > (arm ? f.vT[i] ? .22 : .4 : f.vT[i] ? .4 : .6) && q.y > -e && q.y < 1 + e && q.x > -e && q.x < 1 + e; f.vT[i] = ok ? 1 : 0; }
  if (f.t - f.seen > .8) f.P.forEach((p, i) => p.copy(f.Q[i])); f.seen = f.t; const m = i => V(-w[i].x, -w[i].y, -w[i].z), tor = m(11).add(m(12)).sub(m(23)).sub(m(24)).length() / 2 / .58, arm = ['11,13', '12,14', '13,15', '14,16'].map(k => { const [a, b] = k.split(',').map(Number); return m(a).distanceTo(m(b)); }), r = cl((vis(23) > .5 ? tor : .86) * .6 + arm.reduce((x, y) => x + y) / 2 / .548 * .4, .7, 1.1) * 1.05; f.w += (r - f.w) * (f.first ? .06 : 1);
  if (hands) assign(hands, L);
  if (!f.first && f.vT[11] && f.vT[12]) { f.first = f.t || .001; f.a.root.visible = true; f.label = 6; sfx('explode'); f.a.assemble(4.2, m => { sfx('clank', .7 + Math.random() * .4); if (Math.random() < .6) sparks(m.getWorldPosition(V()), 0xffb36a, 8); if (m.userData.k === 'mask') { sfx('lock'); flash(.5, [1, .8, .5]); f.a.u.uGlow.value = 5; f.o.say('oblekSedi'); f.o.win?.('telo'); } }, 2.2); f.next = .4; }
}
/** ruce z celého obrazu patří k nejbližšímu zápěstí */
function assign(hands, L) { const va = cover()[0], used = new Set(); for (const h of F.hs) { const wr = L[h.i ? 16 : 15]; let b = null, bd = .22; for (const q of hands) { const e = Math.hypot((q.l[0].x - wr.x) * va, q.l[0].y - wr.y); if (e < bd && !used.has(q)) { bd = e; b = q; } } if (b) { used.add(b); see(h, b); } } }
function see(h, q) { const f = F, wr = h.i ? 16 : 15; h.lm = q; h.lt = f.t; shape(h, q); if (!f.vT[wr]) { const D = -f.Q[wr].z || 1, va = cover()[0]; f.Q[wr].set(2 * TF * (.5 - q.l[0].x) * va * D, CY + 2 * TF * (.5 - q.l[0].y) * D, -D); } }
/** výřez kolem zápěstí: i vzdálená ruka je v něm velká, takže model vidí prsty */
function look(h) {
  const f = F, L = f.L, vw = f.v.videoWidth, vh = f.v.videoHeight, wr = L[h.i ? 16 : 15], a = L[h.i ? 20 : 19], b = L[h.i ? 18 : 17]; if ((wr.visibility ?? 1) < .3) { const r = f.hl.detect(f.v); if (r.landmarks?.[0]) assign([{ l: r.landmarks[0], w: r.worldLandmarks?.[0] }], L); return; }
  const near = 1 / (2 * TF * f.s) / Math.max(.25, -f.Q[h.i ? 16 : 15].z), S_ = cl(.50 * f.s * near, .14, 1) * vh, x = ((a.x + b.x) / 2 * .8 + wr.x * .2) * vw - S_ / 2, y = ((a.y + b.y) / 2 * .8 + wr.y * .2) * vh - S_ / 2; f.hx.fillStyle = '#000'; f.hx.fillRect(0, 0, 256, 256); f.hx.drawImage(f.v, x, y, S_, S_, 0, 0, 256, 256);
  const r = f.hl.detect(f.hc), l = r.landmarks?.[0]; if (!l) return; const m = l.map(p => ({ x: (x + p.x * S_) / vw, y: (y + p.y * S_) / vh, z: p.z })); if (Math.hypot((m[0].x - wr.x) * vw, (m[0].y - wr.y) * vh) < S_ * .42) see(h, { l: m, w: r.worldLandmarks?.[0] });
}
function shape(h, q) { const s = q.w || q.l, d = (a, b) => Math.hypot(s[a].x - s[b].x, s[a].y - s[b].y, (s[a].z || 0) - (s[b].z || 0)); const e = [8, 12, 16, 20].map(i => d(i, 0) / (d(i - 2, 0) || 1)); h.open = e.filter(x => x > 1.1).length >= 3; h.fist = e.every(x => x < 1.0); h.curl = cl((1.28 - e.reduce((a, b) => a + b) / 4) / .5, 0, 1) * 1.5; h.f.set(-(s[9].x - s[0].x), -(s[9].y - s[0].y), -((s[9].z || 0) - (s[0].z || 0))).normalize(); h.t.set(-(s[5].x - s[17].x), -(s[5].y - s[17].y), -((s[5].z || 0) - (s[17].z || 0))).normalize(); }

// ---------- pláty na kosti
const m4 = new T.Matrix4(), mb = new T.Matrix4(), q0 = new T.Quaternion(), qt = new T.Quaternion(), X = V(), Y = V(), Z = V(), sc = V();
const quat = (y, zh, out) => { Y.copy(y).normalize(); Z.copy(zh).addScaledVector(Y, -zh.dot(Y)); if (Z.lengthSq() < 1e-6) Z.set(0, 0, 1).addScaledVector(Y, -Y.z); Z.normalize(); X.crossVectors(Y, Z); return out.setFromRotationMatrix(mb.makeBasis(X, Y, Z)); };
function set(n, p, q, x, y, z, e = 1, pre) { const g = F.a.j[n]; g.visible = e > .02; m4.compose(p, q, sc.set(x * e, y * e, z * e)); if (pre) m4.multiply(pre); g.matrix.copy(m4); g.matrixWorldNeedsUpdate = true; }
const seg = (n, on, dt) => { const s = F.seg, o = s[n] ?? 0, v = s[n] = cl(o + (on ? dt : -dt) * 3.2, 0, 1); if (on && o === 0 && F.a.asm === null && F.t - F.first > 5) sfx('clank', .7); return ez(v); };
const S = V(), Hp = V(), U = V(), XS = V(), ZT = V(), E = V(), t1 = V(), t2 = V(), t3 = V(), HX = V();
export const vec = { S, U, XS, ZT, E };
export function rig(dt) {
  const f = F, P = f.P, v = f.vT, w = f.w, k = 1 - Math.exp(-dt * 24); for (let i = 0; i < 33; i++) P[i].lerp(f.Q[i], k);
  S.addVectors(P[11], P[12]).multiplyScalar(.5); XS.subVectors(P[12], P[11]); const half = XS.length() / 2; XS.normalize(); E.addVectors(P[7], P[8]).multiplyScalar(.5);
  f.hv = (f.hv ?? 0) + ((v[23] && v[24] ? 1 : 0) - (f.hv ?? 0)) * (1 - Math.exp(-dt * 6)); Hp.addVectors(P[23], P[24]).multiplyScalar(.5); t1.subVectors(E, S).normalize().multiplyScalar(.5).add(t2.set(0, 1, 0)).normalize(); t2.subVectors(S, Hp); const Lh = t2.length(); U.copy(t2).normalize().multiplyScalar(f.hv).addScaledVector(t1, 1 - f.hv); U.addScaledVector(XS, -U.dot(XS)).normalize(); const LT = Lh * f.hv + .58 * w * (1 - f.hv), sy = LT / .58; Hp.copy(S).addScaledVector(U, -LT).lerp(t3.addVectors(P[23], P[24]).multiplyScalar(.5), f.hv); ZT.crossVectors(XS, U);
  const wx = cl((half * 2 + .11 * w) / .468, w * .8, w * 1.2); q0.setFromRotationMatrix(mb.makeBasis(XS, U, ZT)); const qT = q0.clone(); f.qT = qT;
  set('chest', t1.copy(S).addScaledVector(U, -.40 * sy).addScaledVector(ZT, .012 * w), qT, wx, sy, w);
  HX.subVectors(P[24], P[23]).normalize().multiplyScalar(f.hv).addScaledVector(XS, 1.001 - f.hv).normalize(); t2.copy(U).addScaledVector(HX, -U.dot(HX)).normalize(); const qP = new T.Quaternion().setFromRotationMatrix(mb.makeBasis(HX, t2, t3.crossVectors(HX, t2))); const low = seg('pas', f.hv > .4, dt); f.qP = qP;
  set('abdomen', t1.copy(S).addScaledVector(U, -.48 * sy), qt.slerpQuaternions(qT, qP, .4), wx * .97, sy, w); set('pelvis', t1.copy(Hp).addScaledVector(U, .02 * sy), qP, wx * .98, w * 1.02, w, low);
  // hlava: osa uší a nos
  t1.subVectors(P[8], P[7]).normalize(); t2.subVectors(P[0], E).normalize(); t2.addScaledVector(t1, -t1.dot(t2)).normalize(); t3.crossVectors(t2, t1).normalize(); f.qh ||= new T.Quaternion(); q0.setFromRotationMatrix(mb.makeBasis(t1, t3, t2)); q0.multiply(PIT); f.qh.slerp(q0, k); const hs = w * (f.room ? 1.02 : 1.24); f.hw = hs; set('head', t1.copy(E).sub(t2.set(0, .128, .004).multiplyScalar(hs).applyQuaternion(f.qh)), f.qh, hs, hs, hs, 1); f.occ.visible = !f.room;
  for (const h of f.hs) {
    if (h.lm && f.t - h.lt > .45) h.lm = null; const R = h.i, s = h.s, m = R ? 1 : -1, sh = R ? 12 : 11, el = R ? 14 : 13, wr = R ? 16 : 15; t1.copy(P[sh]).addScaledVector(XS, m * .05 * w).addScaledVector(U, .004); const A0 = h.A0 ||= V(), B0 = h.B0 ||= V(), C0 = h.C0 ||= V(); A0.copy(t1); B0.copy(P[el]); C0.copy(P[wr]);
    const ea = seg('sh' + s, v[el], dt), ef = seg('el' + s, (v[el] || h.lm) && (v[wr] || h.lm), dt); t2.subVectors(B0, A0); const la = cl(t2.length(), .1, .5), da = t2.clone().normalize(); t3.subVectors(C0, B0); const lf = cl(t3.length(), .08, .5), df = t3.clone().normalize();
    // ruka
    const sm = 1 - Math.exp(-dt * 18); if (!h.lm) { t1.addVectors(P[R ? 20 : 19], P[R ? 18 : 17]).multiplyScalar(.5).sub(C0).normalize(); h.f.lerp(t1, sm); h.t.lerp(t2.subVectors(P[R ? 20 : 19], P[R ? 18 : 17]).normalize(), sm); h.open = h.fist = undefined; h.curl = .15; } h.ff ||= h.f.clone(); h.tt ||= h.t.clone(); h.ff.lerp(h.f, sm); h.tt.lerp(h.t, sm);
    const bend = Math.sqrt(Math.max(0, 1 - da.dot(df) ** 2)), hz = t1.copy(df).addScaledVector(da, -da.dot(df)).multiplyScalar(1.6).addScaledVector(ZT, .5 * (1 - cl(bend * 1.4, 0, 1)) + .05).clone(); const qa = quat(t2.copy(da).negate(), hz, new T.Quaternion()); h.qa ||= qa.clone(); h.qa.slerp(qa, sm);
    set('sh' + s, A0, h.qa, m * w * .98, la / .281, w * .98, ea, PRE.sh); set('pad' + s, A0, qt.slerpQuaternions(qT, h.qa, .42), m * w * 1.02, w * 1.02, w * 1.02, 1);
    const qf = quat(t2.copy(df).negate(), t1.copy(h.tt).multiplyScalar(.8).addScaledVector(hz, .25), new T.Quaternion()); h.qf ||= qf.clone(); h.qf.slerp(qf, sm); set('el' + s, B0, h.qf, m * w, lf / .268, w, ef, PRE.el);
    const qh = quat(t2.copy(h.ff).negate(), h.tt, new T.Quaternion()); h.qh ||= qh.clone(); h.qh.slerp(qh, sm); set('wr' + s, C0, h.qh, m * w * 1.05, w * 1.05, w * 1.05, ef); f.a.target['kn' + s] = [0, 0, h.curl || 0];
    h.on = !!(v[wr] || h.lm); h.pos.copy(C0).addScaledVector(h.ff, .085 * w); h.dir.copy(df); h.ext = C0.distanceTo(A0) / (la + lf); h.up = C0.clone().sub(Hp).dot(U) / LT; if (!h.on && v[el] && h.up > .7) h.on = true;
    // nohy
    const hi = R ? 24 : 23, kn = R ? 26 : 25, an = R ? 28 : 27, he = R ? 30 : 29, ft = R ? 32 : 31, et = seg('hip' + s, f.hv > .5 && v[kn], dt), es = seg('knee' + s, f.hv > .5 && v[kn] && v[an], dt); if (et > 0) {
      t1.copy(P[hi]); const dt_ = V().subVectors(P[kn], t1), lt = dt_.length(), ds = V().subVectors(P[an], P[kn]), ls = ds.length(); dt_.normalize(); ds.normalize(); const foot = V().subVectors(P[ft], P[he]).normalize(), zh = V().copy(dt_).addScaledVector(ds, -dt_.dot(ds)).multiplyScalar(1).addScaledVector(ZT, .5).addScaledVector(foot, .3); set('hip' + s, t1, quat(t2.copy(dt_).negate(), zh, q0), m * w, lt / .42, w, et, PRE.hip);
      const zs = V().copy(foot).addScaledVector(zh, .4); set('knee' + s, P[kn], quat(t2.copy(ds).negate(), zs, q0), m * w, ls / .411, w, es, PRE.knee); quat(t2.copy(ds).negate().multiplyScalar(.6).add(t3.set(0, .4, 0)), foot, q0); set('ank' + s, P[an], q0, m * w, w, w, es); } else for (const n of ['hip', 'knee', 'ank']) f.a.j[n + s].visible = false;
  }
}
const PIT = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -.20);

// ---------- zbraně
export const s2 = p => { const s = toScreen(p); return [s[0], s[1], s[2]]; };
function target(h) { const p = s2(h.pos), e = s2(h.B0), ax = p[0] - e[0], ay = p[1] - e[1], al = Math.hypot(ax, ay), flat = al / G.H > .07; let b = null, bd = F.duel ? 9 : 1.15; for (const [a, k] of F.duel ? [[F.duel.tg, 1]] : [[F.foes, 1], [F.toast, .8]]) for (const q of a) { if (q.dead || q.t < .35) continue; const s = s2(q.m.position), dx = s[0] - p[0], dy = s[1] - p[1], d = Math.hypot(dx, dy) / G.H, an = flat ? Math.acos(cl((dx * ax + dy * ay) / (al * d * G.H || 1), -1, 1)) : 0, c = (d * .7 + an * .38) * k * (q.w || 1); if (c < bd) { bd = c; b = q; } } return b; }
function shoot(h, force) {
  if (!force && h.cool > 0) return; F.shots++; const q = target(h); h.cool = q ? .34 : .6; const from = h.pos.clone(), to = q ? q.m.position.clone() : from.clone().addScaledVector(h.dir, 6); beam(from, to, 0xffd08a, .012 * F.w * 1.4, .22); beam(from, to, 0xfff4e0, .005 * F.w, .16); h.hot = 1; h.c = .35; sfx('pew'); burst(from, 0xffd9a0, 14, .9, .3); if (q) hit(q); else F.run = 0;
}
function hit(q, k) {
  if (q.duel) return q.hit(k === 'raketa' ? 4 : k === 'paprsek' ? 4.5 : 1.5, k);
  if (q.dead) return; q.dead = true; const p = q.m.position; F.root.remove(q.m); const s = s2(p); if (q.toast) { F.toast.splice(F.toast.indexOf(q), 1); burst(p, 0xffb060, 50, 1.4, .5); sfx('hit'); score(50, s); return; }
  F.foes.splice(F.foes.indexOf(q), 1); F.run++; const n = (q.gold ? 500 : 100) * (1 + Math.min(4, F.run / 5 | 0)); score(n, s); burst(p, q.gold ? 0xffc02e : 0xff8a3a, 130, 2, .8); burst(p, 0xffffff, 26, 1.2, .35); sfx('boom', .5); if (q.gold) sfx('coin'); shock(s[0] / G.W, 1 - s[1] / G.H, .4, 1.5);
  for (let i = 0; i < 2 && F.bits.length < 16; i++) { const m = new T.Mesh(BG, F.bread); m.scale.setScalar(q.z * .7); m.position.copy(p); F.root.add(m); F.bits.push({ m, v: V(rr(-1, 1), rr(.8, 2), rr(-.4, .8)), w: V(rr(-8, 8), rr(-8, 8), rr(-8, 8)), l: 1.8 }); } if (F.run === 10) say('strelniceKombo');
}
const score = (n, s) => { F.score += n; F.pops.push({ x: s[0], y: s[1], t: '+' + n, l: 1 }); if (F.score > 2999) F.o.win?.('gardista'); };
let sayT = 0; const say = k => { if (performance.now() - sayT < 7000) return; sayT = performance.now(); F.o.say(k); };
function chest() { if (F.sup > 0 || F.supC > 0) return; F.sup = 1.5; F.supC = F.duel ? 9 : 5; F.supN = 0; sfx('charge', 1); sfx('missile'); }
function rockets() { if (F.rkC > 0) return; F.rkC = F.duel ? 9 : 3; sfx('missile'); const q = F.duel ? Array(4).fill(F.duel.tg[0]) : [...F.foes]; for (let i = 0; i < 4; i++) setTimeout(() => { if (!F) return; const s = F.hs[i % 2], p = (s.A0 || S).clone().addScaledVector(U, .1), m = new T.Mesh(F.rg ||= new T.SphereGeometry(.022, 10, 8), F.rm ||= new T.MeshBasicMaterial({ color: new T.Color(0xffc070).multiplyScalar(4) })); m.position.copy(p); F.root.add(m); F.rk.push({ m, v: V((i % 2 ? 1 : -1) * rr(.5, 1.1), rr(1.6, 2.4), rr(-.1, .5)), q: q[i], t: 0 }); sfx('whoosh', 1.6); }, i * 130); }
function tap(e) { if (!F) return; const h = F.hs[e.clientX > G.W / 2 ? 1 : 0]; let b = null, bd = 90; for (const q of [...F.foes, ...F.toast]) { const s = s2(q.m.position), d = Math.hypot(s[0] - e.clientX, s[1] - e.clientY); if (d < bd) { bd = d; b = q; } } const from = h.on ? h.pos.clone() : F.a.world('reactor'); if (!F.first) return; if (b) { beam(from, b.m.position.clone(), 0xffd08a, .016, .22); sfx('pew'); hit(b); } else if (h.on) shoot(h, true); }
function arms(dt) {
  const f = F; f.supC -= dt; f.rkC -= dt; f.a.world('reactor', '', t1); const [L, R] = f.hs, near = L.on && R.on && L.C0.distanceTo(R.C0) < .32 * f.w && L.up > .3 && L.up < 1.1 && R.up > .3 && R.up < 1.1 && L.ext < .93 && R.ext < .93, D = f.duel, base = f.t - f.first > 4.6 && !f.a.asm, live = base && !f.ward && (!D || D.st === 'boj');
  const wide = !D && !f.ward && L.on && R.on && L.ext > .84 && R.ext > .84 && L.up > .7 && L.up < 1.25 && R.up > .7 && R.up < 1.25 && L.C0.distanceTo(R.C0) > 1.25 * f.w;
  const cr = L.on && R.on && L.up > .75 && R.up > .75 && L.up < 1.6 && R.up < 1.6 && t2.subVectors(L.C0, R.C0).dot(XS) > .05 * f.w && t3.subVectors(L.B0, R.B0).dot(XS) < 0;
  // v souboji jsou ruce před obličejem nebo zkřížené štít; jednou zvednutý se drží i při drobném rozjetí rukou
  let guard = false; if (D && L.on && R.on) { const m = (L.up + R.up) / 2, d = L.C0.distanceTo(R.C0) / f.w, x = t2.subVectors(L.C0, R.C0).dot(XS) / f.w; guard = live && m < 1.65 && L.ext < .95 && R.ext < .95 && (D.want ? m > .72 && d < .52 : x > .02 && m > .72 && d < .6 || d < .36 && m > .94); } if (D) D.want = guard && f.sup <= 0;
  f.both = near && live && !cr && !L.fist && !R.fist && L.up + R.up > 1.18 && !guard ? f.both + dt : 0; if (f.both > .55) { f.both = 0; chest(); }
  // postoje celým tělem: dosáhne na ně i ten, kdo stojí daleko od kamery
  const high = h => h.on && h.up > 1.62 && h.ext > .82, hip = h => h.on && h.ext < .9 && h.up > -.12 && h.up < .38 && Math.abs(t2.subVectors(h.B0, S).dot(XS)) > .27 * f.w && Math.abs(t2.subVectors(h.C0, S).dot(XS)) < Math.abs(t3.subVectors(h.B0, S).dot(XS)) - .04; const ps = !base ? null : D ? (D.st === 'konec' && high(L) && high(R) ? 'znovu' : D.st !== 'ko' && D.st !== 'nastup' && !guard && hip(L) && hip(R) ? 'vzdat' : null) : f.ward ? (cr ? 'zpet' : null) : cr ? 'zpet' : wide ? 'satnik' : high(L) && high(R) ? 'dalsi' : hip(L) && hip(R) && !(f.cd > 0) && f.t > (f.pt0 || 0) ? 'foto' : null;
  if (ps !== f.ps) { f.ps = ps; f.psT = 0; if (ps) sfx('hover'); } if (ps) { f.psT += dt / (ps === 'zpet' || ps === 'vzdat' ? 1.5 : 1.15); if (f.psT >= 1) { f.psT = -.9; if (D) { D.pose(ps); return; } if (ps === 'zpet') { if (f.ward) ward(false); else setTimeout(stop, 0); } else if (ps === 'satnik') { ward(true); } else if (ps === 'foto') { f.pt0 = f.t + 9; photo(); } else next(1); } }
  for (const h of f.hs) {
    // zvednutá ruka pálí vždycky, ať už jsou prsty vidět, nebo ne; výjimkou je jen jistě poznaná pěst, ta patří raketám
    h.cool -= dt; h.hot = Math.max(0, h.hot - dt * 4); h.rz = h.on && h.up > (h.rz ? .30 : .44); const ok = live && h.rz && !ps && !near && !guard && f.sup <= 0, fist = !!h.lm && h.fist && h.up > .85; if (ok && fist) { h.rk = (h.rk || 0) + dt; if (h.rk > .55 && h.rk < 9) { h.rk = 9; rockets(); } } else if (!fist) h.rk = 0;
    if (ok && !fist) { h.c = Math.min(1, h.c + dt * 4.5); if (h.c >= 1) shoot(h); } else h.c = Math.max(0, h.c - dt * 2); const g = Math.max(h.c * .42, h.hot * .8); h.orb.visible = g > .02 && h.on; h.orb.material.uniforms.uK.value = g; h.orb.position.copy(h.pos); h.orb.scale.setScalar(.34 * f.w * (.75 + .6 * g));
  }
  const b = L.hot > R.hot ? L : R; f.pt.position.copy(b.pos).addScaledVector(ZT, .2); f.pt.intensity = b.hot * 1.8; if (f.sup > 0) {
    f.sup -= dt; f.pt.position.copy(t1).addScaledVector(ZT, .25); f.pt.intensity = 3; f.a.u.uGlow.value = 4; const k = 1.5 - f.sup; if (k > .25 && k > .25 + f.supN * .26) { f.supN++; const q = (f.duel ? f.duel.tg.slice(0, 1) : f.foes).filter(e => e.t > .3).sort((a, b) => a.m.position.distanceTo(t1) - b.m.position.distanceTo(t1))[0], to = q ? q.m.position.clone() : spot(cl(-S.z, .6, 5) * .9); f.a.world('reactor', '', t1); beam(t1.clone(), to, 0xbfeeff, .034 * f.w, .3); beam(t1.clone(), to, 0xffffff, .012 * f.w, .3); sfx('boom', .4); shock(...(p => [p[0] / G.W, 1 - p[1] / G.H])(s2(t1)), .35, 1.2); if (q) hit(q, 'paprsek'); } }
}
// ---------- toustovače kolem vás
function spawn() {
  const gold = Math.random() < .14, m = new T.Group(), q = new T.Group(), D = cl(-S.z, .6, 5), z = .105 * D, bm = new T.MeshStandardMaterial({ color: gold ? 0xffb52e : pick([0xcfd6dc, 0x4f9fa8, 0xc9432e, 0xd9c27a]), metalness: .9, roughness: .36, envMapIntensity: 1 }), em = F.ora.clone(); m.add(q); q.add(new T.Mesh(TP.body, bm), new T.Mesh(TP.dark, F.dark), new T.Mesh(TP.glow, em)); const rot = [];
  for (const x of [-.72, .72]) { const d = new T.Mesh(F.dg ||= new T.CircleGeometry(.42, 28).rotateX(-Math.PI / 2), F.rot), b = new T.Mesh(F.bg2 ||= new T.BoxGeometry(.8, .012, .05), F.dark), a = new T.Mesh(F.ag ||= new T.CylinderGeometry(.02, .02, .34, 8), F.dark); d.position.set(x, .42, 0); b.position.copy(d.position); a.position.set(x * .92, .25, 0); q.add(d, b, a); rot.push(b); } m.scale.setScalar(z); const s = Math.random() < .5 ? -1 : 1; m.position.copy(at(s * 1.25, rr(-.1, .7), D * .95)); F.root.add(m); F.foes.push({ m, q, rot, em, bm, gold, z, D, t: 0, s, to: spot(D), v: V(), mv: rr(1.4, 2.6), sh: rr(3, 6), ph: rr(0, 9), life: rr(13, 18) }); sfx('servo', .4);
}
export const at = (x, y, d) => { const t = Math.tan(G.cam.fov * Math.PI / 360); return V(x * t * G.W / G.H * d, CY + y * t * d, -d); };
/** místo v záběru stranou od hlavy, tlačítek a spodní lišty */
const spot = D => { for (let i = 0; i < 12; i++) { const x = rr(-.86, .86), y = rr(-.30, .62), p = at(x, y, D * rr(.8, 1)), a = s2(p), b = s2(E); if (Math.hypot(a[0] - b[0], a[1] - b[1]) > G.H * .2 && !(Math.abs(x) > .6 && y > .45) && !F.foes.some(e => e.to?.distanceTo(p) < .32 * D / 2.5)) return p; } return at(pick([-.7, .7]), .2, D * .9); };
function foes(dt) {
  const f = F; if (f.aim && f.first && f.t - f.first > 5 && (f.next -= dt) < 0 && f.foes.length < (G.portrait ? 3 : 4)) { spawn(); f.next = rr(.9, 1.8); }
  for (const e of [...f.foes]) { e.t += dt; const out = e.t > e.life; if (out) e.to.copy(at(e.s * 1.6, .9, e.D)); else if ((e.mv -= dt) < 0) { e.mv = rr(1.6, 3.2); e.to = spot(e.D); } t1.subVectors(e.to, e.m.position).multiplyScalar(2.2); e.v.addScaledVector(t1, dt).multiplyScalar(Math.exp(-dt * 1.9)); e.m.position.addScaledVector(e.v, dt); e.q.position.y = Math.sin(f.t * 3 + e.ph) * .12; e.q.rotation.set(e.v.z * .2, Math.sin(f.t + e.ph) * .3 + e.v.x * .3, -e.v.x * .4); e.rot.forEach(r => r.rotation.y += dt * 38); e.em.color.set(0xff7a2a).multiplyScalar(2.4 + (e.sh < .6 ? 6 : 0));
    if ((e.sh -= dt) < 0 && !out) { e.sh = rr(4, 7); const m = new T.Mesh(BG, f.bread); m.scale.setScalar(e.z * .9); m.position.copy(e.m.position); f.root.add(m); f.toast.push({ m, a: e.m.position.clone(), t: 0, toast: 1, T: 1.5 }); sfx('visor'); } if (out && e.t > e.life + 1.4) { f.foes.splice(f.foes.indexOf(e), 1); f.root.remove(e.m); } }
  for (const e of [...f.toast]) { e.t += dt; const k = e.t / e.T; t1.copy(S).addScaledVector(U, -.16).addScaledVector(ZT, .16 * f.w); e.m.position.lerpVectors(e.a, t1, k); e.m.position.y += Math.sin(k * Math.PI) * .16; e.m.rotation.set(e.t * 7, e.t * 4, 0); if (k >= 1) { f.toast.splice(f.toast.indexOf(e), 1); f.root.remove(e.m); f.kick = .22; f.run = 0; sparks(t1, 0xffc27a, 34); burst(t1, 0xc98540, 40, 1.2, .6); sfx('clank', 1.1); sfx('hit'); f.got = (f.got || 0) + 1; if (f.got === 1) say('toustZasah'); } }
  for (const r of [...f.rk]) { r.t += dt; const q = r.q && !r.q.dead ? r.q : r.q = f.duel ? f.duel.tg[0] : f.foes.find(e => !f.rk.some(o => o !== r && o.q === e)); if (q && r.t > .22) { t1.subVectors(q.m.position, r.m.position); const d = t1.length(); r.v.lerp(t1.normalize().multiplyScalar(4.6), 1 - Math.exp(-dt * 7)); if (d < .16 * q.D / 2) { hit(q, 'raketa'); if (q.duel) { burst(r.m.position, 0xffa04a, 90, 1.8, .7); sfx('boom', .5); } r.t = 9; } } r.m.position.addScaledVector(r.v, dt); burst(r.m.position, 0xffb060, 3, .25, .4); if (r.t > 1.7) { if (r.t < 9) { burst(r.m.position, pick([0xffc46b, 0x7fd8ff, 0xff7a5a]), 90, 1.6, .9); sfx('boom', .4); } f.rk.splice(f.rk.indexOf(r), 1); f.root.remove(r.m); } }
  for (const b of [...f.bits]) { b.l -= dt; b.v.y -= 4 * dt; b.m.position.addScaledVector(b.v, dt); b.m.rotation.x += b.w.x * dt; b.m.rotation.y += b.w.y * dt; if (b.l < 0) { f.bits.splice(f.bits.indexOf(b), 1); f.root.remove(b.m); } }
}
// ---------- tlačítka rukou: podržet nad nimi
function detect() {
  const f = F; if (!f.v || f.v.readyState < 2 || f.v.currentTime === f.last || document.hidden || f.manual) return; f.last = f.v.currentTime; const both = f.ms[0] + f.ms[1] < 22, n = f.n++, body = both || n % 2 === 0 || !f.hl || !f.first;
  try {
    if (body) { const t = performance.now(), r = f.pl.detectForVideo(f.v, t), L = r.landmarks?.[0]; if (L) { f.L = L; feed(L, r.worldLandmarks[0]); } r.close?.(); f.ms[0] += (performance.now() - t - f.ms[0]) * .1; }
    if (f.hl && f.first && f.L && f.t - f.seen < .5 && (both || !body)) { const t = performance.now(), o = f.hs, k = f.k = 1 - (f.k || 0), h = o[k].rz || !o[1 - k].rz ? o[k] : o[1 - k]; look(h); f.ms[1] += (performance.now() - t - f.ms[1]) * .1; }
  } catch (e) { if (!f.err) { f.err = 1; console.error(e); } }
}
/** ohnisko kamery podle obrazu */
export function lens(dt) {
  const f = F; const [va, sa, kx, ky] = cover(), u = f.bg.material.uniforms; u.uA.value = sa; u.s.value.set(kx, ky); u.uB.value += ((f.room ? 1 : 0) - u.uB.value) * (1 - Math.exp(-dt * 6)); G.cam.fov = 2 * Math.atan(TF * ky) * 180 / Math.PI; G.cam.position.set(0, CY, 0); G.cam.rotation.set(0, 0, 0); G.cam.updateMatrixWorld(); G.cam.updateProjectionMatrix();
}
function frame(dt) {
  const f = F; if (!f) return; f.t += dt; f.subT -= dt; f.label -= dt; lens(dt); const u = f.bg.material.uniforms;
  detect(); const a = f.a, on = f.first && f.t - f.seen < 1; a.root.visible = !!on; f.kick = Math.max(0, f.kick - dt * .9); a.ex = f.kick; if (on) { rig(dt); a.u.uGlow.value += (1.7 - a.u.uGlow.value) * dt * 2; a.update(dt); a.root.updateMatrixWorld(true); arms(dt); if (F !== f) return; const s = s2(S); u.uF.value.set(s[0] / G.W, 1 - s[1] / G.H - .08, Math.min(1, u.uF.value.z + dt)); $('#mode .lg')?.classList.toggle('out', f.t - f.first > 24); f.low = f.vT[13] || f.vT[14] ? Math.max(0, f.low - dt) : f.low + dt; } else { $('#mode .lg')?.classList.remove('out'); u.uF.value.z *= .96; f.hs.forEach(h => { h.orb.visible = false; }); f.pt.intensity = 0; } foes(dt); f.duel?.tick(dt, !!on); if (F !== f) return;
  if (f.cd > 0) { f.cd -= dt; const n = Math.ceil(f.cd); if (n < f.cdN && n > 0) { f.cdN = n; sfx('lockon'); } if (f.cd <= 0) { f.snap = true; sfx('lock'); } }
}
function after() {
  const f = F; if (!f?.snap) return; f.snap = false; const c = document.createElement('canvas'), s = G.renderer.domElement; c.width = s.width; c.height = s.height; const x = c.getContext('2d'); x.drawImage(s, 0, 0); const k = c.height / 900; x.fillStyle = '#e2f6ff'; x.textAlign = 'right'; x.shadowColor = '#000'; x.shadowBlur = 10 * k; x.font = `300 ${40 * k}px Saira`; x.fillText(f.cur.n, c.width - 28 * k, c.height - 56 * k); x.font = `400 ${19 * k}px Saira`; x.fillText('Vyzkoušeno v dílně u Baltazara', c.width - 28 * k, c.height - 28 * k); flash(1.2, [1, 1, 1]); savePanel(c, 'oblek-na-tele.jpg', 'Vaše fotka v obleku', $('#mode'));
}
function draw(x, t, dt) {
  const f = F; if (!f) return; const w = G.W, h = G.H, ph = w < 700; x.save(); x.textAlign = 'center'; x.shadowColor = '#02060a'; x.shadowBlur = 12; x.fillStyle = '#e2f6ff'; const on = f.first && f.t - f.seen < 1;
  if (!on && !document.querySelector('#mode .end')) { x.font = `300 ${ph ? 22 : 30}px Saira`; x.fillText(f.first ? 'Kam jste zmizeli?' : 'Postavte se před kameru', w / 2, h * .46); x.font = `400 ${ph ? 16 : 19}px Saira`; x.fillText('Stačí být vidět od pasu nahoru. Čím dál od kamery, tím víc zbroje.', w / 2, h * .46 + 34, w * .9); x.shadowBlur = 0; x.strokeStyle = rgba(1, .75); x.lineWidth = 2; const b = Math.min(w * .5, h * .62), cy = h * .46; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { x.beginPath(); x.moveTo(w / 2 + sx * b * .62, cy + sy * b * .5 - sy * 34); x.lineTo(w / 2 + sx * b * .62, cy + sy * b * .5); x.lineTo(w / 2 + sx * b * .62 - sx * 34, cy + sy * b * .5); x.stroke(); } }
  else {
    if (f.low > 2.5) { x.font = `400 ${ph ? 17 : 21}px Saira`; x.fillText('Poodstupte kousek od kamery, ať vidím i ruce.', w / 2, h * .16, w * .9); }
    if (f.duel) f.duel.draw(x, t, dt); else if (f.aim && f.t - f.first > 5) { x.font = `200 ${ph ? 40 : 58}px Saira`; x.fillText(f.score.toLocaleString('cs'), w / 2, (ph ? 118 : 74)); x.font = `400 ${ph ? 14 : 16}px Saira`; x.fillStyle = f.run > 4 ? '#ffd06a' : '#a9c9d6'; x.fillText(f.run > 4 ? `série ${f.run}, násobič ${1 + Math.min(4, f.run / 5 | 0)}` : f.best ? `rekord ${Math.max(f.best, f.score).toLocaleString('cs')}` : 'zvedněte ruku a miřte na toustovače', w / 2, (ph ? 140 : 98)); }
    x.shadowBlur = 0; for (const q of f.hs) if (q.on && q.c > .1) { const e = target(q); if (e) { const s = s2(e.m.position), r = (e.toast ? 18 : 40) + (1 - q.c) * 26; x.strokeStyle = rgba(2, .9); x.lineWidth = 2.5; for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + t * 1.5; x.beginPath(); x.arc(s[0], s[1], r, a, a + .8); x.stroke(); } } }
    for (const q of f.hs) if (q.rk > .08 && q.rk < 1) { const p = s2(q.pos); x.lineWidth = 4; x.strokeStyle = rgba(2, 1); x.beginPath(); x.arc(p[0], p[1], 34, -TAU / 4, -TAU / 4 + TAU * q.rk / .55); x.stroke(); }
    if (f.ps && f.psT > 0) { const p = s2(E), y = Math.max(178, p[1] - h * .17), r = 26; x.lineWidth = 6; x.strokeStyle = '#02060acc'; x.beginPath(); x.arc(p[0], y, r, 0, TAU); x.stroke(); x.lineWidth = 4; x.strokeStyle = rgba(2, 1); x.beginPath(); x.arc(p[0], y, r, -TAU / 4, -TAU / 4 + TAU * f.psT); x.stroke(); x.shadowBlur = 12; x.font = '400 19px Saira'; x.fillStyle = '#e2f6ff'; x.fillText({ foto: 'Fotka', satnik: 'Zbrojnice', zpet: f.ward ? 'Hotovo' : 'Zpět do dílny', dalsi: 'Další oblek', vzdat: f.duel?.st === 'konec' ? 'Konec' : 'Vzdát to', znovu: 'Další kolo' }[f.ps], p[0], y - r - 12); x.shadowBlur = 0; }
    if (f.label > 0) { x.globalAlpha = Math.min(1, f.label); x.shadowBlur = 14; x.fillStyle = '#e2f6ff'; x.font = `300 ${ph ? 30 : 46}px Saira`; x.fillText(f.cur.n, w / 2, h * (ph ? .26 : .22), w * .9); x.globalAlpha = 1; }
  }
  f.ward?.draw(x, t, dt); x.textAlign = 'center';
  x.shadowBlur = 8; for (let i = f.pops.length; i--;) { const p = f.pops[i]; p.l -= dt * 1.1; if (p.l <= 0) { f.pops.splice(i, 1); continue; } x.globalAlpha = Math.min(1, p.l * 2); x.font = '500 26px Saira'; x.fillStyle = '#ffd06a'; x.fillText(p.t, p.x, p.y - (1 - p.l) * 50); } x.globalAlpha = 1;
  if (f.cd > 0) { x.font = `200 ${h * .3}px Saira`; x.fillStyle = '#e2f6ff'; x.fillText(Math.ceil(f.cd), w / 2, h * .6); }
  if (f.sub && f.subT > 0) { x.font = `300 ${ph ? 19 : 25}px Saira`; x.fillStyle = '#e2f6ff'; x.shadowBlur = 12; x.globalAlpha = Math.min(1, f.subT * 2); x.fillText(f.sub, w / 2, h - (ph ? 210 : 118), w * .92); } x.restore();
}
