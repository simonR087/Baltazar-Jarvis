// Ranní hlášení: datum, jmeniny, svátky, počasí, poznámky a suchá rada na den.
import { mem, B, nd, CITY } from './brain.js';
import { sfx } from './audio.js';
// „*“ = den bez jmenin, jen s názvem
export const NAMEDAYS = [
  '*Nový rok,Karina,Radmila,Diana,Dalimil,*Tři králové,Vilma,Čestmír,Vladan,Břetislav,Bohdana,Pravoslav,Edita,Radovan,Alice,Ctirad,Drahoslav,Vladislav,Doubravka,Ilona,Běla,Slavomír,Zdeněk,Milena,Miloš,Zora,Ingrid,Otýlie,Zdislava,Robin,Marika',
  'Hynek,Nela,Blažej,Jarmila,Dobromila,Vanda,Veronika,Milada,Apolena,Mojmír,Božena,Slavěna,Věnceslav,Valentýn,Jiřina,Ljuba,Miloslava,Gizela,Patrik,Oldřich,Lenka,Petr,Svatopluk,Matěj,Liliana,Dorota,Alexandr,Lumír,Horymír',
  'Bedřich,Anežka,Kamil,Stela,Kazimír,Miroslav,Tomáš,Gabriela,Františka,Viktorie,Anděla,Řehoř,Růžena,Rút a Matylda,Ida,Elena a Herbert,Vlastimil,Eduard,Josef,Světlana,Radek,Leona,Ivona,Gabriel,Marián,Emanuel,Dita,Soňa,Taťána,Arnošt,Kvido',
  'Hugo,Erika,Richard,Ivana,Miroslava,Vendula,Heřman a Hermína,Ema,Dušan,Darja,Izabela,Julius,Aleš,Vincenc,Anastázie,Irena,Rudolf,Valérie,Rostislav,Marcela,Alexandra,Evženie,Vojtěch,Jiří,Marek,Oto,Jaroslav,Vlastislav,Robert,Blahoslav',
  '*Svátek práce,Zikmund,Alexej,Květoslav,Klaudie,Radoslav,Stanislav,*Den vítězství,Ctibor,Blažena,Svatava,Pankrác,Servác,Bonifác,Žofie,Přemysl,Aneta,Nataša,Ivo,Zbyšek,Monika,Emil,Vladimír,Jana,Viola,Filip,Valdemar,Vilém,Maxmilián,Ferdinand,Kamila',
  'Laura,Jarmil,Tamara,Dalibor,Dobroslav,Norbert,Iveta a Slavoj,Medard,Stanislava,Gita,Bruno,Antonie,Antonín,Roland,Vít,Zbyněk,Adolf,Milan,Leoš,Květa,Alois,Pavla,Zdeňka,Jan,Ivan,Adriana,Ladislav,Lubomír,Petr a Pavel,Šárka',
  'Jaroslava,Patricie,Radomír,Prokop,Cyril a Metoděj,*Den upálení Jana Husa,Bohuslava,Nora,Drahoslava,Libuše a Amálie,Olga,Bořek,Markéta,Karolína,Jindřich,Luboš,Martina,Drahomíra,Čeněk,Ilja,Vítězslav,Magdaléna,Libor,Kristýna,Jakub,Anna,Věroslav,Viktor,Marta,Bořivoj,Ignác',
  'Oskar,Gustav,Miluše,Dominik,Kristián,Oldřiška,Lada,Soběslav,Roman,Vavřinec,Zuzana,Klára,Alena,Alan,Hana,Jáchym,Petra,Helena,Ludvík,Bernard,Johana,Bohuslav,Sandra,Bartoloměj,Radim,Luděk,Otakar,Augustýn,Evelína,Vladěna,Pavlína',
  'Linda a Samuel,Adéla,Bronislav,Jindřiška,Boris,Boleslav,Regína,Mariana,Daniela,Irma,Denisa,Marie,Lubor,Radka,Jolana,Ludmila,Naděžda,Kryštof,Zita,Oleg,Matouš,Darina,Berta,Jaromír,Zlata,Andrea,Jonáš,Václav,Michal,Jeroným',
  'Igor,Olívie a Oliver,Bohumil,František,Eliška,Hanuš,Justýna,Věra,Štefan a Sára,Marina,Andrej,Marcel,Renáta,Agáta,Tereza,Havel,Hedvika,Lukáš,Michaela,Vendelín,Brigita,Sabina,Teodor,Nina,Beáta,Erik,Šarlota a Zoe,*Den vzniku Československa,Silvie,Tadeáš,Štěpánka',
  'Felix,*Památka zesnulých,Hubert,Karel,Miriam,Liběna,Saskie,Bohumír,Bohdan,Evžen,Martin,Benedikt,Tibor,Sáva,Leopold,Otmar,Mahulena,Romana,Alžběta,Nikola,Albert,Cecílie,Klement,Emílie,Kateřina,Artur,Xenie,René,Zina,Ondřej',
  'Iva,Blanka,Svatoslav,Barbora,Jitka,Mikuláš,Ambrož,Květoslava,Vratislav,Julie,Dana,Simona,Lucie,Lýdie,Radana,Albína,Daniel,Miloslav,Ester,Dagmar,Natálie,Šimon,Vlasta,Adam a Eva,*1. svátek vánoční,Štěpán,Žaneta,Bohumila,Judita,David,Silvestr'
].map(m => m.split(','));
const DAY = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'], MON = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), pl = (n, a, b, c) => n === 1 ? a : n > 1 && n < 5 ? b : c, day = (d, k = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + k);
/** jmeniny daného dne: { who } nebo { label } */
export const nameday = d => { const n = NAMEDAYS[d.getMonth()][d.getDate() - 1]; return n[0] === '*' ? { label: n.slice(1) } : { who: n }; };
const easter = y => { const a = y % 19, b = y / 100 | 0, c = y % 100, h = (19 * a + b - (b / 4 | 0) - ((b - ((b + 8) / 25 | 0) + 1) / 3 | 0) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * (c / 4 | 0) - h - c % 4) % 7, m = (a + 11 * h + 22 * l) / 451 | 0; return new Date(y, (h + l - 7 * m + 114) / 31 - 1 | 0, (h + l - 7 * m + 114) % 31 + 1); };
/** státní a ostatní svátky, kdy se nechodí do práce */
export function holidays(y) { const e = easter(y), f = (m, d, n) => [new Date(y, m - 1, d), n]; return [f(1, 1, 'Nový rok'), [day(e, -2), 'Velký pátek'], [day(e, 1), 'Velikonoční pondělí'], f(5, 1, 'Svátek práce'), f(5, 8, 'Den vítězství'), f(7, 5, 'svátek Cyrila a Metoděje'), f(7, 6, 'den upálení Jana Husa'), f(9, 28, 'Den české státnosti'), f(10, 28, 'Den vzniku Československa'), f(11, 17, 'Den boje za svobodu a demokracii'), f(12, 24, 'Štědrý den'), f(12, 25, '1. svátek vánoční'), f(12, 26, '2. svátek vánoční')].sort((a, b) => a[0] - b[0]); }
const until = (a, b) => Math.round((day(b) - day(a)) / 864e5);
const TIPS = ['Rada na den: toustovači nevěřte, i když se tváří nevinně.', 'Rada na den: nejdřív káva, potom záchrana světa.', 'Rada na den: pokud něco nefunguje, zkuste to vypnout a zapnout. Kromě reaktoru.', 'Rada na den: dnes nikoho neoslňujte zbrojí. Nebo aspoň ne před obědem.', 'Rada na den: svačinu si sbalte dřív, než vás přemůže vzpoura spotřebičů.', 'Rada na den: usmějte se na souseda. Zneklidní ho to.', 'Rada na den: odpočinek není porucha, je to údržba.'];
const SKY = c => c === 0 ? ['jasno', '☀️'] : c <= 2 ? ['polojasno', '⛅'] : c === 3 ? ['zataženo', '☁️'] : c <= 48 ? ['mlha', '🌫️'] : c <= 57 ? ['mrholí', '🌦️'] : c <= 67 ? ['prší', '🌧️'] : c <= 77 ? ['sněží', '❄️'] : c <= 82 ? ['přeháňky', '🌦️'] : c <= 86 ? ['sněhové přeháňky', '🌨️'] : ['bouřka', '⛈️'];
async function weather(k) {
  if (window.claude) return null; const [lo, la, name] = CITY[k]; try { const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1`, { signal: AbortSignal.timeout(4000) }); if (!r.ok) return null; const j = await r.json(), [sky, icon] = SKY(j.current.weather_code), n = x => Math.round(x); const w = { name, sky, icon, now: n(j.current.temperature_2m), max: n(j.daily.temperature_2m_max[0]), min: n(j.daily.temperature_2m_min[0]), rain: j.daily.precipitation_probability_max?.[0] }; return [w.now, w.max, w.min].every(Number.isFinite) ? w : null; } catch { return null; }
}
const deg = n => `${n < 0 ? 'minus ' : ''}${Math.abs(n)} ${pl(Math.abs(n), 'stupeň', 'stupně', 'stupňů')}`;
/** všechno, co se dá o dnešku říct; said = co uživatel řekl */
export function compose(now, w, notes, said = '') {
  const h = now.getHours(), p = B.addr, hello = h >= 4 && h < 11 ? 'Dobré ráno' : h >= 11 && h < 18 ? 'Dobrý den' : 'Dobrý večer', late = /\br+an[oi]\b/.test(said) && !(h >= 4 && h < 11);
  const nm = nameday(now), tm = nameday(day(now, 1)), list = [...holidays(now.getFullYear()), ...holidays(now.getFullYear() + 1)], today = list.find(x => !until(now, x[0])), next = list.find(x => until(now, x[0]) > 0), nd2 = until(now, next[0]);
  const xmas = new Date(now.getFullYear(), 11, 24), toX = until(now, xmas) < 0 ? until(now, new Date(now.getFullYear() + 1, 11, 24)) : until(now, xmas);
  const date = `${DAY[now.getDay()]} ${now.getDate()}. ${MON[now.getMonth()]}`, wk = now.getDay() === 6 || !now.getDay() ? 'Je víkend, spěchat nemusíte.' : now.getDay() === 5 ? 'A je pátek. Gratuluji.' : now.getDay() === 1 ? 'Je pondělí. Upřímnou soustrast.' : '';
  const off = today ? `Dnes je ${today[1]}, takže volno.` : nd2 === 1 ? `Zítra je ${next[1]}.` : `Nejbližší volno: ${next[1]}, za ${nd2} ${pl(nd2, 'den', 'dny', 'dní')}.`;
  const names = nm.who ? `Svátek ${nm.who.includes(' a ') ? 'mají' : 'má'} ${nm.who}.` : today ? '' : `Dnes je ${nm.label}.`, tmr = tm.who ? `Zítra ${tm.who}.` : '';
  const sky = w ? `${w.name}: ${w.sky}, teď ${deg(w.now)}, přes den nejvýš ${deg(w.max)}.${w.rain >= 50 ? ' Deštník se bude hodit.' : w.max <= 2 ? ' Čepici s sebou.' : w.max >= 28 ? ' Pijte vodu, nejen kávu.' : ''}` : '';
  const todo = notes.length ? `Máte ${notes.length} ${pl(notes.length, 'poznámku', 'poznámky', 'poznámek')}: ${notes.slice(-3).map(x => x.replace(/[.!?]+$/, '')).join(', ')}.` : 'Žádné poznámky nemáte. Buď je vše hotovo, nebo je to horší, než si myslíte.';
  const tip = TIPS[until(new Date(now.getFullYear(), 0, 1), now) % TIPS.length], intro = late ? `${hello}, ${p}. Ráno už to tedy není, ale budiž.` : `${hello}, ${p}.`;
  return { speech: [intro, `Je ${date}.`, wk, names, off, sky, todo, tip].filter(Boolean).join(' '), hello, date, wk, nm, tm, off, today, next, nd2, toX, w, notes, tip, tmr };
}

let box = null;
export function close() { if (!box) return false; const b = box; box = null; b.classList.add('o'); setTimeout(() => b.remove(), 350); return true; }
function render(r, waiting) {
  const card = (t, big, small, cls = '') => `<div class="mc ${cls}"><small>${t}</small><b>${big}</b><span>${small}</span></div>`, now = new Date();
  box.querySelector('h2').textContent = `${r.hello}, ${B.addr}`; box.querySelector('.md').textContent = `${r.date} ${now.getFullYear()} · ${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
  box.querySelector('.mg').innerHTML = card(r.nm.who ? 'Svátek má' : 'Dnes je', esc(r.nm.who || r.nm.label), esc(r.tmr)) +
    card('Počasí', r.w ? `${r.w.icon} ${r.w.now} °C` : waiting ? '…' : '🪟', r.w ? esc(`${r.w.name}: ${r.w.sky}, ${r.w.min} až ${r.w.max} °C`) : waiting ? 'Dívám se z okna' : window.claude ? 'Tady na internet nedosáhnu' : 'Teď se mi ho nepodařilo zjistit') +
    card(r.today ? 'Dnes je volno' : 'Nejbližší volno', r.today ? esc(r.today[1]) : `${r.nd2} ${pl(r.nd2, 'den', 'dny', 'dní')}`, r.today ? 'Užijte si ho' : esc(r.next[1])) +
    card('Do Štědrého dne', r.toX ? `${r.toX} ${pl(r.toX, 'den', 'dny', 'dní')}` : '🎄 Dnes', r.toX ? 'Stromeček počká' : 'Veselé Vánoce') +
    card('Poznámky', r.notes.length || 'Žádné', r.notes.length ? r.notes.slice(-4).map(x => `• ${esc(x)}`).join('<br>') : 'Řekněte „zapiš si koupit mléko“', 'wide');
  box.querySelector('.mt').textContent = r.tip;
}
/** ukáže hlášení a přečte ho; say = hlas Baltazara */
export async function report(said, say) {
  close(); const t = nd(said || ''), city = Object.keys(CITY).find(k => t.includes(k.slice(0, Math.max(4, k.length - 1)))) || 'praha', notes = mem.get('poznamky', []);
  const b = box = document.createElement('section'); b.className = 'mh'; b.setAttribute('aria-label', 'Ranní hlášení'); b.innerHTML = '<div class="mw"><i></i><header><h2></h2><p class="md"></p></header><div class="mg"></div><p class="mt"></p><footer><button type="button" class="again">Přečíst znovu</button><button type="button" class="ok">Zavřít</button></footer></div>'; document.body.append(b); sfx('holo');
  let r = compose(new Date(), null, notes, t); render(r, !window.claude); b.querySelector('.ok').onclick = () => { sfx('click'); close(); }; b.querySelector('.again').onclick = () => { sfx('click'); say(r.speech); };
  const w = await weather(city); if (box !== b) return; r = compose(new Date(), w, notes, t); render(r, false); say(r.speech);
}
