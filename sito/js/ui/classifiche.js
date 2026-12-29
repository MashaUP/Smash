// Le classifiche della lobby su più telefoni: le stesse dal vivo e nel riepilogo.
import { numero, quanti } from '../nucleo/base.js';
import { CATEGORIE, classifica, perPulsante } from '../nucleo/classifiche.js';
import { h, ridisegna } from './disegna.js';
import { faccia, icona, iconaSuono } from './pezzi.js';

const vista = { quale: 'tutto', tasto: '' };
/** Si riparte dalla classifica generale. */
export const daCapo = () => { vista.quale = 'tutto'; vista.tasto = ''; };
const scegli = (quale) => { vista.quale = quale; ridisegna(); requestAnimationFrame(() => document.querySelector('.categorie [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })); };

const posto = (r) => h('span', { class: 'posto', 'aria-label': `${r.posto}° posto${r.pari ? ', a pari merito' : ''}` }, r.posto === 1 && r.n ? icona('corona') : `${r.posto}°`, r.pari && r.n > 0 && h('small', null, 'pari'));
/** @param {{ righe: any[], io?: string, nota: (r: any) => string }} o */
const Elenco = ({ righe, io, nota }) => { const massimo = Math.max(1, ...righe.map((r) => r.n)); return h('ol', null, righe.map((r) => h('li', { chiave: r.persona.id, class: `${r.posto === 1 && r.n ? 'primo' : ''} ${r.persona.id === io ? 'attivo' : ''}`, style: { '--tinta': `var(--tinta-${r.persona.colore})`, '--quota': `${(r.n / massimo) * 100}%` } }, posto(r), faccia(r.persona), h('span', { class: 'riga-testo' }, h('span', { class: 'riga-nome' }, r.persona.nome, r.persona.id === io && h('small', null, 'tu')), nota(r) && h('span', { class: 'riga-nota' }, nota(r))), h('b', { class: 'punti-classifica' }, numero(r.n))))); };

/** Tutti i pulsanti insieme: per ognuno, i primi tre. */
function VistaGenerale({ persone, tutti, tasti }) {
  const elenco = perPulsante(persone, tutti, tasti); if (!elenco.length) return h('p', { class: 'nota' }, 'Nessuno ha ancora premuto un pulsante della Soundboard.');
  return h('div', { class: 'per-pulsante' }, elenco.map(({ tasto, righe, totale }) => h('section', { chiave: tasto.id, style: { '--tinta': `var(--tinta-${tasto.colore})` } }, h('button', { class: 'per-pulsante-testa', type: 'button', 'aria-label': `Classifica di ${tasto.nome}`, onclick: () => { vista.tasto = tasto.id; ridisegna(); } }, h('span', { class: 'gemma' }, iconaSuono(tasto.icona)), h('strong', null, tasto.nome), h('span', null, quanti(totale, 'volta', 'volte')), icona('destra', 'fioca')),
    h('ol', null, righe.slice(0, 3).map((r) => h('li', { chiave: r.persona.id }, h('span', { class: 'posto' }, `${r.posto}°`), h('span', { class: 'riga-nome' }, r.persona.nome), h('b', null, numero(r.n))))), righe.length > 3 && h('p', { class: 'nota' }, `e altri ${righe.length - 3}`))));
}

/** @param {{ persone: any[], tutti: Map<string, any>, tasti: any[], io?: string, titolo?: string }} o */
export function Classifiche({ persone, tutti, tasti, io, titolo = 'Classifica' }) {
  const [quale, nome, una, molte] = CATEGORIE.find(([k]) => k === vista.quale) ?? ['tasti', 'Per pulsante', 'volta', 'volte'], tasto = quale === 'tasti' ? tasti.find((t) => t.id === vista.tasto) : null, usati = new Set(perPulsante(persone, tutti, tasti).map((x) => x.tasto.id));
  const righe = quale === 'tasti' && !tasto ? null : classifica(persone, tutti, tasto?.id ?? quale), nota = (r) => { const n = tutti.get(r.persona.id); return !n || !r.n ? 'Ancora niente' : quale === 'tutto' ? [[n.smash, 'Smash'], [n.pass, 'Pass'], [n.mega, 'Mega'], [n.suoni, 'suoni']].filter(([x]) => x).map(([x, t]) => `${numero(x)} ${t}`).join(', ') : ''; };
  return h('section', { class: 'classifica viva', 'aria-label': titolo }, h('header', null, h('h2', null, titolo)),
    h('div', { class: 'categorie', role: 'group', 'aria-label': 'Che cosa contare' }, [...CATEGORIE, ['tasti', 'Per pulsante']].map(([k, n]) => h('button', { chiave: k, class: 'categoria', type: 'button', 'aria-pressed': String(k === quale), onclick: () => scegli(k) }, n))),
    quale === 'tasti' && h('label', { chiave: 'quale', class: 'campo-breve' }, h('span', { class: 'letto' }, 'Quale pulsante'), h('select', { value: tasto?.id ?? '', onchange: (e) => { vista.tasto = e.target.value; ridisegna(); } }, h('option', { chiave: 'tutti', value: '', selected: !tasto }, 'Tutti i pulsanti'), tasti.filter((t) => !t.tolto || usati.has(t.id)).map((t) => h('option', { chiave: t.id, value: t.id, selected: t.id === tasto?.id }, t.nome)))),
    righe ? [h('p', { chiave: 'somma', class: 'somma' }, `${tasto?.nome ?? nome}: `, h('b', null, quanti(righe.reduce((n, r) => n + r.n, 0), una, molte)), quale === 'diversi' ? ' in tutto, contati persona per persona' : ' in tutto'), h('div', { chiave: `e-${tasto?.id ?? quale}` }, Elenco({ righe, io, nota }))] : h('div', { chiave: 'generale' }, VistaGenerale({ persone, tutti, tasti })));
}
/** Quando le posizioni sono nascoste: solo i propri numeri. */
export const Miei = (n) => h('dl', { class: 'tabella miei' }, [['smash', 'Smash', n?.smash], ['pass', 'Pass', n?.pass], ['', 'Mega', n?.mega], ['', 'Soundboard', n?.suoni]].map(([c, t, x]) => h('div', { chiave: t, class: c }, h('dt', null, t), h('dd', null, h('b', null, numero(x ?? 0))))));
