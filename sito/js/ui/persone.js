// Chi gioca: aggiungere, cambiare nome, togliere. Lo stesso elenco serve al gioco a turni e alla lobby.
import { nuovoId, testoPulito } from '../nucleo/base.js';
import { COLORI } from '../nucleo/soundboard.js';
import { h, ridisegna, ridisegnaSubito } from './disegna.js';
import { faccia, icona } from './pezzi.js';

const bozza = {};
/** Un colore che gli altri non hanno ancora, finché ce n'è. */
export const coloreLibero = (persone) => { const presi = new Set(persone.map((p) => p.colore)); for (let i = 0; i < COLORI; i++) { const c = (i * 3) % COLORI; if (!presi.has(c)) return c; } return persone.length % COLORI; };

/**
 * @param {{ chi: string, persone: any[], massimo: number, lungo: number, aggiungi: (p: { id: string, nome: string, colore: number }) => void, rinomina: (id: string, nome: string) => void, togli: (p: any) => void, prima?: any[] }} o
 * chi: identifica il campo che si sta scrivendo. prima: i giocatori dell'ultima volta, da riprendere con un tocco
 */
export function Persone({ chi, persone, massimo, lungo, aggiungi, rinomina, togli, prima = [] }) {
  const nome = bozza[chi] ?? '', pulito = testoPulito(nome, lungo), pieno = persone.length >= massimo, doppio = persone.some((p) => p.nome.toLocaleLowerCase('it') === pulito.toLocaleLowerCase('it'));
  // Più nomi insieme, separati da virgole: «Anna, Luca, Marta». Mentre si scrive si ridisegna subito, non al prossimo fotogramma: chi preme Invio in fretta non deve perdere il nome
  const nomi = nome.split(/[,;\n]/).map((n) => testoPulito(n, lungo)).filter(Boolean), mandaTutti = () => { const ora = [...persone]; for (const n of nomi) { if (ora.length >= massimo) break; const p = { id: nuovoId(), nome: n, colore: coloreLibero(ora) }; ora.push(p); aggiungi(p); } bozza[chi] = ''; ridisegna(); };
  const manda = (e) => { e.preventDefault(); if (nomi.length && !pieno) mandaTutti(); };
  return h('div', { class: 'persone' },
    persone.length > 0 && h('ul', { class: 'elenco-persone' }, persone.map((p) => h('li', { chiave: p.id }, faccia(p), h('input', { type: 'text', value: p.nome, maxlength: lungo, 'aria-label': `Nome di ${p.nome}`, autocomplete: 'off', enterkeyhint: 'done', onchange: (e) => { const n = testoPulito(e.target.value, lungo); if (n) rinomina(p.id, n); else e.target.value = p.nome; }, onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); } }), h('button', { class: 'tondo piano', type: 'button', 'aria-label': `Togli ${p.nome}`, onclick: () => togli(p) }, icona('chiudi'))))),
    h('form', { class: 'nuova-persona', onsubmit: manda }, h('input', { type: 'text', value: nome, placeholder: pieno ? 'Siete al completo' : persone.length ? 'Chi altro gioca?' : 'Chi gioca?', disabled: pieno, 'aria-label': 'Nome di chi gioca', autocomplete: 'off', enterkeyhint: 'done', maxlength: 200, oninput: (e) => { bozza[chi] = e.target.value; ridisegnaSubito(); } }), h('button', { class: 'tasto pieno', type: 'submit', disabled: !nomi.length || pieno }, icona('piu'), 'Aggiungi')),
    doppio && pulito && h('p', { class: 'nota' }, `C’è già «${pulito}»: aggiungi un’iniziale per distinguerli.`),
    !persone.length && prima.length > 0 && h('button', { class: 'tasto', type: 'button', onclick: () => { const ora = []; for (const x of prima) { const p = { id: nuovoId(), nome: x.nome, colore: coloreLibero(ora) }; ora.push(p); aggiungi(p); } } }, icona('persone'), `Come l’ultima volta: ${prima.slice(0, 3).map((x) => x.nome).join(', ')}${prima.length > 3 ? ` e altri ${prima.length - 3}` : ''}`));
}
