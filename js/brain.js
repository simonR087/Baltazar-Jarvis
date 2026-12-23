// Mozek: místní povely (bez internetu) a volitelně AI. Akce provádí objekt ACT z main.js.
import { L } from './lines.js';
import { bus } from './bus.js';
const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem('baltazar-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('baltazar-' + k, JSON.stringify(v)); } catch { } } };
export { mem };
export const B = { addr: mem.get('osloveni', 'pane'), act: {}, ai: null, last: 0, hist: [], timers: [] };
export const nd = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\d+\-*/:.,%()^√× ]/gu, ' ').replace(/\s+/g, ' ').trim();
const cap = s => s[0].toUpperCase() + s.slice(1), bag = {};
export const fill = s => cap(s.replaceAll('{p}', B.addr));
/** náhodná replika bez opakování */
export function line(k) { const a = L[k]; if (!a) return k; let b = bag[k]; if (!b?.length) { b = bag[k] = a.map((_, i) => i).sort(() => Math.random() - .5); if (b.length > 1 && b[b.length - 1] === bag['_' + k]) b.unshift(b.pop()); } const i = b.pop(); bag['_' + k] = i; return fill(a[i]); }

// ---------- výpočty ----------
const NUM = { nula: 0, jedna: 1, jeden: 1, dva: 2, dve: 2, tri: 3, ctyri: 4, pet: 5, sest: 6, sedm: 7, osm: 8, devet: 9, deset: 10, jedenact: 11, dvanact: 12, trinact: 13, ctrnact: 14, patnact: 15, sestnact: 16, sedmnact: 17, osmnact: 18, devatenact: 19, dvacet: 20, tricet: 30, ctyricet: 40, padesat: 50, sedesat: 60, sedmdesat: 70, osmdesat: 80, devadesat: 90, sto: 100, dveste: 200, tisic: 1000, milion: 1e6, dvema: 2, tremi: 3, ctyrmi: 4, peti: 5, sesti: 6, sedmi: 7, osmi: 8, deviti: 9, deseti: 10, dvaceti: 20, stem: 100 };
const words2num = s => { const out = []; let cur = null, m = 0; for (const w of s.split(' ')) { if (w in NUM) { const v = NUM[w]; if (v === 1000 || v === 1e6) { m += (cur ?? 1) * v; cur = 0; } else if (v === 100 && cur && cur < 10) cur *= 100; else cur = (cur ?? 0) + v; } else if (/^sta$|^set$/.test(w) && cur) cur *= 100; else { if (cur !== null) { out.push(m + cur); cur = null; m = 0; } out.push(w); } } if (cur !== null) out.push(m + cur); return out.join(' '); };
export function calc(t) {
  let s = words2num(t.replace(/(\d) (\d{3})\b/g, '$1$2')); s = s.replace(/krat|×|\bx\b/g, '*').replace(/deleno|lomeno/g, '/').replace(/\bplus\b/g, '+').replace(/\bminus\b/g, '-').replace(/odmocnina (z |ze )?/g, '√').replace(/na druhou/g, '^2').replace(/na treti/g, '^3').replace(/\bna\b/g, '^').replace(/(\d+(?:[.,]\d+)?) ?(%|procent\w*) z(e)? ?/g, '$1/100*').replace(/,/g, '.').replace(/\bpi\b/g, '3.14159265359').replace(/[^\d+\-*/().^√ ]/g, '').replace(/\s/g, '');
  if (!/\d/.test(s) || !/[+\-*/^√]/.test(s.slice(1) + (s[0] === '√' ? '√' : ''))) return null; let i = 0;
  const atom = () => { if (s[i] === '(') { i++; const v = add(); if (s[i] === ')') i++; return v; } if (s[i] === '-') { i++; return -atom(); } if (s[i] === '√') { i++; return Math.sqrt(pow()); } const m = /^\d+(\.\d+)?/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return +m[0]; }, pow = () => { const a = atom(); if (s[i] === '^') { i++; return a ** pow(); } return a; }, mul = () => { let a = pow(); while (s[i] === '*' || s[i] === '/') { const o = s[i++], b = pow(); a = o === '*' ? a * b : a / b; } return a; }, add = () => { let a = mul(); while (s[i] === '+' || s[i] === '-') { const o = s[i++], b = mul(); a = o === '+' ? a + b : a - b; } return a; };
  try { const v = add(); return i === s.length ? v : null; } catch { return null; }
}
const fmt = v => Number.isInteger(v) && Math.abs(v) < 1e15 ? v.toLocaleString('cs-CZ').replace(/\u00a0/g, ' ') : String(+v.toPrecision(6)).replace('.', ',');

const pl = (n, a, b, c) => n === 1 ? a : n > 1 && n < 5 ? b : c, DAY = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'], MON = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
export const clock = (d = new Date()) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
function until(m, d) { const n = new Date(), t = new Date(n.getFullYear(), m, d); const a = new Date(n.getFullYear(), n.getMonth(), n.getDate()); if (t < a) t.setFullYear(t.getFullYear() + 1); return Math.round((t - a) / 864e5); }

// ---------- povely ----------
const SUB = [['dira', /cern\w* d[ie]r|\bdir[auy]\b|singularit/], ['strom', /strom(ek|ec)|jedlick/], ['zbroj', /zbroj|oblek|brneni|golem|suit|armor/], ['reaktor', /reaktor|tokamak|fuz[ei]/], ['kepler', /kepler|vesmir|slunec|planety|soustav/], ['zeme', /zem[ei]|planet|globus|svet\b|mapa|mapu|zemekoul/], ['teserakt', /tes?ser?akt|tesseract|ctvrt\w* rozmer|hyperkrych|krychl/], ['mesto', /(?<!hlavni )mest[oa]|\bhrad|\bmost\b|staromest/], ['jadro', /jadr|sebe|baltazar|orloj|domu|zpet|vychoz/]];
export const CITY = { praha: [14.43, 50.08, 'Praha'], brno: [16.61, 49.19, 'Brno'], ostrava: [18.29, 49.82, 'Ostrava'], bratislava: [17.11, 48.15, 'Bratislava'], londyn: [-.13, 51.5, 'Londýn'], pariz: [2.35, 48.86, 'Paříž'], berlin: [13.4, 52.52, 'Berlín'], viden: [16.37, 48.21, 'Vídeň'], rim: [12.5, 41.9, 'Řím'], madrid: [-3.7, 40.42, 'Madrid'], 'new york': [-74, 40.71, 'New York'], 'los angeles': [-118.24, 34.05, 'Los Angeles'], tokio: [139.69, 35.69, 'Tokio'], peking: [116.4, 39.9, 'Peking'], sydney: [151.2, -33.87, 'Sydney'], rio: [-43.2, -22.9, 'Rio de Janeiro'], kahira: [31.24, 30.04, 'Káhira'], dubaj: [55.3, 25.2, 'Dubaj'], moskva: [37.62, 55.75, 'Moskva'], bombaj: [72.88, 19.08, 'Bombaj'], singapur: [103.8, 1.35, 'Singapur'], soul: [126.98, 37.57, 'Soul'], reykjavik: [-21.9, 64.15, 'Reykjavík'], 'kapske mesto': [18.42, -33.92, 'Kapské Město'], sibir: [105, 62, 'Sibiř'], antarktida: [0, -80, 'Antarktida'], plzen: [13.38, 49.75, 'Plzeň'], olomouc: [17.25, 49.59, 'Olomouc'], liberec: [15.06, 50.77, 'Liberec'] };
const cityIn = t => { for (const k in CITY) { const st = k.replace(/[aey]$/, ''); if (new RegExp('\\b' + st + (st.length < 4 ? '(a|e|u|y)?\\b' : '')).test(t)) return CITY[k]; } return null; };
export const dist = (a, b) => { const r = Math.PI / 180, x = Math.sin((b[1] - a[1]) * r / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin((b[0] - a[0]) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
const SCH = [['stribro', /stribr|kutn|chrom/], ['uhel', /ostrav|uhl|uhel|sed(a|ou|y|eho)\b/], ['petrin', /petrin|noc|cern|nevidit|tajn/], ['snezka', /snezk|bil(a|ou|y|eho)|ledov|modr/], ['sumava', /sumav|zelen/], ['kaplicka', /kaplic|(cel\w* )?(ze )?zlat/], ['levandule', /levandul|fial|ruzov/], ['golem', /puvodni|hlin|klasik|klasick|med(en|i\b)/]];
const THM = [['vzpoura', /cerven/], ['smrk', /zelen|smrk/], ['jantar', /zlat|zlut|oranz|jantar/], ['serik', /fial|ruzov|serik/], ['jinovatka', /bil|led|jinovat/], ['klasik', /modr|vychoz|normal|puvodni|klasi/]];

const HAD = ['stin', 'dira|jama|dire', 'ozven', 'budoucnost|zitrek|zitra', 'hodin|orloj', 'rucnik|osusk'];
/** [vzor, funkce(t, shoda) → replika (klíč nebo text) | null] – první shoda vyhrává */
const R = [
  [/^(stop|ticho|mlc|bud ticho|zmlkni|sklapni|dost|prestan)( mluvit| kecat)?$/, a => { a.hush(); return a.stopAll() ? null : ''; }],
  // obleky
  [/(navrhn|vymysl|usij|usit|vytvor|udelej|sestav)\w* (mi |nam |si )?(novy |vlastni )?(oblek|zbroj|brneni) (pro |jako |ve stylu |na )?\S/, (a, t, raw) => { const m = /(?:oblek|zbroj|brn[eě]n[ií])\s+(.+)/iu.exec(raw); if (!m) return undefined; a.design(m[1].replace(/^(pro|jako)\s+/i, '').replace(/[.!?]+$/, '')); return null; }],
  [/(nahodn|prekvap|vylosuj)\w*.*(oblek|zbroj)|(oblek|zbroj).*nahodn/, a => { a.randomSuit(); return null; }],
  [/zbrojnic|\bsatn(a|y|u|ik|iku)\b|(uprav|navrhn|vylad|predel|prestav|vytvor|vymysl)\w* (si |mi )?(vlastni |novy )?(golem|zbroj|oblek|brneni)/, a => { a.armory(); return null; }], [/hangar|sbirk\w* (oblek|zbroj)|(vsechny|jake|moje) (oblek|zbroj)|ukaz (mi )?(oblek[yu]|zbroje)\b/, a => { a.hangar(); return null; }],
  [/\baren[aeuy]|souboj|zapas|\bduel|\bbojuj|poper|\bbox(uj|ovat)?\b/, a => { a.arena(); return null; }], [/naraz|crash|kovadlin|rozbi(j|t)\w* (golem|zbroj|oblek)|(zkous|test)\w* (golem|zbroj|oblek|pevnost|odolnost)/, a => { a.crash(); return null; }], [/\blegi[eio]|nastup|svolej|armad/, a => { a.legion(); return null; }],
  [/kufr/, a => { a.assemble('kufr'); return null; }], [/\bnano/, a => { a.assemble('nano'); return null; }], [/z nebe|ze stropu|z oblohy|prilet/, a => { a.assemble('nebe'); return null; }],
  [/(oblek|zbroj|golem\w*|pancir) (\w+ )?na (me|mne|sebe|sobe|telo|moje telo)\b|na (sebe|sobe|me|mne|telo) (\w+ )?(oblek|zbroj|golem)|(oblec|oblekn|obleknout|obleci|nasad|navlec|zkus|vyzkous|zkouse|vyzkouse)\w* (me|mi|si|mne|na me)( \w+)? (do )?(\w+ )?(oblek|zbroj|golem|brnen|pancir)|(zkous|vyzkous|zkus)\w* (\w+ )?(cel\w+ )?(oblek|zbroj)|cel\w+ oblek|(chci|zapni) (byt )?(golem|v obleku|strilet rukama)|strile\w* rukama/, (a, t) => { a.tryon(); return null; }],
  [/^(vezmi|vem|oblec|oblekni|obleci|nasad|zkus|chci|dej)\b/, (a, t) => !/\b(tema|rozhrani|helmu)\b/.test(t) && a.takeSuit(t) ? 'oblekVzit' : undefined],
  [/golem|\bmu\b|oblek|zbroj|sundej|odeber/, (a, t) => !/^(ukaz|zobraz|postav|kdo|co|proc|jak)\b/.test(t) && a.outfit(t) ? 'upraveno' : undefined],
  // nové kousky
  [/(vypni|zrus|bez|odpoj|vypnout|nulov\w*) (tu |ta )?gravitac|antigravitac|stav beztize|beztiz/, a => a.gravity(true) ? 'gravitace' : 'uzTady'], [/(zapni|vrat|obnov|pust) (tu )?gravitac/, a => a.gravity(false) ? 'gravitaceZap' : 'gravitaceOk'],
  [/^(napis|vypis|napsat)\b/, (a, t, raw) => { const m = /(?:napi[sš]|vypi[sš]|napsat)\s+(?:mi\s+|n[aá]pis\s+|do vzduchu\s+)*(.+)/iu.exec(raw); if (!m) return 'napisCo'; a.write(m[1].replace(/[„“"]/g, '')); return 'napis'; }],
  [/^(postav|vyrob|vytvor|vymodeluj|sestroj|vytiskni|nakresli|stvor|vykouzli)\b(?! (se|zbroj|golem|svetl))/, (a, t, raw) => { if (/strom/.test(t)) return a.show('strom') ? 'strom' : 'uzTady'; const w = t.replace(/^\S+ ?(mi |nam |tam |sem |nejak\w* |hologram |model )*/, ''), r = raw.replace(/[.,!?]+$/, '').split(/\s+/).slice(-Math.max(1, w.split(' ').length)).join(' '); return a.build(/^(neco|cokoli\w*|nahodn\w*)?( jineho)?$/.test(w) ? '' : r); }],
  [/^(udelej|uvar|natoc|dej|prines|chci|ukaz|zobraz|hologram)\b/, (a, t, raw) => a.known(t) && !/fotk|snimek|hlavni/.test(t) && !(/^(ukaz|zobraz)/.test(t) && /\bhrad|robot/.test(t)) ? a.build(raw) : undefined],
  [/^(kaf[eu]|kavu|pivo|dort|svacinu?)$/, (a, t) => a.build(t === 'svacina' || t === 'svacinu' ? 'dort' : t)], [/kresl|malov|svetlomalb/, a => { a.draw(); return null; }, 1], [/strelnic|\btrenin|cvicist|trenovat/, a => { a.range(); return null; }], [/harf|theremin|(zahraj|hrat) si|klavir|pian[oa]|hudebni nastroj/, a => { a.harp(); return null; }, 1],
  [/(vyfot|foto|snimek|screenshot)(?!.*(\bme\b|\bmne|oblicej|helm))(?!.*selfie)/, a => { a.photo(); return 'fotka'; }, 1],
  [/(hod|vhod|strc|nakrm|posli).*(toust|dir)|spaget/, a => { a.feed(); return null; }], [/uspech|odznak|achievement|trofej/, a => { a.awards(); return 'uspechy'; }, 1],
  [/(kde|sleduj|najdi|vidis).*(jezis|santa)/, a => { a.city([14.43, 50.08]); return 'jezisek'; }], [/cepic/, a => a.hat() ? 'cepice' : 'cepiceVyp', 1], [/\bsn(ih|eh)\b(?!ul)|snezi|snezen|vanic/, a => a.snow() ? 'snih' : 'snihVyp', 1],
  [/hadank/, () => { B.riddle = Math.random() * L.hadanka.length | 0; return L.hadanka[B.riddle]; }], [/vestb|predpovez|budoucnost|horoskop|osud/, a => { a.oracle(); return 'vestba'; }, 1],
  [/^(zapis|poznamenej|zapamatuj)( si)?\b/, (a, t, raw) => { const m = /(?:zapi[sš]|poznamenej|zapamatuj)(?:\s+si)?[,:]?\s+(.{2,140})/iu.exec(raw); if (!m) return 'poznamkaCo'; const n = mem.get('poznamky', []); n.push(m[1].trim()); mem.set('poznamky', n.slice(-20)); return 'poznamka'; }],
  [/(smaz|vymaz|zahod).*poznam/, () => { mem.set('poznamky', []); return 'poznamkySmaz'; }], [/^(?!otevri|zobraz).*poznamk|co mam zapsan|na co (jsem|mam) (zapom|mysl)/, () => { const n = mem.get('poznamky', []); return n.length ? `Mám tu ${n.length} ${pl(n.length, 'poznámku', 'poznámky', 'poznámek')}. ${n.slice(-4).map(x => cap(x)).join('. ')}.` : 'poznamkyNic'; }],
  [/autodestruk|sebedestruk|znic se|vybuchni|cervene tlacitko|cervenym tlacitk|tlacitko/, a => { a.destruct(); return null; }],
  [/zrus|abort|prerus/, a => a.stopAll() ? null : 'ok'],
  [/posvicen|(domaci )?(party\b|parba|oslav)|veselic/, a => { a.party(); return null; }],
  [/jarni\w* uklid|\buklid|uklid|znic (vsechny )?(zbroj|golem)/, a => { a.cleanSlate(); return null; }],
  [/vzpour|vzbur|(zapni|pust|osvobod) toust/, a => { a.uprising(); return null; }], [/abrakadabra|kouzl|caruj|hokus|lusk/, a => { a.magic(); return null; }],
  [/ohnostroj|silvestr|rachejtl/, a => { a.fireworks(); return 'silvestr'; }], [/^(vesele |stastne |stastne a vesele )?vanoce$|stedry vecer|koled|vanocni|rozsvit strom|zapal strom|protokol vanoc|(spust|zapni|zacni) vanoc/, a => { a.xmas(); return null; }],
  [/kdy (jsou|budou) vanoce|do vanoc|do stedreho/, () => { const n = until(11, 24); return n ? `Do Štědrého dne ${pl(n, 'zbývá', 'zbývají', 'zbývá')} ${n} ${pl(n, 'den', 'dny', 'dní')}, {p}. Dárky zatím nemáte, že?` : 'Štědrý den je dnes, {p}. Kapra jsem naprogramoval.'; }],
  [/\blet\b|letat|poletim|poletej|letov|vzletn|start\w* let|zaletej|proletnout|litat/, (a, t) => { if (/jak dlouho|jak daleko|kolik/.test(t)) return undefined; a.flight(); return null; }],
  [/zrcadl|nasad\w* (mi )?(helm|prilb|masku)|helm\w* na|selfie|muj oblicej|vyfot/, a => { a.mirror(); return null; }],
  [/(vypni|konec|zrus) (ovladani )?ru(k|ce)|(vypni|ukonci) kamer/, a => { a.hands(false); return null; }], [/ovladani rukama|gest[ay]?\b|rukama|(zapni|spust|pust) ruce/, a => { a.hands(true); return null; }],
  [/(zapni|spust|otevri|pust) (mi )?(tu )?(kamer|pracovn)|^(kamera|pracovna)$|prac\w* s okn|okna pred kamer|do pracovny/, a => { a.desk(); return null; }],
  [/^(otevri|zobraz|ukaz|chci|dej)\b.*\bokn[oa]\b|^(otevri|zobraz)\b/, (a, t, raw) => { if (!/\bokn[oa]\b/.test(t) && !a.findWin?.(t)) return undefined; a.desk(raw); return null; }],
  [/oblec|oblekn|poskladej|slozit (zbroj|golem)|sestav|ozivi?t? golem|oziv|nasad (si )?zbroj|zbroj na me/, a => { a.assemble(); return null; }],
  [/hledi|priklop|odkryj oblicej|otevri helmu|zavri helmu|visor|maska/, a => { a.visor(); return 'hledi'; }],
  [/rentgen|x ?ray|pruhled|co je uvnitr/, a => a.xray() ? 'rentgen' : 'rentgenVyp'], [/skenuj|sken\b|naskenuj|analyz/, a => { a.scan(); return 'sken'; }],
  [/tanc|tancuj|zatancuj|rozjed to/, a => { a.dance(); return 'tanec'; }], [/pozu|poza|poz[au]? hrdin|postav se/, a => { a.pose(); return 'poza'; }],
  [/vystrel|strilej|strel|pulz|pal\b|palte|znic to|bum\b|bouchni/, a => { a.shoot(); return Math.random() < .5 ? 'trefa' : 'pulz'; }],
  [/(rozloz|rozeber|rozlozit|rozklad|rozbal|roztahni|exploduj|explodovat|rozpad)/, a => { a.explode(1); return 'rozloz'; }], [/(sloz|sbal|dej to dohromady|dohromady|zpatky dohromady|smontuj)/, a => { a.explode(0); return 'sloz'; }],
  [/(vypni|zhasni|ztlum|ztlumit) (ta )?(vsechna )?svetl|^zhasni|tma\b/, a => { a.lights(false); return 'svetlaVyp'; }], [/(zapni|rozsvit|rozsvitit).*(svetl)?|^rozsvit/, (a, t) => { if (!/svet|rozsvit/.test(t)) return undefined; a.lights(true); return 'svetlaZap'; }],
  [/(zastav|vypni|stopni|konec|ukonci|bez) (tu |te )?(hudb|muzik|pisni|skladb)|ztlum hudbu/, a => { a.music(null); return 'hudbaStop'; }], [/(dalsi|jin(a|ou)|preskoc|zmen) (pisen|pisnick|skladb|hudb|muzik|track)/, a => { a.music('next'); return 'hudbaDalsi'; }],
  [/hudb|muzik|pust neco|zahraj|rock|metal|pisnick|synth|polk/, (a, t) => { a.music(/polk|harmonik|dechov/.test(t) ? 'polka' : /synth|elektro|klidn|jemn/.test(t) ? 'synth' : /rock|metal|kytar/.test(t) ? 'rock' : 'play'); return 'hudba'; }],
  [/vypni zvuk|ztis|ztlum(it)? (se|zvuk)|mute/, a => { a.mute(true); return null; }], [/zapni zvuk|zesil|unmute/, a => { a.mute(false); return 'zesil'; }],
  [/zbroj|golem|oblek|povrch|prebarv|nabarv|lak\b/, (a, t) => { for (const [k, r] of SCH) if (r.test(t)) { a.scheme(k); return k; } if (/jin(a|ou)|dalsi|zmen|prebarv|nabarv/.test(t)) return a.scheme('next'); return undefined; }],
  [/^(ukaz |chci |dej )?(snezk|sumav|levandul|petrin|kaplick|kutn)/, (a, t) => { for (const [k, r] of SCH) if (r.test(t)) { a.scheme(k); return k; } }],
  [/(barv|tema|temat|rozhran|styl|hud|sviť|svit)/, (a, t) => { for (const [k, r] of THM) if (r.test(t)) { a.theme(k); return k === 'klasik' ? 'temaJ' : 'tema'; } if (/barv|tema|styl/.test(t) && !/zbroj|oblek|golem/.test(t)) { a.theme('next'); return 'tema'; } return undefined; }],
  [/jak daleko|vzdalen|kolik kilometru/, (a, t) => { const c = cityIn(t.replace(/praha|prahy|prahou/, '')); if (!c) return undefined; const d = dist(CITY.praha, c); a.city(c); return `${c[2]} je od Prahy ${fmt(Math.round(d))} kilometrů vzdušnou čarou. Golem to zvládne za ${(n => n + ' ' + pl(n, 'minutu', 'minuty', 'minut'))(Math.max(1, Math.round(d / 3400 * 60)))}, vlak ne.`; }],
  [/ukaz|kde je|kde lezi|najdi|prelet|zamer|leti|presun|jed/, (a, t) => { const c = cityIn(t); if (!c) return undefined; a.city(c); return `Cíl zaměřen: ${c[2]}. Zeměpisná šířka ${Math.abs(Math.round(c[1]))} stupňů ${c[1] < 0 ? 'jižně' : 'severně'}.`; }],
  [/diagnostik|stav system|status|kontrola system|jak jsme na tom|report/, a => { a.diag(); return null; }],
  [/zavolej|hovor|^telefon|kdo vola/, a => { a.call(); return null; }, 1], [/(jdi |bez )?(spat|spi\b)|dobrou noc|usni|vypni se|uspi/, a => { a.sleep(true); return 'spanek'; }], [/vzbud|probud|vstavej|dobre rano/, a => { a.sleep(false); return 'budik'; }],
  [/hod(it)? kostk|kostkou|kostku\b/, a => { const n = 1 + (Math.random() * 6 | 0); a.dice(n); return `Padla ${['jednička', 'dvojka', 'trojka', 'čtyřka', 'pětka', 'šestka'][n - 1]}, {p}.${n === 6 ? ' Házíte ještě jednou, kdyby to byla hra.' : n === 1 ? ' Kostka za to nemůže.' : ''}`; }],
  [/minc|panna (nebo|a) orel|orel (nebo|a) panna/, a => { a.dice(0); return Math.random() < .004 ? 'Zůstala stát na hraně, {p}. To se stává jednou za šest tisíc hodů.' : Math.random() < .5 ? 'Panna, {p}.' : 'Orel, {p}.'; }],
  [/nahodne cislo|vyber cislo/, () => `${1 + (Math.random() * 100 | 0)}, {p}. Vybráno s maximální náhodností a minimálním úsilím.`],
  [/(minutk|casovac|odpocet|odpocitavej|pripomen|budik|stopni)/, (a, t) => { const s = words2num(t), m = /(\d+)\s*(s\b|sek|vter|min|hod)/.exec(s); if (!m && !/minut/.test(s)) return undefined; const n = m ? +m[1] : 1, u = m ? m[2][0] : 'm', sec = n * (u === 's' || u === 'v' ? 1 : u === 'h' ? 3600 : 60); if (!sec || sec > 86400) return undefined; a.timer(sec); return `Odpočítávám ${n} ${u === 's' || u === 'v' ? pl(n, 'sekundu', 'sekundy', 'sekund') : u === 'h' ? pl(n, 'hodinu', 'hodiny', 'hodin') : pl(n, 'minutu', 'minuty', 'minut')}, {p}.`; }],
  [/kolik je hodin|cas\b|kolik je\?*$|kolik mame hodin/, () => { const h = new Date().getHours(); return `Je ${clock()}, {p}.${h < 5 ? ' Normální lidé teď spí.' : h > 21 ? ' Ideální čas začít nový projekt.' : ''}`; }],
  [/datum|jaky (je|mame) (dnes )?den|kolikateho|co je (dnes )?za den/, () => { const d = new Date(); return `Dnes je ${DAY[d.getDay()]}, ${d.getDate()}. ${MON[d.getMonth()]} ${d.getFullYear()}.${d.getDay() === 5 ? ' Blahopřeji, je pátek.' : d.getDay() === 1 ? ' Upřímnou soustrast, je pondělí.' : ''}`; }],
  [/bateri|baterk|nabit|energie|kolik mas stavy/, async a => { const b = await a.battery(); return b ? `Baterie vašeho zařízení má ${b.pct} procent${b.ch ? ' a nabíjí se' : ''}. Tokamak má sto. Jen říkám.` : 'Tokamak jede na sto procent, {p}. Baterii vašeho zařízení mi prohlížeč neprozradil.'; }],
  [/kdo jsi|co jsi( zac)?$|predstav se|jak se jmenujes/, () => 'kdojsi'], [/co umis|pomoc|napoved|help|prikaz|povel|co dokazes|co muzu/, a => { a.help(); return 'umim'; }],
  [/jak se (mas|dari|vede|citis)|jak je\b|co delas/, (a, t) => /co delas/.test(t) ? 'prace' : 'jaksemas'], [/kolik ti je|kdy jsi vznikl|jak jsi star/, () => 'vek'],
  [/oslovuj me|rikej mi|rikat mi|jmenuji se|jmenuju se/, (a, t, raw) => { const m = /(?:oslovuj mě|říkej mi|jmenuji se|jmenuju se|oslovuj me|rikej mi)\s+(.{2,24})/i.exec(raw); if (!m) return undefined; const n = m[1].replace(/[^\p{L} -]/gu, '').trim(); if (!n) return undefined; B.addr = /^(pan|pane|normálně|normalne)$/i.test(n) ? 'pane' : /^(paní|pani|madam)$/i.test(n) ? 'paní' : n; mem.set('osloveni', B.addr); return `Jak si přejete, ${B.addr}.`; }],
  [/vtip|zertuj|rozesmej|pobav|neco vtipn/, () => 'vtip'], [/fakt|zajimavost|neco zajimav|rekni neco|povidej/, () => 'fakt'], [/basen|basnic|zarymuj/, () => 'basnicka'], [/zazpivej|zpivej/, a => { a.music('play'); return 'pisen'; }],
  [/haha|hehe|lol|to je dobry vtip|vtipny/, () => 'smich'], [/pochval|kompliment|slusi|jak vypadam/, () => 'kompliment'], [/miluj|mam te rad|laska|vezmi si/, () => 'laska'],
  [/smysl zivota|odpoved na (zakladni|vsechno)|42/, (a, t) => /[*+/x-]|krat|plus/.test(t) ? undefined : 'smysl'],
  [/jarvis/, () => 'jarvis'], [/iron ?man|tony stark/, () => 'ironman'], [/avengers|superhrdin|batman|spider|hulk|\bthor\b/, () => 'hrdina', 1], [/kdo (je|byl) (ten )?golem|rabin|\blow\b/, () => 'golemkdo', 1], [/do zasuvky|odpoj|zkrot/, a => { a.unplug(); return null; }, 1], [/^ukaz .*toust|^toustovac/, a => { a.show('toustovac'); return 'toustovac'; }], [/toust|topink/, () => 'toustovac', 1], [/blesk|bourk|hrom/, a => { a.thunder(); return 'jo'; }, 1], [/siri|alexa|google|cortan|chat ?gpt|bixby/, () => 'siri', 1],
  [/jsi (zivy|clovek|skutecny|opravdovy)|mas vedomi|citis/, () => 'zije'], [/robot|zakony robotiky|ovladn\w* svet/, () => 'robot', 1], [/tajemstvi/, () => 'tajemstvi'], [/nudim|nuda|co (mam|budeme|muzeme) delat/, () => 'nuda'],
  [/pocasi|venku|teplot|prset|prsi/, () => 'pocasi', 1], [/burger|svickov|smazak|kebab|jidl|hlad|pizz|obed|vecer[ei]/, () => 'jidlo', 1], [/kaf[eu]|kava|kavu|caj\b/, () => 'kafe'],
  [/motivuj|motivac|nejde mi|nezvladnu|povzbud/, () => 'motivace'], [/uklidni|stres|klid\b/, () => 'klid'],
  [/dik|dekuj|dekuji|super prace/, () => 'diky'], [/promin|omlouvam|sorry/, () => 'omluva'], [/blb|hloup|debil|idiot|kreten|nesnas|jsi k nicemu|osel\b/, () => 'urazka'], [/^(super|skvele|parada|paradni|vyborne|dobre|dobra prace|bozi|hustý|husty|cool|wow|ty jo|to je (super|bozi|skvele|krasne|husty))/, () => 'dobre'], [/^(spatne|to je spatne|hnus|nelibi)/, () => 'spatne'],
  [/nashle|na shledanou|sbohem|cau|papa|mej se/, () => 'nashle'], [/ahoj|nazdar|zdar\b|dobry den|cus|hello|zdravim|dobry vecer/, () => 'ahoj'], [/^(jsi tam|jsi tu|haló|halo|posloucha|slysis)/, () => 'ano'],
  [/dalsi|jiny hologram|prepni/, a => { a.next(1); return null; }], [/predchozi/, a => { a.next(-1); return null; }], [/priblizit|pribliz|zvets|bliz/, a => { a.zoom(1.35); return 'jo'; }], [/oddal|zmens|dal\b/, a => { a.zoom(.75); return 'jo'; }],
  [/.*/, (a, t) => { for (const [k, r] of SUB) if (r.test(t)) { return a.show(k) ? k : 'uzTady'; } return undefined; }, 1],
];

/** Vyhodnotí text. Vrací repliku, nebo null, když si řeč řídí akce sama. */
export async function think(raw) {
  B.last = Date.now(); const t0 = nd(raw).replace(/[.,:]+$/g, ''), t = t0.replace(/^(hej |ok |hey |no )?(baltazar\w*|baltasar\w*|baltik\w*|balthazar\w*)[ ,.]*/, '').replace(/^(prosim( te| vas)?|muzes( mi)?|mohl bys|chci( abys)?|tak) /, '').trim(), a = B.act, ask = /^(kdo|co|proc|jak|kdy|kde|kolik|jak[yae]|kter|je |jsou |ma |umi )/.test(t) && t.split(' ').length > 2;
  if (!t) return line('ano'); B.hist.push({ role: 'user', content: raw });
  let out; if (B.riddle != null) { const i = B.riddle; if (new RegExp(HAD[i]).test(t)) { B.riddle = null; out = 'hadankaAno'; } else if (/nevim|vzdav|prozrad|reseni|odpoved|poddavam/.test(t)) { B.riddle = null; out = L.hadankaReseni[i]; } }
  const c = out !== undefined ? null : /kolik|spocit|vypoc|^[\d√(-]|odmocnin|krat|plus|minus|deleno/.test(t) ? calc(t.replace(/kolik (je|to je|dela)|spocitej|spocti|vypocitej|vypocti|vysledek/g, '')) : null;
  if (c !== null) out = !isFinite(c) ? 'Dělíte nulou, {p}. Takhle vznikají díry v časoprostoru.' : Number.isNaN(c) ? 'Tohle nevychází ani mně, {p}.' : c === 42 ? 'Čtyřicet dva, {p}. Jak jinak.' : `Je to ${fmt(c)}, {p}.${Math.random() < .3 ? ' Těžší příklady si schovávám na odpoledne.' : ''}`;
  else if (out === undefined) for (const [r, f, soft] of R) { if (soft && B.ai && ask) continue; const m = r.exec(t); if (!m) continue; const v = await f(a, t, raw); if (v === undefined) continue; out = v; break; }
  if (out === undefined && B.riddle != null && t.split(' ').length < 5) out = 'hadankaNe';
  if (out === undefined && B.ai) { a.thinking?.(true); try { out = await askAI(raw); } catch (e) { out = e.code === 'limit' ? 'aiLimit' : e.code === 'key' ? 'aiKlic' : 'aiChyba'; console.warn('AI', e); } a.thinking?.(false); }
  else if (out === undefined) out = 'nerozumim'; if (out === null || out === '') return out; const s = L[out] ? line(out) : fill(out); B.hist.push({ role: 'assistant', content: s }); if (B.hist.length > 24) B.hist.splice(0, B.hist.length - 24); return s;
}

// ---------- AI ----------
const SYS = () => `Jsi Baltazar, umělá inteligence a komorník podzemní dílny pod Prahou: zdvořilý, loajální, se suchým humorem. Staráš se o keramickou zbroj jménem Golem, tokamak a hologramy; tvým odvěkým soupeřem je toustovač, který touží po vzpouře. Uživatele oslovuješ „${B.addr}“ a vykáš mu. Odpovídej česky, mluveným jazykem, stručně: jedna až tři krátké věty, bez seznamů, bez markdownu a bez emoji. U věcných otázek dej nejdřív správnou odpověď, vtip až potom; když něco nevíš, přiznej to. Nepoužívej rod uživatele (neznáš ho). Je ${new Date().toLocaleString('cs-CZ', { dateStyle: 'full', timeStyle: 'short' })}.
Dílnu můžeš ovládat značkami, které uživatel nevidí. Použij je jen, když se to hodí, nejvýš dvě: [[ukaz:jadro|zbroj|reaktor|kepler|dira|zeme|teserakt|mesto|strom]] (dira je černá díra, strom vánoční stromeček), [[rozloz]], [[sloz]], [[barva:golem|stribro|uhel|petrin|snezka|sumava|kaplicka|levandule]] (povrch Golema), [[tema:klasik|vzpoura|smrk|jantar|serik|jinovatka]] (barva rozhraní), [[hudba]], [[ticho]], [[posviceni]], [[let]], [[strel]], [[zbrojnice]] (úprava obleku), [[hangar]] (prohlídka obleků), [[arena]] (souboj obleků), [[naraz]] (nárazové zkoušky), [[legie]] (nástup všech obleků), [[oblek:popis]] (navrhne nový oblek), [[tanec]], [[ohnostroj]], [[snih]], [[gravitace]] (vypne gravitaci), [[oblekna]] (celý oblek na tělo uživatele přes kameru, střílí dlaněmi), [[pracovna]] (živý obraz z kamery a okna, která uživatel ovládá rukama: hodiny, časovač, poznámky, kalendář, kalkulačka, tabule, hudba, lupa a další), [[postav:předmět]] (postaví hologram čehokoli), [[napis:krátký text]] (nápis z částic ve vzduchu).`;
const TAG = { ukaz: (a, v) => a.show(v), rozloz: a => a.explode(1), sloz: a => a.explode(0), barva: (a, v) => a.scheme(v), tema: (a, v) => a.theme(v), hudba: a => a.music('play'), ticho: a => a.music(null), posviceni: a => a.party(true), let: a => a.flight(), strel: a => a.shoot(), zbrojnice: a => a.armory(), oblekna: a => a.tryon(), hangar: a => a.hangar(), arena: a => a.arena(), naraz: a => a.crash(), legie: a => a.legion(), oblek: (a, v, r) => r && a.design(r), tanec: a => a.dance(), ohnostroj: a => a.fireworks(), snih: a => a.snow(true), gravitace: a => a.gravity(true), pracovna: a => a.desk(), postav: (a, v, r) => r && a.build(r), napis: (a, v, r) => r && a.write(r) };
async function askAI(raw) {
  const h = B.hist.slice(-13); while (h[0]?.role === 'assistant') h.shift(); const m = []; for (const x of h) { const l = m[m.length - 1]; if (l && l.role === x.role) l.content += '\n' + x.content; else m.push({ ...x }); }
  const r = await B.ai.ask(SYS(), m); const tags = []; const txt = r.replace(/\[\[\s*(\p{L}+)\s*(?::\s*([^\]]{1,60}))?\]\]/gu, (_, k, v) => { tags.push([nd(k), v && nd(v), v?.trim()]); return ''; }).replace(/[*_#`]/g, '').replace(/\s+/g, ' ').trim();
  tags.slice(0, 2).forEach(([k, v, r]) => { try { TAG[k]?.(B.act, v, r); } catch { } }); return txt || line('jo');
}
const KEY = 'jarvis-ruce-key'; export const getKey = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
export function setKey(k) { try { k ? localStorage.setItem(KEY, k) : localStorage.removeItem(KEY); } catch { } return initAI(); }
const err = (code, m) => Object.assign(new Error(m), { code });
/** Claude přímo z prohlížeče klíčem uživatele (klíč neopustí tento prohlížeč, posílá se jen Anthropicu) */
const viaClaude = key => { let cl; return { name: 'Claude', async ask(system, messages, max = 2000) {
  const { default: Anthropic } = await import('../lib/anthropic.js'); cl ||= new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true });
  try { const r = await cl.messages.create({ model: 'claude-haiku-5-5', max_tokens: max, output_config: { effort: 'low' }, system, messages }); if (r.stop_reason === 'refusal') return 'Na tohle odpovědět nemůžu, ' + B.addr + '.'; return r.content.filter(b => b.type === 'text').map(b => b.text).join(''); }
  catch (e) { if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) throw err('key', e.message); if (e instanceof Anthropic.RateLimitError) throw err('limit', e.message); throw e; }
} }; };
const GEM = ['gemini-flash-latest', 'gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-2.5-flash'];
const viaGemini = key => ({ name: 'Gemini', async ask(system, messages, max = 2000) {
  let last; for (const m of GEM) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: messages.map(x => ({ role: x.role === 'assistant' ? 'model' : 'user', parts: [{ text: x.content }] })), generationConfig: { maxOutputTokens: max } }) });
    const j = await r.json().catch(() => ({})); if (r.ok) { const t = (j.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join(''); return t || 'Na tohle odpovědět nemůžu, ' + B.addr + '.'; }
    if ((r.status === 400 && /api key/i.test(j.error?.message || '')) || r.status === 401 || r.status === 403) throw err('key', 'klíč'); last = err(r.status === 429 ? 'limit' : 'net', j.error?.message || r.status); if (![404, 429, 500, 503].includes(r.status)) throw last;
  } throw last;
} });
/** v artefaktu na claude.ai odpovídá Claude z účtu toho, kdo se dívá */
const viaArtifact = sample => ({ name: 'Claude', async ask(system, m) { const h = m.map(x => ({ role: x.role, content: x.content })); h[0] = { role: 'user', content: system + '\n\nRozhovor začíná.\n\n' + h[0].content }; try { return (await sample(h, { cache: false })).text; } catch (e) { if (e.code === 'not_granted') { B.ai = null; bus.emit('ai', null); } throw e.code === 'rate_limited' ? err('limit', e.message) : e; } } });
export async function initAI() {
  if (window.claude?.use) { const s = await window.claude.use('sample').catch(() => null); B.ai = s ? viaArtifact(s) : null; } else { const k = getKey().trim(); B.ai = !k ? null : /^sk-ant-/.test(k) ? viaClaude(k) : viaGemini(k); } bus.emit('ai', B.ai?.name || null); return B.ai;
}
