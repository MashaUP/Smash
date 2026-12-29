// Giocare in gruppo: si sceglie il gioco, si riprende quello lasciato a metà, si riguardano i vecchi.
import { app } from '../contesto.js';
import { nuovoId, quandoFu, quanti } from '../nucleo/base.js';
import * as Lobby from '../nucleo/lobby.js';
import { STORICO } from '../nucleo/schema.js';
import { totaliDi } from '../nucleo/riepilogo.js';
import { scadenza } from '../nucleo/stanza.js';
import * as Turni from '../nucleo/turni.js';
import { online, rileggi } from '../piattaforma/collegamenti.js';
import { h, ridisegna } from './disegna.js';
import { conferma } from './finestre.js';
import { crea, entraConCodice } from './online-ingresso.js';
import { icona } from './pezzi.js';
import { vai } from './rotte.js';

export const turni = () => app.stato.leggi('turni');
export const lobby = () => app.stato.leggi('lobby');
/** Cambia una partita sola. */
export const conPartita = (id, f) => { const mossa = Date.now(); app.stato.cambia({ turni: (t) => { const partite = t.partite.map((p) => { if (p.id !== id) return p; const q = f(p); return q === p ? p : { ...q, mossa }; }); return partite.every((p, i) => p === t.partite[i]) ? t : { ...t, partite }; } }); };
export const conLobby = (id, f) => { const mossa = Date.now(); app.stato.cambia({ lobby: (t) => { const elenco = t.lobby.map((l) => { if (l.id !== id) return l; const q = f(l); return q === l ? l : { ...q, mossa }; }); return elenco.every((l, i) => l === t.lobby[i]) ? t : { ...t, lobby: elenco }; } }); };

/** Fa posto togliendo la più vecchia tra quelle concluse; se non ce ne sono, la più vecchia in assoluto. */
const conPosto = (elenco) => { if (elenco.length < STORICO) return elenco; const perEta = [...elenco].sort((a, b) => (a.stato === 'finita' ? 0 : 1) - (b.stato === 'finita' ? 0 : 1) || a.mossa - b.mossa); return elenco.filter((x) => x !== perEta[0]); };
export function nuovaPartita({ giocatori = [], segreta = false } = {}) { const id = nuovoId(), quando = Date.now(); app.stato.cambia({ turni: (t) => ({ aperta: id, partite: [Turni.nuova({ id, quando, giocatori, segreta }), ...conPosto(t.partite)] }) }); vai(`gruppo/turni/${id}`); }
export function nuovaLobby({ persone = [] } = {}) { const id = nuovoId(), quando = Date.now(); app.stato.cambia({ lobby: (t) => ({ aperta: id, lobby: [Lobby.nuova({ id, quando, persone }), ...conPosto(t.lobby)] }) }); vai(`gruppo/lobby/${id}`); }

/** Le partite mai cominciate e senza nessuno dentro spariscono da sole. */
export function pulisciBozze() { const vuota = (x, k) => x.stato === 'preparazione' && !x[k].length; app.stato.cambia({ turni: (t) => (t.partite.some((p) => vuota(p, 'giocatori')) ? { ...t, partite: t.partite.filter((p) => !vuota(p, 'giocatori')) } : t), lobby: (t) => (t.lobby.some((l) => vuota(l, 'persone')) ? { ...t, lobby: t.lobby.filter((l) => !vuota(l, 'persone')) } : t) }); }

export const elimina = async (genere, x) => {
  if (x.stato !== 'preparazione' && !(await conferma({ titolo: genere === 'turni' ? 'Eliminare la partita?' : 'Eliminare la lobby?', testo: 'Voti, nomi e risultati si cancellano da questo dispositivo.', cosa: 'Elimina' }))) return false;
  app.stato.cambia(genere === 'turni' ? { turni: (t) => ({ aperta: t.aperta === x.id ? null : t.aperta, partite: t.partite.filter((p) => p.id !== x.id) }) } : { lobby: (t) => ({ aperta: t.aperta === x.id ? null : t.aperta, lobby: t.lobby.filter((l) => l.id !== x.id) }) }); return true;
};

const tutte = () => [...turni().partite.map((x) => ({ genere: 'turni', x, gente: Turni.attivi(x), titolo: 'A turni' })), ...lobby().lobby.map((x) => ({ genere: 'lobby', x, gente: x.persone, titolo: 'Lobby' }))].sort((a, b) => b.x.mossa - a.x.mossa);
export const inCorso = () => tutte().filter((t) => t.x.stato !== 'finita' && t.gente.length);
/** I giocatori dell'ultima volta. */
export const ultimiGiocatori = (tranne) => tutte().find((t) => t.x.id !== tranne && t.gente.length)?.gente ?? [];

const STATI = { preparazione: 'Da iniziare', 'in corso': 'In corso', attiva: 'In corso', pausa: 'In pausa', finita: 'Finita' };
const Riga = ({ genere, x, gente, titolo }) => { const nomi = gente.slice(0, 4).map((p) => p.nome).join(', ') + (gente.length > 4 ? ` e altri ${gente.length - 4}` : ''), quante = genere === 'turni' ? quanti(x.giri.filter((g) => g.chiuso).length, 'giro', 'giri') : quanti(Lobby.totali(x).totale, 'azione', 'azioni'); return h('div', { chiave: x.id, class: 'voce' }, h('button', { class: 'voce-tasto', type: 'button', onclick: () => vai(`gruppo/${genere}/${x.id}`) }, icona(genere === 'turni' ? 'tocco' : 'coppa'), h('span', { class: 'riga-testo' }, h('span', { class: 'riga-nome' }, `${titolo}: ${nomi}`), h('span', { class: 'riga-nota' }, `${STATI[x.stato]}, ${quante}, ${quandoFu(x.mossa)}`)), icona('destra', 'fioca')), h('button', { class: 'tondo piano', type: 'button', 'aria-label': `Elimina ${titolo} con ${nomi}`, onclick: () => void elimina(genere, x) }, icona('cestino'))); };

// ── Le lobby su più telefoni: quelle da cui si può ancora rientrare, e i riepiloghi di quelle finite ──
const serate = () => app.stato.leggi('online').stanze.filter((x) => x.riepilogo || Date.now() < scadenza(x.codice, x.nata));
const togliSerata = async (x) => { if (await conferma({ titolo: x.riepilogo ? 'Eliminare questo riepilogo?' : 'Togliere questa lobby dall’elenco?', testo: x.riepilogo ? 'Si cancella da questo dispositivo. Chi c’era tiene il suo.' : 'La serata va avanti senza di te, e con il codice puoi rientrare.', cosa: x.riepilogo ? 'Elimina' : 'Togli' })) app.stato.cambia({ online: (o) => ({ ...o, stanze: o.stanze.filter((y) => y.id !== x.id) }) }); };
const RigaSerata = (x) => { const t = x.riepilogo && totaliDi(x.riepilogo), nome = `Lobby di ${x.nome}`; return h('div', { chiave: x.id, class: 'voce' }, h('button', { class: 'voce-tasto', type: 'button', onclick: () => vai(`gruppo/online/${x.codice}`) }, icona('telefono'), h('span', { class: 'riga-testo' }, h('span', { class: 'riga-nome' }, nome), h('span', { class: 'riga-nota' }, t ? `Finita, ${quanti(t.persone, 'persona', 'persone')}, ${quanti(t.tutto, 'azione', 'azioni')}, ${quandoFu(x.riepilogo.finita)}` : `${x.stato === 'aperta' ? 'Su più telefoni' : 'Sei uscito'}, codice ${x.codice}, ${quandoFu(x.quando)}`)), icona('destra', 'fioca')), h('button', { class: 'tondo piano', type: 'button', 'aria-label': `${x.riepilogo ? 'Elimina il riepilogo della' : 'Togli dall’elenco la'} ${nome}`, onclick: () => void togliSerata(x) }, icona('cestino'))); };

let riletto = false;
/** Creare o entrare. Finché chi pubblica Smash! non ha collegato il server lo si dice qui, invece di far premere un pulsante che non può funzionare. */
function PiuTelefoni() {
  const c = !!online(); if (!c && !riletto) { riletto = true; void rileggi({ subito: true }).then((x) => { if (x) ridisegna(); }); }
  return h('section', { class: 'telefoni', 'aria-label': 'Ognuno dal suo telefono' }, h('div', { class: 'telefoni-testo' }, h('h2', { class: 'gioco-nome' }, icona('telefono'), 'Ognuno dal suo telefono'), h('p', { class: 'gioco-nota' }, 'Tutti premono insieme, anche lontani. Classifiche dal vivo, votazioni anonime, emoji e premi a fine serata.')),
    c ? h('div', { chiave: 'tasti', class: 'telefoni-tasti' }, h('button', { class: 'tasto pieno', type: 'button', onclick: crea }, 'Crea una lobby'), h('button', { class: 'tasto', type: 'button', onclick: entraConCodice }, 'Ho un codice')) : h('p', { chiave: 'spenta', class: 'nota' }, 'Non ancora accesa: chi pubblica Smash! deve collegare il server.'));
}

export function Gruppo() {
  const miste = [...tutte().map((t) => ({ quando: t.x.mossa, finita: t.x.stato === 'finita', vuota: !t.gente.length, riga: () => Riga(t) })), ...serate().map((x) => ({ quando: x.quando, finita: !!x.riepilogo, riga: () => RigaSerata(x) }))].sort((a, b) => b.quando - a.quando), aperte = miste.filter((x) => !x.finita && !x.vuota), finite = miste.filter((x) => x.finita);
  return h('div', { class: 'schermata gruppo' }, h('header', { class: 'testata' }, h('h1', null, 'In gruppo')),
    h('div', { class: 'giochi' }, PiuTelefoni(),
      h('button', { class: 'gioco smash', type: 'button', onclick: () => nuovaPartita() }, icona('tocco'), h('span', { class: 'gioco-nome' }, 'A turni'), h('span', { class: 'gioco-nota' }, 'Tutti votano la stessa cosa, uno alla volta. Anche in segreto.')),
      h('button', { class: 'gioco pass', type: 'button', onclick: () => nuovaLobby() }, icona('coppa'), h('span', { class: 'gioco-nome' }, 'Lobby'), h('span', { class: 'gioco-nota' }, 'Scegli chi tocca e premi. La classifica si aggiorna da sola.'))),
    aperte.length > 0 && h('section', { chiave: 'aperte', class: 'sezione' }, h('h2', { class: 'sezione-titolo' }, 'Da riprendere'), h('div', { class: 'scheda' }, aperte.map((x) => x.riga()))),
    finite.length > 0 && h('section', { chiave: 'finite', class: 'sezione' }, h('h2', { class: 'sezione-titolo' }, 'Finite'), h('div', { class: 'scheda' }, finite.map((x) => x.riga()))),
    h('p', { class: 'nota centro' }, 'A turni e Lobby si giocano su questo dispositivo, anche senza rete. Per giocare ognuno dal suo telefono la rete serve, un account no.'));
}
