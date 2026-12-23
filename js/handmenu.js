// Ruční menu: hlavní panel přerovnaný do velkých dlaždic bez mezer. Ruka vždycky míří na nejbližší z nich.
import { G } from './gfx.js';
import { W, ORDER } from './world.js';
import { H, NAMES, CTX } from './hud.js';
import { A, sfx } from './audio.js';
const I = {
  jadro: 'M14 3a11 11 0 100 22 11 11 0 000-22zM14 7v7l5 3M14 3v2M14 23v2M3 14h2M23 14h2', zbroj: 'M6 13a8 9 0 0116 0v7l-4 5h-8l-4-5zM9.5 15l3.5 2M18.5 15l-3.5 2M12 21h4', reaktor: 'M14 9c6 0 11 2.2 11 5s-5 5-11 5S3 16.8 3 14s5-5 11-5zM14 12.500c2 0 4 .6 4 1.500s-2 1.5-4 1.5-4-.6-4-1.5 2-1.5 4-1.500zM14 9V5M14 23v-4', kepler: 'M14 12a2 2 0 100 4 2 2 0 000-4zM14 7a7 7 0 100 14 7 7 0 000-14zM14 2.500a11.5 11.5 0 100 23 11.5 11.5 0 000-23zM21 14h.1M8 5h.1', dira: 'M14 9a5 5 0 100 10 5 5 0 000-10zM9 14H2M26 14h-7M7 9c3-5 11-5 14 0M7 19c3 5 11 5 14 0', strom: 'M14 3l6 8h-3l5 7H6l5-7H8zM14 18v7', zeme: 'M14 3a11 11 0 100 22 11 11 0 000-22zM3 14h22M14 3c-6 6-6 16 0 22M14 3c6 6 6 16 0 22', teserakt: 'M4 9h13v13H4zM11 5h13v13H11zM4 9l7-4M17 9l7-4M17 22l7-4M4 22l7-4', mesto: 'M3 25h22M5 25V13h5v12M10 25V6l4-3 4 3v19M18 25V11h5v14M14 9v.1M14 14v.1', toustovac: 'M4 12c0-3 2-4 4-4h12c2 0 4 1 4 4v10H4zM9 8V4h10v4M24 14h2v4M7 22v3M21 22v3',
  oblek: 'M9 5l5 2 5-2 5 4-3 4v11H7V13L4 9zM14 11v5M11.5 13.500h5', souboj: 'M5 5l12 12M23 5L11 17M8 20l-3 3M20 20l3 3M14 21l-5-5M14 21l5-5', kridla: 'M14 8a2.500 2.500 0 100-5 2.500 2.500 0 000 5zM2 12l12 1 12-1M14 13v7M14 20l-4 6M14 20l4 6', okna: 'M4 6h12v9H4zM4 9h12M12 18v4h12v-9h-5', strel: 'M14 6a8 8 0 100 16 8 8 0 000-16zM14 2v7M14 19v7M2 14h7M19 14h7', kresl: 'M5 23l2-6L19 5l4 4-12 12zM16 8l4 4', harfa: 'M7 24V4c8 0 14 6 14 14l-14 6zM11 6v16.500M15 8.500V21', hudba: 'M11 21V7l11-2v14M11 21a3 3 0 11-6 0 3 3 0 016 0zM22 19a3 3 0 11-6 0 3 3 0 016 0z', party: 'M5 24l5-13 8 8zM16 8c0-3 3-2 3-5M19 13c2-3 4-1 6-3M22 5v.1', vtip: 'M14 3a11 11 0 100 22 11 11 0 000-22zM9 16c2 5 8 5 10 0M10 10.500v.1M18 10.500v.1', mic: 'M14 3a4 4 0 014 4v6a4 4 0 01-8 0V7a4 4 0 014-4zM6 13a8 8 0 0016 0M14 21v4', off: 'M7 7l14 14M21 7L7 21',
};
const ico = k => I[k] ? `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="${I[k]}"/></svg>` : '';
// spouští něco, co ruce neovládnou (celoobrazovkové režimy pro myš a klávesnici) → v ručním menu nejsou
const NE = /^(oblek na mě|souboj na těle|let tělem|zbrojnice|hangár|aréna|nárazové zkoušky|nástup legie|leť|postav něco|vyfoť hologram|autodestrukce|zapni kameru|chci kreslit|laserová harfa|střelnice)$/;
let R = null, key = '', act = null;
const go = q => () => H.ask(q, true);
function rows() {
  const n = W.cur?.name, c = []; if (n && !['zeme', 'toustovac'].includes(n)) c.push([W.exT > .5 ? 'Složit' : 'Rozložit', '', go(W.exT > .5 ? 'slož to' : 'rozlož to')]); if (n === 'zbroj') c.push(['Zkusit na sobě', '', () => act.tryon()], ['Další oblek', '', () => act.nextSuit()]); for (const [t, q] of CTX[n] || []) if (!NE.test(q) && c.length < 8) c.push([t, '', go(q)]);
  return [c, ORDER.map(k => [NAMES[k][0], k, () => H.show(k), k === n]), [['Oblek na mě', 'oblek', () => act.tryon()], ['Souboj', 'souboj', () => act.duel()], ['Let tělem', 'kridla', () => act.fly()], ['Okna', 'okna', () => act.desk()], ['Střelnice', 'strel', go('střelnice')], ['Kreslit', 'kresl', go('chci kreslit')], [A.track ? 'Ztlumit' : 'Hudba', 'hudba', () => act.music(A.track ? null : 'play')], ['Posvícení', 'party', go('posvícení')], [H.mic === 'on' ? 'Poslouchám' : 'Mluvit', 'mic', () => document.querySelector('#orb').click(), H.mic === 'on'], ['Vypnout ruce', 'off', () => act.hands(false)]]];
}
/** přestaví jen když se něco změnilo, ať dlaždice nemizí pod rukou */
export function sync(a) {
  act = a; const k = [W.cur?.name, W.exT > .5, !!A.track, H.mic === 'on', innerWidth, innerHeight].join(); if (R && k === key) return false; key = k; if (!R) { R = document.createElement('nav'); R.id = 'rm'; R.setAttribute('aria-label', 'Ruční menu'); document.body.append(R); document.body.classList.add('rm'); }
  rows().forEach((r, i) => { let d = R.children[i]; if (!d) { d = document.createElement('div'); R.append(d); } d.style.setProperty('--n', r.length || 1); r.forEach(([t, ic, f, cur], j) => { let b = d.children[j]; if (!b) { b = document.createElement('button'); b.type = 'button'; d.append(b); } const h = ico(ic) + `<span>${t}</span>`; if (b.dataset.h !== h) { b.innerHTML = h; b.dataset.h = h; } b.onclick = () => { sfx('click'); f(); }; if (cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); while (d.children.length > r.length) d.lastChild.remove(); });
  const q = R.offsetHeight / innerHeight; G.upShift = Math.min(.26, q * .5 - .02); const fit = Math.min(1, 1.12 - q); if (fit !== W.fit) { W.fit = fit; W.applyView(); } return true;
}
export function close() { if (!R) return; R.remove(); R = null; key = ''; document.body.classList.remove('rm'); G.upShift = 0; W.fit = 1; if (W.mode === 'dilna') W.applyView(); }
export const on = () => !!R;
/** nejbližší dlaždice; ta současná má náskok, aby výběr na hraně nepřeskakoval */
export function at(x, y, cur) { if (!R) return null; const t = R.getBoundingClientRect(); if (y < t.top - (cur ? 46 : 18)) return null; let b = null, bd = 1e9; for (const e of R.querySelectorAll('button')) { const r = e.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)) - (e === cur ? Math.min(20, r.width * .1) : 0); if (d < bd) { bd = d; b = e; } } return b; }
