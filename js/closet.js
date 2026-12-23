// Skříň: co má Golem na sobě, vlastní obleky, náhledy a rozpoznání dílů z řeči.
import * as T from '../lib/three.js';
import { G } from './gfx.js';
import { W } from './world.js';
import { Armor } from './suit.js';
import { mem, B, nd } from './brain.js';
import { SUITS, MODS, SIZES, FIN, PATS, STAT, stats, clean, dress } from './outfit.js';

export const C = { cur: null, own: [] };
export function initCloset() { C.own = (mem.get('skrin', []) || []).slice(0, 12).map(clean); const o = mem.get('oblek', null), p = mem.get('povrch', 'golem'); C.cur = clean(o || SUITS[p] && (p === 'golem' ? SUITS.golem : { ...SUITS.golem, ...pick(SUITS[p], ['a', 'b', 'd', 'g', 'fin']), key: p })); dress(W.subs.zbroj.a, C.cur); }
const pick = (o, k) => Object.fromEntries(k.map(x => [x, o[x]]));
/** obleče Golema a zapamatuje si to */
export function wear(c, save = true) { C.cur = clean(c); dress(W.subs.zbroj.a, C.cur); if (save) keep(); return C.cur; }
export const keep = () => mem.set('oblek', C.cur);
export const list = () => [...Object.entries(SUITS).map(([k, c]) => ({ id: k, c })), ...C.own.map((c, i) => ({ id: 'v' + i, c, own: i }))];
export function store(c) { c = clean(c); const i = C.own.findIndex(o => o.n === c.n); if (i >= 0) C.own[i] = c; else { C.own.push(c); if (C.own.length > 12) C.own.shift(); } mem.set('skrin', C.own); return i < 0; }
export function drop(i) { C.own.splice(i, 1); mem.set('skrin', C.own); }

// ---------- náhledy: zbroj se vyfotí do malého plátna, jedna za snímek
const TW = 132, TH = 168, cache = new Map(), queue = []; let rig = null, on = false;
function setup() { const s = new T.Scene(), a = new Armor({ lo: true }); a.u.uRev.value = 1; a.u.uGlow.value = 1.3; s.add(a.root); s.environment = G.scene.environment; const k = new T.DirectionalLight(0xffffff, 2.4), r = new T.DirectionalLight(0x7fd8ff, 2.6); k.position.set(2, 4, 4); r.position.set(-3, 2, -3); s.add(k, r); a.mat.envMapIntensity = 1.15; const cam = new T.PerspectiveCamera(26, TW / TH, .1, 20), rt = new T.WebGLRenderTarget(TW * 2, TH * 2, { type: T.HalfFloatType, samples: 4 }); return { s, a, cam, rt, buf: new Uint16Array(TW * TH * 16) }; }
const LUT = (() => { const l = new Uint8Array(4096); for (let i = 0; i < 4096; i++) { const x = i / 512; let v = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); v = Math.min(1, Math.max(0, v)); l[i] = 255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055); } return l; })();
function shot(c) {
  const q = rig ||= setup(), { a, s, cam, rt, buf } = q; dress(a, c); a.to('stand'); a.apply(1); a.ex = 0; a.update(.016); if (a.cape) { a.cape.m.visible = true; a.cape.bake(); } a.root.rotation.y = -.5; const tall = c.helma === 'klobouk' ? .10 : c.helma === 'rohy' || c.zada === 'kridla' ? .07 : c.helma === 'antena' ? .06 : 0; cam.position.set(0, 1.42 + tall, 3.05 + tall * 3); cam.lookAt(0, 1.36 + tall, 0); cam.updateMatrixWorld();
  const R = G.renderer, o = R.getRenderTarget(), cc = R.getClearColor(new T.Color()), ca = R.getClearAlpha(), ac = R.autoClear; R.autoClear = true; R.setClearColor(0, 0); R.setRenderTarget(rt); R.render(s, cam); R.readRenderTargetPixels(rt, 0, 0, TW * 2, TH * 2, buf); R.setRenderTarget(o); R.setClearColor(cc, ca); R.autoClear = ac;
  const cv = document.createElement('canvas'); cv.width = TW * 2; cv.height = TH * 2; const x = cv.getContext('2d'), im = x.createImageData(TW * 2, TH * 2), h = T.DataUtils.fromHalfFloat; for (let j = 0; j < TH * 2; j++) for (let i = 0; i < TW * 2; i++) { const p = ((TH * 2 - 1 - j) * TW * 2 + i) * 4, d = (j * TW * 2 + i) * 4; for (let e = 0; e < 3; e++) im.data[d + e] = LUT[Math.min(4095, h(buf[p + e]) * 512 | 0)]; im.data[d + 3] = Math.min(255, h(buf[p + 3]) * 255); } x.putImageData(im, 0, 0); return cv;
}
/** vykreslí náhled do <canvas>, hned nebo až na něj přijde řada */
export function thumb(cv, c) { cv.width = TW * 2; cv.height = TH * 2; const k = JSON.stringify(clean(c)), put = s => cv.getContext('2d').drawImage(s, 0, 0); if (cache.has(k)) return put(cache.get(k)); queue.push([k, clean(c), put]); if (!on) { on = true; W.tick.push(pump); } }
let slow = 0; function pump() { if (!queue.length || G.skip || ++slow % 2) return; const [k, c, put] = queue.shift(); if (!cache.has(k)) { if (cache.size > 60) cache.delete(cache.keys().next().value); cache.set(k, shot(c)); } put(cache.get(k)); }

// ---------- pětiúhelník vlastností
export function radar(cv, v, o = {}) {
  const d = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth || 200, h = cv.clientHeight || 170; if (cv.width !== w * d | 0) { cv.width = w * d; cv.height = h * d; } const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); const cx = w / 2, cy = h / 2 + 7, R = Math.min(w * .185, h * .36), P = (i, r) => [cx + Math.sin(i * 1.2566) * r * R, cy - Math.cos(i * 1.2566) * r * R], css = getComputedStyle(document.documentElement), c1 = css.getPropertyValue('--c1'), c2 = css.getPropertyValue('--c2');
  const poly = f => { x.beginPath(); for (let i = 0; i < 5; i++) x[i ? 'lineTo' : 'moveTo'](...P(i, f(i))); x.closePath(); }; x.strokeStyle = c1; x.lineWidth = 1; for (const k of [1 / 3, 2 / 3, 1]) { x.globalAlpha = k === 1 ? .6 : .22; poly(() => k); x.stroke(); } x.globalAlpha = 1; if (o.vs) { poly(i => o.vs[i] / 10); x.strokeStyle = c1; x.lineWidth = 1.5; x.stroke(); } poly(i => v[i] / 10); x.fillStyle = c2; x.globalAlpha = .32; x.fill(); x.globalAlpha = 1; x.strokeStyle = c2; x.lineWidth = 2; x.stroke();
  x.font = '500 13.5px Saira'; x.fillStyle = '#e2f6ff'; x.textBaseline = 'middle'; for (let i = 0; i < 5; i++) { const [a, b] = P(i, 1.16); x.textAlign = i === 0 ? 'center' : i < 3 ? 'left' : 'right'; x.fillText(`${STAT[i]} ${Math.round(v[i])}`, a, b - (i ? 0 : 4)); }
}
export { stats };

// ---------- řeč: „dej mu rohy“, „bez křídel“, „štíhlou postavu“
const KEY = { helma: { rohy: /\broh/, hreben: /chochol|hreben|cirok/, antena: /anten|radar/, koruna: /korun/, usi: /\busi|kocici/, klobouk: /cylindr|klobouk/ }, ramena: { dela: /\bdel[aoy]?\b|kanon/, rakety: /raket/, trny: /\btrn|ostn|bodlin/, majaky: /majak/ }, zada: { kridla: /kridl|kridel/, trysky: /trysk|batoh/, plast: /plast|peler/, klicek: /klic/ }, ruce: { stit: /\bstit/, cepel: /cepel|\bmec|savl/, vrtak: /vrtak/, panev: /panev|panvi/, rukavice: /rukavic|boxer/ } };
const PKEY = { pruhy: /pruh/, tygr: /tygr/, maskac: /maskac|kamuflaz/, sachy: /sachov/, plameny: /plamen/, lava: /lav[aou]|zhav|praskl/, karbon: /karbon/, cibulak: /cibulak/, kytky: /kytk|kytick|kvet/, puntik: /punt/, noviny: /novin/ }, FKEY = { chrom: /chrom/, perlet: /perlet|duhov/, mat: /\bmat(n|ov|\b)/, keramika: /keramik|porcelan/, kov: /kovov|brousen/, lesk: /leskl|\blesk/ }, ZKEY = { stihla: /stihl|huben|sportovn/, mohutna: /mohutn|svalnat|silnejsi postav|korb/, posvatky: /po svatc|brich|bris|tlust|pupek/, bezna: /normaln\w* postav|bezn\w* postav/ };
const COL = { '#c21a2c': /cerven|rud/, '#2456c8': /modr/, '#1f7a3c': /zelen/, '#e8b81e': /zlut/, '#e2a850': /zlat/, '#e2691e': /oranz/, '#6a3cb4': /fial/, '#e86a9c': /ruzov/, '#15171b': /cern(?!\w* dir)/, '#eef2f4': /bil(a|ou|y|eho|e)\b/, '#8c949c': /sed(a|ou|y|eho|ive)\b/, '#b9c0c8': /stribr/, '#7a4a28': /hned/, '#22b8b0': /tyrkys/ };
/** vrátí změny obleku podle věty, nebo null */
export function parse(t, cur = C.cur) {
  const o = {}, no = /\bbez\b|sundej|odeber|pryc|zrus|odstran/.test(t); for (const s in KEY) for (const k in KEY[s]) if (KEY[s][k].test(t)) o[s] = no ? 'nic' : k; for (const k in PKEY) if (PKEY[k].test(t)) o.pat = no ? 'nic' : k; if (no && /vzor/.test(t)) o.pat = 'nic'; for (const k in FKEY) if (FKEY[k].test(t) && !(k === 'lesk' && /blesk/.test(t))) o.fin = k; for (const k in ZKEY) if (ZKEY[k].test(t)) o.size = k;
  const cl = Object.entries(COL).filter(([, r]) => r.test(t)).sort((a, b) => t.search(a[1]) - t.search(b[1])).map(e => e[0]); if (cl.length) { if (/\boc[ií]|svetl|\bsvit/.test(t)) o.g = cl[0]; else if (/vzor|puntik|pruh|plamen|tygr/.test(t) && cl.length === 1 && !/oblek|zbroj/.test(t)) o.pc = cl[0]; else { o.a = cl[0]; o.key = ''; if (cl[1]) o.b = cl[1]; if (cl[2]) o.pc = cl[2]; } } const n = /cisl\w* (\d{1,2})/.exec(t); if (n) o.num = n[1]; void cur; return Object.keys(o).length ? o : null;
}
/** zadání pro AI: navrhnout oblek z dostupných dílů */
const names = o => Object.entries(o).map(([k, v]) => `${k} (${v.n || v})`).join(', ');
export const DESIGN = () => `Jsi návrhář robotických zbrojí v pražské dílně, s vtipem a vkusem. Uživatel popíše, pro koho nebo jaký oblek chce. Vrať JEN jeden JSON objekt bez dalšího textu:
{"n":"krátké české jméno obleku, nejvýš 24 znaků","t":"jedna vtipná věta o obleku, nejvýš 85 znaků","a":"#rrggbb hlavní plášť","b":"#rrggbb doplňky","g":"#rrggbb svítící části, jasná barva","pc":"#rrggbb barva vzoru a pláště za zády","fin":"povrch","pat":"vzor","size":"postava","helma":"…","ramena":"…","zada":"…","ruce":"…","txt":"nápis na hrudi, nejvýš 10 znaků, nebo prázdné","num":"číslo 0–99 nebo prázdné","w":0 až 1 (opotřebení)}
Povolené hodnoty: fin: ${names(FIN)}. pat: ${names(PATS)}. size: ${names(SIZES)}. ${Object.keys(MODS).map(k => `${k}: ${names(MODS[k])}`).join('. ')}. Vybírej díly, které k zadání opravdu sedí, a výrazné, spolu ladící barvy.`;
export async function design(q) {
  if (B.ai) { const r = await B.ai.ask(DESIGN(), [{ role: 'user', content: `Oblek: ${q.slice(0, 160)}` }], 2500), m = /\{[\s\S]*\}/.exec(r); if (m) { try { const o = JSON.parse(m[0]); return clean({ ...SUITS.golem, ...o, num: o.num === undefined || o.num === null ? '' : String(o.num), key: '' }); } catch { } } }
  // bez AI: díly podle slov, zbytek podle otisku věty
  let h = 7; for (const c of nd(q)) h = (h * 31 + c.charCodeAt(0)) >>> 0; const f = n => { h = (h * 1103515245 + 12345) >>> 0; return (h >>> 8) % n; }, key = (o, p) => f(100) < p ? Object.keys(o)[f(Object.keys(o).length)] : 'nic', hsl = (a, s, l) => '#' + new T.Color().setHSL(a % 1, s, l).getHexString(), a = f(1000) / 1000;
  return clean({ n: q.slice(0, 26).replace(/^\p{L}/u, c => c.toUpperCase()), t: 'Ušitý na míru, bez jediné zkoušky.', a: hsl(a, .55, .35), b: hsl(a + .45, .5, .5), g: hsl(a + .5, 1, .72), pc: hsl(a + .6, .7, .5), d: '#1a1e23', fin: Object.keys(FIN)[f(6)], pat: key(PATS, 60), size: Object.keys(SIZES)[f(4)], helma: key(MODS.helma, 80), ramena: key(MODS.ramena, 60), zada: key(MODS.zada, 80), ruce: key(MODS.ruce, 70), txt: '', num: '', w: 0, key: '', ...parse(nd(q)) });
}

/** poznává se oblek ve větě podle jména? */
export const match = (s, t) => { const w = s.c.n.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/\s+/).filter(x => x.length > 3 && x !== 'golem').map(x => x.slice(0, Math.max(4, x.length - 2))); return w.some(x => t.includes(x)); };
