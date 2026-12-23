// Úspěchy: odměny za zkoušení. Pamatují se jen v tomhle prohlížeči.
import { mem, line } from './brain.js';
import { sfx } from './audio.js';
import { bus } from './bus.js';
export const LIST = {
  start: ['Vítejte doma', 'vstoupit do dílny'], pruvodce: ['Průvodce muzeem', 'prohlédnout si všechny hologramy'], monter: ['Zručný montér', 'něco rozložit a zase složit'], krejci: ['Dvorní krejčí', 'obléct Golema'], modni: ['Módní policie', 'vyzkoušet všech osm povrchů'], tanec: ['Taneční parket', 'roztančit Golema'],
  let: ['Pilotní průkaz', 'vzlétnout nad Prahu'], eso: ['Letecké eso', 'nasbírat v letu 5 000 bodů'], helma: ['Z očí do očí', 'nasadit si helmu'], ruce: ['Bez dotyku', 'zapnout ovládání rukama'], telo: ['Šaty dělají člověka', 'obléct si celý oblek před kamerou'], naZivo: ['Obývák jako ring', 'vyhrát souboj na vlastním těle'], drobky: ['Drobky v koberci', 'porazit Lorda Topinkovače u vás doma'], ikaros: ['Ikaros z obýváku', 'sestřelit deset toustovačů při letu tělem'], gardista: ['Dlaně z ohně', 'nastřílet v obleku 3 000 bodů'], okna: ['Pracovna s výhledem', 'otevřít okna před kamerou'], sklenar: ['Sklenář', 'mít otevřených šest oken najednou'], strelec: ['Mistr střelnice', 'nastřílet 3 000 bodů'], kombo: ['Neomylný', 'deset zásahů v řadě na střelnici'],
  malir: ['Světelný mistr', 'dokončit kresbu světlem'], harfa: ['Virtuos', 'zahrát na harfě celou písničku'], stavitel: ['Stavitel', 'nechat si postavit pět věcí'], pero: ['Zlaté pero', 'napsat nápis ve vzduchu'], dira: ['Sběrný dvůr', 'hodit toustovač do černé díry'], gravitace: ['Newton se zlobí', 'vypnout gravitaci'],
  navrhar: ['Módní návrhář', 'uložit vlastní oblek'], satna: ['Rychlá šatna', 'obléct Golema všemi čtyřmi způsoby'], nablyskany: ['Všechno na sebe', 'navěsit na Golema díly na všechna místa'], kurator: ['Kurátor hangáru', 'prohlédnout si deset obleků'], legie: ['Vrchní velitel', 'svolat celou legii'], naraz: ['Zbyl jen šém', 'rozbít Golema na díly'], opravar: ['Zlaté ručičky', 'Golema zase poskládat'],
  duel: ['První krev', 'vyhrát souboj v aréně'], kryt: ['Zeď', 'odrazit úder ve správnou chvíli'], sampion: ['Šampion dílny', 'porazit Lorda Topinkovače'],
  party: ['Do rána bílého', 'vyhlásit Posvícení'], vzpoura: ['Vyjednavač', 'přežít vzpouru toustovače'], cervene: ['Neměli jste to mačkat', 'spustit autodestrukci'], uklid: ['Gruntování', 'provést Jarní úklid'], vanoce: ['Ježíšek existuje', 'zapálit stromeček'], sova: ['Noční sova', 'přijít do dílny po půlnoci'],
};
const got = new Set(mem.get('uspechy', []).filter(k => k in LIST)), seen = new Set(mem.get('videno', [])), paints = new Set(mem.get('laky', [])); let q = [], busy = false;
export const AW = { got, LIST, enabled: true };
export function win(k) { if (!LIST[k] || got.has(k)) return false; got.add(k); mem.set('uspechy', [...got]); q.push(k); pump(); bus.emit('uspech', k); return true; }
function pump() { if (busy || !q.length) return; busy = true; const k = q.shift(), d = document.createElement('div'); d.className = 'award'; d.setAttribute('role', 'status'); d.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><path d="M24 11l3.8 8 8.7 1.1-6.4 6 1.7 8.7L24 30.5l-7.8 4.3 1.7-8.7-6.4-6 8.7-1.1z"/></svg><p><b>${LIST[k][0]}</b>${LIST[k][1]}<small>Úspěch ${got.size} z ${Object.keys(LIST).length}</small></p>`; document.body.append(d); sfx('award'); setTimeout(() => d.classList.add('o'), 4300); setTimeout(() => { d.remove(); busy = false; pump(); }, 4900); }
/** hologramy a povrchy se počítají postupně */
export const saw = (n, all) => { seen.add(n); mem.set('videno', [...seen]); if (all.every(k => seen.has(k))) win('pruvodce'); };
export const paint = (n, all) => { paints.add(n); mem.set('laky', [...paints]); if (all.every(k => paints.has(k))) win('modni'); };
export const html = () => `<div class="aw">${Object.entries(LIST).map(([k, [a, b]]) => `<p class="${got.has(k) ? 'g' : ''}"><b>${a}</b>${b}</p>`).join('')}</div>`;
