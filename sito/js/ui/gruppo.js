// Giocare in gruppo: si sceglie il gioco, si riprende quello lasciato a metà, si riguardano i vecchi.
import { app } from '../contesto.js';
import { nuovoId, quandoFu, quanti } from '../nucleo/base.js';
import * as Lobby from '../nucleo/lobby.js';
import { STORICO } from '../nucleo/schema.js';
import * as Turni from '../nucleo/turni.js';
import { h } from './disegna.js';
import { conferma } from './finestre.js';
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

export function Gruppo() {
  const aperte = inCorso(), finite = tutte().filter((t) => t.x.stato === 'finita');
  return h('div', { class: 'schermata gruppo' }, h('header', { class: 'testata' }, h('h1', null, 'In gruppo')),
    h('div', { class: 'giochi' },
      h('button', { class: 'gioco smash', type: 'button', onclick: () => nuovaPartita() }, icona('tocco'), h('span', { class: 'gioco-nome' }, 'A turni'), h('span', { class: 'gioco-nota' }, 'Tutti votano la stessa cosa, uno alla volta. Anche in segreto.')),
      h('button', { class: 'gioco pass', type: 'button', onclick: () => nuovaLobby() }, icona('coppa'), h('span', { class: 'gioco-nome' }, 'Lobby'), h('span', { class: 'gioco-nota' }, 'Scegli chi tocca e premi. La classifica si aggiorna da sola.'))),
    aperte.length > 0 && h('section', { chiave: 'aperte', class: 'sezione' }, h('h2', { class: 'sezione-titolo' }, 'Da riprendere'), h('div', { class: 'scheda' }, aperte.map(Riga))),
    finite.length > 0 && h('section', { chiave: 'finite', class: 'sezione' }, h('h2', { class: 'sezione-titolo' }, 'Finite'), h('div', { class: 'scheda' }, finite.map(Riga))),
    h('p', { class: 'nota centro' }, 'Si gioca tutti su questo dispositivo: non servono rete, account o altri telefoni.'));
}
