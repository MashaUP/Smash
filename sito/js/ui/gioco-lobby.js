// Lobby locale: chi tocca è sempre in vista, le azioni vanno a suo nome, la classifica si aggiorna da sola.
import { app } from '../contesto.js';
import { numero, nuovoId, percentuali, quandoFu, quanti } from '../nucleo/base.js';
import { NOMI, TIPI } from '../nucleo/conteggi.js';
import * as Lobby from '../nucleo/lobby.js';
import { avviso } from './avvisi.js';
import { imp, suonaAzione } from './azioni.js';
import { h, ridisegna } from './disegna.js';
import { apri, conferma, menu } from './finestre.js';
import { conLobby, elimina, lobby, nuovaLobby, ultimiGiocatori } from './gruppo.js';
import { Persone } from './persone.js';
import { barra, dallAlto, faccia, icona, vuoto } from './pezzi.js';
import { su, vai } from './rotte.js';
import { coppia } from './tastone.js';

let mia = null; const trova = (id) => lobby().lobby.find((l) => l.id === id);
const nome = (l, id) => l.persone.find((p) => p.id === id)?.nome ?? '?';

const tasti = coppia({
  // «contesto» si fissa quando il dito scende: se nel frattempo cambia la persona, l'azione resta di chi stava premendo
  leggi: () => { const l = mia && trova(mia), i = imp(); return l?.stato === 'attiva' && l.attivo ? { mega: i.mega, soglia: i.soglia, contesto: { lobby: l.id, chi: l.attivo } } : null; },
  suAzione(tipo, { gesto, contesto }) { suonaAzione(tipo, { gesto }); const id = nuovoId(), quando = Date.now(); conLobby(contesto.lobby, (l) => Lobby.registra(l, { id, chi: contesto.chi, tipo, quando })); },
});
export const annullaPressioni = () => tasti.annulla();
export function tastiera(e, giu) { if (tasti.tasto(e, giu)) return true; const l = giu && mia ? trova(mia) : null, p = l && /^[1-9]$/.test(e.key) ? l.persone[Number(e.key) - 1] : null; if (!p || l.stato !== 'attiva') return false; cambiaPersona(l, p.id); return true; }
/** Cambiare persona a dito premuto annulla la pressione: così non c'è dubbio su di chi sia. */
function cambiaPersona(l, id) { tasti.annulla(); conLobby(l.id, (x) => Lobby.scegli(x, id)); }

const testa = (titolo, ...altro) => h('header', { class: 'testata' }, h('button', { class: 'tondo piano', type: 'button', 'aria-label': 'Torna ai giochi', onclick: () => su() }, icona('sinistra')), h('h1', null, titolo), h('div', { class: 'testata-tasti' }, altro));
const Partecipanti = (l) => Persone({
  chi: l.id, persone: l.persone, massimo: Lobby.PERSONE, lungo: Lobby.NOME, prima: ultimiGiocatori(l.id), aggiungi: (p) => conLobby(l.id, (x) => Lobby.aggiungi(x, p)), rinomina: (p, n) => conLobby(l.id, (x) => Lobby.rinomina(x, p, n)),
  togli: async (p) => { const c = Lobby.conti(l).get(p.id), n = TIPI.reduce((t, k) => t + c[k], 0); if (n && !(await conferma({ titolo: `Togliere ${p.nome}?`, testo: n === 1 ? 'Si cancella anche la sua azione dalla classifica.' : `Si cancellano anche le sue ${numero(n)} azioni dalla classifica.`, cosa: 'Togli' }))) return; tasti.annulla(); conLobby(l.id, (x) => Lobby.togli(x, p.id)); },
});

export function LobbyLocale(id) {
  mia = id; const l = trova(id);
  if (!l) return h('div', { class: 'schermata gruppo' }, testa('Lobby'), vuoto({ icona: 'domanda', titolo: 'Questa lobby non c’è più', testo: 'È stata eliminata, magari da un’altra scheda.', tasto: h('button', { class: 'tasto pieno', type: 'button', onclick: () => vai('gruppo') }, 'Torna ai giochi') }));
  dallAlto(`${l.id}-${l.stato === 'pausa' ? 'in corso' : l.stato}`);
  return l.stato === 'preparazione' ? Preparazione(l) : l.stato === 'finita' ? Finale(l) : InGioco(l);
}

const Preparazione = (l) => h('div', { class: 'schermata gruppo stretta' }, testa('Lobby'), h('p', { class: 'testo' }, 'Scegli chi tocca, e ogni Smash o Pass va a suo nome. Si può entrare e uscire anche a gioco iniziato.'), h('section', { class: 'sezione' }, h('h2', { class: 'sezione-titolo' }, 'Chi gioca'), Partecipanti(l)), h('button', { class: 'tasto pieno grande', type: 'button', disabled: !l.persone.length, onclick: () => conLobby(l.id, Lobby.inizia) }, l.persone.length ? 'Inizia' : 'Aggiungi almeno una persona'));

function InGioco(l) {
  const i = imp(), pausa = l.stato === 'pausa', attivo = l.persone.find((p) => p.id === l.attivo), u = Lobby.ultima(l), conti = Lobby.conti(l), tot = (p) => TIPI.reduce((n, t) => n + conti.get(p.id)[t], 0);
  return h('div', { class: 'schermata gruppo partita lobby' }, testa('Lobby', h('button', { chiave: 'pausa', class: 'tasto piccolo', type: 'button', onclick: () => { tasti.annulla(); conLobby(l.id, pausa ? Lobby.riprendi : Lobby.pausa); } }, icona(pausa ? 'play' : 'pausa'), pausa ? 'Riprendi' : 'Pausa'), h('button', { class: 'tondo piano', type: 'button', 'aria-label': 'Altro', 'aria-haspopup': 'dialog', onclick: () => altro(l) }, icona('altro'))),
    h('div', { class: 'lobby-gioco' },
      attivo ? h('div', { chiave: 'tocca', class: 'tocca', style: { '--tinta': `var(--tinta-${attivo.colore})` } }, faccia(attivo), h('span', { 'aria-live': 'polite' }, h('span', null, 'Tocca a'), h('strong', null, attivo.nome))) : h('p', { chiave: 'nessuno', class: 'testo centro' }, 'Non c’è più nessuno: aggiungi una persona dal menu.'),
      h('div', { class: 'chi', role: 'radiogroup', 'aria-label': 'Chi tocca' }, l.persone.map((p, k) => h('label', { chiave: p.id, class: `opzione ${p.id === l.attivo ? 'qui' : ''}`, style: { '--tinta': `var(--tinta-${p.colore})` } }, h('input', { type: 'radio', name: 'chi', checked: p.id === l.attivo, disabled: pausa, onchange: () => cambiaPersona(l, p.id) }), h('span', null, k < 9 && h('kbd', { 'aria-hidden': 'true' }, k + 1), p.nome, h('b', null, numero(tot(p))))))),
      h('div', { class: `arena ${pausa || !attivo ? 'bloccata' : ''}` }, tasti.disegna({ mega: i.mega, fermi: pausa || !attivo }), i.mega && i.tastiMega && h('div', { chiave: 'mega', class: 'tasti-mega' }, ['megaSmash', 'megaPass'].map((t) => h('button', { chiave: t, class: `tasto-mega ${t === 'megaSmash' ? 'smash' : 'pass'}`, type: 'button', disabled: pausa, onclick: (e) => tasti.mega(t, e.timeStamp) }, NOMI[t]))), pausa && h('div', { chiave: 'in-pausa', class: 'in-pausa' }, h('strong', null, 'In pausa'), h('button', { class: 'tasto pieno', type: 'button', onclick: () => conLobby(l.id, Lobby.riprendi) }, icona('play'), 'Riprendi'))),
      h('div', { class: 'ultima' }, u ? [h('span', { class: u.tipo.endsWith('mash') ? 'smash' : 'pass' }, `${nome(l, u.chi)}: ${NOMI[u.tipo]}`), h('button', { class: 'tasto piccolo', type: 'button', onclick: () => conLobby(l.id, (x) => Lobby.annulla(x, u.id)) }, icona('annulla'), 'Annulla')] : h('span', null, 'Premi Smash o Pass per cominciare.'))),
    Classifica(l));
}

function Classifica(l, { finale = false } = {}) {
  const righe = Lobby.classifica(l), per = l.criterio, massimo = Math.max(1, ...righe.map((r) => r[per]));
  return h('section', { class: 'classifica', 'aria-label': 'Classifica' }, h('header', null, h('h2', null, 'Classifica'), h('label', { class: 'campo-breve' }, h('span', { class: 'letto' }, 'Ordina per'), h('select', { value: per, onchange: (e) => { const c = e.target.value; conLobby(l.id, (x) => Lobby.criterio(x, c)); } }, Lobby.CRITERI.map(([k, t]) => h('option', { chiave: k, value: k, selected: k === per }, t))))),
    h('ol', null, righe.map((r) => h('li', { chiave: r.persona.id, class: `${r.posto === 1 && r[per] ? 'primo' : ''} ${!finale && r.persona.id === l.attivo ? 'attivo' : ''}`, style: { '--tinta': `var(--tinta-${r.persona.colore})`, '--quota': `${(r[per] / massimo) * 100}%` } }, h('span', { class: 'posto', 'aria-label': `${r.posto}° posto${r.pari ? ', a pari merito' : ''}` }, r.posto === 1 && r[per] ? icona('corona') : `${r.posto}°`, r.pari && h('small', null, 'pari')), faccia(r.persona), h('span', { class: 'riga-testo' }, h('span', { class: 'riga-nome' }, r.persona.nome), h('span', { class: 'riga-nota' }, r.totale ? `Smash ${r.percSmash}% su ${quanti(r.totale, 'voto', 'voti')}` : 'Ancora niente')), h('b', { class: 'punti-classifica' }, numero(r[per]))))),
    !finale && h('p', { class: 'nota' }, 'La percentuale conta insieme Smash e Mega Smash.'));
}

function altro(l) {
  const x = () => trova(l.id);
  void menu({
    titolo: 'Lobby', voci: [
      { icona: 'persone', nome: 'Chi gioca', fai: () => { tasti.annulla(); void apri({ titolo: 'Chi gioca', classe: 'media', corpo: () => (x() ? Partecipanti(x()) : null) }); } }, { icona: 'cronologia', nome: 'Correggi le azioni', fai: () => void apriAzioni(l.id) },
      { icona: 'ripristina', nome: 'Azzera una persona', fai: () => void menu({ titolo: 'Azzera una persona', voci: x().persone.map((p) => ({ icona: 'ripristina', nome: p.nome, fai: async () => { if (await conferma({ titolo: `Azzerare ${p.nome}?`, testo: 'Le sue azioni si cancellano. Resta in gioco e riparte da zero.', cosa: 'Azzera' })) conLobby(l.id, (y) => Lobby.azzera(y, p.id)); } })) }) },
      { icona: 'ripristina', nome: 'Azzera tutti', pericolo: true, fai: async () => { if (await conferma({ titolo: 'Azzerare tutta la classifica?', testo: 'Si cancellano le azioni di tutti. Le persone restano.', cosa: 'Azzera tutti' })) conLobby(l.id, Lobby.azzeraTutto); } },
      { icona: 'traguardo', nome: 'Termina la lobby', fai: async () => { if (await conferma({ titolo: 'Terminare la lobby?', testo: 'Si passa alla classifica finale. Potrai sempre riaprirla.', cosa: 'Termina', pericolo: false })) { tasti.annulla(); const y = Lobby.classifica(x()); conLobby(l.id, Lobby.termina); if (y.some((r) => r.totale)) app.motore.suona({ suono: 'vittoria', sezione: 'home', insieme: 'una' }); } } },
    ],
  });
}

/** Le azioni una per una: si cambia tipo o persona, si tolgono, si rimettono. */
function apriAzioni(id) {
  let quante = 30;
  return apri({
    titolo: 'Correggi le azioni', classe: 'media', corpo: () => {
      const l = trova(id); if (!l) return null; const a = l.azioni.toReversed();
      if (!a.length) return h('p', { class: 'testo' }, 'Ancora nessuna azione.');
      return [h('ol', { class: 'azioni' }, a.slice(0, quante).map((x) => h('li', { chiave: x.id, class: x.annullata ? 'annullata' : '' }, h('select', { 'aria-label': 'Chi', value: x.chi, disabled: !!x.annullata, onchange: (e) => { const chi = e.target.value; conLobby(id, (y) => Lobby.correggi(y, x.id, { chi })); } }, l.persone.map((p) => h('option', { chiave: p.id, value: p.id, selected: p.id === x.chi }, p.nome))), h('select', { 'aria-label': 'Azione', value: x.tipo, disabled: !!x.annullata, onchange: (e) => { const tipo = e.target.value; conLobby(id, (y) => Lobby.correggi(y, x.id, { tipo })); } }, TIPI.map((t) => h('option', { chiave: t, value: t, selected: t === x.tipo }, NOMI[t]))), h('time', null, quandoFu(x.quando)), h('button', { class: 'tondo piano', type: 'button', 'aria-label': x.annullata ? 'Rimetti questa azione' : 'Annulla questa azione', onclick: () => conLobby(id, (y) => (x.annullata ? Lobby.rimetti(y, x.id) : Lobby.annulla(y, x.id))) }, icona(x.annullata ? 'ripristina' : 'cestino'))))),
        a.length > quante && h('button', { class: 'tasto', type: 'button', onclick: () => { quante += 50; ridisegna(); } }, 'Mostra le precedenti'), Object.keys(l.vecchie).length > 0 && quante >= a.length && h('p', { class: 'nota' }, 'Le azioni più vecchie contano nella classifica ma non si correggono più una per una.')];
    },
  });
}

function Finale(l) {
  const t = Lobby.totali(l), smash = t.smash + t.megaSmash, [perc, percPass] = percentuali([smash, t.totale - smash]);
  return h('div', { class: 'schermata gruppo stretta' }, testa('Classifica finale', h('button', { class: 'tondo piano', type: 'button', 'aria-label': 'Elimina la lobby', onclick: async () => { if (await elimina('lobby', l)) vai('gruppo', { sostituisci: true }); } }, icona('cestino'))),
    t.totale ? [Classifica(l, { finale: true }), barra(perc, percPass), h('p', { class: 'legenda' }, h('span', null, `Smash ${perc}%`), h('span', null, `Pass ${percPass}%`)), h('div', { class: 'tabella-larga' }, h('table', null, h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Chi'), TIPI.map((k) => h('th', { chiave: k, scope: 'col' }, NOMI[k])), h('th', { scope: 'col' }, 'Totale'))), h('tbody', null, Lobby.classifica(l).map((r) => h('tr', { chiave: r.persona.id }, h('th', { scope: 'row' }, r.persona.nome), TIPI.map((k) => h('td', { chiave: k }, numero(r[k]))), h('td', null, numero(r.totale))))), h('tfoot', null, h('tr', null, h('th', { scope: 'row' }, 'Tutti'), TIPI.map((k) => h('td', { chiave: k }, numero(t[k]))), h('td', null, numero(t.totale))))))] : vuoto({ icona: 'coppa', titolo: 'Nessuna azione', testo: 'La lobby è finita prima di cominciare.' }),
    h('div', { class: 'azioni-basse' }, h('button', { class: 'tasto', type: 'button', onclick: () => { conLobby(l.id, Lobby.riapri); avviso('Lobby riaperta.'); } }, icona('play'), 'Riapri'), h('button', { class: 'tasto pieno', type: 'button', disabled: !l.persone.length, onclick: () => nuovaLobby({ persone: l.persone.map((p) => ({ id: nuovoId(), nome: p.nome, colore: p.colore })) }) }, icona('ripeti'), 'Nuova con gli stessi')));
}
