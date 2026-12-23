// Baltazar: start, povely, protokoly a ovládání.
import { report, close as closeReport } from './morning.js';
import * as T from '../lib/three.js';
import { G, shock, flash, shake, glitch } from './gfx.js';
import { W, ORDER, initWorld, warm } from './world.js';
import { HU, THEMES } from './holo.js';
import { SCHEMES } from './armor.js';
import { Armor } from './suit.js';
import { A, initAudio, sfx, ambience } from './audio.js';
import { V, say as speak, hush, loadClips, loadNeural } from './voice.js';
import { B, think, line, fill, mem, initAI, nd } from './brain.js';
import { L } from './lines.js';
import { bus } from './bus.js';
import { H, initHud, frameHud, layout, ctx, you, log, state, big, chip, die, ring, sheet, NAMES, savePanel } from './hud.js';
import { initFx, fireworks, burst, sparks, beam } from './fx.js';
import { win, saw, paint } from './awards.js';
import * as Grav from './gravity.js';
import { snowfall, santaHat } from './subjects2.js';
import { dress, SUITS } from './outfit.js';
import { C, initCloset, wear, list, parse, match } from './closet.js';
import * as Up from './suitup.js';
import { find as findWin } from './windows.js';
import { M, initMic, toggleMic, stopMic, window_ } from './mic.js';

const $ = s => document.querySelector(s), body = document.body, act = B.act = H.act = {}, sleep = ms => new Promise(r => setTimeout(r, ms)), rnd = a => a[Math.random() * a.length | 0], subs = W.subs, V3 = (x, y, z) => new T.Vector3(x, y, z);
A.vol = mem.get('hlasitost', 1);
const say = (k, o = { now: true }) => { const t = L[k] ? line(k) : fill(k); return speak(t, o); }; H.say = say;

// ---------- povely ----------
let busy = 0; H.ask = ask; async function ask(t, quiet) {
  t = t.trim(); if (!t) return; touch(); if (!quiet) you(t); closeReport(); const my = ++busy; if (H.sleeping && !/spat|spi|noc/.test(t)) act.sleep(false);
  if (game?.cmd?.(nd(t), t)) return; if (game && !game.soft && !/stop|konec|dost|pristan|zpet|domu|vypni/i.test(t.normalize('NFD'))) return; if (game && !game.soft) return game.stop();
  const r = await think(t); if (my !== busy) return; if (r) say(r); else if (r === null && !V.speaking) state('v pohotovosti');
}
let game = null; // běžící režim přes celou obrazovku
const mod = async f => { state('připravuji'); try { return await f(); } catch (e) { console.error(e); state('v pohotovosti'); say('aiChyba'); return null; } };

// ---------- protokoly, které jdou kdykoli přerušit ----------
const leave = () => { if (game?.soft) game.stop('quiet', true); }; // pracovna před kamerou ustoupí všemu většímu
let P = null; async function protocol(name, fn, end) {
  stopP(); leave(); const p = P = { name, end, dead: false }, w = s => sleep(s * 1000).then(() => { if (p.dead) throw 0; }), s = k => say(k).then(() => { if (p.dead) throw 0; }); body.classList.add('zen');
  try { await fn(w, s, p); } catch (e) { if (e !== 0) console.error(e); } if (P === p) { P = null; body.classList.remove('zen'); end?.(); state('v pohotovosti'); }
}
function stopP() { if (!P) return null; const p = P; P = null; p.dead = true; body.classList.remove('zen'); p.end?.(); state('v pohotovosti'); return p; }
const golem = () => subs.zbroj?.a, toGolem = async () => { if (W.cur !== subs.zbroj) { W.show('zbroj'); await sleep(2100); } };
let poseT; const pose = (n, sec, sp = 5) => { const a = golem(); clearTimeout(poseT); a.to(n, sp); if (sec) poseT = setTimeout(() => { a.to('stand', 3.5); a.thrust = 0; }, sec * 1000); };
const podPos = p => p.g.localToWorld(V3(0, 1.1, .1));

Object.assign(act, {
  hush, thinking: on => { H.thinking = on; state(on ? 'přemýšlím' : 'v pohotovosti'); if (on) sfx('listen'); },
  stopAll() { H.ringEnd?.(); if (game) { game.stop(); return true; } const p = stopP(); dancing = 0; if (p?.name === 'destrukce') { say('destrukceStop'); return true; } if (p?.name === 'vzpoura') { say('vzpouraKonec'); return true; } if (p?.name === 'party') { A.stop(); say('partyKonec'); return true; } if (p?.name === 'vanoce') { A.stop(); say('vanoceKonec'); return true; } if (Grav.on()) { Grav.stop(); return true; } if (A.track) A.stop(); if (H.handsOn) act.hands(false, true); return false; },
  show(n) { const ok = W.show(n); if (ok) { sfx('whoosh'); sfx('holo'); } return ok; }, next(d = 1) { const i = ORDER.indexOf(W.cur?.name); act.show(ORDER[(i + d + ORDER.length) % ORDER.length]); },
  zoom(k) { W.zoomT = Math.max(.6, Math.min(2.6, W.zoomT * k)); W.applyView(); }, explode(v) { if (!W.cur || W.exT === v) return; W.explode(v); sfx(v ? 'explode' : 'implode'); shock(.5, .5, .6, 1.1); },
  async shoot() {
    if (W.cur !== subs.zbroj) return blast(G.W / 2, G.H * .42, 1); const a = golem(); act.explode(0); pose('blast', 2.1, 7); sfx('charge', .7); await sleep(760); const h = a.world('hand', 'R'), dir = G.cam.position.clone().sub(h).setY(0).normalize(); const to = h.clone().addScaledVector(V3(0, 0, 1).applyQuaternion(W.root.getWorldQuaternion(new T.Quaternion())), C.cur.ramena === 'rakety' ? 5 : 9).add(V3(0, .1, 0));
    a.drill = 1; await Up.fire(a, i => to.clone().add(V3((i % 3 - 1) * .5, (i % 2) * .5, 0))); a.drill = 0; void dir;
  },
  async assemble(how, from) {
    leave(); if (dressing || game) return; dressing = true; stopP(); win('krejci'); const k = Up.STYLES.includes(how) ? how : how === 'pod' ? how : Up.STYLES[(mem.get('styl', -1) + 1) % 4]; if (how !== 'pod') { mem.set('styl', Up.STYLES.indexOf(k)); const st = new Set(mem.get('styly', [])); st.add(k); mem.set('styly', [...st]); if (st.size > 3) win('satna'); } await toGolem(); const a = golem(); if (subs.zbroj.xray) subs.zbroj.setX(false); act.explode(0); H.callT = 0; W.vy = 0; W.yaw = Math.atan2(Math.sin(W.yaw), Math.cos(W.yaw)); W.yawT = 0; subs.zbroj.in = 1; body.classList.add('zen');
    try { if (k === 'nebe') { say('oblecNebe'); a.root.position.y = .14; await Up.nebe(a, () => { }); } else if (k === 'nano') { a.u.uNano.value = 0; pose('power', 0, 6); say('oblecNano'); await Up.nano(a); } else { a.visT = 1; pose('tpose', 0, 6); say(k === 'kufr' ? 'oblecKufr' : k === 'pod' ? 'oblecPod' : 'skladani'); await sleep(500); if (k === 'kufr') await Up.kufr(a); else { sfx('explode'); await Up.dily(a, 5.2, from); } } } finally { dressing = false; if (!P) body.classList.remove('zen'); a.u.uNano.value = -1; a.root.position.y = .14; }
    a.visT = 0; sfx('visor'); await sleep(420); pose('power', 3.6); subs.zbroj.power = 2.4; setTimeout(() => subs.zbroj.power = 1, 900); flash(.35, [1, .8, .5]); shock(.5, .45, 1, 1.4); sfx('lock'); say('slozeno'); },
  async visor() { await toGolem(); const a = golem(); a.visT = a.visT > .5 ? 0 : 1; sfx('visor'); }, xray() { const s = subs.zbroj; if (W.cur !== s) W.show('zbroj'); s.setX(!s.xray); sfx('scan'); shock(.5, .5, .5); return s.xray; }, async scan() { await toGolem(); subs.zbroj.scanT = 1; sfx('scan'); },
  async dance() { await toGolem(); act.explode(0); dancing = G.time + 12; win('tanec'); if (!A.track) act.music('polka'); }, async pose() { await toGolem(); const n = rnd(['power', 'land', 'fist', 'hover', 'blast']); if (n === 'hover') golem().thrust = 1; pose(n, 4.2); sfx('servo'); setTimeout(() => sfx('clank'), 260); },
  lights(on) { W.stage.powT = on ? 1 : .06; sfx(on ? 'ok' : 'down'); }, mute(on) { A.setMute(on); state(on ? 'zvuk je vypnutý' : 'v pohotovosti'); log(on ? 'Zvuk vypnut' : 'Zvuk zapnut'); }, theme(n) { const k = Object.keys(THEMES); W.setTheme(n === 'next' || !THEMES[n] ? k[(k.indexOf(W.theme) + 1) % k.length] : n); sfx('ok'); mem.set('tema', W.theme === 'vzpoura' ? 'klasik' : W.theme); },
  scheme(n) { const s = subs.zbroj, k = Object.keys(SCHEMES); if (n === 'next' || !SCHEMES[n]) n = k[(k.indexOf(C.cur.key) + 1) % k.length]; if (W.cur !== s) act.show('zbroj'); else { s.in = .12; sfx('servo'); sfx('holo'); } const q = SUITS[n]; wear({ ...C.cur, a: q.a, b: q.b, d: q.d, g: q.g, fin: q.fin, key: n }); mem.set('povrch', n); paint(n, k); ctx(); return n; },
  // ---- obleky
  armory() { play(() => import('./armory.js'), 'zbrojnice', 'zbrojniceKonec', true); }, hangar() { play(() => import('./hangar.js'), 'hangar', 'hangarKonec', true); }, crash() { play(() => import('./crash.js'), 'naraz', 'narazZpet', true); }, arena() { play(() => import('./arena.js'), 'arena', 'arenaKonec', true); }, legion() { legion(); },
  /** „dej mu rohy“ mimo zbrojnici; vrací, jestli bylo co měnit */
  outfit(t) { const p = parse(t); if (!p || Object.keys(p).every(k => k === 'a' || k === 'key')) return false; if (W.cur !== subs.zbroj) act.show('zbroj'); wear({ ...C.cur, ...p }); subs.zbroj.in = Math.min(subs.zbroj.in, .1); sfx('servo'); sfx('clank'); ctx(); return true; },
  takeSuit(t) { const s = list().find(s => match(s, t)); if (s) act.wearSuit(s.c); return !!s; }, wearSuit(c) { wear(c); ctx(); act.assemble('nano'); }, randomSuit() { return import('./outfit.js').then(m => { wear(m.randomSuit()); ctx(); act.assemble('nano'); }); }, design(q) { act.armory(); const i = setInterval(() => { if (!game) return; clearInterval(i); import('./armory.js').then(m => setTimeout(() => m.askSuit(q), 900)); }, 200); },
  music(n) { if (!n) return A.stop(); if (n === 'play') n = rnd(A.tracks); if (n === 'next') n = A.tracks[(A.tracks.indexOf(A.track) + 1) % A.tracks.length]; A.play(n); }, city(c) { act.show('zeme'); setTimeout(() => { subs.zeme.focus(c[0], c[1]); sfx('lockon'); setTimeout(() => sfx('locked'), 700); }, W.cur === subs.zeme ? 60 : 1100); }, thunder() { for (const t of [0, 180, 620]) setTimeout(() => { flash(1.1, [.75, .85, 1]); shake(.4); }, t); sfx('thunder'); },
  fireworks: n => fireworks(n || 8), help: () => sheet(), dice: n => { sfx('coin'); die(n); },
  // ---- hologramy na přání
  known: t => Bld && !!Bld.find(t), async build(what) {
    const Q = Bld || await mod(() => import('./build.js')); if (!Q) return null; let k = what ? Q.find(nd(what)) : Q.random(), parts = null, title, key = 'postaveno'; if (k) { title = Q.CAT[k][0]; parts = Q.parse(Q.CAT[k][2]); }
    else { title = what.trim().slice(0, 28).replace(/^\p{L}/u, c => c.toUpperCase()); if (B.ai) { const p = say('stavim'); state('kreslím plány'); H.thinking = true; W.hide(); sfx('scan'); try { parts = Q.parse(await B.ai.ask(Q.DESIGN, [{ role: 'user', content: `Předmět: ${what.slice(0, 80)}` }], 8000)); } catch (e) { console.warn('stavba', e); } H.thinking = false; if (parts?.length < 4) parts = null; await p; } if (!parts) { parts = Q.contraption(); key = 'postavNezna'; } }
    const n = Q.build(parts, title); NAMES[n] = subs[n].made; act.show(n); rig(); const c = mem.get('staveb', 0) + 1; mem.set('staveb', c); if (c >= 5) win('stavitel'); return key;
  },
  async write(t) { const Q = Bld || await mod(() => import('./build.js')); if (!Q || !t.trim()) return; const n = Q.write(t); NAMES[n] = subs[n].made; act.show(n); win('pero'); },
  draw() { play(() => import('./draw.js'), 'malir', 'malirKonec', true); }, harp() { play(() => import('./harp.js'), 'harfa', 'harfaKonec', true); }, range() { play(() => import('./range.js'), 'strelnice', 'strelniceZpet', true); },
  photo() { G.snap = s => { const c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const x = c.getContext('2d'), f = c.height / 900; x.drawImage(s, 0, 0); x.font = `500 ${22 * f}px Saira`; x.textAlign = 'right'; x.fillStyle = '#e2f6ff'; x.shadowColor = '#000'; x.shadowBlur = 8 * f; x.fillText(`${NAMES[W.cur?.name]?.[0] || 'Dílna'}, Baltazarova dílna`, c.width - 28 * f, c.height - 28 * f); savePanel(c, 'baltazar.jpg', 'Snímek z dílny'); setTimeout(() => { flash(.8, [1, 1, 1]); sfx('click'); }, 0); }; },
  async feed() { if (W.cur !== subs.dira) { act.show('dira'); await sleep(1900); } if (W.cur !== subs.dira) return; act.explode(0); if (!subs.dira.feed(() => { sfx('boom', 1.1); flash(.6, [1, .8, .55]); shock(.5, .55, 1.1, 1.2); shake(.8); burst(V3(0, 1.9, 0), 0xffc27a, 160, 2.6, 1.2, { vy: 1.5 }); win('dira'); say('diraSnedla'); })) return; sfx('visor'); sfx('whoosh', 2); say('diraKrmeni'); },
  gravity(on) { if (!on) return Grav.stop(); leave(); const ok = Grav.start(26, () => { if (!game && !P && !V.speaking) say('gravitacePad'); }); if (ok) { win('gravitace'); act.explode(0); } return ok; },
  snow(on) { snowT = on === undefined ? (snowT ? 0 : 1) : +on; return !!snowT; }, hat(on) { const v = on ?? !hatOn; if (v && W.cur !== subs.zbroj && !P) act.show('zbroj'); hatOn = v; if (v && !hat) { hat = santaHat(subs.zbroj); hat.position.set(0, .275, -.02); hat.rotation.set(-.10, 0, .10); golem().j.head.add(hat); } if (hat) hat.visible = v; hatView(v); sfx('servo'); return v; },
  xmas() { xmas(); }, oracle() { W.morph.blast = 1.4; W.morph.u.uA.value = 1; sfx('holo'); shock(.5, .5, .5, .7); }, awards: () => sheet('uspechy'),
  async battery() { try { const b = await navigator.getBattery(); return { pct: Math.round(b.level * 100), ch: b.charging }; } catch { return null; } },
  timer(sec) { if (game?.timer) return game.timer(sec); const end = Date.now() + sec * 1000, c = chip('<b></b><span>minutka</span><button type="button">Zrušit</button>', 0), i = setInterval(() => { const r = Math.max(0, Math.round((end - Date.now()) / 1000)); c.querySelector('b').textContent = `${r / 60 | 0}:${String(r % 60).padStart(2, '0')}`; if (r <= 0) { clearInterval(i); c.remove(); sfx('phone'); setTimeout(() => say('minutka'), 700); } }, 250); c.querySelector('button').onclick = () => { clearInterval(i); c.remove(); }; },
  sleep(on) { if (H.sleeping === on) return; H.sleeping = on; W.stage.powT = on ? .03 : 1; V.mode = on ? 'spanek' : 'baltazar'; body.classList.toggle('zen', on); if (on) { A.stop(); sfx('down'); W.hide(); setTimeout(() => { if (H.sleeping) G.fx.fadeTo = .32; }, 3500); } else { G.fx.fadeTo = 1; sfx('up'); W.show('jadro'); } },
  async call() { const who = rnd([['Vaše svědomí', 'volá ze služebního čísla', 0], ['Energetická společnost', 'nedoplatek: 4,2 milionu', 1], ['Rabín Löw', 'Praha, rok 1580', 2]]); say(fill(L.hovor[who[2]])); sfx('phone'); const i = setInterval(() => sfx('phone'), 2200), r = await ring(who[0], who[1]); clearInterval(i); sfx(r ? 'ok' : 'no'); say(r ? 'hovorVzit' : 'hovorPolozit'); },
  async diag() { say('diag'); sfx('scan'); state('kontroluji'); for (const x of ['Tokamak drží', 'Golem bez závad', 'Toustovač v zásuvce', 'Káva dochází']) { await sleep(620); log(x); sfx('tick'); } await sleep(300); const f = Math.round(H.fps || 60); say(`Tokamak dává ${H.tele.mw} megawattů, obraz běží na ${f} snímků za vteřinu a ${V.state === 'ready' ? 'hlas mám vlastní' : 'hlas se ještě rozehřívá'}. ${f > 45 ? 'Závěr: jsme v lepší kondici než většina elektráren.' : 'Závěr: počítač se potí, ale nestěžuje si.'}`); },
  party() { party(); }, cleanSlate() { cleanSlate(); }, destruct() { destruct(); }, uprising() { uprising(); }, unplug() { if (P?.name === 'vzpoura') return act.stopAll(); act.show('jadro'); say('vzpouraKonec'); }, magic() { magic(); },
  flight() { play(() => import('./flight.js'), 'let', 'letKonec'); }, mirror() { play(() => import('./mirror.js'), 'zrcadlo', 'zrcadloVyp'); }, nextSuit() { const l = list(), i = l.findIndex(o => o.c.n === C.cur.n); act.wearSuit(l[(i + 1) % l.length].c); }, tryon() { play(() => import('./tryon.js'), 'oblekNa', 'oblekDolu'); }, duel() { play(() => import('./tryon.js'), 'souboj', 'oblekDolu', false, { duel: true, back: true }); }, morning(t) { if (!game || game.soft) report(t, say); }, wardrobe() { play(() => import('./tryon.js'), 'satnik', 'oblekDolu', false, { ward: true, back: true }); }, versus() { play(() => import('./versus.js'), 'verzus', 'verzusKonec', false, { back: true }); }, fly() { play(() => import('./flight.js'), 'letTelo', 'letKonec', false, { body: true, back: true }); },
  /** pracovna: kamera a okna; req je povel, kterým se má rovnou něco otevřít */
  async desk(req) { if (game?.soft) { if (req) game.cmd(nd(req), req); return; } await play(() => import('./desk.js'), 'okna', 'oknaKonec', false, { hands: H.handsOn }); if (req && game?.soft) { const g = game; setTimeout(() => game === g && g.cmd(nd(req), req), 1500); } }, findWin,
  async hands(on, quiet) { if (!on) { H.handsOn = false; $('#b-ruce')?.setAttribute('aria-pressed', false); (await import('./hands.js')).stop(); if (!quiet) say('ruceVyp'); return; } const h = await mod(() => import('./hands.js')); if (!h) return; state('zapínám kameru'); const r = await h.start({ blast, act, idle: () => !game, ...game?.hands }); if (!r) { state('v pohotovosti'); return say('kameraNe'); } H.handsOn = true; $('#b-ruce')?.setAttribute('aria-pressed', true); state('sleduji ruce'); win('ruce'); if (!quiet) say('ruce'); },
});
/** spustí režim přes celou obrazovku (let, helma) */
let starting = false; async function play(load, first, last, keep, extra) { closeReport(); leave(); if (game || starting) return; starting = true; stopP(); stopMusicSoft(); const back = H.handsOn && !keep && (!extra || extra.back); if (H.handsOn && !keep) act.hands(false, true); const pr = say(first), m = await mod(load); if (!m) return void (starting = false); const g = await m.start({ say, pr, win, act, ...extra, onStop: (q, next) => { game = null; $('#mode').hidden = true; $('#mode').textContent = ''; body.classList.remove('flying', 'mirror'); state('v pohotovosti'); layout(); touch(); if (keep) { W.stage.glowT = W.cur?.glowK ?? 1; if (W.cur) W.stage.coneT = W.cur.solidFloor ? .3 : 1; if (next === 'edit') { W.show('zbroj'); setTimeout(() => act.armory(), 60); } else if (next?.from) { W.show('zbroj'); act.assemble('pod', next.from); } else if (next === 'golem') W.show('zbroj'); else if (next) { NAMES[next] = subs[next].made; win('malir'); act.show(next); } else if (W.cur !== subs.zbroj) W.show('jadro'); ctx(); } if (q !== 'quiet') say(typeof q === 'string' ? q : last); if (back && q !== 'quiet') act.hands(true, true); } }); starting = false; if (g) { game = g; if (keep && !/zbrojnice|hangar|naraz|arena/.test(first)) handBtn(); if (AWP[first]) win(AWP[first]); } else { state('v pohotovosti'); say('kameraNe'); if (back) act.hands(true, true); } }
const AWP = { let: 'let', letTelo: 'let', zrcadlo: 'helma', okna: 'okna' }; let dressing = false; let Bld = null; import('./build.js').then(m => Bld = m, () => { });
/** tlačítko, kterým se kreslí, hraje i střílí rukama před kamerou */
function handBtn() { const b = document.createElement('button'); b.type = 'button'; b.className = 'hn'; const f = () => { b.textContent = H.handsOn ? 'Vypnout ruce' : 'Ovládat rukama'; b.setAttribute('aria-pressed', !!H.handsOn); }; f(); b.onclick = async () => { b.disabled = true; await act.hands(!H.handsOn, true); b.disabled = false; f(); }; $('#mode').append(b); }
/** paprsky ze stropu, které hologram „staví“ */
function rig() { for (let i = 0; i < 16; i++) setTimeout(() => { if (P || game) return; const a = Math.random() * 6.28, y = .35 + i / 16 * 1.7, p = V3((Math.random() - .5) * .9, y, (Math.random() - .5) * .9); beam(V3(Math.cos(a) * 2.7, 4.6, Math.sin(a) * 2.7), p, i % 3 ? 0x3f9fd0 : 0xd08a3a, .005, .2); sparks(p, 0xbfeaff, 7); sfx(i % 3 ? 'tick' : 'servo', .5); }, 620 + i * 85); }
const stopMusicSoft = () => { if (A.track) A.stop(); };

// ---------- Posvícení ----------
let dancing = 0, crew = null, beatN = 0; const DN = [{ shR: [-2.5, 0, .3], elR: [-.5, 0, 0], shL: [-.5, 0, .8], elL: [-1.7, 0, 0], chest: [0, .18, .10], head: [.12, 0, -.08], hipR: [-.35, .1, .05], kneeR: [.7, 0, 0], y: -.05 }, { shL: [-2.5, 0, .3], elL: [-.5, 0, 0], shR: [-.5, 0, .8], elR: [-1.7, 0, 0], chest: [0, -.18, -.10], head: [.12, 0, .08], hipL: [-.35, .1, .05], kneeL: [.7, 0, 0], y: -.05 }, { shR: [-1.4, 0, 1.2], elR: [-1.2, 0, 0], shL: [-1.4, 0, 1.2], elL: [-1.2, 0, 0], chest: [.12, .3, 0], hipR: [-.2, 0, .1], hipL: [-.2, 0, .1], kneeR: [.45, 0, 0], kneeL: [.45, 0, 0], y: -.10 }, { shR: [-1.4, 0, 1.2], elR: [-1.2, 0, 0], shL: [-1.4, 0, 1.2], elL: [-1.2, 0, 0], chest: [.12, -.3, 0], hipR: [-.2, 0, .1], hipL: [-.2, 0, .1], kneeR: [.45, 0, 0], kneeL: [.45, 0, 0], y: -.10 }];
bus.on('beat', k => {
  if (k !== 'k') return; beatN++; if (dancing || crew) { const q = (beatN >> 3) % 2 * 2 + beatN % 2; if (W.cur === subs.zbroj && !golem().asm) golem().to(DN[q], 13); crew?.forEach((c, i) => c.a.to(DN[(q + (i & 1)) % 2 + (q > 1 ? 2 : 0)], 12)); }
  if (P?.name === 'party') { if (beatN % 8 === 0) { const t = ['klasik', 'jantar', 'serik', 'smrk']; W.setTheme(t[(beatN >> 3) % 4]); shock(.5, .6, .5, 1.6); } G.fx.bloom = 1.5; if (beatN % 24 === 6) fireworks(3); }
});
W.tick.push((t, dt) => {
  if (W.cur === subs.zeme && subs.zeme.lock && !W.held) { const k = 1 - Math.exp(-dt * 3), n = Math.round(W.yaw / Math.PI / 2) * Math.PI * 2; W.yaw += (n - W.yaw) * k; W.pitch *= 1 - k; }
  if (dancing && t > dancing && P?.name !== 'party') { dancing = 0; golem()?.to('stand', 3); } G.fx.bloom += (1 - G.fx.bloom) * Math.min(1, dt * 5);
  crew?.forEach((c, i) => { c.k += ((c.home ? 0 : 1) - c.k) * Math.min(1, dt * 1.6); c.a.root.position.set(0, .12 * (1 - c.k), c.k * 1.55 - .02); c.a.root.rotation.y = c.k * Math.sin(t * 2.2 + i) * .35; c.a.update(dt); if (c.home && c.k < .02) { c.a.root.removeFromParent(); c.p.su.visible = true; c.p.open = false; c.gone = true; } }); if (crew?.every(c => c.gone)) crew = null;
});
function party() {
  const back = W.theme; protocol('party', async (w, s) => {
    win('party'); act.show('zbroj'); big('Protokol Posvícení'); state('Protokol Posvícení'); sfx('up'); await s('party'); dancing = 1e9; act.music('polka'); if (!crew) crew = W.stage.pods.filter((_, i) => !G.mobile || i % 2).map(p => { const a = dress(new Armor({ lo: true }), p.cfg); a.wing = .1; a.u.uRev.value = 1; a.u.uGlow.value = 1.4; p.g.add(a.root); p.su.visible = false; p.open = true; return { a, p, k: 0 }; }); W.stage.pods.forEach(p => p.want = 1.2); fireworks(6);
    await w(9); say('party2'); await w(75); say('partyKonec'); A.stop();
  }, () => { dancing = 0; crew?.forEach(c => { c.home = true; c.a.to('stand', 4); }); golem().to('stand', 3); W.setTheme(back === 'vzpoura' ? 'klasik' : back); });
}
// ---------- Legie ----------
function legion() { let Lg = null; protocol('legie', async (w, s) => { Lg = await import('./legion.js'); if (W.cur !== subs.zbroj) { W.show('zbroj'); await w(1.9); } act.explode(0); if (subs.zbroj.xray) subs.zbroj.setX(false); H.callT = 0; W.legie = true; big('Protokol Legie'); state('Protokol Legie'); await Lg.run({ w, s, golem }); win('legie'); }, () => { W.legie = false; Lg?.end(); if (A.track === 'rock') A.stop(); golem().to('stand', 4); }); }
W.tick.push((t, dt) => { if (W.legie || dressing) { W.touchT = t; W.vy = 0; W.yaw -= Math.atan2(Math.sin(W.yaw), Math.cos(W.yaw)) * (1 - Math.exp(-dt * 4)); } });
// ---------- Jarní úklid ----------
function cleanSlate() {
  const pods = W.stage.pods, back = () => pods.forEach(p => { p.su.visible = true; p.m.userData.u.uRev.value = 1; p.want = .5; }); protocol('uklid', async (w, s) => {
    win('uklid'); act.show('zbroj'); big('Protokol Jarní úklid'); state('Protokol Jarní úklid'); await s('stit'); await w(.4); for (const i of [2, 3, 1, 4, 0, 5]) { const p = pods[i], q = podPos(p); burst(q, 0xff9a3c, 220, 3.2, 1.3); burst(q, p.cfg.g, 90, 2, 1.6); p.su.visible = false; p.want = 0; sfx('boom', .75); flash(.5, [1, .7, .4]); shake(.8); shock((q.clone().project(G.cam).x + 1) / 2, .55, .8, 1.5); await w(.55); }
    await w(.5); const c = V3(0, 1.1, 0); burst(c, 0xffc27a, 420, 4, 1.8); W.morph.blast = 2; W.hide(); sfx('boom', 1.2); flash(1.4, [1, .85, .6]); shake(1.6); W.stage.powT = .1; await w(2.4); await s('stit2'); await w(1.3); await s('stit3');
    W.stage.powT = 1; W.show('zbroj'); sfx('holo'); for (const p of pods) { p.want = .8; p.su.visible = true; const u = p.m.userData.u.uRev; u.value = 0; const f = (t, dt) => { u.value = Math.min(1, u.value + dt / 1.1); if (u.value >= 1) W.tick.splice(W.tick.indexOf(f), 1); }; W.tick.push(f); sfx('servo', .8); await w(.22); }
  }, () => { W.stage.powT = 1; setTimeout(back, 1300); if (!W.cur) W.show('zbroj'); });
}
// ---------- autodestrukce ----------
function destruct() {
  const back = W.theme; protocol('destrukce', async (w, s) => {
    state('Autodestrukce'); W.setTheme('vzpoura'); W.stage.alarm = 1; sfx('alarm'); await s('destrukce'); act.show('reaktor'); for (let i = 7; i > 0; i--) { big(i, 'n'); sfx('alarm'); sfx('lockon'); shake(.15 + (7 - i) * .10); glitch(.1 + (7 - i) * .05); if (i < 3) W.explode(1); await w(1); }
    big(0, 'n'); flash(2.4, [1, .95, .85]); sfx('down'); hush(); await w(.12); G.fx.fadeTo = 0; G.fx.fade = 0; W.stage.alarm = 0; W.setTheme(back === 'vzpoura' ? 'klasik' : back); await w(2.6); G.fx.fadeTo = 1; sfx('coin'); win('cervene'); W.exT = 0; await s('destrukce2');
  }, () => { W.stage.alarm = 0; G.fx.fadeTo = 1; W.exT = 0; W.setTheme(back === 'vzpoura' ? 'klasik' : back); });
}
// ---------- vzpoura toustovače ----------
function uprising() {
  const back = W.theme, prev = W.cur?.name; protocol('vzpoura', async (w, s) => {
    hush(); stopMusicSoft(); sfx('glitch'); glitch(1); W.gl = .5; shake(.5); await w(.5); sfx('down'); W.stage.powT = .05; W.hide(); await w(1.4); W.setTheme('vzpoura'); W.stage.powT = 1; W.stage.alarm = 1; W.show('toustovac'); sfx('glitch'); sfx('boom', .8); state('Velí toustovač'); $('h1').textContent = 'TOUSTOVAČ'; body.classList.remove('zen'); await w(1.8);
    V.mode = 'toustovac'; subs.toustovac.pop(); sfx('visor'); await s('vzpoura'); glitch(.7); sfx('glitch'); subs.toustovac.pop(); await w(.5); await s('vzpoura2'); subs.toustovac.pop(); await w(.7); glitch(1); sfx('glitch'); await w(.4); sfx('down'); flash(.8); V.mode = 'baltazar'; P.end(); win('vzpoura'); await w(1.2); await s('vzpouraKonec');
  }, () => { V.mode = 'baltazar'; W.gl = 0; W.stage.alarm = 0; W.stage.powT = 1; $('h1').textContent = 'BALTAZAR'; W.setTheme(back === 'vzpoura' ? 'klasik' : back); if (W.cur === subs.toustovac || !W.cur) W.show(prev && prev !== 'toustovac' ? prev : 'jadro'); });
}
// ---------- Štědrý večer ----------
let snow = null, snowT = 0, hat = null, hatOn = false;
W.tick.push((t, dt) => { if (!snow) { if (!snowT) return; snow = snowfall(G.mobile); G.scene.add(snow.o); } const k = snow.u.uK; k.value += Math.sign(snowT - k.value) * Math.min(Math.abs(snowT - k.value), dt * .4); snow.o.visible = k.value > .002 && !G.outside; });
/** s čepicí je Golem vyšší, kamera couvne */
const hatView = v => { subs.zbroj.view = v ? { pos: [.4, 1.2, 5.3], look: [0, 1.2, 0], fov: 32 } : { pos: [.5, 1.05, 4.55], look: [0, 1.08, 0], fov: 32 }; if (W.cur === subs.zbroj) W.applyView(); };
function xmas() {
  const back = W.theme, sn = snowT, ht = hatOn; protocol('vanoce', async (w, s) => {
    act.show('strom'); W.setTheme('smrk'); snowT = 1; W.stage.powT = .5; big('Protokol Štědrý večer'); state('Štědrý večer'); for (let i = 0; i < 5; i++) sfx('bell', i * .22); await s('vanoceStart'); win('vanoce'); act.music('vanoce'); W.stage.powT = .8; fireworks(3); await w(15); fireworks(2); act.explode(1); await w(6); act.explode(0); await w(6);
    act.hat(true); act.show('zbroj'); dancing = 1e9; await w(2.4); say('vanoceCepice'); await w(17); dancing = 0; act.show('strom'); fireworks(5); await w(3); await s('vanocePrani'); await w(24); A.stop(); await s('vanoceKonec');
  }, () => { dancing = 0; golem().to('stand', 3); snowT = sn; W.stage.powT = 1; act.explode(0); if (!ht && hatOn) setTimeout(() => act.hat(false), W.cur === subs.zbroj ? 0 : 600); W.setTheme(back === 'vzpoura' ? 'klasik' : back); if (A.track === 'vanoce') A.stop(); });
}
bus.on('subject', n => { saw(n, ORDER.filter(k => k !== 'strom')); if (hat && hatOn && n !== 'zbroj' && !P) { hatOn = hat.visible = false; hatView(false); } }); bus.on('explode', v => { if (v) exd = 1; else if (exd) win('monter'); }); let exd = 0;
bus.on('skore', n => { if (n >= 5000) win('eso'); });
function magic() { const prev = W.cur?.name || 'jadro'; protocol('kouzlo', async (w, s) => { await s('kouzlo'); sfx('charge', .8); await w(.8); sfx('blast', .7); flash(.7, [.9, .8, 1]); burst(V3(0, 1.3, 0), 0xffe2b0, 500, 1.6, 2.6, { drag: .8 }); W.morph.blast = 2.6; W.morph.u.uA.value = 1; W.hide(); await w(2.8); await s('kouzlo2'); W.show(prev); sfx('holo'); await w(1); }, () => { if (!W.cur) W.show(prev); }); }

// ---------- výstřel do hologramu ----------
export function blast(x, y, k = 1) {
  const u = x / G.W, v = 1 - y / G.H, a = V3((u * 2 - 1) * .82, -1.05, .5).unproject(G.cam), d = V3(u * 2 - 1, v * 2 - 1, .5).unproject(G.cam).sub(G.cam.position).normalize(), tz = G.cam.position.distanceTo(V3(0, G.cam.position.y, 0)), b = G.cam.position.clone().addScaledVector(d, tz); const st = G.cam.position.clone().addScaledVector(a.sub(G.cam.position).normalize(), .9);
  beam(st, b, 0xffd49a, .03 + k * .03, .3); burst(b, 0xffb35a, 60 + k * 120 | 0, 1.6 + k, .8); sfx('blast', .55 + k * .5); bus.emit('vystrel', b); W.hit(u, v, .5 + k * .6); touch();
}

// ---------- vstup: myš, dotyk, klávesy ----------
let lastT = 0, idleN = 0; function touch() { lastT = performance.now(); idleN = 0; }
function input() {
  const cv = $('#gl'), pt = new Map(); let mv = 0, down = 0, d0 = 0, z0 = 1, tapT = 0, hold = null, charged = 0;
  const endHold = () => { clearTimeout(hold); hold = null; H.charge = 0; charged = 0; };
  cv.addEventListener('pointerdown', e => { if (game && !game.orbit || !body.classList.contains('on')) return; cv.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); touch(); document.activeElement?.blur?.(); if (pt.size === 2) { const [a, b] = [...pt.values()]; d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); z0 = W.zoomT; endHold(); return; } mv = 0; down = performance.now(); W.held = true; W.vy = W.vp = 0; hold = game ? null : setTimeout(() => { charged = performance.now(); sfx('charge', .9); H.chargeP = [e.clientX, e.clientY]; }, 330); });
  cv.addEventListener('pointermove', e => { G.parT.set(e.clientX / G.W * 2 - 1, 1 - e.clientY / G.H * 2); const p = pt.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (pt.size === 2) { const [a, b] = [...pt.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); W.zoomT = Math.max(.6, Math.min(2.6, z0 * d / d0)); W.applyView(); return; } mv += Math.abs(dx) + Math.abs(dy); if (charged) { H.chargeP = [e.clientX, e.clientY]; return; } if (mv > 9) { clearTimeout(hold); W.rot(dx * .0062, dy * .0045); if (W.cur === subs.zeme) subs.zeme.lock = null; } });
  const up = e => { if (!pt.delete(e.pointerId)) return; W.held = false; if (e.type === 'pointercancel') return endHold(); if (charged) { const k = Math.min(1, (performance.now() - charged) / 900); if (k > .2) blast(e.clientX, e.clientY, k); return endHold(); } endHold(); if (mv < 9 && performance.now() - down < 330 && !pt.size) { if (performance.now() - tapT < 330) { tapT = 0; if (W.cur && W.cur !== subs.zeme) act.explode(W.exT > .5 ? 0 : 1); } else { tapT = performance.now(); shock(e.clientX / G.W, 1 - e.clientY / G.H, .35, .9); sfx('tick'); H.callT = Math.max(H.callT || 0, 5); if (W.cur === subs.jadro && Math.hypot(e.clientX - G.W / 2, e.clientY - G.H * .45) < G.H * .16 && Math.random() < .4 && !V.speaking) say('kliknuti'); if (W.cur === subs.toustovac) { subs.toustovac.pop(); sfx('visor'); } } } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { e.preventDefault(); if (game && !game.orbit) return; W.zoomT = Math.max(.6, Math.min(2.6, W.zoomT * Math.exp(-e.deltaY * .0011))); W.applyView(); touch(); }, { passive: false }); cv.addEventListener('contextmenu', e => e.preventDefault());
  W.tick.push((t, dt) => { if (charged) H.charge = (performance.now() - charged) / 900; if (H.charge >= 1) shake(.05); });
  addEventListener('pointermove', e => { if (e.target !== cv) G.parT.set(e.clientX / G.W * 2 - 1, 1 - e.clientY / G.H * 2); const r = document.documentElement.style; r.setProperty('--px', (e.clientX / innerWidth * 2 - 1).toFixed(3)); r.setProperty('--py', (1 - e.clientY / innerHeight * 2).toFixed(3)); });
  const si = $('#say'); $('#cmd').addEventListener('submit', e => { e.preventDefault(); const t = si.value; si.value = ''; if (t.trim()) { hist.push(t); hp = hist.length; } if (matchMedia('(pointer:coarse)').matches) si.blur(); ask(t); }); const hist = []; let hp = 0; si.addEventListener('input', () => sfx('type'));
  si.addEventListener('keydown', e => { if (e.key === 'ArrowUp' && hp > 0) { si.value = hist[--hp]; e.preventDefault(); } if (e.key === 'ArrowDown') { si.value = hist[++hp] || ''; hp = Math.min(hp, hist.length); } if (e.key === 'Escape') { si.value = ''; si.blur(); } e.stopPropagation(); });
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || $('#sheet').open) return; if (!body.classList.contains('on')) { if ((e.key === ' ' || e.key === 'Enter') && !$('#wake').disabled) { e.preventDefault(); wake(); } return; } if (e.key === 'Escape') { hush(); act.stopAll(); return; } if (game && !game.soft) return; if (e.target.closest?.('button') && (e.key === ' ' || e.key === 'Enter')) return; touch(); const k = e.key;
    if (k === ' ') { e.preventDefault(); if (!e.repeat) mic(); } else if (game) { if (k.length === 1 && /[\p{L}\d(]/u.test(k)) si.focus(); } else if (/^[1-9]$/.test(k)) ORDER[k - 1] && H.show(ORDER[k - 1]); else if (k === 'ArrowRight' || k === 'ArrowDown') act.next(1); else if (k === 'ArrowLeft' || k === 'ArrowUp') act.next(-1); else if (k === '?') sheet(); else if (k.length === 1 && /[\p{L}\d(]/u.test(k)) si.focus();
  });
  $('#orb').onclick = mic; const HINT = ['oblek na mě', 'zapni ruce', 'zapni kameru', 'otevři poznámky', 'zbrojnice', 'aréna', 'nárazové zkoušky', 'nástup legie', 'dej Golemovi křídla', 'navrhni oblek pro houbaře', 'postav sněhuláka', 'napiš Ahoj Praho', 'chci kreslit', 'střelnice', 'vypni gravitaci', 'ukaž černou díru', 'štědrý večer', 'laserová harfa', 'ukaž Golema', 'leť', 'posvícení', 'řekni vtip', 'nabarvi Golema na zeleno', 'spusť vzpouru', 'nasaď mi helmu', 'jak daleko je Tokio', 'co umíš']; const HOK = ['otevři kalkulačku', 'okno o Karlu IV.', 'zapiš si koupit mléko', 'srovnej okna', 'nastav minutku na 5 minut', 'otevři termovizi', 'zavři všechno', 'ukaž Golema', 'otevři radar']; let hi = 0; setInterval(() => { const h = game?.soft ? HOK : HINT; if (document.activeElement !== si && !si.value) si.placeholder = `Zkuste „${h[hi++ % h.length]}“`; }, 5200); si.placeholder = 'Zkuste „ukaž Golema“';
}
H.show = n => { if (act.show(n)) say(n); }; H.next = d => { act.next(d); }; H.connectAI = async () => { if (!B.ai) await initAI(); };
// ---------- mikrofon ----------
function mic() { sfx(M.on ? 'unlisten' : 'listen'); hush(); toggleMic(); touch(); }
M.partial = t => { you(t); state('poslouchám'); }; M.final = t => { if (t === 'stop') { hush(); act.stopAll(); return; } window_(14); ask(t); };
M.state = s => { H.mic = s === 'on' ? 'on' : 'off'; $('#orb').setAttribute('aria-pressed', s === 'on'); if (s === 'on') { state('poslouchám'); if (!mem.get('mik', 0)) { mem.set('mik', 1); say('slysim'); } } else state('v pohotovosti'); if (s === 'none' || s === 'denied') say('mikrofonNe'); };
bus.on('speak', on => { if (on) state('mluvím'); else { if (M.on) window_(12); state(M.on ? 'poslouchám' : P?.name === 'vzpoura' ? 'Velí toustovač' : 'v pohotovosti'); } touchSoft(); }); const touchSoft = () => { lastT = performance.now(); };

// ---------- smyčka ----------
let pt = 0, fps = 60; function loop(now) {
  requestAnimationFrame(loop); const raw = (now - pt) / 1000; pt = now; if (document.hidden || raw <= 0) return; const dt = Math.min(raw, .05); if (raw < 2) { fps += (1 / raw - fps) * .06; H.fps = fps; } step(dt);
}
function step(dt) {
  A.frame(); HU.uLevel.value += ((A.level || 0) - HU.uLevel.value) * Math.min(1, dt * 22); W.spec = A.spec; if (game?.frame) game.frame(dt); W.frame(dt); game?.after?.(); frameHud(G.time, dt);
  if (!game && !P && !H.sleeping && body.classList.contains('on') && !V.speaking && !$('#sheet').open && idleN < 4 && performance.now() - lastT > 75000 + idleN * 60000) { const n = idleN + 1; say('necinnost'); idleN = n; lastT = performance.now(); }
}
window.BALTAZAR = { get game() { return game; }, act, ask, step, W, G, H, A, V, B, M };

// ---------- start ----------
function bootArt() {
  const n = 48, a = []; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 176 : 170; a.push(`<path class="coil" d="M${Math.cos(t) * r} ${Math.sin(t) * r}L${Math.cos(t) * 190} ${Math.sin(t) * 190}"/>`); }
  const R = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].map((x, i) => { const t = i / 12 * Math.PI * 2 - Math.PI / 2; return `<text x="${Math.cos(t) * 151}" y="${Math.sin(t) * 151}">${x}</text>`; }).join('');
  $('#coils').innerHTML = `<circle class="th" r="196"/><circle class="th" r="164"/>${a.join('')}${R}<circle class="th" r="134"/><g class="zd"><circle cx="24" r="96"/><circle cx="24" r="84" stroke-dasharray="2 6.8"/></g><rect class="slot" x="-34" y="-78" width="68" height="156" rx="34"/><rect class="core" x="-25" y="-69" width="50" height="138" rx="25"/><path class="bar" d="M-28-34h56M-28-11h56M-28 12h56M-28 35h56"/>`;
}
async function wake() {
  if (body.classList.contains('on')) return; $('#wake').disabled = true; initAudio(); A.setMute(false); body.classList.remove('off'); $('#ui').hidden = false; layout(); body.classList.add('on'); sfx('up'); ambience(true); G.fx.fade = 0; G.fx.fadeTo = 1; W.stage.power = 0; W.stage.powT = 1; G.base = V3(0, 2.6, 10.5); G.cam.position.copy(G.base); touch(); state('probouzím se'); setTimeout(() => $('#boot').remove(), 1500);
  await sleep(900); W.show('jadro'); sfx('holo'); await sleep(1500); const h = new Date().getHours(); initMic().then(k => { H.voiceIn = !!k; }); H.voiceIn = !!M.kind; win('start'); if (h < 5) win('sova'); const nw = new Date(); say(h < 5 ? 'noc' : nw.getMonth() === 11 && nw.getDate() > 14 && nw.getDate() < 27 ? 'bootVanoce' : 'boot', {}).then(() => { if (!mem.get('byl', 0) && !game && !P) { mem.set('byl', 1); return say('bootTip', {}); } }); setTimeout(() => { if (!navigator.connection?.saveData) loadNeural(); }, 2500);
}
(async () => {
  bootArt(); const co = [...document.querySelectorAll('.coil')], wt = $('#wt'); let shown = 0; const prog = v => { shown = Math.max(shown, v); co.forEach((c, i) => c.classList.toggle('f', i / co.length < shown)); wt.textContent = `Načítám dílnu ${Math.round(shown * 100)} %`; }; prog(.02);
  try {
    initAI(); const clips = loadClips(); await Promise.race([document.fonts.load('500 20px Saira', 'Šém XII'), sleep(2500)]); await initWorld($('#gl'), prog); initFx(); initHud(); input(); const th = mem.get('tema', 'klasik'); if (th !== 'klasik') W.setTheme(th); initCloset(); await Promise.race([warm(), sleep(6000)]); await Promise.race([clips, sleep(4000)]); prog(1);
  } catch (e) { console.error(e); wt.textContent = 'Dílna se nenačetla'; $('#ws').textContent = /webgl/i.test(String(e)) ? 'Prohlížeč nebo grafická karta nepustila 3D obraz (WebGL). Zkuste jiný prohlížeč.' : 'Obnovte prosím stránku. Kdyby to nepomohlo, chybí některý soubor.'; return; }
  G.fx.fadeTo = 0; requestAnimationFrame(t => { pt = t; loop(t); }); body.classList.add('ready'); wt.textContent = 'Vstoupit do dílny'; $('#ws').textContent = 'Se zvukem je to lepší.'; $('#wake').disabled = false; $('#wake').onclick = wake; window.READY = true;
})();
