// Zbrojnice přímo na těle: díly a barvy se vybírají rukou (nebo prstem) a mění se rovnou na vás.
import { G, flash } from './gfx.js';
import { sfx } from './audio.js';
import { MODS, SIZES, FIN, PATS, randomSuit } from './outfit.js';
import { wear } from './closet.js';
import { sparks } from './fx.js';
import { vec, s2 } from './tryon.js';
import * as T from '../lib/three.js';
const $ = s => document.querySelector(s), cl = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2, COL = ['#4fd2ff', '#ff9a3c'];
const COLORS = [['#c21a2c', 'Červená'], ['#e2691e', 'Oranžová'], ['#e8b81e', 'Žlutá'], ['#e2a850', 'Zlatá'], ['#1f7a3c', 'Zelená'], ['#22b8b0', 'Tyrkys'], ['#2456c8', 'Modrá'], ['#6a3cb4', 'Fialová'], ['#e86a9c', 'Růžová'], ['#eef2f4', 'Bílá'], ['#a9b1ba', 'Stříbrná'], ['#15171b', 'Černá']];
const LIGHTS = [['#4fd2ff', 'Ledová'], ['#ffb34d', 'Jantar'], ['#ff3a5e', 'Rudá'], ['#8dff7a', 'Zelená'], ['#c58bff', 'Fialová'], ['#ffffff', 'Bílá']];
const CATS = [['helma', 'Helma'], ['ramena', 'Ramena'], ['zada', 'Záda'], ['ruce', 'Ruce'], ['a', 'Barva'], ['b', 'Doplňky'], ['g', 'Světla'], ['fin', 'Povrch'], ['pat', 'Vzor'], ['size', 'Postava']];
const opts = k => k === 'g' ? LIGHTS : k === 'a' || k === 'b' ? COLORS : Object.entries(k === 'size' ? SIZES : k === 'fin' ? FIN : k === 'pat' ? PATS : MODS[k]).map(([v, o]) => [v, o.n || o]);

/** b = { F, put, close } z tryon.js */
export function start(b) {
  const { F, put } = b; let cat = 'helma', age = 0; const m = $('#mode'), el = document.createElement('div'); el.className = 'wd';
  el.innerHTML = `<div class="c" role="tablist" aria-label="Co měnit">${CATS.map(([k, n]) => `<button type="button" data-k="${k}">${n}</button>`).join('')}<button type="button" class="rn">Překvap mě</button><button type="button" class="ok">Hotovo</button></div><div class="o" role="group" aria-label="Na výběr"></div>`; m.append(el);
  const hands = F.hs.map(() => ({ x: 0, y: 0, on: false, t: 0, at: null, done: null, free: false }));
  function fill() {
    el.querySelectorAll('.c button[data-k]').forEach(x => x.setAttribute('aria-selected', x.dataset.k === cat)); const o = el.querySelector('.o'), col = cat === 'a' || cat === 'b' || cat === 'g'; o.textContent = '';
    for (const [v, n] of opts(cat)) { const x = document.createElement('button'); x.type = 'button'; x.textContent = n; x.dataset.v = v; if (col) { x.className = 'col'; x.style.setProperty('--c', v); } x.setAttribute('aria-pressed', F.cur[cat] === v); x.onclick = () => set({ [cat]: v, ...(cat === 'a' || cat === 'fin' ? { key: '' } : {}) }, cat); o.append(x); }
  }
  function set(p, k) {
    put(wear({ ...F.cur, ...p })); sfx('clank', 1.2); sfx('servo'); fill(); const a = F.a; a.root.updateMatrixWorld(true); if (MODS[k] && F.cur[k] !== 'nic') a.meshes.filter(q => q.userData.k === 'm_' + k && q.visible).forEach(q => sparks(q.getWorldPosition(new T.Vector3()), 0xffc27a, 16)); else sparks(a.world('reactor', '', new T.Vector3()), 0xbfeeff, 30);
  }
  el.querySelectorAll('.c button[data-k]').forEach(x => x.onclick = () => { sfx('click'); cat = x.dataset.k; fill(); }); el.querySelector('.rn').onclick = () => { sfx('holo'); flash(.25); set(randomSuit(), 'all'); }; el.querySelector('.ok').onclick = () => { sfx('click'); b.close(); };
  fill(); document.body.classList.add('ward');
  return {
    cat: () => cat, hands, set,
    refresh: fill,
    /** ukazovátka: rozpažená ruka dosáhne na kraj obrazovky bez ohledu na to, jak daleko stojíte */
    draw(x, t, dt) {
      age += dt; const d = 2 * Math.tan(G.cam.fov * Math.PI / 360), seen = F.t - F.seen < .6;
      for (const h of F.hs) {
        const q = hands[h.i]; q.on = seen && h.on; let hit = null;
        if (q.on) {
          const u = G.H / (d * Math.max(.4, -vec.S.z)) * .52 * F.w, p = s2(h.pos), sh = s2(h.A0 || vec.S), nx = (p[0] - sh[0]) / u, ny = (sh[1] - p[1]) / u, X = cl(G.W * (.5 + nx * .72), 6, G.W - 6), Y = cl(G.H * (.5 - ny * .64), 6, G.H - 6), k = q.x || q.y ? 1 - Math.exp(-dt * 14) : 1; q.x += (X - q.x) * k; q.y += (Y - q.y) * k;
          const e = document.elementFromPoint(q.x, q.y); hit = e?.closest?.('.wd button') || null;
        } else q.x = q.y = 0;
        // po otevření se nic nevybere, dokud ruka aspoň jednou nestojí mimo dlaždice
        if (age > .7 && !hit && q.on) q.free = true; if (hit !== q.at) { q.at = hit; q.t = 0; if (hit && q.free) sfx('hover'); } if (hit !== q.done) q.done = null;
        if (hit && q.free && q.done !== hit) { q.t += dt / .9; if (q.t >= 1) { q.t = 0; q.done = hit; const key = hit.dataset.k || hit.dataset.v || hit.className; hit.click(); if (!F.ward) return; q.at = q.done = el.querySelector(`[data-k="${key}"],[data-v="${key}"]`) || (hit.isConnected ? hit : null); } }
      }
      el.querySelectorAll('button').forEach(e => e.classList.toggle('hov', hands.some(q => q.on && q.at === e)));
      for (const h of F.hs) { const q = hands[h.i]; if (!q.on) continue; x.lineWidth = 5; x.strokeStyle = '#02060acc'; x.beginPath(); x.arc(q.x, q.y, 20, 0, TAU); x.stroke(); x.lineWidth = 3; x.strokeStyle = COL[h.i]; x.beginPath(); x.arc(q.x, q.y, 20, 0, TAU); x.stroke(); x.fillStyle = COL[h.i]; x.beginPath(); x.arc(q.x, q.y, 5, 0, TAU); x.fill(); if (q.t > 0) { x.lineWidth = 6; x.strokeStyle = '#fff'; x.beginPath(); x.arc(q.x, q.y, 27, -TAU / 4, -TAU / 4 + TAU * Math.min(1, q.t)); x.stroke(); } }
    },
    end() { el.remove(); document.body.classList.remove('ward'); }
  };
}
