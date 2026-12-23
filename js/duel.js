// Souboj na vlastním těle: soupeř stojí v pokoji vedle vás. Uhýbá se tělem, kryje rukama, praští se doopravdy.
import * as T from '../lib/three.js';
import { G, shake, flash, shock, glitch } from './gfx.js';
import { Armor } from './suit.js';
import { A, sfx } from './audio.js';
import { HU } from './holo.js';
import { rgba, big } from './hud.js';
import { mem } from './brain.js';
import { breadGeo } from './subjects.js';
import { burst, sparks, beam } from './fx.js';
import { SUITS, dress } from './outfit.js';
import { BOSS, P, crown } from './arena.js';
import * as De from './debris.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rr = (a, b) => a + (b - a) * Math.random(), cl = (v, a, b) => Math.max(a, Math.min(b, v)), $ = s => document.querySelector(s), TAU = Math.PI * 2, ez = v => v * v * (3 - 2 * v);
/** at = útoky, th = rozmyšlení, sp = násobič doby letu střely, d = síla */
const LV = [
  { c: () => SUITS.hracka, hp: 80, th: [1.5, 2.3], sp: 1.25, d: .8, at: ['strela', 'strela', 'nalet'] },
  { c: () => SUITS.sumava, hp: 85, th: [1.2, 1.9], sp: 1.1, d: .9, at: ['strela', 'salva', 'nalet', 'paprsek'] },
  { c: () => SUITS.uhel, hp: 110, th: [1, 1.6], sp: 1, d: 1, at: ['strela', 'salva', 'nalet', 'paprsek', 'krajic'] },
  { c: () => BOSS, hp: 145, th: [.8, 1.4], sp: .92, d: 1.1, at: ['salva', 'nalet', 'paprsek', 'krajic', 'strela', 'krajic'] },
];
export const RIP = [['m_ramena', 'pauldron'], ['pauldron', 'm_zada', 'm_ramena'], ['forearm'], ['upperarm', 'thigh']], t1 = V(), t2 = V(), t3 = V();

export function shieldMesh(c = HU.uC1) { const sm = new T.Mesh(new T.SphereGeometry(1, 40, 24, 0, TAU, 0, 1.15).rotateX(Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uK: { value: 0 }, uH: { value: 0 }, uTime: HU.uTime, uC1: c }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform float uK,uH,uTime;uniform vec3 uC1;float hx(vec2 q){q=abs(q);return max(dot(q,vec2(.5,.866)),q.x);}
void main(){vec2 u=p.xy*7.,r=vec2(1.,1.732),h=r*.5;vec2 a=mod(u,r)-h,b=mod(u-h,r)-h,g=dot(a,a)<dot(b,b)?a:b;float e=smoothstep(.40,.49,hx(g)),d=length(p.xy);float rim=smoothstep(.62,.90,d)*smoothstep(.93,.90,d);float w=.5+.5*sin(d*14.-uTime*7.);float k=e*(.20+.35*w)+rim*1.5+.05+uH*(.35+e*1.6);gl_FragColor=vec4(mix(uC1,vec3(1.),uH*.6)*k*uK*1.3,1.);}` })); sm.renderOrder = 20; sm.frustumCulled = false; sm.visible = false; return sm; }
/** b = tělo z tryon.js: { F, S, U, XS, ZT, E, s2, at, o } */
export function start(b) {
  const { S, U, ZT, E, s2, at } = b, f = b.F, root = new T.Group(); f.root.add(root); let BG = null;
  const D = { st: 'nic', lv: Math.min(3, mem.get('duel', 0)), hp: 100, hs: 100, en: 100, sh: false, shT: 9, shK: 0, tg: [], sho: [], pops: [], q: [], t: 0, lost: 0, inv: 0, res: null, side: 1, ts: 1, pun: 0 };
  // štít: kus kupole ze šestiúhelníků před hrudníkem
  const sm = shieldMesh(); root.add(sm);
  const later = (s, c) => D.q.push([D.t + s, c]), sx = p => { const q = s2(p); return q; }, pop = (p, t, c = '#ffb27a') => D.pops.push({ x: p[0] + rr(-16, 16), y: p[1], t, c, l: 1 });
  /** kolik bodů obrazovky má metr v hloubce těla */
  const ppm = () => G.H / (2 * Math.tan(G.cam.fov * Math.PI / 360) * Math.max(.4, -S.z));

  // ---------- soupeř
  function fighter(i) {
    kill(); const L = LV[i], cfg = L.c(), a = dress(new Armor({ lo: true }), cfg); a.u.uRev.value = 0; a.u.uGlow.value = 1.4; if (i > 2) crown(a); a.to(P.guard); a.apply(1); root.add(a.root); a.meshes.forEach(m => m.frustumCulled = false); a.noPalm = false; a.thrust = .8;
    const o = D.o = { a, cfg, L, i, hp: L.hp, hs: L.hp, x: 0, k: 0, pos: V(0, 0, -9), to: V(), v: V(), act: null, t: 0, think: 1.2, guard: 0, took: 0, stun: 0, warn: 0, last: '', q: { m: { position: V() }, t: 9, D: 3, duel: 1, hit: (d, how) => strike(d, how) } }; D.tg = [o.q]; return o;
  }
  const kill = () => { if (D.o) { root.remove(D.o.a.root); D.o.a.undress(); D.o = null; } D.sho.forEach(s => root.remove(s.m)); D.sho = []; D.tg = []; };
  function round(i) {
    D.lv = i; clearTimeout(D.iv); $('#mode .end')?.remove(); De.clear(true); D.lost = 0; D.hp = D.hs = D.en = 100; D.q = []; D.ts = 1; const o = fighter(i); if (D.dead) { D.dead = false; f.a.assemble(1.5, () => { if (Math.random() < .4) sfx('clank', .7); }, 1.1); } D.st = 'nastup'; D.t0 = D.t; D.side = Math.random() < .5 ? -1 : 1; o.pos.copy(at(D.side * .5, .9, -S.z * 1.25 + 4)); sfx('holo'); big(o.cfg.n); b.o.say(i > 2 ? 'soubojBoss' : 'soubojKolo');
  }
  /** místo vedle vás: na té straně, kde je víc volno, hlavou ve výšce vaší hlavy */
  function place(o, dt) {
    /* když zabíráte velkou část obrazu, soupeř couvne a vznáší se nad ramenem */ const me = s2(S)[0] / G.W * 2 - 1, full = cl((ppm() * .5 / G.W - .24) * 3.2, 0, 1), D_ = (-S.z * 1.22 + .45) * (1 + full * 1.1), edge = .60 + full * .08; if (!o.act && (D.swap = (D.swap ?? 4) - dt) < 0) { D.swap = rr(4, 8); D.side = Math.abs(me) > .22 ? -Math.sign(me) : -D.side; sfx('whoosh', .5); }
    const x = cl(D.side * edge + Math.sin(D.t * .9) * .07, -.74, .74), hy = E.y + (E.y - 1.5) * .22 + .05 + Math.sin(D.t * 1.7) * .04, top = at(0, .50 + .02 * full, D_).y; o.to.copy(at(x, 0, D_)); o.to.y = (full > 0 ? top * full + Math.min(hy, top) * (1 - full) : Math.min(hy, top)) - 1.70 + Math.sin(D.t * 1.7) * .03 * full;
  }
  const chestOf = o => t3.copy(o.pos).add(t1.set(0, 1.30, 0)).clone(), headOf = o => t3.copy(o.pos).add(t1.set(0, 1.66, .05)).clone();

  // ---------- útoky
  const HINT = { strela: 'Uhněte!', salva: 'Pořád se hýbejte!', paprsek: 'Skrčte se!', krajic: 'Uhněte, nebo ho sestřelte!', nalet: 'Praštěte ho!' };
  function attack(k) {
    const o = D.o; o.act = k; o.t = 0; o.n = 0; o.last = k; o.warn = 1; o.guard = 0; D.hint = HINT[k]; D.hintT = 1.8;
    if (k === 'nalet') { const me = s2(S), u = ppm(), room = s => { const p = (me[0] + s * .62 * u) / G.W; return p > .06 && p < .94; }, s = room(D.side) ? D.side : room(-D.side) ? -D.side : 0; if (!s) { o.act = null; o.think = .2; return; } D.side = o.ns = s; o.a.to(P.wind, 9); sfx('warn'); }
    else if (k === 'paprsek') { D.ly = s2(E)[1] - .02 * ppm(); o.a.to('hover', 10); sfx('charge', 1); sfx('warn'); }
    else { o.a.to(P.wind, 11); sfx('charge', .35); if (k === 'krajic') sfx('warn'); }
    if (!D.told?.[k]) { (D.told ||= {})[k] = 1; if (k === 'paprsek') b.o.say('soubojSkrcit'); }
  }
  function shot(big_) {
    const o = D.o, boss = o.i > 2, from = o.a.world('hand', 'R'), p = s2(!big_ && Math.random() < .8 ? E : t1.copy(S).addScaledVector(U, -.12)), m = big_ || boss ? new T.Mesh(BG ||= breadGeo(), new T.MeshStandardMaterial({ color: big_ ? 0x7a2a14 : 0xc98540, roughness: .8, emissive: big_ ? 0xff3a10 : 0xff7a20, emissiveIntensity: big_ ? 1.6 : .5 })) : new T.Mesh(D.og ||= new T.IcosahedronGeometry(1, 3), new T.MeshBasicMaterial({ color: new T.Color(o.cfg.g).multiplyScalar(3.4) }));
    const r = big_ ? .20 : .11, s = { m, from, x: p[0], y: p[1], t: 0, T: (big_ ? 2.2 : 1.35) * o.L.sp, r, big: big_, d: (big_ ? 20 : 10) * o.L.d, hp: big_ ? 5 : 1 }; m.scale.setScalar(big_ ? .26 : boss ? .13 : .055); m.position.copy(from); m.frustumCulled = false; root.add(m); D.sho.push(s); sfx(big_ ? 'missile' : boss ? 'visor' : 'pew'); burst(from, 0xffc27a, 20, 1, .3);
    if (big_) { s.q = { m, t: 9, D: 2, duel: 1, w: .45, hit: () => { if (--s.hp <= 0 && !s.done) { s.done = true; D.sho.splice(D.sho.indexOf(s), 1); D.tg.splice(D.tg.indexOf(s.q), 1); s.q.dead = true; root.remove(m); burst(m.position, 0xff7a2a, 160, 1.8, .8); sfx('boom', .6); pop(s2(m.position), 'Sestřeleno!', '#ffe08a'); } else sparks(m.position, 0xffc27a, 12); } }; D.tg.push(s.q); }
    o.a.to(P.jabR, 26);
  }
  function step(o, dt) {
    const k = o.act; o.t += dt; if (!k) { if (o.stun > 0 || D.st !== 'boj') return; if (o.guard > 0) { o.guard -= dt; if (o.guard <= 0) o.a.to(P.guard, 9); return; } if ((o.think -= dt) < 0 && D.sho.length === 0) { const l = o.L.at.filter(x => x !== o.last || o.L.at.length < 2); attack(l[Math.random() * l.length | 0]); } return; }
    const done = (t = 1) => { o.act = null; o.think = rr(...o.L.th) * t; o.a.to(P.guard, 8); };
    if (k === 'strela' && o.t > .55) { shot(); done(); }
    if (k === 'salva' && o.t > .55 + o.n * .55) { shot(); if (++o.n > (o.i > 2 ? 3 : 2)) done(1.2); }
    if (k === 'krajic' && o.t > .9) { shot(true); done(1.3); }
    if (k === 'paprsek') { if (o.t > 1.7 && !o.n) { o.n = 1; const u = ppm(), z = -S.z, y = 1 - D.ly / G.H * 2, l = at(-1.4, y, z), r = at(1.4, y, z), c = new T.Color(o.cfg.g).getHex(); beam(headOf(o), D.side > 0 ? l : r, c, .03, .5); beam(l, r, c, .05, .5); beam(l, r, 0xffffff, .018, .5); sfx('blast', .8); shake(.35); flash(.12, [1, .7, .5]); const e = s2(E); if (e[1] - .13 * u < D.ly + .02 * u) wound(13 * o.L.d, e, true); else { pop(e, 'Podlezeno!', '#9fe6ff'); D.style = (D.style || 0) + 1; D.en = Math.min(100, D.en + 25); } } if (o.t > 2.2) done(); }
    if (k === 'nalet') {
      if (o.t > .7 && !o.n) { o.n = 1; sfx('whoosh'); D.pun = 0; o.a.to(P.wind, 14); }
      if (o.n === 1) { const u = ppm(), c = s2(chestOf(o)), h = s2(headOf(o)); if (o.t > 1.05) for (const q of f.hs) { if (!q.on) continue; const p = s2(q.pos), d = Math.min(Math.hypot(p[0] - c[0], p[1] - c[1]), Math.hypot(p[0] - h[0], p[1] - h[1])) / u; if (d < .24 || d < .40 && q.v > .8) return punch(o, p); } if (o.t > 2.55) { o.n = 2; o.a.to(P.heavy, 34); sfx('whoosh', .8); later(.12, () => D.st === 'boj' && wound(14 * o.L.d, s2(S))); } }
      if (o.n === 2 && o.t > 3.1) done();
    }
  }
  function punch(o, p) { const w = V().copy(chestOf(o)); o.act = null; o.stun = 1.5; o.think = .5; D.swap = 3; o.a.to(P.stun, 14); o.v.set(D.side * 3.4, .8, -1.6); burst(w, 0xffd08a, 200, 2.6, .7); shock(p[0] / G.W, 1 - p[1] / G.H, 1, 1.6); flash(.3, [1, .9, .7]); shake(.7); sfx('hit'); sfx('clank', 1.5); sfx('boom', .5); D.ts = .25; strike(16, 'direkt'); if (!D.pTold) { D.pTold = 1; b.o.say('soubojDirekt'); } }
  function strike(d, how) {
    const o = D.o; if (D.st !== 'boj' || !o || o.hp <= 0) return; const p = s2(chestOf(o)); if (o.guard > 0 && how !== 'direkt' && how !== 'paprsek' && how !== 'odraz') { d *= how === 'raketa' ? .5 : .12; sfx('clank', .8); sparks(chestOf(o), 0x9fdcff, 14); if (how !== 'raketa' && Math.random() < .3) pop(p, 'Kryje se', '#9fc4d4'); }
    else { o.a.u.uHit.value = .35; burst(chestOf(o), 0xffb36a, 18 + d * 5, 1.6, .4); if (d > 3) pop([p[0], p[1] - 40], { direkt: 'Direkt!', odraz: 'Odraženo!' }[how] || '−' + Math.round(d), '#ffd08a'); }
    o.took += d; o.hp = Math.max(0, o.hp - d); if (o.took > 11 && !o.act && o.stun <= 0 && o.guard <= 0) { o.took = 0; o.guard = 1.7; o.a.to(P.block, 16); sfx('servo'); } const n = Math.floor((1 - o.hp / o.L.hp) * 4); if (n > (o.lost || 0) && o.hp > 0) { o.lost = n; rip(o.a, n, D.side); } if (o.hp <= 0) ko(o);
  }
  function rip(a, n, dx) { for (const k of RIP[(n - 1) % 4]) { const m = a.meshes.find(m => m.userData.k === k && m.visible && m.parent.visible !== false); if (!m) continue; a.root.updateMatrixWorld(true); De.chain(a, m).forEach(q => De.shed(a, q, V(dx * rr(.5, 1.8), rr(1, 2), rr(.2, 1.4)))); sfx('boom', .4); return; } }

  // ---------- vy
  function wound(d, p, noShield) {
    if (D.st !== 'boj' || D.inv > 0) return; const at_ = t2.copy(S).addScaledVector(U, -.1).addScaledVector(ZT, .2).clone();
    if (D.sh && !noShield) { const per = D.shT < .38; sm.material.uniforms.uH.value = 1; sfx('lock'); sfx('clank', 1.3); burst(at_, 0x9fe6ff, 90, 2, .5); shock(p[0] / G.W, 1 - p[1] / G.H, .5, 1.4); if (per) { pop(p, 'Krásný kryt!', '#9fe6ff'); D.en = Math.min(100, D.en + 15); const o = D.o; if (o?.act === 'nalet') { o.stun = 1.4; o.a.to(P.stun, 12); o.act = null; } else { beam(at_, chestOf(o), 0x9fe6ff, .02, .3); strike(8, 'odraz'); } b.o.win?.('kryt'); } else { D.en -= 12 + d; if (D.en <= 0) { D.en = 0; D.brk = 2.2; sfx('down'); pop(p, 'Štít padl', '#ff7a5a'); } else pop(p, 'Kryto', '#9fdcff'); } return; }
    D.inv = .45; D.hp = Math.max(0, D.hp - d); f.kick = .24; f.a.u.uHit.value = .3; pop(p, '−' + Math.round(d), '#ff7a5a'); sfx('hit'); sfx('clank', 1.2); sparks(at_, 0xffc27a, 40); burst(at_, 0xff8a3a, 60, 1.6, .6); flash(.4, [1, .3, .15]); shake(.6); G.fx.glitch = Math.max(G.fx.glitch, .25); const n = Math.floor((100 - D.hp) / 25); if (n > D.lost && D.hp > 0) { D.lost = n; rip(f.a, n, -D.side); } if (D.hp < 30 && !D.low) { D.low = true; sfx('warn'); b.o.say('stitNizko'); } if (D.hp <= 0) down();
  }
  function ko(o) {
    D.st = 'ko'; D.ts = .15; const a = o.a, dx = D.side; o.act = null; a.root.updateMatrixWorld(true); const c = chestOf(o); burst(c, 0xffa04a, 260, 3, 1.2); burst(c, 0xffffff, 60, 2, .5); sfx('boom', 1.2); sfx('explode'); sfx('gong'); flash(.5, [1, .85, .6]); shake(1.3); glitch(.2); const p = s2(c); shock(p[0] / G.W, 1 - p[1] / G.H, 1, 1.8); for (const m of a.meshes) if (m.visible) De.shed(a, m, V(dx * rr(.2, 2.4), rr(.4, 2.8), rr(-1, 1.6)), 9); a.thrust = 0; if (a.cape) a.cape.off = true; if (a.toast) o.fly = V(dx * .7, 4.6, .8); D.sho.forEach(s => root.remove(s.m)); D.sho = []; D.tg = []; A.stop(); sfx('dav', 1.5); D.iv = setTimeout(() => result(true), 2600);
  }
  function down() { D.st = 'ko'; D.dead = true; D.ts = .2; const a = f.a; a.root.updateMatrixWorld(true); burst(S.clone(), 0xffa04a, 240, 2.4, 1); sfx('explode'); sfx('down'); flash(.6, [1, .5, .3]); shake(1.2); for (const m of a.meshes) if (m.visible && m.parent.visible) De.shed(a, m, V(rr(-1.6, 1.6), rr(.4, 2.2), rr(-.4, 1.4)), 8); D.o.a.to(P.win, 5); D.o.act = null; D.sho.forEach(s => root.remove(s.m)); D.sho = []; A.stop(); D.iv = setTimeout(() => result(false), 2600); }
  function result(won) {
    if (D.gone) return; D.st = 'konec'; D.ts = 1; D.low = false; const last = won && D.lv > 2; D.res = won; if (won) { mem.set('duel', Math.max(mem.get('duel', 0), D.lv + 1)); b.o.win?.('naZivo'); if (last) b.o.win?.('drobky'); } b.o.say(last ? 'soubojSampion' : won ? 'soubojVyhra' : 'soubojProhra'); if (!won) { D.dead = false; D.lost = 0; De.clear(true); f.a.assemble(1.5, () => { if (Math.random() < .4) sfx('clank', .7); }, 1.1); }
    const d = document.createElement('div'); d.className = 'end sm'; d.innerHTML = `<h2>${last ? 'Lord dotoustoval' : won ? 'Vítězství' : 'Oblek je na díly'}</h2><p>${last ? 'Topinkovač leží po celém pokoji. Vysavač je ve skříni.' : won ? `${D.o.cfg.n} se vrací domů po částech.` : `${D.o.cfg.n} měl dnes lepší den. Oblek už se skládá zpátky.`}</p><p class="po">Obě ruce nahoru: ${won ? last ? 'znovu od začátku' : 'další soupeř' : 'odveta'}. Ruce v bok: konec.</p><div><button class="y" type="button">${won ? last ? 'Od začátku' : 'Další soupeř' : 'Odveta'}</button><button class="n" type="button">Dost</button></div>`; $('#mode').append(d); d.querySelector('.y').onclick = () => { sfx('up'); go(); }; d.querySelector('.n').onclick = () => { sfx('click'); b.end(); };
  }
  const go = () => round(D.res === null ? D.lv : D.res ? (D.lv + 1) % 4 : D.lv);
  D.pose = p => { if (p === 'znovu') { sfx('up'); go(); } else b.end(); };
  D.cmd = t => { if (/dalsi|znovu|odvet|jeste/.test(t) && D.st === 'konec') go(); else if (/konec|dost|vzdav|stop|zpet|vypni|domu|staci/.test(t)) b.end(); else return false; return true; };
  D.end = () => { D.gone = true; clearTimeout(D.iv); kill(); De.clear(true); f.root.remove(root); sm.geometry.dispose(); sm.material.dispose(); $('#mode .end')?.remove(); A.stop(); };

  // ---------- krok
  D.tick = (dt0, on) => {
    D.ts += (1 - D.ts) * (1 - Math.exp(-dt0 * 3)); const slow = D.st === 'ko' ? Math.max(.3, D.ts) : D.ts, dt = dt0 * slow * (on ? 1 : .0); D.t += dt; D.inv -= dt; D.brk = (D.brk || 0) - dt; D.hintT = (D.hintT || 0) - dt; D.hs += (D.hp - D.hs) * (1 - Math.exp(-dt * 4)); De.tick(dt0 * slow); f.a.u.uHit.value *= Math.exp(-dt0 * 7); for (let i = D.q.length; i--;) if (D.q[i][0] <= D.t) D.q.splice(i, 1)[0][1](); const u = ppm();
    for (const h of f.hs) { const p = s2(h.pos), l = h.lp2; h.lp2 = [p[0], p[1]]; const v = l && dt0 > 0 ? Math.hypot(p[0] - l[0], p[1] - l[1]) / dt0 / u : 0; h.v = (h.v || 0) + (Math.min(v, 8) - (h.v || 0)) * (1 - Math.exp(-dt0 * 14)); }
    // štít
    const want = D.want && D.st === 'boj' && !(D.brk > 0) && D.en > 2; if (want && !D.sh) { D.shT = 0; sfx('charge', .25); } D.sh = want; D.shT += dt; D.en = cl(D.en + dt * (want ? -13 : 15), 0, 100); if (want && D.en <= 2) { D.brk = 1.5; sfx('down'); } D.shK += ((want ? 1 : 0) - D.shK) * (1 - Math.exp(-dt0 * 14)); sm.visible = D.shK > .02; const mu = sm.material.uniforms; mu.uK.value = D.shK; mu.uH.value *= Math.exp(-dt0 * 5); if (sm.visible) { const w = f.w; sm.scale.setScalar(.66 * w * (.85 + .15 * D.shK)); sm.position.copy(S).addScaledVector(U, -.06 * w).addScaledVector(ZT, -.16 * w); sm.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(b.XS, U, ZT)); }
    const o = D.o; if (!o) return; const a = o.a; a.u.uRev.value = Math.min(1, a.u.uRev.value + dt * .9); a.u.uTime.value = G.time; o.hs += (o.hp - o.hs) * (1 - Math.exp(-dt * 4)); o.stun -= dt; o.warn = Math.max(0, o.warn - dt * (o.act === 'nalet' ? .5 : 1)); o.took = Math.max(0, o.took - dt * 3);
    if (D.st === 'nastup' && D.t - D.t0 > 2.4) { D.st = 'boj'; big('Do boje!'); sfx('gong'); A.play('rock'); D.hint = 'Zvedněte ruku a pusťte se do něj'; D.hintT = 3; }
    if (o.wasS && o.stun <= 0 && D.st === 'boj') a.to(P.guard, 8); o.wasS = o.stun > 0; if (D.st === 'boj') step(o, dt); if (!D.o) return;
    place(o, dt); if (o.act === 'nalet' && o.t > .7) { const s = s2(S), z = -S.z + .12, p = at((s[0] + o.ns * .60 * u) / G.W * 2 - 1, 0, z); o.to.set(p.x, E.y - 1.62, -z); }
    t1.subVectors(o.to, o.pos); const kf = o.act === 'nalet' ? 9 : o.stun > 0 ? .8 : 3.2; o.v.multiplyScalar(Math.exp(-dt * 5)); o.pos.addScaledVector(t1, 1 - Math.exp(-dt * kf)).addScaledVector(o.v, dt); a.root.position.copy(o.pos); const yaw = Math.atan2(S.x - o.pos.x, Math.max(.35, S.z - o.pos.z)); a.root.rotation.set(cl(-t1.z * .15, -.3, .4), yaw * .8, cl(-t1.x * .35, -.5, .5)); a.thrust = D.st === 'ko' ? 0 : .7 + Math.min(1, t1.length()); a.u.uHit.value += (o.warn * .22 - a.u.uHit.value) * (1 - Math.exp(-dt * 9)); a.u.uGlow.value = 1.3 + o.warn * 3.5; if (o.hp > 0) a.update(dt); o.q.m.position.copy(chestOf(o)); o.q.D = -o.pos.z;
    if (o.fly && a.toast) { o.fly.y -= 6 * dt; a.toast.position.addScaledVector(o.fly, dt); a.toast.rotation.x += dt * 5; }
    // střely letí na místo, kde jste byli v okamžiku výstřelu
    for (const s of [...D.sho]) {
      s.t += dt; const k = s.t / s.T, z = -S.z - .28, g = at(s.x / G.W * 2 - 1, 1 - s.y / G.H * 2, Math.max(.3, z)); if (k < 1) { s.m.position.lerpVectors(s.from, g, k); s.m.position.y += Math.sin(k * Math.PI) * .10; } else { if (!s.did) { s.did = true; const e = s2(E), c = s2(t1.copy(S).addScaledVector(U, -.14)), hit = Math.min(Math.hypot(e[0] - s.x, e[1] - s.y) / u - .115, Math.hypot(c[0] - s.x, c[1] - s.y) / u - .17) < s.r; if (hit) { wound(s.d, [s.x, s.y], s.big && D.sh && (D.en = 0, D.brk = 2.5, true)); gone(s); continue; } pop([s.x, s.y], 'Vedle', '#9fdcff'); sfx('whoosh', .8); D.en = Math.min(100, D.en + 8); s.v = t1.copy(g).normalize().multiplyScalar(-3.2).clone(); } s.m.position.addScaledVector(s.v, dt); if (k > 1.35 || s.m.position.z > -.12) { gone(s); continue; } }
      s.m.rotation.x += dt * 7; s.m.rotation.y += dt * 5; if (Math.random() < dt * 40) burst(s.m.position, s.big ? 0xff4a1a : 0xffb060, 2, .2, .4);
    }
  };
  const gone = s => { D.sho.splice(D.sho.indexOf(s), 1); root.remove(s.m); s.m.material.dispose(); if (s.q) { s.q.dead = true; const i = D.tg.indexOf(s.q); if (i >= 0) D.tg.splice(i, 1); } };

  // ---------- obrazovka
  D.draw = (x, t, dt) => {
    const w = G.W, h = G.H, m = w < 760, o = D.o, u = ppm(); x.save(); x.shadowBlur = 0; if (o && D.st !== 'konec') {
      const bw = Math.min(420, m ? w * .43 : w / 2 - 230), y = m ? 104 : 62, bar = (l, k, ghost, c, n) => { const X = l ? w / 2 - bw - (m ? 8 : 34) : w / 2 + (m ? 8 : 34), r = (y0, hh, v, cc) => { x.fillStyle = cc; x.fillRect(l ? X + bw * (1 - v) : X, y0, bw * v, hh); }; r(y, 13, 1, '#02060a99'); r(y, 13, 1, rgba(1, .18)); r(y, 13, ghost, 'rgba(255,240,210,.75)'); r(y, 13, k, k < .3 ? '#ff5a3a' : c); x.font = `500 ${m ? 14 : 18}px Saira`; x.fillStyle = '#e2f6ff'; x.textAlign = l ? 'right' : 'left'; x.shadowColor = '#02060a'; x.shadowBlur = 8; x.fillText(n, l ? X + bw : X, y - 9, bw); x.shadowBlur = 0; return X; };
      const X = bar(true, D.hp / 100, D.hs / 100, rgba(1, 1), 'Vy'); bar(false, o.hp / o.L.hp, o.hs / o.L.hp, o.cfg.g, o.cfg.n); x.fillStyle = '#02060a99'; x.fillRect(X + bw * .4, y + 20, bw * .6, 6); x.fillStyle = D.brk > 0 ? '#ff5a3a' : '#9fe6ff'; x.fillRect(X + bw - bw * .6 * D.en / 100, y + 20, bw * .6 * D.en / 100, 6); x.font = `400 ${m ? 12 : 14}px Saira`; x.textAlign = 'right'; x.fillStyle = '#cfeaf5'; x.fillText('štít', X + bw * .4 - 8, y + 27);
    }
    // kam střela dopadne
    for (const s of D.sho) if (!s.did) { const k = cl(s.t / s.T, 0, 1), r = (s.r + .10) * u, R = r * (2.3 - 1.3 * k); x.lineWidth = 3; x.strokeStyle = s.big ? `rgba(255,70,40,${.4 + .6 * k})` : `rgba(255,150,80,${.35 + .65 * k})`; x.beginPath(); x.arc(s.x, s.y, R, 0, TAU); x.stroke(); x.fillStyle = s.big ? `rgba(255,60,30,${.10 + .18 * k})` : `rgba(255,140,60,${.06 + .16 * k})`; x.beginPath(); x.arc(s.x, s.y, r, 0, TAU); x.fill(); x.lineWidth = 2; for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + TAU / 8; x.beginPath(); x.moveTo(s.x + Math.cos(a) * R, s.y + Math.sin(a) * R); x.lineTo(s.x + Math.cos(a) * (R + 13), s.y + Math.sin(a) * (R + 13)); x.stroke(); } }
    if (o?.act === 'paprsek' && !o.n) { const k = o.t / 1.7; x.setLineDash([18, 12]); x.lineDashOffset = -t * 90; x.lineWidth = 2 + 3 * k; x.strokeStyle = `rgba(255,90,50,${.4 + .6 * k})`; x.beginPath(); x.moveTo(0, D.ly); x.lineTo(w, D.ly); x.stroke(); x.setLineDash([]); x.fillStyle = `rgba(255,70,30,${.16 * k})`; x.fillRect(0, 0, w, D.ly); }
    if (o?.act === 'nalet' && o.n === 1) { const p = s2(chestOf(o)), k = cl((2.55 - o.t) / 1.5, 0, 1); x.lineWidth = 5; x.strokeStyle = rgba(2, 1); x.beginPath(); x.arc(p[0], p[1], .27 * u, -TAU / 4, -TAU / 4 + TAU * k); x.stroke(); }
    x.textAlign = 'center'; if (D.hintT > 0 && D.st === 'boj') { x.globalAlpha = Math.min(1, D.hintT * 2); x.font = `400 ${m ? 26 : 40}px Saira`; x.fillStyle = '#ffe2b8'; x.shadowColor = '#02060a'; x.shadowBlur = 14; x.fillText(D.hint, w / 2, h - (m ? 64 : 46), w * .92); x.shadowBlur = 0; x.globalAlpha = 1; }
    x.shadowColor = '#02060a'; x.shadowBlur = 7; for (let i = D.pops.length; i--;) { const p = D.pops[i]; p.l -= dt * 1.1; p.y -= dt * 46; if (p.l <= 0) { D.pops.splice(i, 1); continue; } x.globalAlpha = Math.min(1, p.l * 2); x.font = `600 ${p.t.length > 5 ? 24 : 32}px Saira`; x.fillStyle = p.c; x.fillText(p.t, p.x, p.y); } x.restore();
  };
  D.dbg = { attack, strike, wound, round, LV }; round(D.lv); return D;
}
void ez;
