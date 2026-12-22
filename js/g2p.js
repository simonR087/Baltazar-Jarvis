// Čeština -> fonémy pro neuronový hlas (Piper „jirka“). Čísla, jednotky, asimilace, přízvuky.
const J1 = ['nula', 'jedna', 'dva', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět', 'deset', 'jedenáct', 'dvanáct', 'třináct', 'čtrnáct', 'patnáct', 'šestnáct', 'sedmnáct', 'osmnáct', 'devatenáct'];
const J10 = ['', '', 'dvacet', 'třicet', 'čtyřicet', 'padesát', 'šedesát', 'sedmdesát', 'osmdesát', 'devadesát'], J100 = ['', 'sto', 'dvě stě', 'tři sta', 'čtyři sta', 'pět set', 'šest set', 'sedm set', 'osm set', 'devět set'];
const pl = (n, a, b, c) => n === 1 ? a : n > 1 && n < 5 ? b : c;
export function num(n) {
  n = Math.floor(n); if (n < 0) return 'minus ' + num(-n); if (n < 20) return J1[n]; if (n < 100) return J10[n / 10 | 0] + (n % 10 ? ' ' + J1[n % 10] : ''); if (n < 1000) return J100[n / 100 | 0] + (n % 100 ? ' ' + num(n % 100) : '');
  if (n < 1e6) { const k = Math.floor(n / 1000), r = n % 1000; return (k === 1 ? 'tisíc' : num(k) + ' ' + pl(k, 'tisíc', 'tisíce', 'tisíc')) + (r ? ' ' + num(r) : ''); }
  if (n < 1e9) { const k = Math.floor(n / 1e6), r = n % 1e6; return (k === 1 ? 'milion' : num(k) + ' ' + pl(k, 'milion', 'miliony', 'milionů')) + (r ? ' ' + num(r) : ''); }
  if (n < 1e12) { const k = Math.floor(n / 1e9), r = n % 1e9; return (k === 1 ? 'miliarda' : num(k).replace(/dva$/, 'dvě').replace(/jedna$/, 'jedna') + ' ' + pl(k, 'miliarda', 'miliardy', 'miliard')) + (r ? ' ' + num(r) : ''); }
  return String(n).split('').map(d => J1[d]).join(' ');
}
const ORD = ['nultého', 'prvního', 'druhého', 'třetího', 'čtvrtého', 'pátého', 'šestého', 'sedmého', 'osmého', 'devátého', 'desátého', 'jedenáctého', 'dvanáctého', 'třináctého', 'čtrnáctého', 'patnáctého', 'šestnáctého', 'sedmnáctého', 'osmnáctého', 'devatenáctého', 'dvacátého']; ORD[30] = 'třicátého'; for (let i = 1; i < 10; i++) ORD[20 + i] = 'dvacátého ' + ORD[i]; ORD[31] = 'třicátého ' + ORD[1];
export const ord = n => ORD[n] || num(n);
const MES = 'ledna|února|března|dubna|května|června|července|srpna|září|října|listopadu|prosince';
const UNI = { 'km/h': ['kilometr za hodinu', 'kilometry za hodinu', 'kilometrů za hodinu'], km: ['kilometr', 'kilometry', 'kilometrů'], m: ['metr', 'metry', 'metrů'], cm: ['centimetr', 'centimetry', 'centimetrů'], mm: ['milimetr', 'milimetry', 'milimetrů'], kg: ['kilogram', 'kilogramy', 'kilogramů'], '%': ['procento', 'procenta', 'procent'], '°c': ['stupeň Celsia', 'stupně Celsia', 'stupňů Celsia'], '°': ['stupeň', 'stupně', 'stupňů'], s: ['sekunda', 'sekundy', 'sekund'], min: ['minuta', 'minuty', 'minut'], h: ['hodina', 'hodiny', 'hodin'], 'kč': ['koruna', 'koruny', 'korun'], '€': ['euro', 'eura', 'eur'], '$': ['dolar', 'dolary', 'dolarů'], gb: ['gigabajt', 'gigabajty', 'gigabajtů'], kn: ['kilonewton', 'kilonewtony', 'kilonewtonů'], gj: ['gigadžaul', 'gigadžauly', 'gigadžaulů'], mw: ['megawat', 'megawaty', 'megawatů'] };
// cizí slova a zkratky -> česká výslovnost
const LEX = { jarvis: 'džárvis', stark: 'stárk', starku: 'stárku', starka: 'stárka', stark_: 'stárk', starkovi: 'stárkovi', tony: 'touny', iron: 'ajrn', man: 'men', mana: 'mena', mark: 'márk', ultron: 'altron', ultrona: 'altrona', friday: 'frajdej', pepper: 'pepr', potts: 'pots', hulk: 'halk', hulka: 'halka', marvel: 'márvl', avengers: 'evendžrs', hud: 'hat', ai: 'ej áj', ii: 'dva', iii: 'tři', gps: 'dží pí es', usb: 'jú es bé', wifi: 'vajfaj', cpu: 'sí pí jú', ok: 'oukej', rap: 'rep', rock: 'rok', cool: 'kúl', google: 'gůgl', youtube: 'jútjúb', claude: 'klód', gemini: 'džemynaj', shawarma: 'šavarma', cheeseburger: 'čízburgr', cheeseburgery: 'čízburgry', dj: 'dý džej', email: 'ímejl', selfie: 'selfí', manhattan: 'menhetn', malibu: 'malibu', york: 'jork', new: 'ňú', online: 'onlajn', offline: 'oflajn', software: 'softvér', hardware: 'hardvér', design: 'dyzajn', gin: 'džin', whisky: 'visky', titan: 'tytan', titanu: 'tytanu', titanová: 'tytanová', titanu_: 'tytanu', technika: 'technyka', techniky: 'technyky', matematika: 'matematyka', diagnostika: 'dyagnostyka', diagnostiku: 'dyagnostyku', diagnostiky: 'dyagnostyky', palladium: 'paladyjum', palladia: 'paladyja', palladiové: 'paladyjové', radiace: 'radyjace', inicializace: 'inycijalizace', inicializuji: 'inycijalizuji', univerzum: 'unyverzum', maximum: 'maksimum', maximální: 'maksimální', exploze: 'eksploze', fantastický: 'fantastycký', automaticky: 'automatycky', taktický: 'taktycký', taktické: 'taktycké', telefonická: 'telefonycká', politika: 'polityka', kritická: 'krytycká', kritický: 'krytycký', statistika: 'statystyka', optimální: 'optymální', aktivní: 'aktyvní', aktivován: 'aktyvován', aktivována: 'aktyvována', aktivováno: 'aktyvováno', aktivovány: 'aktyvovány', aktivuji: 'aktyvuji', aktivace: 'aktyvace', deaktivován: 'deaktyvován', detekován: 'detekován', identifikace: 'idencifikace', organizace: 'organyzace', panika: 'panyka', panice: 'panyce', robotika: 'robotyka', elektronika: 'elektronyka', nikdo: 'ňikdo', dynamická: 'dynamycká', ironie: 'ironyje', ironii: 'ironyji', harmonie: 'harmonyje', mechanika: 'mechanyka', plutonium: 'plutonyum', kondice: 'kondyce', limit: 'lymyt', motiv: 'motyv', styl: 'styl', atmosféra: 'atmosféra', reaktor: 'reaktor', teorie: 'teoryje', fanatik: 'fanatyk', prezident: 'prezident', studio: 'studyjo', radio: 'radyjo', video: 'videjo', stadion: 'stadyjon', milion: 'milijon', miliony: 'milijony', milionů: 'milijonů', miliarda: 'milijarda', miliardy: 'milijardy', miliard: 'milijard', diamant: 'dyjamant', genialita: 'genyjalita', geniální: 'genyjální', génius: 'gényjus', energie: 'energije', energii: 'energiji', energii_: 'energiji', tesla: 'tesla', gravitace: 'gravitace', antigravitace: 'antygravitace', antihmota: 'antyhmota', titul: 'tytul', partie: 'partyje', sentimentální: 'sentymentální', party: 'párty', dívka: 'dívka' };

export function normalize(t) {
  t = ' ' + t.normalize('NFC').replace(/https?:\S+/g, ' odkaz ').replace(/[*_`#~|<>[\]{}]/g, ' ').replace(/[\u2028\n]+/g, '. ').replace(/…/g, '. ').replace(/\s[–—-]\s/g, ', ').replace(/[„“”"‚‘’()]/g, ' ') + ' ';
  t = t.replace(/(\d)[ \u00a0](?=\d{3}(\D|$))/g, '$1').replace(/(\d{1,2})[:.](\d\d)(?!\.?\d)(?=\s*(hod|h\b|[,.!? ]))/g, (m, a, b) => +a < 25 && +b < 60 ? num(+a) + ' ' + (+b === 0 ? 'hodin' : +b < 10 ? 'nula ' + num(+b) : num(+b)) : m);
  t = t.replace(new RegExp('(\\d{1,2})\\.\\s*(' + MES + ')', 'gi'), (m, a, b) => ord(+a) + ' ' + b);
  t = t.replace(/(\d+)(?:[.,](\d+))?\s*(km\/h|°C|km|kg|cm|mm|min|GB|kN|GJ|MW|Kč|[%°€$]|[mshMH](?![\wá-ž]))/gi, (m, a, d, u) => { const q = UNI[u.toLowerCase()], n = +a; if (!q) return m; return d ? `${num(n)} celá ${num(+d)} ${q[1]}` : `${n === 2 && /^(s|min|h|kč|\u20ac)$/i.test(u) ? 'dvě' : n === 1 && /°|km|m|kg|\$|gb/i.test(u) && u !== '%' ? 'jeden' : num(n)} ${pl(n, ...q)}`; });
  t = t.replace(/(\d+)[.,](\d+)/g, (m, a, b) => `${num(+a)} celá ${b[0] === '0' ? 'nula ' : ''}${num(+b)}`).replace(/\d+/g, d => d.length > 12 ? d.split('').map(x => J1[x]).join(' ') : num(+d));
  t = t.replace(/&/g, ' a ').replace(/\+/g, ' plus ').replace(/=/g, ' rovná se ').replace(/×/g, ' krát ').replace(/÷|\//g, ' lomeno ').replace(/(\p{L})-(\p{L})/gu, '$1 $2').replace(/−/g, ' minus ').replace(/\bJ\.\s?A\.\s?R\.\s?V\.\s?I\.\s?S\.?/gi, 'Jarvis');
  return t.toLowerCase().replace(/[^\p{L}.,!?;: ]/gu, ' ').replace(/\s+/g, ' ').replace(/\s+([.,!?;:])/g, '$1').replace(/([.,!?;:])[.,!?;: ]*(?=[.,!?;:])/g, '').trim();
}
const STEM = 'disk:dysk dimenz:dymenz diplom:dyplom direkt:dyrekt digit:dygit distanc:dystanc distrib:dystryb dinosaur:dynosaur dialog:dyjalog diamant:dyjamant diet:dyjet radioaktiv:radyjoaktyv rádi:rádyj radik:radyk ventil:ventyl titul:tytul titan:tytan motiv:motyv kreativ:kreatyv negativ:negatyv pozitiv:pozityv aktiv:aktyv relativ:relatyv alternativ:alternatyv optimi:optymi optimá:optymá nick:nyk rhodes:róuds thor:tór panik:panyk unik:unyk univer:unyver minist:minyst minim:minym miniatur:minyjatur certifik:certyfik identi:identy investi:investy institu:instytu atlanti:atlanty tradi:trady edic:edyc expedi:ekspedy kondi:kondy medit:medyt kredit:kredyt medic:medyc studi:study stadi:stady audit:audyt anti:anty artist:artyst geni:geny géni:gény harmoni:harmony monitor:monytor munic:munyc organi:organy anima:anyma ironi:irony mini:miny inici:inycij multi:multy elektroni:elektrony mechani:mechany praktik:praktyk automati:automaty diagnosti:dyjagnosty technik:technyk technick:technyck robotik:robotyk maniak:manyjak civiliz:cyvyliz sympati:sympaty energeti:energety magneti:magnety kineti:kynety synteti:syntety komuni:komuny kompani:kompany linie:linyje linii:linyji linií:linyjí lidstv:lidstv'.split(' ').map(x => x.split(':'));
const stem = w => { for (const [a, b] of STEM) if (w.startsWith(a)) return b + w.slice(a.length); return null; };
const lexed = w => { if (LEX[w]) return LEX[w]; if (/^(jarvis|stark)/.test(w)) return LEX[w.slice(0, w[0] === 'j' ? 6 : 5)] + w.slice(w[0] === 'j' ? 6 : 5); { const q = stem(w); if (q) w = q; } if (w.length < 5) return w; return w.replace(/(\p{L})(ti|ni|di)(k[auyoůe]?|kou|ck[ýáéou]+|cký[mch]*|cky|zuj\p{L}*|zac\p{L}+|zov\p{L}+|vní\p{L}*|vn[ěí]|vit\p{L}+)$/u, (m, a, b, c) => /^(sta|la|vě|mlá|zvo|ku|ro|vá|br)$/.test(w.slice(0, 2)) ? m : a + b[0] + 'y' + c); };
const VOW = 'aáeéěiíoóuúůyýäöü', UN = new Set('jsem jsi je jsme jste jsou byl by se si na do za ze že když pro při pod od nad být jaká který která bych'.split(' ')), PREP = new Set('do bez od před nad pod ze ve ke za na při po u přes pro'.split(' '));
const DEV = { b: 'p', d: 't', ɟ: 'c', ɡ: 'k', v: 'f', z: 's', ʒ: 'ʃ', h: 'x', dʒ: 'tʃ', dz: 'ts' }, VOI = { p: 'b', t: 'd', c: 'ɟ', s: 'z', ʃ: 'ʒ', tʃ: 'dʒ', ts: 'dz', f: 'v' }, VD = new Set(['b', 'd', 'ɟ', 'ɡ', 'z', 'ʒ', 'h', 'dʒ', 'dz']), VL = new Set(['p', 't', 'c', 'k', 'f', 's', 'ʃ', 'x', 'tʃ', 'ts']);
const C1 = { b: 'b', c: 'ts', č: 'tʃ', d: 'd', ď: 'ɟ', f: 'f', g: 'ɡ', h: 'h', j: 'j', k: 'k', l: 'l', m: 'm', n: 'n', ň: 'ɲ', p: 'p', r: 'r', ř: 'r̝', s: 's', š: 'ʃ', t: 't', ť: 'c', v: 'v', w: 'v', z: 'z', ž: 'ʒ', ľ: 'l', ĺ: 'l', ŕ: 'r' };
const V1 = { a: 'a', á: 'aː', e: 'e', é: 'eː', ě: 'e', i: 'i', í: 'iː', o: 'o', ó: 'oː', u: 'u', ú: 'uː', ů: 'uː', y: 'i', ý: 'iː', ä: 'e', ö: 'e', ü: 'i' }, SOFT = { d: 'ɟ', t: 'c', n: 'ɲ' };
function letters(w) { // -> [{p, v}]
  const o = [], add = (p, v = 0) => o.push({ p, v });
  for (let i = 0; i < w.length; i++) {
    const a = w[i], b = w[i + 1] || '', c = w[i + 2] || '';
    if (V1[a]) {
      const prev = o[o.length - 1];
      if (a === 'ě') { const q = w[i - 1]; if (q && 'bpvf'.includes(q)) add('j'); else if (q === 'm') add('ɲ'); }
      if ((a === 'o' || a === 'a' || a === 'e') && b === 'u') { add(a + 'ʊ', 1); i++; continue; }
      if (a === 'e' && b === 'j' && (!c || !VOW.includes(c)) && w[i - 1] !== 'j') { add('eɪ', 1); i++; continue; }
      if (prev?.v && /^i/.test(prev.p) && w[i - 1] && 'iíy'.includes(w[i - 1])) add('j'); add(V1[a], 1); continue;
    }
    if (a === 'c' && b === 'h') { add('x'); i++; continue; } if (a === 'd' && b === 'ž') { add('dʒ'); i++; continue; } if (a === 'd' && b === 'z') { add('d'); continue; }
    if (a === 'x') { add('k'); add('s'); continue; } if (a === 'q') { add('k'); add('v'); if (b === 'u') i++; continue; }
    if (SOFT[a] && (b === 'i' || b === 'í' || b === 'ě')) { add(SOFT[a]); continue; } if (C1[a]) { if (a === b) continue; add(C1[a]); }
  }
  return o;
}
function sound(o, next) { // next: 'v' znělá/sonora/samohláska dál, 'n' neznělá, '' pauza
  const n = o.length; for (let i = n - 1; i >= 0; i--) { const x = o[i]; if (x.v) continue; const f = o[i + 1]; let k = f ? (f.v ? '' : VL.has(f.p) || f.p === 'r̝̊' ? 'n' : VD.has(f.p) ? 'z' : '') : next === 'n' || next === '' ? 'n' : '';
    if (x.p === 'r̝') { const pr = o[i - 1]; if (pr && VL.has(pr.p)) x.p = 'r̝̊'; continue; } if (k === 'n' && DEV[x.p]) x.p = DEV[x.p]; else if (k === 'z' && VOI[x.p] && f.p !== 'h') x.p = VOI[x.p]; }
  for (let i = 0; i < n; i++) { const x = o[i], a = o[i - 1], b = o[i + 1]; if (x.p === 'n' && b && (b.p === 'k' || b.p === 'ɡ')) x.p = 'ŋ'; if ((x.p === 'r' || x.p === 'l' || x.p === 'm') && a && !a.v && (!b || !b.v) && !(x.p === 'l' && b && b.p === 'j') && a.p !== 'j' && !(x.p === 'm' && !(a.p === 'd' && !b && 0))) { x.p += '̩'; x.v = 1; } }
  return o;
}
function stress(o, on = true) { const s = o.filter(x => x.v).length; let k = 0, r = ''; for (const x of o) { if (x.v) { k++; if (on && k === 1) r += 'ˈ'; else if (on && k > 2 && k % 2 && k < s) r += 'ˌ'; } r += x.p; } return r; }
export function phonemize(text, raw = false) {
  const t = raw ? text.toLowerCase() : normalize(text), out = []; const tok = t.match(/[\p{L}]+|[.,!?;:]/gu) || [];
  const W = tok.map(w => /\p{L}/u.test(w) ? lexed(w) : w).flatMap(w => w.split(' ')); let r = '';
  for (let i = 0; i < W.length; i++) {
    let w = W[i]; if (/[.,!?;:]/.test(w)) { r += w; continue; } let un = UN.has(w); while (PREP.has(w) && W[i + 1] && /\p{L}/u.test(W[i + 1]) && W[i + 1].length > 2) { w = w + '\u0001' + W[++i]; un = false; }
    let nx = W[i + 1]; if (!nx || /[.,!?;:]/.test(nx)) nx = ''; else { const q = sound(letters(nx), 'v')[0]; nx = q && !q.v && VL.has(q.p) ? 'n' : 'v'; }
    const o = w.split('\u0001').flatMap(letters); r += (r && !/ $/.test(r) ? ' ' : '') + (w.length === 1 && 'kvszo'.includes(w) ? sound(o, nx).map(x => x.p).join('') : stress(sound(o, nx), !un));
  }
  return r.trim();
}
