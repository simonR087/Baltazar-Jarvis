// HUD: oblouk s hologramy, ciferník hlasu, titulky, telemetrie, popisky dílů, hovor a nastavení.
import * as T from '../lib/three.js';
import { G, toScreen } from './gfx.js';
import { W, ORDER } from './world.js';
import { SCHEMES } from './armor.js';
import { SUITS } from './outfit.js';
import { C } from './closet.js';
import { A, sfx } from './audio.js';
import { V } from './voice.js';
import { B, clock, mem, getKey, setKey } from './brain.js';
import { bus } from './bus.js';
import { AW, html as awards } from './awards.js';

const $ = s => document.querySelector(s), TAU = Math.PI * 2, el = (t, a = {}, h) => { const e = document.createElement(t); for (const k in a) k.startsWith('on') ? e.addEventListener(k.slice(2), a[k]) : e.setAttribute(k, a[k]); if (h !== undefined) e.innerHTML = h; return e; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const H = { ask: () => { }, mic: 'off', thinking: false, tele: { mw: 512 } };
export const NAMES = { jadro: ['Orloj', 'tady bydlím já'], zbroj: ['Golem', 'hlína, měď a raketové trysky'], reaktor: ['Tokamak', 'fúze v magnetické kobližce'], kepler: ['Kepler', 'vesmír podle roku 1596'], dira: ['Černá díra', 'parkování zdarma, navždy'], strom: ['Stromeček', 'neopadává'], zeme: ['Země', 'zatím jediná'], teserakt: ['Teserakt', 'krychle s jedním rozměrem navíc'], mesto: ['Město', 'o deset pater výš'], toustovac: ['Toustovač', 'nedráždit'] };
const ICON = {
  let: 'M4 21l10-7 10 7M14 4v17M10 25h8', oblek: 'M9 5l5 2 5-2 5 4-3 4v11H7V13L4 9zM14 11v5M11.5 13.5h5', helma: 'M6 15a8 9 0 0116 0v6l-4 4h-8l-4-4zM9 16l4 2M19 16l-4 2', ruce: 'M10 15V7.5a1.7 1.7 0 013.4 0V13V5.8a1.7 1.7 0 013.4 0V13V7.6a1.7 1.7 0 013.4 0V18c0 4.6-2.8 7-6.4 7-3 0-4.6-1.4-6.4-4.4L5 16.4c1-1.6 2.8-1.5 5 .8',
  hudba: 'M11 21V7l11-2v14M11 21a3 3 0 11-6 0 3 3 0 016 0zM22 19a3 3 0 11-6 0 3 3 0 016 0z', party: 'M5 24l5-13 8 8zM16 8c0-3 3-2 3-5M19 13c2-3 4-1 6-3M21 19l3 1M22 5v.1M12 5v.1', vic: 'M6 9h16M6 14.5h16M6 20h10', okna: 'M4 6h12v9H4zM4 9h12M12 18v4h12v-9h-5M7 19l-3 3', zbr: 'M9 5l5 2 5-2 5 4-3 4v9l-7 3-7-3v-9L4 9zM14 11v7M11 14h6',
};
const ico = k => `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;

// ---------- oblouk ----------
let items = [], spin = 0, mobile = () => innerWidth <= 820 || innerHeight > innerWidth;
export function initHud() {
  const arc = $('#arc'); ORDER.forEach((k, i) => { const b = el('button', { type: 'button', onclick: () => { sfx('click'); H.show(k); }, onpointerenter: () => sfx('hover') }, `<b>${NAMES[k][0]}</b><small>${NAMES[k][1]}</small>`); b.dataset.k = k; arc.append(b); items.push(b); });
  let ws = 0; $('#dial').addEventListener('wheel', e => { e.preventDefault(); if (performance.now() - ws < 260) return; ws = performance.now(); H.next(Math.sign(e.deltaY)); }, { passive: false });
  const side = (p, list) => list.forEach(([k, t, f, x]) => { const b = el('button', { type: 'button', id: 'b-' + k, onclick: () => { sfx('click'); f(); } }, ico(k) + `<span>${t}</span>`); if (x) b.className = 'xt'; $(p).append(b); });
  side('#dl', [['let', 'Let', () => H.ask('leť')], ['oblek', 'Oblek', () => H.ask('oblek na mě')], ['ruce', 'Ruce', () => H.act.hands(!H.handsOn), 1], ['okna', 'Pracovna', () => H.ask('zapni kameru'), 1]]); side('#dr', [['hudba', 'Hudba', () => H.act.music(A.track ? null : 'play')], ['party', 'Posvícení', () => H.ask('posvícení')], ['zbr', 'Zbrojnice', () => H.ask('zbrojnice'), 1], ['vic', 'Povely', () => sheet(), 1]]);
  $('#tnext').onclick = () => { sfx('click'); H.act.music('next'); };
  gauges(); layout(); addEventListener('resize', () => { layout(); ovSize(); }); ovSize(); setInterval(tele, 900); setInterval(time, 1000); time();
  bus.on('subject', n => { layout(); ctx(); callouts(n); log(`${NAMES[n]?.[0] || n} na plošině`); }); bus.on('explode', v => { ctx(); H.callT = v ? 1e9 : 3; }); bus.on('theme', (n, t) => { const r = document.documentElement.style, h = c => '#' + c.toString(16).padStart(6, '0'); r.setProperty('--c1', h(t[0])); r.setProperty('--c2', h(t[1])); });
  bus.on('music', (n, t) => { $('#track').hidden = !n; $('#tname').textContent = t || ''; $('#b-hudba').setAttribute('aria-pressed', !!n); if (n) log(`Hraje ${t}`); }); bus.on('ai', n => { tele(); if (n) log(`Mozek: ${n}`); });
  bus.on('speak', (on, t) => { document.body.classList.toggle('talking', on); clearTimeout(H.subT); if (!on) H.subT = setTimeout(() => $('#sub').classList.add('out'), mobile() ? 60 : 2600); }); bus.on('part', words);
}
export function layout() {
  const cur = ORDER.indexOf(W.cur?.name), n = ORDER.length, m = mobile(); items.forEach((b, i) => {
    const on = i === cur; b.setAttribute('aria-current', on); if (m) { b.style.cssText = ''; if (on) { const a = $('#arc'); a.scrollTo({ left: b.offsetLeft - (a.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); } return; }
    let d = ((i - Math.max(cur, 0)) % n + n) % n; if (d > n / 2) d -= n; const R = 720, s = Math.min(1, innerHeight / 860), ang = d === 0 ? 0 : Math.sign(d) * (Math.abs(d) * 4.3 + (d > 0 ? 3.6 : 1.8)) * s;
    b.style.transform = `translateX(${46 - R}px) rotate(${ang}deg) translateX(${R}px)`; b.style.opacity = d === 0 ? 1 : Math.max(.45, 1 - Math.abs(d) * .16);
  });
}
// ---------- akce k hologramu ----------
export const CTX = {}; const MADE = [['Něco jiného', 'postav něco'], ['Nakreslit', 'chci kreslit'], ['Vyfotit', 'vyfoť hologram']] , CTX0 = { vytvorA: MADE, vytvorB: MADE, dira: [['Hodit tam toustovač', 'hoď toustovač do černé díry'], ['Vypnout gravitaci', 'vypni gravitaci']], strom: [['Štědrý večer', 'štědrý večer'], ['Ať sněží', 'ať sněží'], ['Kde je Ježíšek', 'kde je Ježíšek']], jadro: [['Co umíš', 'co umíš'], ['Okna před kamerou', 'zapni kameru'], ['Vtip', 'řekni vtip'], ['Postav něco', 'postav něco'], ['Kreslit světlem', 'chci kreslit'], ['Laserová harfa', 'laserová harfa'], ['Střelnice', 'střelnice'], ['Vypnout gravitaci', 'vypni gravitaci']], zbroj: [['Zkusit na sobě', 'oblek na mě'], ['Souboj na těle', 'souboj na těle'], ['Dva hráči', 'souboj dvou hráčů'], ['Zbrojnice na sobě', 'zbrojnice na sobě'], ['Ranní hlášení', 'dobré ráno'], ['Zbrojnice', 'zbrojnice'], ['Hangár', 'hangár'], ['Aréna', 'aréna'], ['Zkušebna', 'nárazové zkoušky'], ['Legie', 'nástup legie'], ['Obléct', 'oblékni zbroj'], ['Vystřelit', 'vystřel'], ['Hledí', 'hledí'], ['Rentgen', 'rentgen'], ['Tancuj', 'zatancuj']], reaktor: [['Červené tlačítko', 'autodestrukce']], zeme: [['Praha', 'ukaž Prahu'], ['New York', 'kde leží New York'], ['Tokio', 'kde leží Tokio'], ['Sydney', 'kde leží Sydney']], teserakt: [['Abrakadabra', 'abrakadabra']], mesto: [['Letět nad město', 'leť'], ['Ohňostroj', 'ohňostroj'], ['Blesk', 'blesk']], toustovac: [['Do zásuvky', 'zpátky do zásuvky']] }; Object.assign(CTX, CTX0);
export function ctx() {
  const c = $('#ctx'), n = W.cur?.name; c.textContent = ''; if (!n) return; const ex = !['zeme', 'toustovac'].includes(n) ? [[W.exT > .5 ? 'Složit' : 'Rozložit', W.exT > .5 ? 'slož to' : 'rozlož to']] : [];
  let i = 0; const add = (p, b) => { b.style.setProperty('--i', i++); p.append(b); }; for (const [t, q] of [...ex, ...(CTX[n] || [])]) add(c, el('button', { type: 'button', onclick: () => { sfx('click'); H.ask(q, true); } }, t));
  if (n === 'zbroj') { const p = el('div', { class: 'pal' }); c.append(p); for (const k in SCHEMES) { const s = SCHEMES[k], u = SUITS[k]; add(p, el('button', { type: 'button', class: 'paint', title: s.name, 'aria-label': 'Povrch ' + s.name, 'aria-pressed': C.cur.key === k, style: `--a:${u.a};--b:${u.b}`, onclick: () => { H.act.scheme(k); H.say(k); } }, '<i></i>')); } } c.scrollLeft = 0;
}
// ---------- titulky ----------
function words(t, d, i) {
  const s = $('#sub'); clearTimeout(H.subT); s.classList.remove('out'); s.textContent = ''; const w = t.split(' '), tot = t.length || 1; let k = 0; w.forEach((x, j) => { const e = el('i', {}, esc(x)); s.append(e, j < w.length - 1 ? ' ' : ''); const at = k / tot * d * 930; k += x.length + 1; setTimeout(() => e.classList.add('v'), Math.max(0, at - 60)); });
}
export function you(t) { const y = $('#you'); y.textContent = t; y.classList.add('v'); clearTimeout(H.yT); H.yT = setTimeout(() => y.classList.remove('v'), 4200); }
export function log(t) { const o = $('#log'); o.prepend(el('li', {}, `${esc(t)}<time>${clock()}</time>`)); while (o.children.length > 5) o.lastChild.remove(); }
// ---------- telemetrie ----------
const time = () => { const d = new Date(), h = clock(d); if ($('#hm').textContent !== h) { $('#hm').textContent = h; $('#hm').dateTime = h; $('#date').textContent = d.toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long' }); } };
const GR = [52, 43, 34]; let gv = [];
function gauges() { const g = $('#gauges'), ns = 'http://www.w3.org/2000/svg'; GR.forEach(r => { for (const v of [0, 1]) { const c = document.createElementNS(ns, 'circle'); c.setAttribute('cx', 60); c.setAttribute('cy', 60); c.setAttribute('r', r); if (v) { c.classList.add('v'); const L = TAU * r; c.style.strokeDasharray = L; c.style.strokeDashoffset = L; gv.push([c, L]); } g.append(c); } }); }
export function tele() {
  const f = Math.round(H.fps || 60), mw = H.tele.mw = Math.round(H.tele.mw + (505 + (A.level || 0) * 90 - H.tele.mw) * .5 + Math.random() * 9 - 4.5), vs = V.state === 'load' ? `stahuji ${Math.round(V.prog * 100)} %` : V.state === 'ready' ? 'vlastní' : V.state === 'fail' ? 'zařízení' : 'nahraný';
  const set = (i, k) => gv[i][0].style.strokeDashoffset = gv[i][1] * (1 - Math.min(1, Math.max(0, k))); set(0, f / 60); set(1, mw / 640); set(2, V.state === 'load' ? V.prog : V.state === 'ready' ? 1 : .35);
  $('#gl_list').innerHTML = [['Obraz', f + ' sn/s'], ['Tokamak', mw + ' MW'], ['Hlas', vs], ['Mozek', B.ai?.name || 'místní']].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
}
export const state = t => { $('#state').textContent = t; };
// ---------- plátno: popisky dílů, prstence ----------
let oc, ox, calls = []; const ov = () => $('#ov');
function ovSize() { oc = ov(); const d = Math.min(devicePixelRatio || 1, 2); oc.width = innerWidth * d; oc.height = innerHeight * d; ox = oc.getContext('2d'); ox.setTransform(d, 0, 0, d, 0, 0); }
function callouts(n) { $('#calls').textContent = ''; calls = []; const s = W.subs[n]; H.callT = 9; if (!s?.L) return; s.L.forEach((l, i) => { const a = l.length === 4, e = el('div', { class: 'call' }, `<b>${l[a ? 2 : 0]}</b>${l[a ? 3 : 1]}`); $('#calls').append(e); calls.push({ e, get: a ? () => s.a.world(l[0], l[1]) : () => s.at(l[2]), k: 0, i }); }); }
const col = (k, a) => { const c = getComputedStyle(document.documentElement).getPropertyValue(k).trim(); return c.startsWith('#') ? c + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0') : c.replace(/^rgb\((.*)\)$/, `rgba($1, ${a})`); };
export const css = col;
H.draw = []; let c1 = '#4fd2ff', c2 = '#ff9a3c', cT = 0;
export const rgba = (k, a) => { const v = k === 1 ? c1 : c2; return v[0] === '#' ? v + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0') : v.replace(/\)$/, ` / ${a})`).replace(/^rgb\((\d+), (\d+), (\d+)/, 'rgb($1 $2 $3'); };
export function frameHud(t, dt) {
  if ((cT -= dt) < 0) { cT = .25; const s = getComputedStyle(document.documentElement); c1 = s.getPropertyValue('--c1').trim() || c1; c2 = s.getPropertyValue('--c2').trim() || c2; }
  ox.clearRect(0, 0, innerWidth, innerHeight); const w = innerWidth, h = innerHeight; H.callT = Math.max(0, (H.callT || 0) - dt);
  if (calls.length && W.mode === 'dilna' && !mobile() && !document.body.classList.contains('rm')) {
    const show = H.callT > 0 && W.cur?.in > .95 && !document.body.classList.contains('zen'); document.body.classList.toggle('lab', show); const P = calls.map(c => { const p = toScreen(c.get()); return { c, x: p[0], y: p[1], z: p[2] }; }).sort((a, b) => a.x - b.x), half = Math.ceil(P.length / 2), cx = P.reduce((s, p) => s + p.x, 0) / P.length, off = Math.min(w * .235, 330);
    [P.slice(0, half), P.slice(half)].forEach((L, side) => { L.sort((a, b) => a.y - b.y); const top = h * .2, step = Math.min(118, h * .42 / Math.max(1, L.length - .3)); L.forEach((p, i) => {
      const c = p.c, tx = cx + (side ? off : -off), ty = Math.max(side && tx + 200 > w - 150 ? 128 + i * 44 : 60, top + i * step + (p.y - top - i * step) * .28); c.x = c.x === undefined ? tx : c.x + (tx - c.x) * Math.min(1, dt * 6); c.y = c.y === undefined ? ty : c.y + (ty - c.y) * Math.min(1, dt * 6); c.k += ((show ? 1 : 0) - c.k) * Math.min(1, dt * (show ? 5 - i * .5 : 8)); const k = c.k;
      c.e.className = 'call' + (k > .7 ? ' v' : '') + (side ? '' : ' l'); c.e.style.transform = `translate(${side ? c.x + 8 : c.x - 198}px,${c.y - 13}px)`; if (k < .02) return;
      const mx = side ? c.x - 34 : c.x + 34; ox.lineWidth = 1; ox.strokeStyle = rgba(1, .75 * k); ox.beginPath(); ox.moveTo(p.x, p.y); const q = Math.min(1, k * 1.6), ex = p.x + (mx - p.x) * q, ey = p.y + (c.y - p.y) * q; ox.lineTo(ex, ey); if (k > .6) ox.lineTo(mx + (c.x - mx) * (k - .6) / .4, c.y); ox.stroke(); ox.beginPath(); ox.arc(p.x, p.y, 3.4 * k, 0, TAU); ox.fillStyle = rgba(2, k); ox.fill(); ox.beginPath(); ox.arc(p.x, p.y, 8 + 2 * Math.sin(t * 3 + i), 0, TAU); ox.strokeStyle = rgba(2, .55 * k); ox.stroke();
    }); });
  }
  else document.body.classList.remove('lab');
  if (H.charge > 0) { const [x, y] = H.chargeP, k = Math.min(1, H.charge); ox.lineWidth = 2; ox.strokeStyle = rgba(2, .9); ox.beginPath(); ox.arc(x, y, 34 - k * 8, -Math.PI / 2, -Math.PI / 2 + TAU * k); ox.stroke(); ox.fillStyle = rgba(2, .25 + .5 * k); ox.beginPath(); ox.arc(x, y, 4 + k * 11 + (k >= 1 ? Math.sin(t * 40) * 1.6 : 0), 0, TAU); ox.fill(); }
  for (const f of H.draw) f(ox, t, dt); orb(t, dt); if (A.track) spec();
}
// ---------- ciferník: hlas, poslouchání, přemýšlení ----------
let oL = 0, oS = 0, oT = 0; const sp = new Float32Array(48);
function drawOrb(x, R, t, dt, o = {}) {
  x.save(); x.translate(R, R); const lv = A.level || 0, lis = H.mic === 'on' ? 1 : 0; oL += (lis - oL) * Math.min(1, dt * 7); oT += ((H.thinking ? 1 : 0) - oT) * Math.min(1, dt * 7); oS += ((V.speaking ? 1 : 0) - oS) * Math.min(1, dt * 7); const u = R / 132;
  const g = x.createRadialGradient(0, 0, 0, 0, 0, R * .8); g.addColorStop(0, rgba(2, .26 + lv * .4)); g.addColorStop(.42, rgba(1, .10 + lv * .1)); g.addColorStop(1, rgba(1, 0)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, R * .8, 0, TAU); x.fill();
  const n = 96; x.lineCap = 'butt'; for (let i = 0; i < n; i++) { const a = i / n * TAU - Math.PI / 2, m = Math.abs((i / n * 2 + 1) % 2 - 1), b = Math.min(47, m * 47 | 0); if (i < 48) sp[b] += ((A.spec[2 + b] || 0) / 255 - sp[b]) * Math.min(1, dt * 18); const idle = .06 + .05 * Math.sin(t * 2 + i * .26) * Math.sin(t * .7 - i * .09), run = oT * Math.max(0, 1 - Math.abs(((i / n - t * .9) % 1 + 1) % 1 - .5) * 5), L = (idle + sp[b] ** 1.6 * .95 + run * .6 + oL * .10 * (1 + Math.sin(t * 9 + i * .8))) * 34 * u, r0 = 88 * u; x.strokeStyle = i % 4 ? rgba(lis ? 2 : 1, .55) : rgba(lis ? 2 : 1, .95); x.lineWidth = (i % 4 ? 1.6 : 2.6) * u; x.beginPath(); x.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); x.lineTo(Math.cos(a) * (r0 + 4 * u + L), Math.sin(a) * (r0 + 4 * u + L)); x.stroke(); }
  x.lineWidth = 1.4 * u; x.strokeStyle = rgba(1, .6); x.beginPath(); x.arc(0, 0, 80 * u, 0, TAU); x.stroke(); x.lineWidth = 3 * u; x.strokeStyle = rgba(2, .8); x.beginPath(); x.arc(0, 0, 72 * u, t * (.4 + oT * 5), t * (.4 + oT * 5) + 1.1 + oT); x.stroke(); x.strokeStyle = rgba(1, .8); x.beginPath(); x.arc(0, 0, 72 * u, -t * .3, -t * .3 + .5); x.stroke();
  // šém uprostřed
  const w = (17 + oL * 4 + lv * 7) * u, h = (43 + lv * 13) * u; x.fillStyle = rgba(2, .92); x.shadowColor = rgba(2, 1); x.shadowBlur = (18 + lv * 40 + oL * 14) * u; x.beginPath(); x.roundRect(-w, -h, w * 2, h * 2, w); x.fill(); x.shadowBlur = 0; x.fillStyle = 'rgba(255,248,232,.82)'; x.beginPath(); x.roundRect(-w * .62, -h * .86, w * 1.24, h * 1.72, w * .62); x.fill();
  x.fillStyle = '#0a0f14'; for (let i = -2; i <= 2; i++) x.fillRect(-w * 1.15, i * h * .36 - 1.8 * u + Math.sin(t * 10 + i) * lv * 5 * u, w * 2.3, 3.6 * u); x.restore();
}
function orb(t, dt) { const c = $('#orb canvas'), x = c.getContext('2d'); x.clearRect(0, 0, 264, 264); drawOrb(x, 132, t, dt); const r = $('#ring canvas'); if (r) { const y = r.getContext('2d'); y.clearRect(0, 0, 360, 360); wave(y, t); } }
function wave(x, t) { x.save(); x.translate(180, 180); for (let k = 0; k < 4; k++) { const p = (t * .8 + k / 4) % 1; x.strokeStyle = rgba(1, 1 - p); x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 60 + p * 115, 0, TAU); x.stroke(); } x.fillStyle = rgba(1, .22); x.beginPath(); x.arc(0, 0, 74, 0, TAU); x.fill(); x.rotate(Math.sin(t * 30) * .12 * (Math.sin(t * 4) > 0)); x.strokeStyle = '#eafaff'; x.lineWidth = 7; x.lineJoin = x.lineCap = 'round'; x.stroke(new Path2D('M-30-14c-6 30 26 62 56 56l6-16-18-10-9 8c-9-4-17-12-21-21l8-9-10-18z')); x.restore(); }
function spec() { const c = $('#spec'), x = c.getContext('2d'); x.clearRect(0, 0, 440, 72); for (let i = 0; i < 44; i++) { const v = (A.spec[1 + (i * 1.7 | 0)] || 0) / 255, h = Math.max(2, v * v * 70); x.fillStyle = rgba(i % 11 ? 1 : 2, .5 + v * .5); x.fillRect(i * 10, 72 - h, 6, h); } }
// ---------- odpočet, titul, čipy ----------
export function big(t, cls = 't') { const b = $('#big'); b.className = ''; b.textContent = t; void b.offsetWidth; b.className = cls; }
export function chip(html, ms = 6000) { const d = el('div', {}, html); $('#chips').append(d); if (ms) setTimeout(() => d.remove(), ms); return d; }
const PIP = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] };
export const die = n => chip(`<svg class="die" viewBox="0 0 72 72"><rect x="3" y="3" width="66" height="66" rx="12" fill="#04121bdd" stroke="var(--c1)" stroke-width="2"/>${n ? PIP[n].map(([a, b]) => `<circle cx="${18 + a * 18}" cy="${18 + b * 18}" r="6" fill="var(--c2)"/>`).join('') : '<circle cx="36" cy="36" r="20" fill="none" stroke="var(--c2)" stroke-width="5"/>'}</svg>`, 5000);
// ---------- hovor ----------
export function ring(who, sub) { return new Promise(r => { const d = $('#ring'); d.innerHTML = `<canvas width="360" height="360"></canvas><h2 id="rwho">${esc(who)}</h2><p>${esc(sub)}</p><div><button class="n" type="button">Odmítnout</button><button class="y" type="button">Přijmout</button></div>`; d.hidden = false; const end = v => { clearTimeout(t); d.hidden = true; d.textContent = ''; r(v); }, t = setTimeout(() => end(null), 16000); d.querySelector('.y').onclick = () => end(true); d.querySelector('.n').onclick = () => end(false); H.ringEnd = () => end(null); d.querySelector('.y').focus({ preventScroll: true }); }); }
// ---------- povely a nastavení ----------
const HELP = [['Obleky', ['Oblek na mě', 'Souboj na těle', 'Souboj dvou hráčů', 'Zbrojnice', 'Hangár', 'Aréna', 'Nárazové zkoušky', 'Nástup legie', 'Navrhni oblek pro houbaře', 'Dej Golemovi křídla', 'Obleč se z kufru', 'Obleč se jako nano', 'Přileť z nebe', 'Náhodný oblek']], ['Pracovna před kamerou', ['Zapni kameru', 'Otevři poznámky', 'Otevři kalkulačku', 'Otevři kalendář', 'Otevři lupu', 'Otevři tabuli', 'Otevři hodiny', 'Otevři časovač', 'Otevři radar', 'Otevři okno o Karlu IV.']], ['Kousky', ['Postav sněhuláka', 'Postav kočku', 'Napiš Ahoj Praho', 'Chci kreslit', 'Střelnice', 'Laserová harfa', 'Vypni gravitaci', 'Štědrý večer', 'Hoď toustovač do černé díry']], ['Hologramy', ['Ukaž Golema', 'Ukaž tokamak', 'Ukaž Keplerův vesmír', 'Ukaž černou díru', 'Ukaž zeměkouli', 'Ukaž teserakt', 'Ukaž město', 'Rozlož to', 'Další']], ['Golem', ['Oblékni zbroj', 'Vystřel', 'Hledí', 'Rentgen', 'Naskenuj Golema', 'Zatancuj', 'Nabarvi Golema na zeleno']], ['Velká zábava', ['Leť', 'Let tělem', 'Nasaď mi helmu', 'Zapni ovládání rukama', 'Posvícení', 'Vzpoura', 'Jarní úklid', 'Autodestrukce', 'Abrakadabra']], ['Dílna', ['Pusť hudbu', 'Zhasni světla', 'Červené rozhraní', 'Ohňostroj', 'Ať sněží', 'Vyfoť hologram', 'Diagnostika', 'Zavolej mi', 'Dobrou noc']], ['Baltazar', ['Řekni vtip', 'Dej mi hádanku', 'Předpověz budoucnost', 'Zapiš si koupit mléko', 'Moje poznámky', 'Kolik je hodin', 'Kolik je 12 krát 7', 'Jak daleko je Tokio', 'Nastav minutku na 5 minut', 'Hoď kostkou']]];
/** náhled obrázku s tlačítkem Uložit; v artefaktu ukládá claude.ai */
export function savePanel(c, name, alt, to = document.body) { c.toBlob(b => { const url = URL.createObjectURL(b), d = el('div', { class: 'shot' }, `<img alt="${esc(alt)}" src="${url}"><div><a download="${name}" href="${url}">Uložit</a><button type="button">Zahodit</button></div>`); document.querySelectorAll('.shot').forEach(x => x.remove()); to.append(d); d.querySelector('button').onclick = () => { d.remove(); URL.revokeObjectURL(url); }; const l = d.querySelector('a'); if (window.claude?.use) { l.hidden = true; window.claude.use('downloads').then(D => { if (!D) return; l.hidden = false; l.onclick = e => { e.preventDefault(); D.save({ filename: name, data: b }).catch(() => { }); }; }, () => { }); } }, 'image/jpeg', .92); }
export function sheet(at) {
  const d = $('#sheet'), i = d.querySelector('.in'), art = !!window.claude; sfx('holo'); i.innerHTML = `<h2 id="sh">Co všechno umím</h2><button class="x" type="button" aria-label="Zavřít">×</button><p>Řekněte to, napište to, nebo na to klepněte. ${H.voiceIn ? 'Mluvte po klepnutí na ciferník; potom stačí začít slovem „Baltazare“.' : 'Mluvení v tomhle prohlížeči nejde, psaní ano.'}</p><div class="cols">${HELP.map(([h, l]) => `<div><h3>${h}</h3>${l.map(c => `<button class="c" type="button">${c}</button>`).join('')}</div>`).join('')}
<div><h3>Myš a prsty</h3><p>Tažením otáčíte, kolečkem nebo dvěma prsty přibližujete. Dvojklik hologram rozloží. Podržení nabije pulzomet, puštěním vystřelíte.</p><h3 style="margin-top:14px">Klávesy</h3><p><kbd>mezerník</kbd> mluvit, <kbd>1</kbd> až <kbd>9</kbd> hologramy, <kbd>←</kbd> <kbd>→</kbd> listovat, <kbd>Esc</kbd> zastavit. Písmena jdou rovnou do řádku.</p></div></div>
<h3 class="awh" id="awh">Úspěchy: ${AW.got.size} z ${Object.keys(AW.LIST).length}</h3>${awards()}<div class="set"><div><label for="sad">Jak vám mám říkat</label><input type="text" id="sad" maxlength="24" value="${esc(B.addr)}"><p>Třeba pane, paní, šéfe, kapitáne.</p></div><div><label for="svo">Hlasitost</label><input type="range" id="svo" min="0" max="1" step=".05" value="${A.vol}"></div>
${art ? `<div><label>Mozek</label><p>${B.ai ? 'Na volné otázky odpovídá Claude z vašeho účtu.' : 'Povely zvládám sám. Po povolení budu odpovídat i na volné otázky.'}</p>${B.ai ? '' : '<div class="row"><button class="b p" id="aion" type="button">Připojit Claude</button></div>'}</div><claude-share></claude-share>` : `<div><label for="skey">Klíč k AI (nepovinný)</label><input type="password" id="skey" autocomplete="off" spellcheck="false" placeholder="sk-ant-… nebo klíč z Google AI Studia" value="${getKey() ? '••••••••••••' : ''}"><p>S klíčem odpovídám na cokoliv. Uloží se jen v tomhle prohlížeči a posílá se jen Anthropicu nebo Googlu.</p><div class="row"><button class="b p" id="ksav" type="button">Uložit klíč</button>${getKey() ? '<button class="b" id="kdel" type="button">Smazat</button>' : ''}</div></div>`}</div>`;
  i.querySelector('.x').onclick = () => d.close(); i.querySelectorAll('.c').forEach(b => b.onclick = () => { d.close(); H.ask(b.textContent, true); }); i.querySelector('#sad').onchange = e => { B.addr = e.target.value.trim() || 'pane'; mem.set('osloveni', B.addr); }; i.querySelector('#svo').oninput = e => { A.vol = +e.target.value; mem.set('hlasitost', A.vol); A.setMute(false); };
  const q = s => i.querySelector(s); if (q('#ksav')) q('#ksav').onclick = async () => { const v = q('#skey').value.trim(); if (!v || v.startsWith('•')) return; await setKey(v); d.close(); H.say('aiZap'); }; if (q('#kdel')) q('#kdel').onclick = async () => { await setKey(''); d.close(); }; if (q('#aion')) q('#aion').onclick = async () => { await H.connectAI?.(); d.close(); H.say(B.ai ? 'aiZap' : 'aiChyba'); };
  d.onclick = e => { if (e.target === d) d.close(); }; if (!d.open) d.showModal(); i.scrollTop = at === 'uspechy' ? i.querySelector('#awh').offsetTop - 20 : 0; i.focus?.();
}
