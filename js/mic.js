// Mikrofon: v artefaktu diktování od Claude, jinde rozpoznávání řeči v prohlížeči. Slovo „Baltazare“ probouzí.
import { nd } from './brain.js';
import { V } from './voice.js';
export const M = { on: false, until: 0, kind: null, partial: () => { }, final: () => { }, state: () => { } };
let dict = null, sr = null, back = 0; const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export async function initMic() { if (window.claude?.use) { dict = await window.claude.use('dictation').catch(() => null); if (dict) { M.kind = 'dict'; dict.onPartial(({ text }) => hear(text, false)); dict.onFinal(({ text }) => hear(text, true)); dict.onState(({ state }) => { if (state === 'idle' && M.on) { M.on = false; M.state('off'); } }); return M.kind; } } return M.kind = SR ? 'sr' : null; }
if (SR && !window.claude) M.kind = 'sr';
const WAKE = /\b(baltazar|baltasar|balthazar|baltik)\w*/;
let last = 0; function hear(text, fin) {
  text = text.trim(); if (!text) return; const n = nd(text), now = performance.now(); if (V.speaking) { last = now; if (/\b(stop|ticho|dost|zmlkni)\b/.test(n)) M.final('stop'); return; } if (now - last < 500) return;
  const w = WAKE.test(n); if (!w && now > M.until) return; if (w) M.until = Math.max(M.until, now + 9000); if (!fin) return M.partial(text);
  let t = text; if (w) { const i = text.toLowerCase().search(/balt[ahi]/); if (i > 0 && i < 40) t = text.slice(i); } M.final(t);
}
/** okno, ve kterém není potřeba říkat jméno */
export const window_ = (s = 12) => { M.until = Math.max(M.until, performance.now() + s * 1000); };
export function toggleMic() { // volat přímo z klepnutí
  if (M.on) { stopMic(); return; } if (!M.kind) return M.state('none'); window_(15);
  if (M.kind === 'dict') { M.on = true; M.state('on'); Promise.resolve(dict.start()).catch(e => { M.on = false; M.state(e?.code === 'dismissed' ? 'off' : 'denied'); }); return; }
  if (!sr) {
    sr = new SR(); sr.lang = 'cs-CZ'; sr.continuous = true; sr.interimResults = true; sr.onresult = e => { back = 0; for (let i = e.resultIndex; i < e.results.length; i++) hear(e.results[i][0].transcript, e.results[i].isFinal); };
    sr.onerror = e => { if (['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported'].includes(e.error)) { M.on = false; M.state('denied'); } }; sr.onend = () => { if (!M.on) return; back = Math.min(back + 1, 8); setTimeout(() => { if (M.on) try { sr.start(); } catch { } }, 120 * 2 ** Math.min(back, 6)); };
  } M.on = true; try { sr.start(); } catch { } M.state('on');
}
export function stopMic() { M.on = false; try { sr?.stop(); } catch { } try { dict?.stop(); } catch { } M.state('off'); }
