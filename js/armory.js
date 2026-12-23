// Zbrojnice: návrh vlastního obleku. Díly, barvy, vzory, nápis, náhled na točně.
import * as T from '../lib/three.js';
import { G, shock, flash } from './gfx.js';
import { W } from './world.js';
import { sfx } from './audio.js';
import { H, state, savePanel } from './hud.js';
import { B } from './brain.js';
import { sparks } from './fx.js';
import { MODS, SIZES, FIN, PATS, stats, clean, dress, paintMat, randomSuit } from './outfit.js';
import { C, wear, keep, list, store, drop, thumb, radar, parse, design } from './closet.js';
const $ = s => document.querySelector(s), el = (t, a = {}, h = '') => { const e = document.createElement(t); for (const k in a) k.startsWith('on') ? e[k] = a[k] : e.setAttribute(k, a[k]); e.innerHTML = h; return e; }, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const TABS = [['obleky', 'Obleky'], ['dily', 'Díly'], ['barvy', 'Barvy'], ['vzor', 'Vzor'], ['napis', 'Nápis']], SLOT = { size: 'Postava', helma: 'Helma', ramena: 'Ramena', zada: 'Záda', ruce: 'Ruce' };
const VIEW = { cele: [[.5, 1.1, 4.75], [0, 1.13, 0], 32], helma: [[.25, 1.92, 2.35], [0, 1.86, 0], 32], ramena: [[.35, 1.8, 2.7], [0, 1.68, 0], 32], zada: [[.3, 1.5, 3.7], [0, 1.35, 0], 32], ruce: [[.6, 1.25, 3.1], [0, 1.2, 0], 32], hrud: [[.2, 1.6, 2.4], [0, 1.52, 0], 32] };
const PAL = ['#c21a2c', '#e2691e', '#e8b81e', '#e2a850', '#8aa83a', '#1f7a3c', '#22b8b0', '#2456c8', '#12203a', '#6a3cb4', '#e86a9c', '#7a4a28', '#b7a48e', '#eef2f4', '#a9b1ba', '#4a525b', '#15171b'];
let F = null, tab = 'obleky', slot = 'a'; const a = () => W.subs.zbroj.a;
export async function start(o) {
  if (W.cur !== W.subs.zbroj) W.show('zbroj'); W.explode(0); document.body.classList.add('making', 'arm'); const s = W.subs.zbroj; F = { o, undo: [], view0: s.view, yaw: null, st: null, k: 0, asm: 0 }; if (s.xray) s.setX(false); H.callT = 0; ui(); focus('cele'); state('Zbrojnice'); return { frame, stop, cmd, orbit: true };
}
function focus(k, yaw) { const v = VIEW[k]; W.subs.zbroj.view = { pos: v[0], look: v[1], fov: v[2] }; W.zoomT = 1; W.applyView(); F.yaw = yaw ?? (k === 'zada' ? Math.PI * .86 : k === 'cele' ? null : k === 'ruce' ? .35 : 0); }
function ui() {
  const m = $('#mode'); m.hidden = false; m.innerHTML = `<button class="bk" type="button">Hotovo</button><section class="ap" aria-label="Zbrojnice"><nav role="tablist">${TABS.map(([k, t]) => `<button type="button" role="tab" data-t="${k}">${t}</button>`).join('')}</nav><div class="bd"></div><footer><canvas class="rd" aria-label="Vlastnosti obleku"></canvas><div><button type="button" class="pbn rn">Překvap mě</button><button type="button" class="pbn sv">Uložit oblek</button><button type="button" class="pbn un">Zpět o krok</button><button type="button" class="pbn fo">Vyfotit</button></div></footer></section>`;
  m.querySelector('.bk').onclick = () => { sfx('click'); stop(); }; m.querySelectorAll('nav button').forEach(b => b.onclick = () => { sfx('click'); tab = b.dataset.t; body(); focus(tab === 'napis' ? 'zada' : 'cele'); });
  m.querySelector('.rn').onclick = random; m.querySelector('.sv').onclick = save; m.querySelector('.un').onclick = () => { const u = F.undo.pop(); if (!u) return sfx('no'); set(u, true); }; m.querySelector('.fo').onclick = photo; body(); layout();
}
const layout = () => { if (F.ph) return; G.sideShift = G.portrait ? 0 : Math.min(.17, 210 / G.W + .02); G.upShift = G.portrait ? .20 : 0; };
function photo() { if (F.ph) return; F.ph = true; G.sideShift = 0; G.upShift = 0; W.touchT = G.time + 1; setTimeout(() => { G.snap = q => { const c = document.createElement('canvas'), f = q.height / 900; c.width = Math.min(q.width, q.height * .8); c.height = q.height; const x = c.getContext('2d'); x.drawImage(q, (q.width - c.width) / 2, 0, c.width, c.height, 0, 0, c.width, c.height); x.font = `300 ${44 * f}px Saira`; x.fillStyle = '#e2f6ff'; x.shadowColor = '#000'; x.shadowBlur = 10 * f; x.fillText(C.cur.n, 30 * f, c.height - 62 * f, c.width - 60 * f); x.font = `400 ${20 * f}px Saira`; x.fillText(C.cur.t, 30 * f, c.height - 30 * f, c.width - 60 * f); savePanel(c, 'oblek.jpg', C.cur.n); setTimeout(() => { flash(.8, [1, 1, 1]); if (F) F.ph = false; }, 0); }; }, 1100); sfx('click'); }
/** plné převléknutí (díly) nebo jen lak */
function set(p, silent, quick) {
  const old = C.cur; if (!silent) { F.undo.push(old); if (F.undo.length > 40) F.undo.shift(); } const n = clean({ ...old, ...p }); if (quick) { C.cur = n; a().cfg = n; paintMat(a().mat, n); a().fm.uniforms.uC.value.set(n.g); if (a().cape && p.pc && p.pc !== old.pc) dress(a(), n); keep(); } else wear(n); W.subs.zbroj.a._ex = null; stat(); if (!quick) { const sl = Object.keys(MODS).find(k => p[k] && p[k] !== old[k]); if (sl && n[sl] !== 'nic') { a().root.updateMatrixWorld(true); a().meshes.filter(m => m.userData.k === 'm_' + sl).forEach(m => sparks(m.getWorldPosition(new T.Vector3()), 0xffc27a, 14)); F.pop = { k: 'm_' + sl, t: 0 }; sfx('clank', 1.2); } sfx('servo'); body(true); }
  if (!silent && Object.keys(MODS).every(k => n[k] !== 'nic')) F.o.win?.('nablyskany');
}
function stat() { if (F) F.st = stats(C.cur); }
function random() { const c = randomSuit(); set(c); a().u.uRev.value = 0; W.subs.zbroj.in = .05; sfx('holo'); shock(.5, .5, .6, 1); focus('cele'); H.say('nahodny'); }
function save() { const nw = store(C.cur); sfx('lock'); H.say(nw ? 'oblekUlozen' : 'oblekPrepsan'); F.o.win?.('navrhar'); tab = 'obleky'; body(); }
const seg = (o, cur, f, lab) => { const d = el('div', { class: 'sg', role: 'group', 'aria-label': lab }); for (const k in o) d.append(el('button', { type: 'button', 'aria-pressed': k === cur, onclick: () => { sfx('click'); f(k); } }, o[k].n || o[k])); return d; };
function body(same) {
  if (!F) return; const p = $('#mode .bd'), c = C.cur, y = same ? p.scrollTop : 0; document.querySelectorAll('#mode nav button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === tab)); p.textContent = ''; const h = t => p.append(el('h3', {}, t));
  if (tab === 'obleky') {
    const q = el('form', { class: 'ds' }, `<input type="text" maxlength="120" enterkeyhint="go" autocomplete="off" aria-label="Popis obleku" placeholder="${B.ai ? 'Oblek pro houbaře, draka…' : 'Třeba zelený s rohy'}"><button type="submit" class="pbn">Navrhnout</button>`); q.onsubmit = e => { e.preventDefault(); ask(q.querySelector('input').value); }; q.querySelector('input').onkeydown = e => e.stopPropagation(); p.append(q);
    const g = el('div', { class: 'gr' }); for (const s of list()) { const b = el('button', { type: 'button', class: 'su', 'aria-pressed': s.c.n === c.n, title: s.c.t, onclick: () => { sfx('click'); set(s.c); W.subs.zbroj.in = .05; a().u.uRev.value = 0; sfx('holo'); focus('cele'); } }, `<canvas></canvas><b>${esc(s.c.n)}</b>`); thumb(b.firstChild, s.c); const w = el('div', { class: 'sw' }); w.append(b); if (s.own !== undefined) w.append(el('button', { type: 'button', class: 'dl', 'aria-label': 'Vyhodit ' + esc(s.c.n), onclick: () => { drop(s.own); sfx('down'); body(true); } }, '×')); g.append(w); } p.append(g);
  } else if (tab === 'dily') { for (const k in SLOT) { h(SLOT[k]); p.append(seg(k === 'size' ? SIZES : MODS[k], c[k], v => { set({ [k]: v }); focus(k === 'size' ? 'cele' : k); }, SLOT[k])); } }
  else if (tab === 'barvy') {
    const N = { a: 'Plášť', b: 'Doplňky', g: 'Světla', pc: 'Vzor a látka', d: 'Mechanika' }; p.append(seg(N, slot, k => { slot = k; body(true); }, 'Co obarvit')); const g = el('div', { class: 'cl' }), put = v => { set({ [slot]: v, key: '' }, false, true); mark(); }, mark = () => g.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === C.cur[slot])); for (const v of slot === 'g' ? ['#ffb34d', '#ff4a1e', '#ff3a5e', '#ff7ad0', '#c58bff', '#7a8cff', '#4fd2ff', '#7affea', '#8dff7a', '#e6ff6a', '#ffe9a8', '#ffffff'] : PAL) g.append(el('button', { type: 'button', 'data-c': v, 'aria-label': 'Barva ' + v, style: `--c:${v}`, onclick: () => { sfx('tick'); put(v); } })); const l = el('label', { class: 'cu', style: `--c:${c[slot]}` }, `<input type="color" value="${c[slot]}">Vlastní`); let first = true; l.firstChild.oninput = e => { l.style.setProperty('--c', e.target.value); if (!first) F.undo.pop(); first = false; put(e.target.value); }; g.append(l); p.append(g); mark();
    h('Povrch'); p.append(seg(FIN, c.fin, v => set({ fin: v, key: '' }), 'Povrch')); h('Opotřebení'); const r = el('input', { type: 'range', min: 0, max: 1, step: .02, value: c.w, 'aria-label': 'Opotřebení' }); let ff = true; r.oninput = () => { if (!ff) F.undo.pop(); ff = false; set({ w: +r.value }, false, true); }; p.append(r);
  } else if (tab === 'vzor') { p.append(seg(PATS, c.pat, v => set({ pat: v }), 'Vzor')); h('Barva vzoru'); const g = el('div', { class: 'cl' }); for (const v of PAL) g.append(el('button', { type: 'button', 'aria-label': 'Barva ' + v, 'aria-pressed': c.pc === v, style: `--c:${v}`, onclick: () => { sfx('tick'); set({ pc: v }); } })); p.append(g); }
  else { const f = (t, k, n, ph) => { const l = el('label', { class: 'tx' }, `${t}<input type="text" maxlength="${n}" value="${esc(c[k])}" placeholder="${ph}" autocomplete="off" spellcheck="false">`), i = l.querySelector('input'); let tm; i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') i.blur(); }; i.oninput = () => { if (k === 'num') i.value = i.value.replace(/\D/g, ''); clearTimeout(tm); tm = setTimeout(() => { if (!F) return; F.undo.push(C.cur); wear({ ...C.cur, [k]: i.value.trim() || (k === 'n' ? 'Bezejmenný' : '') }); sfx('type'); }, 350); }; p.append(l); }; f('Jméno obleku', 'n', 26, 'Golem VII'); f('Nápis na zádech a hrudi', 'txt', 10, 'Baltazar'); f('Číslo na ramenou', 'num', 2, '7'); if (c.zada !== 'nic') p.append(el('p', {}, 'Na zádech nápis zakrývá výbava. Je vidět vepředu a na ramenou.')); }
  p.scrollTop = y;
}
async function ask(q) {
  q = q.trim(); if (!q || F.busy) return; F.busy = true; state('kreslím střih'); H.thinking = true; $('#mode .ap')?.classList.add('wait'); H.say('navrhuji'); sfx('scan'); W.subs.zbroj.scanT = 1; focus('cele'); let c = null; try { c = await design(q); } catch (e) { console.warn('oblek', e); } H.thinking = false; if (!F) return; F.busy = false; $('#mode .ap')?.classList.remove('wait'); state('Zbrojnice'); if (!c) return H.say('aiChyba'); const n = list().find(s => s.c.n === c.n) ? c.n + ' II' : c.n; set({ ...c, n }); W.subs.zbroj.in = 0; a().u.uRev.value = 0; sfx('holo'); shock(.5, .5, .8, 1.1); store(C.cur); body(); F.o.win?.('navrhar'); setTimeout(() => F && H.say(`${C.cur.n}. ${C.cur.t}`), 900);
}
export const askSuit = q => F && ask(q);
/** hlasem: „dej mu rohy“, „zeleně“, „překvap mě“ */
function cmd(t) {
  if (/prekvap|nahod/.test(t)) return random(), true; if (/uloz|schovej/.test(t)) return save(), true; if (/zpet o krok|vrat to/.test(t)) return $('#mode .un').click(), true; const d = /(?:navrhni|vymysli|usij|vytvor)(?: mi| nam)? (?:oblek |zbroj )?(?:pro |jako )?(.+)/.exec(t); if (d) return ask(d[1]), true; const p = parse(t); if (p) { set(p); const s = ['helma', 'ramena', 'zada', 'ruce'].find(k => p[k]); focus(s || 'cele'); H.say('upraveno'); return true; }
  if (/hotovo|stop|konec|zpet|dost|zavri/.test(t)) return stop(), true; H.say('zbrojniceNevim'); return true;
}
let R = 0; function frame(dt) {
  if (!F) return; layout(); if (F.yaw !== null) { W.touchT = G.time; if (!W.held && Math.abs(W.vy) < .05) { const d = Math.atan2(Math.sin(F.yaw - W.yaw), Math.cos(F.yaw - W.yaw)); W.yaw += d * (1 - Math.exp(-dt * 4)); } else F.yaw = null; }
  if (F.pop) { F.pop.t += dt / .45; const u = Math.min(1, F.pop.t), k = 1 + Math.sin(u * Math.PI) * .22; a().meshes.forEach(m => { if (m.userData.k === F.pop.k) m.scale.setScalar(k); }); if (u >= 1) F.pop = null; }
  if ((R += dt) > .03) { R = 0; F.st ||= stats(C.cur); F.sh ||= [...F.st]; let ch = !F.dr; F.sh.forEach((v, i) => { const d = F.st[i] - v; if (Math.abs(d) > .02) { F.sh[i] += d * .2; ch = true; } }); const cv = $('#mode .rd'); if (cv && (ch || (F.dr += .03) > 1)) { F.dr = .01; radar(cv, F.sh); } }
}
export function stop(q) { if (!F) return; const f = F; F = null; W.subs.zbroj.view = f.view0; G.sideShift = 0; G.upShift = 0; document.body.classList.remove('making', 'arm'); W.zoomT = 1; W.applyView(); f.o.onStop(q); }
