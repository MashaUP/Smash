// Messaggi brevi in basso: spariscono da soli, non coprono i pulsanti e li legge anche uno screen reader.
import { h, ridisegna } from './disegna.js';
import { icona } from './pezzi.js';

const elenco = []; let numero = 0;
const via = (a) => { const i = elenco.indexOf(a); if (i >= 0) { elenco.splice(i, 1); clearTimeout(a.timer); ridisegna(); } };

/** @param {string} testo @param {{ tipo?: 'bene'|'guaio'|'info', azione?: { nome: string, fai: () => void }, resta?: boolean, chiave?: string }} [o] resta: non sparisce da solo. chiave: ne esiste uno solo per volta */
export function avviso(testo, { tipo = 'info', azione, resta = false, chiave } = {}) {
  const c = elenco.find((a) => (chiave ? a.chiave === chiave : a.testo === testo)); if (c) via(c);
  const a = { n: ++numero, testo, tipo, azione, chiave, da: performance.now() }; elenco.push(a); while (elenco.length > 3) via(elenco.find((x) => !x.resta) ?? elenco[0]);
  a.resta = resta; if (!resta) a.timer = setTimeout(() => via(a), azione ? 9000 : Math.min(9000, 2600 + testo.length * 45)); ridisegna(); return () => via(a);
}
/** Cambiando schermata i messaggi già letti se ne vanno; restano quelli appena comparsi e quelli che aspettano una risposta. */
export const sgombera = () => { for (const a of [...elenco]) if (!a.resta && performance.now() - a.da > 700) via(a); };
export const togliAvviso = (chiave) => { const a = elenco.find((x) => x.chiave === chiave); if (a) via(a); };

export const Avvisi = () => h('div', { class: 'avvisi', role: 'status', 'aria-live': 'polite' }, elenco.map((a) => h('div', { chiave: a.n, class: `avviso ${a.tipo}` },
  icona({ bene: 'fatto', guaio: 'attenzione', info: 'info' }[a.tipo]), h('p', null, a.testo),
  a.azione && h('button', { class: 'tasto piccolo', type: 'button', onclick: () => { via(a); a.azione.fai(); } }, a.azione.nome),
  a.resta && h('button', { class: 'tondo piano piccolo', type: 'button', 'aria-label': 'Chiudi il messaggio', onclick: () => via(a) }, icona('chiudi')))));
