// Gioco a turni: preparazione, voto, risultati del giro, riepilogo.
import { app } from '../contesto.js';
import { nuovoId, quanti } from '../nucleo/base.js';
import * as Turni from '../nucleo/turni.js';
import { vibra } from '../piattaforma/piattaforma.js';
import { avviso } from './avvisi.js';
import { imp, suonaAzione } from './azioni.js';
import { h, ridisegna } from './disegna.js';
import { apri, conferma, menu } from './finestre.js';
import { conPartita, elimina, nuovaPartita, turni, ultimiGiocatori } from './gruppo.js';
import { Persone } from './persone.js';
import { barra, dallAlto, faccia, icona, interruttore, vuoto } from './pezzi.js';
import { su, vai } from './rotte.js';
import { coppia } from './tastone.js';

// Dopo ogni passaggio lo schermo resta fermo un attimo, e un po' di più se si continua a toccarlo: una raffica di tocchi non deve votare,
// saltare o confermare anche per il prossimo, né finire sui pulsanti della schermata che compare al posto di quella vecchia
const PAUSA = 650, PASSO = 400, ANCORA = 350;
const vista = { fermi: 0, svelato: null }; let mia = null;
const fermo = () => performance.now() < vista.fermi;
const ferma = (ms) => { vista.fermi = Math.max(vista.fermi, performance.now() + ms); setTimeout(ridisegna, ms + 20); };
const trova = (id) => turni().partite.find((p) => p.id === id);
const VOTI = { smash: 'Smash', pass: 'Pass' };

const tasti = coppia({
  leggi: () => { const p = mia && trova(mia); if (fermo()) { ferma(ANCORA); return null; } return p?.stato === 'in corso' && p.tocca && !p.consegna ? { mega: false, soglia: 0, subito: false, contesto: { giro: Turni.giro(p).id, chi: p.tocca } } : null; },
  suAzione(voto, { gesto, contesto }) {
    const p = trova(mia); if (!p || !contesto || fermo()) return; const dopo = Turni.vota(p, { ...contesto, voto }); if (dopo === p) return; ferma(PAUSA);
    // In segreto suono e vibrazione sono uguali per tutti: non devono tradire la risposta
    if (p.segreta) { app.motore.suona({ suono: 'pop', sezione: 'home', insieme: 'una', gesto }); if (imp().vibrazione) vibra(15); } else suonaAzione(voto, { gesto }); conPartita(mia, (x) => Turni.vota(x, { ...contesto, voto }));
  },
});
export const annullaPressioni = () => tasti.annulla();
export const tastiera = (e, giu) => tasti.tasto(e, giu);

export function PartitaTurni(id) {
  mia = id; const p = trova(id);
  if (!p) return h('div', { class: 'schermata gruppo' }, testa('A turni'), vuoto({ icona: 'domanda', titolo: 'Questa partita non c’è più', testo: 'È stata eliminata, magari da un’altra scheda.', tasto: h('button', { class: 'tasto pieno', type: 'button', onclick: () => vai('gruppo') }, 'Torna ai giochi') }));
  return p.stato === 'preparazione' ? Preparazione(p) : p.stato === 'finita' ? Riepilogo(p) : Turni.giro(p).chiuso ? FineGiro(p) : Voto(p);
}
const schermo = (classe, ...dentro) => h('div', { class: `schermata gruppo partita ${classe} ${fermo() ? 'trattenuta' : ''}`, onpointerdown: () => { if (fermo()) ferma(ANCORA); } }, dentro);
const testa = (titolo, ...altro) => h('header', { class: 'testata' }, h('button', { class: 'tondo piano', type: 'button', 'aria-label': 'Torna ai giochi', onclick: () => su() }, icona('sinistra')), h('h1', null, titolo), h('div', { class: 'testata-tasti' }, altro));

const Giocatori = (p, togli) => Persone({ chi: p.id, persone: Turni.attivi(p), massimo: Turni.GIOCATORI, lungo: Turni.NOME, prima: ultimiGiocatori(p.id), aggiungi: (g) => conPartita(p.id, (x) => Turni.aggiungi(x, g)), rinomina: (g, n) => conPartita(p.id, (x) => Turni.rinomina(x, g, n)), togli: togli ?? ((g) => conPartita(p.id, (x) => Turni.togli(x, g.id))) });

function Preparazione(p) {
  const n = Turni.attivi(p).length;
  return h('div', { class: 'schermata gruppo stretta' }, testa('A turni'), h('p', { class: 'testo' }, 'A ogni giro si vota la stessa cosa, uno alla volta. Poi si vedono i risultati.'), h('section', { class: 'sezione' }, h('h2', { class: 'sezione-titolo' }, 'Chi gioca'), Giocatori(p)),
    h('div', { class: 'scheda' }, interruttore({ nome: 'Voto segreto', nota: 'Le risposte si scoprono solo alla fine del giro. Il suono è uguale per tutti.', acceso: p.segreta, cambia: (x) => conPartita(p.id, (y) => ({ ...y, segreta: x })) })),
    h('button', { class: 'tasto pieno grande', type: 'button', disabled: n < 2, onclick: () => { const g = nuovoId(); conPartita(p.id, (x) => Turni.inizia(x, g)); } }, n < 2 ? 'Servono almeno due persone' : 'Inizia'));
}

const Soggetto = (p, g) => h('input', { chiave: `soggetto-${g.id}`, class: 'soggetto', type: 'text', value: g.soggetto, maxlength: Turni.SOGGETTO, placeholder: 'Su chi, o su che cosa? (facoltativo)', 'aria-label': 'Su che cosa si vota in questo giro', autocomplete: 'off', enterkeyhint: 'done', onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); }, onchange: (e) => { const v = e.target.value; conPartita(p.id, (x) => Turni.soggetto(x, g.id, v)); } });
const nomeDi = (p, id) => p.giocatori.find((g) => g.id === id)?.nome ?? '?';

function Voto(p) {
  const g = Turni.giro(p), tocca = p.giocatori.find((x) => x.id === p.tocca), fermi = fermo(), ultimo = [...Object.keys(g.voti), ...g.saltati].filter((x) => Turni.attivi(p).some((y) => y.id === x)).at(-1);
  const annulla = ultimo && h('button', { chiave: 'annulla', class: 'tasto', type: 'button', onclick: () => { tasti.annulla(); ferma(PASSO); conPartita(p.id, (x) => Turni.ripensa(x, { giro: g.id, chi: ultimo })); } }, icona('annulla'), p.segreta ? `${nomeDi(p, ultimo)} ci ripensa` : `Correggi ${nomeDi(p, ultimo)}`);
  const fila = h('ul', { class: 'fila-voti', 'aria-label': 'Chi ha già risposto' }, Turni.attivi(p).map((x) => { const v = g.voti[x.id], s = g.saltati.includes(x.id), cosa = v ? (p.segreta ? 'votato' : v) : s ? 'saltato' : x.id === p.tocca ? 'tocca' : 'attesa'; return h('li', { chiave: x.id, class: cosa }, faccia(x), h('span', null, x.nome), h('small', null, { votato: 'Ha votato', smash: 'Smash', pass: 'Pass', saltato: 'Saltato', tocca: 'Sta votando', attesa: '' }[cosa])); }));
  dallAlto(`${g.id}-${p.consegna ? 'consegna' : 'voto'}`);
  return schermo('al-voto', testa(`Giro ${p.giri.length}`, h('button', { class: 'tondo piano', type: 'button', 'aria-label': 'Altro', 'aria-haspopup': 'dialog', onclick: () => altro(p) }, icona('altro'))), Soggetto(p, g),
    p.consegna
      ? h('div', { chiave: 'consegna', class: 'consegna' }, faccia(tocca), h('p', null, 'Passa il telefono a'), h('h2', null, tocca.nome), h('button', { class: 'tasto pieno grande', type: 'button', onclick: () => { ferma(PASSO); conPartita(p.id, Turni.pronto); } }, `Sono ${tocca.nome}`))
      : [h('div', { chiave: 'tocca', class: 'tocca', 'aria-live': 'polite' }, h('span', null, 'Tocca a'), h('strong', null, tocca.nome)), h('div', { chiave: 'arena', class: `arena ${fermi ? 'bloccata' : ''}` }, tasti.disegna({ mega: false, fermi }))],
    fila, h('div', { class: 'azioni-basse' }, annulla, !p.consegna && h('button', { chiave: 'salta', class: 'tasto', type: 'button', onclick: () => { tasti.annulla(); ferma(PASSO); conPartita(p.id, (x) => Turni.salta(x, { giro: g.id, chi: p.tocca })); } }, icona('salta'), 'Salta')));
}

function FineGiro(p) {
  const g = Turni.giro(p), r = Turni.risultatoGiro(g), chiuso = p.segreta && vista.svelato !== g.id; dallAlto(`${g.id}-${chiuso ? 'chiuso' : 'fine'}`);
  if (chiuso) return schermo('', testa(`Giro ${p.giri.length}`), h('div', { class: 'consegna' }, icona('lucchetto', 'enorme'), h('h2', null, 'Hanno risposto tutti'), g.soggetto && h('p', null, g.soggetto), h('button', { class: 'tasto pieno grande', type: 'button', onclick: () => { vista.svelato = g.id; ferma(PASSO); if (r.totale) { if (r.smash === r.pass) app.motore.suona({ suono: 'suspense', sezione: 'home', insieme: 'una' }); else suonaAzione(r.smash > r.pass ? 'smash' : 'pass'); } ridisegna(); } }, icona('occhio'), 'Scopri i voti')));
  return schermo('stretta', testa(`Giro ${p.giri.length}`, h('button', { class: 'tondo piano', type: 'button', 'aria-label': 'Altro', 'aria-haspopup': 'dialog', onclick: () => altro(p) }, icona('altro'))), Soggetto(p, g), Verdetto(r), VotiDelGiro(p, g),
    h('div', { class: 'azioni-basse' }, h('button', { class: 'tasto', type: 'button', onclick: () => conPartita(p.id, Turni.concludi) }, icona('traguardo'), 'Concludi'), h('button', { class: 'tasto pieno', type: 'button', onclick: () => { const id = nuovoId(); ferma(PASSO); conPartita(p.id, (x) => Turni.nuovoGiro(x, id)); } }, 'Prossimo giro', icona('freccia'))));
}
const Verdetto = (r) => (r.totale ? h('div', { class: `verdetto ${r.smash === r.pass ? 'pari' : r.smash > r.pass ? 'smash' : 'pass'}`, role: 'status' }, h('strong', null, r.smash === r.pass ? 'Pareggio' : r.smash > r.pass ? 'SMASH' : 'PASS'), barra(r.percSmash, r.percPass), h('p', { class: 'legenda' }, h('span', null, `${quanti(r.smash, 'Smash', 'Smash')} (${r.percSmash}%)`), h('span', null, `${quanti(r.pass, 'Pass', 'Pass')} (${r.percPass}%)`))) : h('div', { class: 'verdetto pari' }, h('strong', null, 'Nessun voto'), h('p', null, 'Hanno saltato tutti.')));

/** I voti di un giro, da correggere con un tocco. */
const VotiDelGiro = (p, g) => h('ul', { class: 'voti' }, p.giocatori.filter((x) => x.id in g.voti || g.saltati.includes(x.id)).map((x) => h('li', { chiave: x.id }, faccia(x), h('span', { class: 'riga-nome' }, x.nome), h('div', { class: 'scelta voto', role: 'radiogroup', 'aria-label': `Voto di ${x.nome}` }, ['smash', 'pass', null].map((v) => h('label', { chiave: String(v), class: `opzione ${v ?? 'nessuno'}` }, h('input', { type: 'radio', name: `voto-${g.id}-${x.id}`, checked: (g.voti[x.id] ?? null) === v, onchange: () => conPartita(p.id, (y) => Turni.correggi(y, { giro: g.id, chi: x.id, voto: v })) }), h('span', null, v ? VOTI[v] : 'Niente')))))));

function altro(p) {
  void menu({
    titolo: 'Partita', voci: [
      { icona: 'persone', nome: 'Chi gioca', fai: () => void apri({ titolo: 'Chi gioca', classe: 'media', corpo: () => { const x = trova(p.id); return x ? [Giocatori(x, async (g) => { if (Turni.attivi(x).length <= 1) { avviso('Deve restare almeno una persona.'); return; } if (x.giri.some((r) => g.id in r.voti) && !(await conferma({ titolo: `${g.nome} esce dalla partita?`, testo: 'I voti che ha già dato restano nei risultati.', cosa: 'Fai uscire' }))) return; conPartita(x.id, (y) => Turni.togli(y, g.id)); }), h('p', { class: 'nota' }, 'Chi entra adesso vota già in questo giro.')] : null; } }) },
      { icona: 'grafico', nome: 'Risultati finora', fai: () => void apri({ titolo: 'Risultati finora', classe: 'media', corpo: () => { const x = trova(p.id); return x ? Risultati(x) : null; } }) },
      { icona: 'traguardo', nome: 'Concludi la partita', fai: async () => { const g = Turni.giro(trova(p.id)); if (g && !g.chiuso && Object.keys(g.voti).length && !(await conferma({ titolo: 'Concludere la partita?', testo: 'Il giro in corso non è finito: contano solo i voti già dati.', cosa: 'Concludi', pericolo: false }))) return; conPartita(p.id, Turni.concludi); } },
    ],
  });
}

function Risultati(p) {
  const r = Turni.risultati(p); if (!r.totale) return h('p', { class: 'testo' }, p.segreta ? 'I voti di un giro segreto si contano quando il giro è finito.' : 'Ancora nessun voto.');
  return [h('div', { class: 'totale' }, h('b', null, `${r.percSmash}%`), h('span', null, `Smash, su ${quanti(r.totale, 'risposta', 'risposte')} in ${quanti(r.giri, 'giro', 'giri')}`)), barra(r.percSmash, r.percPass), h('p', { class: 'legenda' }, h('span', null, `Smash ${r.smash} (${r.percSmash}%)`), h('span', null, `Pass ${r.pass} (${r.percPass}%)`)),
    h('div', { class: 'tabella-larga' }, h('table', null, h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Chi'), h('th', { scope: 'col' }, 'Smash'), h('th', { scope: 'col' }, 'Pass'), h('th', { scope: 'col' }, 'Smash %'))), h('tbody', null, r.persone.map((x) => h('tr', { chiave: x.giocatore.id }, h('th', { scope: 'row' }, faccia(x.giocatore), x.giocatore.nome, x.giocatore.uscito && h('small', null, 'uscito')), h('td', null, x.smash), h('td', null, x.pass), h('td', null, x.totale ? `${x.percSmash}%` : '–'))))))];
}

function Riepilogo(p) {
  dallAlto(`${p.id}-riepilogo`);
  return h('div', { class: 'schermata gruppo stretta' }, testa('Com’è andata', h('button', { class: 'tondo piano', type: 'button', 'aria-label': 'Elimina la partita', onclick: async () => { if (await elimina('turni', p)) vai('gruppo', { sostituisci: true }); } }, icona('cestino'))), Risultati(p),
    p.giri.length > 0 && h('section', { class: 'sezione' }, h('h2', { class: 'sezione-titolo' }, 'Giro per giro'), h('div', { class: 'scheda' }, p.giri.map((g, i) => { const r = Turni.risultatoGiro(g); return h('details', { chiave: g.id, class: 'giro' }, h('summary', null, h('span', { class: 'riga-testo' }, h('span', { class: 'riga-nome' }, g.soggetto || `Giro ${i + 1}`), h('span', { class: 'riga-nota' }, `Smash ${r.smash}, Pass ${r.pass}`)), h('strong', { class: r.smash === r.pass ? '' : r.smash > r.pass ? 'smash' : 'pass' }, r.smash === r.pass ? 'Pari' : r.smash > r.pass ? 'SMASH' : 'PASS')), VotiDelGiro(p, g)); }))),
    h('button', { class: 'tasto pieno grande', type: 'button', onclick: () => { const gente = Turni.attivi(p); nuovaPartita({ giocatori: gente.map((g) => ({ id: nuovoId(), nome: g.nome, colore: g.colore })), segreta: p.segreta }); } }, icona('ripeti'), 'Rigioca con gli stessi'));
}
