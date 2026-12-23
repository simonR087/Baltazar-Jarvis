// Hangár: kamera obchází kóje, u každého obleku karta s historkou a vlastnostmi.
import * as T from '../lib/three.js';
import { G, view, shock, flash } from './gfx.js';
import { W } from './world.js';
import { sfx } from './audio.js';
import { state } from './hud.js';
import { sparks } from './fx.js';
import { stats } from './outfit.js';
import { C, list, drop, radar, wear, match } from './closet.js';
const $ = s => document.querySelector(s), V = (x, y, z) => new T.Vector3(x, y, z); let F = null;
export async function start(o) {
  W.hide(); W.quiet = true; W.stage.glowT = .25; W.stage.coneT = 0; document.body.classList.add('making', 'hang'); const l = list(); F = { o, l, i: Math.max(0, l.findIndex(s => s.c.n === C.cur.n)), t: 0, want: W.stage.pods.map(p => p.want) }; F.off = 2 - F.i; ui(); go(0); listen(true); state('Hangár'); return { frame, stop, cmd };
}
const podAt = i => W.stage.pods[((i + F.off) % 6 + 6) % 6], cur = () => F.l[F.i];
function ui() { const m = $('#mode'); m.hidden = false; m.innerHTML = `<button class="bk" type="button">Zpět do dílny</button><section class="hc"><button type="button" class="nv l" aria-label="Předchozí oblek">‹</button><div class="tx"><h2></h2><p></p><div class="rw"><button type="button" class="pbn tk">Vzít si ho</button><button type="button" class="pbn ed">Upravit</button><button type="button" class="pbn dr">Vyřadit</button></div></div><canvas class="rd" aria-label="Vlastnosti obleku"></canvas><button type="button" class="nv r" aria-label="Další oblek">›</button></section>`; const q = s => m.querySelector(s); q('.bk').onclick = () => { sfx('click'); stop(); }; q('.l').onclick = () => go(-1); q('.r').onclick = () => go(1); q('.tk').onclick = take; q('.ed').onclick = () => { sfx('click'); wear(cur().c); stop('quiet', 'edit'); }; q('.dr').onclick = () => { drop(cur().own); F.l = list(); F.i = Math.min(F.i, F.l.length - 1); sfx('down'); go(0); }; }
function go(d) {
  const n = F.l.length; F.i = (F.i + d + n) % n; const s = cur(), p = podAt(F.i); if (d) sfx('whoosh', .5); if (p.cfg?.n !== s.c.n || JSON.stringify(p.cfg) !== JSON.stringify(s.c)) { p.wear(s.c); p.m.userData.u.uRev.value = 0; F.rev = p; setTimeout(() => sfx('holo'), 250); }
  W.stage.pods.forEach(q => q.want = q === p ? 1.35 : .22); F.p = p; F.since = 0; const f = G.portrait ? 4.3 : 4.5, c = p.g.localToWorld(V(G.portrait ? 0 : .35, 1.45, f)), t = p.g.localToWorld(V(0, G.portrait ? 1.12 : 1.18, 0)); view(c.toArray(), t.toArray(), G.portrait ? 30 : 33, 2.6); G.upShift = G.portrait ? .15 : .10;
  const m = $('#mode'); m.querySelector('h2').textContent = s.c.n; m.querySelector('.tx p').textContent = s.c.t; m.querySelector('.dr').hidden = s.own === undefined; m.querySelector('.hc .tx').style.animation = 'none'; void m.offsetWidth; m.querySelector('.hc .tx').style.animation = ''; F.st = stats(s.c); F.sh ||= F.st.map(() => 0); clearTimeout(F.sy); if (d === 0) return; F.seen = (F.seen || new Set()).add(s.id); if (F.seen.size >= 10) F.o.win?.('kurator');
}
function take() { if (F.busy) return; F.busy = true; const p = F.p, at = p.g.localToWorld(V(0, 1.1, .3)); sfx('lock'); flash(.3, [1, .85, .6]); sparks(at, 0xffc27a, 60); wear(cur().c); p.want = 0; stop('quiet', { from: at, pod: p }); }
const L = { keydown(e) { if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'Enter' && !e.target.closest?.('button')) take(); } }; let sx = null; const P = { pointerdown(e) { sx = e.clientX; }, pointerup(e) { if (sx === null) return; const d = e.clientX - sx; sx = null; if (Math.abs(d) > 40) go(d < 0 ? 1 : -1); else { const x = e.clientX / G.W; if (x < .28) go(-1); else if (x > .72) go(1); } } };
const listen = on => { const f = on ? 'addEventListener' : 'removeEventListener'; for (const k in L) window[f](k, L[k]); for (const k in P) $('#gl')[f](k, P[k]); };
function cmd(t) { if (/dalsi|doprava|vpravo/.test(t)) return go(1), true; if (/predchoz|doleva|vlevo/.test(t)) return go(-1), true; if (/vezm|vzit|oblec|tenhle|tento|beru|chci ho/.test(t) && !F.l.some(s => match(s, t))) return take(), true; if (/uprav|zmen|prekresl/.test(t)) return $('#mode .ed').click(), true; const i = F.l.findIndex(s => match(s, t)); if (i >= 0) { go(i - F.i); if (/vezm|vzit|oblec|beru/.test(t)) setTimeout(() => F && take(), 900); return true; } if (/stop|konec|zpet|dost|zavri|dilny/.test(t)) return stop(), true; return true; }
let R = 0; function frame(dt) {
  if (!F) return; F.t += dt; F.since += dt; if (F.rev) { const u = F.rev.m.userData.u.uRev; u.value = Math.min(1, u.value + dt / .9); if (u.value >= 1) F.rev = null; } W.stage.pods.forEach(q => { const y = q === F.p ? Math.sin(F.since * .55) * .75 : 0; q.su.rotation.y += (y - q.su.rotation.y) * (1 - Math.exp(-dt * 3)); });
  if ((R += dt) > .03) { R = 0; let ch = false; F.sh.forEach((v, i) => { const d = F.st[i] - v; if (Math.abs(d) > .02) { F.sh[i] += d * .18; ch = true; } }); const cv = $('#mode .rd'); if (cv && (ch || !F.dr)) { F.dr = 1; radar(cv, F.sh); } }
}
export function stop(q, next) { if (!F) return; const f = F; F = null; listen(false); W.stage.pods.forEach((p, i) => { p.want = f.want[i]; p.su.rotation.y = 0; p.m.userData.u.uRev.value = 1; }); G.upShift = 0; W.quiet = false; document.body.classList.remove('making', 'hang'); shock(.5, .5, .3, 1); f.o.onStop(q, next); }
