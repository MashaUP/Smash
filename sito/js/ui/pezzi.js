// I mattoni dell'interfaccia: icone, interruttori, scelte, cursori.
import { qr, tracciato } from '../nucleo/qr.js';
import { h } from './disegna.js';
import { ICONE } from './icone.js';
import { ICONE_SUONI } from './icone-suoni.js';

/** Quando nella stessa pagina compare un'altra schermata (fine del giro, classifica finale) si riparte dall'alto, anche con la tastiera e il lettore di schermo. */
let inVista = '';
export function dallAlto(quale) { if (quale === inVista) return; inVista = quale; queueMicrotask(() => { const c = document.getElementById('contenuto'); if (!c) return; c.scrollTop = 0; if (document.activeElement === document.body) c.focus({ preventScroll: true }); }); }

export const icona = (nome, classe = '') => h('svg', { class: `icona ${classe}`, viewBox: '0 0 256 256', 'aria-hidden': 'true', focusable: 'false' }, h('path', { d: ICONE[nome] ?? ICONE.info }));

/** Icona di un pulsante della Soundboard: una di quelle dell'app oppure un'emoji. */
export function iconaSuono(x) {
  if (x?.startsWith('emoji:')) return h('span', { class: 'emoji', 'aria-hidden': 'true' }, x.slice(6));
  return h('svg', { class: 'icona', viewBox: '0 0 256 256', 'aria-hidden': 'true', focusable: 'false' }, h('path', { d: ICONE_SUONI[x] ?? ICONE_SUONI.note }));
}

/** I due segni di Smash!, disegnati per l'app: un botto e un divieto. */
export const segno = (tipo) => (tipo === 'smash'
  ? h('svg', { class: 'segno', viewBox: '0 0 64 64', 'aria-hidden': 'true', focusable: 'false' }, h('path', { d: 'M32 5l5.8 12.2L49.6 9l-2.8 13.4L60 23.8 49 32l11.6 10-13.8.4L49.6 55 38 47.6 32 59l-6.6-11.4L14 55l2.8-12.6L3.6 42 15.4 32 4.4 23.4l13.4-1L14.6 9l11.8 8.2z' }))
  : h('svg', { class: 'segno', viewBox: '0 0 64 64', 'aria-hidden': 'true', focusable: 'false' }, h('circle', { cx: 32, cy: 32, r: 23.5 }), h('path', { d: 'M15.6 15.6l32.8 32.8' })));

export const marchio = (tag = 'span') => h(tag, { class: 'marchio' }, 'Smash', h('b', null, '!'));

export const interruttore = ({ nome, nota, acceso, cambia, spento = false }) => h('label', { class: `riga interruttore ${spento ? 'spenta' : ''}` }, h('span', { class: 'riga-testo' }, h('span', { class: 'riga-nome' }, nome), nota && h('span', { class: 'riga-nota' }, nota)), h('input', { type: 'checkbox', role: 'switch', checked: acceso, disabled: spento, onchange: (e) => cambia(e.target.checked) }), h('span', { class: 'levetta', 'aria-hidden': 'true' }));

/** Poche alternative, tutte in vista. opzioni: [[valore, nome, icona?], …] */
export const scelta = ({ nome, etichetta, valore, opzioni, cambia, classe = '' }) => h('div', { class: `scelta ${classe}`, role: 'radiogroup', 'aria-label': etichetta }, opzioni.map(([v, testo, ic]) => h('label', { chiave: v, class: 'opzione' }, h('input', { type: 'radio', name: nome, value: v, checked: v === valore, onchange: () => cambia(v) }), h('span', null, ic, testo))));

export const cursore = ({ nome, valore, min, max, passo, cambia, finito, leggi, spento = false }) => h('label', { class: `riga cursore ${spento ? 'spenta' : ''}` }, h('span', { class: 'riga-testo' }, h('span', { class: 'riga-nome' }, nome), h('span', { class: 'riga-valore', 'aria-hidden': 'true' }, leggi(valore))), h('input', { type: 'range', min, max, step: passo, value: valore, disabled: spento, 'aria-valuetext': leggi(valore), style: { '--pieno': `${((valore - min) / (max - min)) * 100}%` }, oninput: (e) => cambia(Number(e.target.value)), onchange: () => finito?.() }));

/** Una riga che si preme: apre qualcosa o fa qualcosa. */
export const rigaTasto = ({ icona: i, nome, nota, valore, fai, href, spento = false }) => h(href ? 'a' : 'button', { class: 'riga premibile', ...(href ? { href, target: '_blank', rel: 'noopener noreferrer' } : { type: 'button', onclick: fai, disabled: spento }) }, i && icona(i), h('span', { class: 'riga-testo' }, h('span', { class: 'riga-nome' }, nome), nota && h('span', { class: 'riga-nota' }, nota)), valore && h('span', { class: 'riga-valore' }, valore), icona(href ? 'fuori' : 'destra', 'fioca'));

export const sezione = (titolo, ...dentro) => h('section', { class: 'sezione' }, h('h2', { class: 'sezione-titolo' }, titolo), h('div', { class: 'scheda' }, dentro));

export const vuoto = ({ icona: i, titolo, testo, tasto }) => h('div', { class: 'vuoto' }, icona(i), h('h3', null, titolo), testo && h('p', null, testo), tasto);

const quadri = new Map();
/** Il codice QR di un indirizzo. Calcolarlo costa, e di solito è sempre lo stesso: si tiene. */
export function quadroQr(indirizzo, nome) { if (!quadri.has(indirizzo)) { const m = qr(indirizzo); quadri.set(indirizzo, { n: m.length + 8, d: tracciato(m) }); } const { n, d } = quadri.get(indirizzo); return h('svg', { class: 'qr', viewBox: `-4 -4 ${n} ${n}`, role: 'img', 'aria-label': nome }, h('rect', { x: -4, y: -4, width: n, height: n }), h('path', { d })); }

/** Barra Smash contro Pass: la lettera e il numero dicono la stessa cosa del colore. */
export const barra = (smash, pass) => h('div', { class: 'barra', role: 'img', 'aria-label': `Smash ${smash}%, Pass ${pass}%` }, h('span', { class: 'di-smash', style: { 'flex-grow': Math.max(smash, 0.001) } }), h('span', { class: 'di-pass', style: { 'flex-grow': Math.max(pass, 0.001) } }));

/** Pallino con l'iniziale di una persona. */
export const faccia = (p) => h('span', { class: 'faccia', style: { '--tinta': `var(--tinta-${p.colore})` }, 'aria-hidden': 'true' }, [...p.nome][0]?.toLocaleUpperCase('it') ?? '?');
