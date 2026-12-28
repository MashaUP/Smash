// I miei suoni: tutti gli audio importati, dove si usano, quanto occupano.
import { app } from '../contesto.js';
import * as Miei from '../dati/miei-suoni.js';
import { dimensione, durata, nuovoId, quanti } from '../nucleo/base.js';
import { NOMI, TIPI } from '../nucleo/conteggi.js';
import { assegna, mio } from '../nucleo/scelte.js';
import * as Board from '../nucleo/soundboard.js';
import { spazio } from '../piattaforma/piattaforma.js';
import { avviso } from './avvisi.js';
import { h, ridisegna } from './disegna.js';
import { apri, chiediNome, conferma, menu } from './finestre.js';
import { importa, ondaFerma } from './importa.js';
import { cambiaBoard, iconaPad, nomePad } from './pad.js';
import { icona, iconaSuono, vuoto } from './pezzi.js';
import { vai } from './rotte.js';
import { tastoProva } from './voci.js';

let liberi = null;
export const misuraSpazio = () => void spazio().then((s) => { liberi = s?.liberi ?? null; ridisegna(); });

/** «Smash, Mega Pass e 2 pulsanti» */
function doveSiUsa(id) { const u = Miei.usi(app.stato, id), p = [...u.voci.map((t) => NOMI[t]), ...(u.pulsanti.length ? [quanti(u.pulsanti.length, 'pulsante', 'pulsanti')] : [])]; return p.length > 1 ? `${p.slice(0, -1).join(', ')} e ${p.at(-1)}` : (p[0] ?? ''); }

async function nuovo() { const id = await importa(); if (id) { misuraSpazio(); assegnaA(id); } }

export function assegnaA(id) {
  const s = Miei.trova(app.stato, id); if (!s) return; const board = Board.attiva(app.stato.leggi('soundboard')), pag = board.pagine.find((p) => p.id === board.iniziale) ?? board.pagine[0];
  void menu({
    titolo: `«${s.nome}»: dove lo metti?`, voci: [
      ...TIPI.map((t) => ({ icona: 'microfono', nome: `Voce di ${NOMI[t]}`, fai: () => { app.stato.cambia({ voci: (v) => assegna(v, t, mio(id)) }); avviso(`Adesso ${NOMI[t]} suona «${s.nome}».`, { tipo: 'bene' }); } })),
      { icona: 'griglia', nome: `Nuovo pulsante in «${board.nome}»`, fai: () => { const b = nuovoId(); cambiaBoard((x) => Board.aggiungiPulsante(x, board.id, pag.id, { id: b, nome: null, icona: null, colore: pag.pulsanti.length % Board.COLORI, suono: mio(id), originale: null, ripeti: false })); avviso(`Aggiunto alla pagina «${pag.nome}».`, { tipo: 'bene', azione: { nome: 'Vai', fai: () => vai('soundboard') } }); } },
      { icona: 'tocco', nome: 'Un pulsante che c’è già', fai: () => scegliPulsante(id, board) }, { icona: 'fatto', nome: 'Per ora da nessuna parte', fai: () => {} },
    ],
  });
}
function scegliPulsante(id, board) { void apri({ titolo: 'Quale pulsante?', classe: 'media', corpo: (chiudi) => board.pagine.filter((p) => p.pulsanti.length).map((p) => h('fieldset', { chiave: p.id, class: 'gruppo-voci' }, h('legend', null, p.nome), p.pulsanti.map((b) => h('button', { chiave: b.id, class: 'voce voce-tasto', type: 'button', onclick: () => { cambiaBoard((x) => Board.cambiaPulsante(x, board.id, b.id, { suono: mio(id) })); chiudi(); avviso(`Il pulsante «${nomePad(b)}» ha il suono nuovo.`, { tipo: 'bene' }); } }, iconaSuono(iconaPad(b)), h('span', { class: 'riga-nome' }, nomePad(b))))))}); }

async function elimina(s) {
  const usato = doveSiUsa(s.id);
  if (!(await conferma({ titolo: `Eliminare «${s.nome}»?`, testo: usato ? `Lo usano: ${usato}. Le voci tornano a quella di serie; i pulsanti riprendono il suono originale o, se non l’hanno, restano senza suono.` : 'Il file si cancella dall’app. L’originale sul tuo dispositivo non cambia.', cosa: 'Elimina' }))) return;
  app.motore.ferma('prova'); await Miei.elimina(app.stato, s.id); app.motore.deposito.dimentica(mio(s.id)); misuraSpazio(); avviso(`«${s.nome}» eliminato.`);
}
const gestisci = (s) => void menu({
  titolo: s.nome, voci: [
    { icona: 'tocco', nome: 'Usalo in…', fai: () => assegnaA(s.id) }, { icona: 'matita', nome: 'Rinomina', fai: async () => { const n = await chiediNome({ titolo: 'Rinomina il suono', valore: s.nome, max: 40 }); if (n) Miei.rinomina(app.stato, s.id, n); } },
    { icona: 'aggiorna', nome: 'Sostituisci il file', fai: async () => { if (await importa({ sostituisci: s.id })) misuraSpazio(); } }, { icona: 'cestino', nome: 'Elimina', pericolo: true, fai: () => void elimina(s) },
  ],
});

export function Raccolta() {
  const e = app.stato.leggi('suoni').elenco.toSorted((a, b) => b.creato - a.creato);
  return h('div', { class: 'schermata stretta', rif: misuraSpazio }, h('header', { class: 'testata' }, h('button', { class: 'tondo piano', type: 'button', 'aria-label': 'Torna alle impostazioni', onclick: () => vai('impostazioni') }, icona('sinistra')), h('h1', null, 'I miei suoni'), h('div', { class: 'testata-tasti' }, h('button', { class: 'tasto pieno piccolo', type: 'button', onclick: () => void nuovo() }, icona('carica'), 'Importa'))),
    e.length ? h('div', { class: 'scheda' }, e.map((s) => { const u = doveSiUsa(s.id); return h('div', { chiave: s.id, class: 'voce suono-mio' }, tastoProva(mio(s.id), s.nome), h('span', { class: 'riga-testo' }, h('span', { class: 'riga-nome' }, s.nome), h('span', { class: 'riga-nota' }, `${durata(s.durata)}, ${dimensione(s.byte)}${u ? `. In uso: ${u}` : '. Non ancora usato'}`)), ondaFerma(s.onda.filter((_, i) => i % 3 === 0)), h('button', { class: 'tondo piano', type: 'button', 'aria-label': `Gestisci ${s.nome}`, 'aria-haspopup': 'dialog', onclick: () => gestisci(s) }, icona('altro'))); }))
      : vuoto({ icona: 'note', titolo: 'Ancora nessun suono tuo', testo: 'Importa un MP3, un WAV, un OGG o un M4A e usalo per Smash, per Pass o nella Soundboard.', tasto: h('button', { class: 'tasto pieno', type: 'button', onclick: () => void nuovo() }, icona('carica'), 'Importa un suono') }),
    h('p', { class: 'nota' }, e.length ? `${quanti(e.length, 'suono occupa', 'suoni occupano')} ${dimensione(Miei.spazio(app.stato))}. ` : '', liberi !== null ? `Spazio ancora disponibile per l’app: circa ${dimensione(liberi)}. ` : '', 'I file restano su questo dispositivo e non vengono mandati a nessuno.'));
}
