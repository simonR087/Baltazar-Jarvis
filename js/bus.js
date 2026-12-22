// Jednoduchá sběrnice událostí mezi moduly.
const L = {};
export const bus = { on: (e, f) => ((L[e] ||= []).push(f), f), off: (e, f) => { L[e] = (L[e] || []).filter(x => x !== f); }, emit: (e, ...a) => (L[e] || []).forEach(f => { try { f(...a); } catch (x) { console.error(e, x); } }) };
