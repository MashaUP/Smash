// Votazioni anonime: prepararne una, votare, il conto alla rovescia, i risultati che compaiono insieme su tutti i telefoni.
import { app } from '../contesto.js';
import { quanti } from '../nucleo/base.js';
import * as S from '../nucleo/stanza.js';
import * as V from '../nucleo/votazioni.js';
import { manda, ora, rete, sonoHost, vota } from '../rete/collegamento.js';
import { avviso } from './avvisi.js';
import { imp } from './azioni.js';
import { h, ridisegna, ridisegnaSubito } from './disegna.js';
import { apri, conferma, menu } from './finestre.js';
import { faccia, icona, interruttore, scelta, vuoto } from './pezzi.js';

const scelte = new Map(), ricambio = new Set(); let foglio = null, fermi = 0; // foglio: la votazione aperta in una finestra. fermi: appena compare, per un attimo non prende tocchi: potrebbero essere per il pulsante che copre
const trova = (id) => rete.stanza?.votazioni.find((p) => p.id === id) ?? null, tempo = (ms) => { const s = Math.ceil(ms / 1000); return s < 60 ? `${s} s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const SENZA_RETE = 'Senza rete non si può votare. Riprova appena torna.', comanda = async (x) => { if (await manda(x)) return true; avviso(rete.collegato ? 'Il server non ha accettato. Riprova.' : 'Sei senza rete: riprova appena torna.', { tipo: 'guaio', chiave: 'comando' }); return false; };

/** Un testo che cambia da solo, senza ridisegnare tutta la pagina. */
const vivo = (classe, leggi, ogni = 200) => h('span', { class: classe, opaco: true, role: 'timer', rif: (el) => { const f = () => { const t = leggi(); if (el.textContent !== t) el.textContent = t; }; f(); const i = setInterval(f, ogni); return () => clearInterval(i); } });
const Tempo = (id) => vivo('tempo', () => { const p = trova(id), m = p && V.manca(p, ora()); return m === null || m === undefined ? '' : tempo(m); });

async function spedisci(p) {
  const s = [...(scelte.get(p.id) ?? [])]; if (!s.length || performance.now() < fermi) return; const e = await vota(p, s);
  if (e === 'fatto') { ricambio.delete(p.id); scelte.delete(p.id); } else avviso(e === 'rete' ? SENZA_RETE : 'Il voto è arrivato tardi: la votazione era già chiusa.', { tipo: 'guaio', chiave: 'voto' }); ridisegna();
}

/** Una votazione, a qualunque punto sia. La stessa scheda sta nella pagina e nella finestra. */
export function Votazione(p) {
  const f = V.fase(p, ora()), s = rete.stanza, mio = rete.votate[p.id], puo = V.puoVotare(p, rete.uid, s.host), chi = V.aventi(p, s), host = sonoHost(), aperta = f === 'aperta' || f === 'pausa';
  const corpo = f === 'mostrata' ? Risultati(p) : f === 'suspense' ? h('div', { chiave: 'suspense', class: 'si-conta' }, h('p', null, 'Voti chiusi. Stiamo contando…'), vivo('conto-rovescia', () => String(Math.max(1, Math.ceil((((V.siVedeDa(trova(p.id) ?? p) ?? 0) + V.SUSPENSE - ora()) / V.SUSPENSE) * 3))), 60)) : f === 'annullata' ? h('p', { chiave: 'annullata', class: 'testo centro' }, 'Votazione annullata dall’host.')
    : f === 'chiusa' ? h('p', { chiave: 'chiusa', class: 'testo centro' }, host ? 'Voti chiusi. Quando premi «Mostra i risultati» compaiono a tutti insieme.' : 'Voti chiusi. I risultati li mostra l’host, a tutti insieme.')
      : !puo ? h('p', { chiave: 'non-puoi', class: 'testo centro' }, host ? 'Hai scelto di non votare in questa.' : 'In questa votazione votano solo alcune persone.')
        : (mio === 'fatto' || mio === 'invio') && !ricambio.has(p.id) ? h('div', { chiave: 'fatto', class: 'votato', role: 'status' }, icona(mio === 'invio' ? 'aggiorna' : 'fatto'), h('strong', null, mio === 'invio' ? 'Mando il voto…' : 'Hai votato'), h('p', null, 'Nessuno vede che cosa hai scelto. I risultati arrivano a tutti insieme.'), mio === 'fatto' && p.cambio && f === 'aperta' && h('button', { class: 'tasto piccolo', type: 'button', onclick: () => { scelte.set(p.id, new Set(rete.schede[p.id] ?? [])); ricambio.add(p.id); ridisegna(); } }, icona('ripeti'), 'Cambia il voto'))
          : Scheda(p, f === 'pausa');
  return h('article', { chiave: p.id, class: `votazione ${f}`, 'aria-label': `Votazione: ${p.domanda}` },
    aperta && h('p', { chiave: 'stato', class: 'votazione-stato' }, icona('nascosto'), h('span', null, f === 'pausa' ? 'In pausa' : 'Voto anonimo'), h('span', { class: 'quanti-voti' }, `${quanti(rete.votanti, 'voto', 'voti')} su ${chi.length}`), p.resta !== null && Tempo(p.id)),
    h('h3', { class: 'domanda' }, p.domanda), corpo,
    aperta && puo && mio !== 'fatto' && chi.length < V.POCHI && h('p', { chiave: 'pochi', class: 'nota' }, 'Siete in pochi: dai risultati si può capire chi ha votato cosa.'), host && f !== 'mostrata' && f !== 'suspense' && f !== 'annullata' && Comandi(p, f, chi));
}
function Scheda(p, ferma) {
  const s = scelte.get(p.id) ?? new Set(), metti = (o, si) => { if (performance.now() < fermi) { ridisegna(); return; } const n = new Set(p.multipla ? scelte.get(p.id) : []); /* com'è adesso, non com'era disegnata: due tocchi insieme devono valere tutti e due */ if (si) n.add(o); else n.delete(o); scelte.set(p.id, n); ridisegna(); };
  return h('form', { chiave: 'scheda', class: 'scheda-voto', onsubmit: (e) => { e.preventDefault(); void spedisci(p); } }, h('div', { class: 'risposte', role: p.multipla ? 'group' : 'radiogroup', 'aria-label': 'Risposte' }, p.opzioni.map((o) => h('label', { chiave: o.id, class: `risposta ${s.has(o.id) ? 'scelta' : ''}` }, h('input', { type: p.multipla ? 'checkbox' : 'radio', name: `voto-${p.id}`, checked: s.has(o.id), disabled: ferma, onchange: (e) => metti(o.id, e.target.checked) }), h('span', null, o.testo)))),
    h('button', { class: 'tasto pieno grande', type: 'submit', disabled: ferma || !s.size }, ferma ? 'In pausa' : ricambio.has(p.id) ? 'Cambia il voto' : !s.size ? (p.multipla ? 'Scegli una o più risposte' : 'Scegli una risposta') : 'Vota'), ricambio.has(p.id) && h('button', { chiave: 'tieni', class: 'tasto', type: 'button', onclick: () => { ricambio.delete(p.id); ridisegna(); } }, 'Tieni quello di prima'));
}
function Comandi(p, f, chi) {
  const tutti = chi.length > 0 && rete.votanti >= chi.length, chiudi = async () => { if (!tutti && f !== 'chiusa' && !(await conferma({ titolo: 'Chiudere la votazione?', testo: `${quanti(rete.votanti, 'persona ha', 'persone hanno')} votato su ${chi.length}. Poi non si vota più, e i risultati compaiono a tutti.`, cosa: 'Chiudi e mostra', pericolo: false }))) return; const q = trova(p.id); if (q && ['aperta', 'pausa', 'chiusa'].includes(V.fase(q, ora()))) await comanda(S.mostraVoto(p.id, q.stato === 'chiusa')); };
  return h('div', { chiave: 'comandi', class: 'comandi-voto' }, h('button', { chiave: 'mostra', class: `tasto ${tutti || f === 'chiusa' ? 'pieno' : ''}`, type: 'button', onclick: () => void chiudi() }, icona('occhio'), f === 'chiusa' ? 'Mostra i risultati' : tutti ? 'Hanno votato tutti: mostra' : 'Chiudi e mostra'),
    f === 'aperta' && p.resta !== null && h('button', { chiave: 'pausa', class: 'tasto', type: 'button', onclick: () => void comanda(S.pausaVoto(p.id, V.manca(trova(p.id) ?? p, ora()))) }, icona('pausa'), 'Pausa'), f === 'aperta' && p.resta === null && h('button', { chiave: 'pausa', class: 'tasto', type: 'button', onclick: () => void comanda(S.pausaVoto(p.id, null)) }, icona('pausa'), 'Pausa'), f === 'pausa' && h('button', { chiave: 'riprendi', class: 'tasto', type: 'button', onclick: () => void comanda(S.riprendiVoto(p.id)) }, icona('play'), 'Riprendi'),
    h('button', { chiave: 'altro', class: 'tondo', type: 'button', 'aria-label': 'Altro sulla votazione', 'aria-haspopup': 'dialog', onclick: () => void menu({ titolo: 'Votazione', voci: [f !== 'chiusa' && { icona: 'lucchetto', nome: 'Chiudi, ma non mostrare ancora', fai: () => void comanda(S.chiudiVoto(p.id, false)) }, { icona: 'cestino', nome: 'Annulla la votazione', pericolo: true, fai: async () => { if (await conferma({ titolo: 'Annullare la votazione?', testo: 'I voti già dati si buttano, e nessuno vedrà i risultati.', cosa: 'Annulla la votazione' })) await comanda(S.annullaVoto(p.id)); } }] }) }, icona('altro')));
}

/** @param {any} p @param {any} [e] i risultati già pronti (nel riepilogo) */
export function Risultati(p, e = null) {
  const x = e ?? (rete.esiti[p.id] ? V.esito(p, rete.esiti[p.id].conti, rete.esiti[p.id].votanti) : null); if (!x) return h('p', { chiave: 'arrivano', class: 'testo centro' }, 'I risultati stanno arrivando…');
  if (!x.votanti) return h('p', { chiave: 'nessuno', class: 'testo centro' }, 'Non ha votato nessuno.');
  return h('div', { chiave: 'risultati', class: 'risultati' }, h('p', { class: 'vince' }, icona('corona'), h('span', null, x.pari ? 'Pari merito: ' : '', h('strong', null, x.vincitori.map((v) => v.testo).join(', ')))),
    h('ol', null, V.inFila(x).map((r, k) => h('li', { chiave: r.id, class: r.vince ? 'primo' : '', style: { '--quota': `${r.quota}%`, '--turno': `${Math.min(k, 8) * 70}ms` } }, h('span', { class: 'riga-nome' }, r.testo), h('b', null, `${r.quota}%`), h('span', { class: 'riga-nota' }, quanti(r.voti, 'voto', 'voti'))))), h('p', { class: 'nota' }, `${quanti(x.votanti, 'persona ha', 'persone hanno')} votato${p.multipla ? '. Si potevano dare più risposte: le percentuali dicono quanti hanno scelto ciascuna' : ''}.`));
}

/** La pagina «Voti»: quella in corso e quelle già finite. */
export function Voti() {
  const s = rete.stanza, t = ora(), aperta = V.inCorso(s.votazioni, t), finite = V.concluse(s.votazioni, t).toReversed(), ultima = !aperta && finite[0] && t - V.siVedeDa(finite[0]) < 60e3 ? finite.shift() : null, host = sonoHost();
  return h('div', { class: 'voti-lobby' }, host && !aperta && h('button', { chiave: 'nuova', class: 'tasto pieno grande', type: 'button', onclick: () => nuova() }, icona('piu'), 'Nuova votazione'), aperta && Votazione(aperta), ultima && Votazione(ultima),
    !aperta && !ultima && !finite.length && !host && vuoto({ icona: 'scudo', titolo: 'Ancora nessuna votazione', testo: 'Quando l’host ne lancia una compare qui. Il voto è anonimo.' }), !aperta && !finite.length && !ultima && host && h('p', { chiave: 'spiega', class: 'testo centro' }, 'Una domanda, le risposte, e ognuno vota dal suo telefono. Nessuno vede chi ha scelto cosa, nemmeno tu.'),
    finite.length > 0 && Storico(finite.map((p) => [p, null])));
}
export const Storico = (elenco) => h('section', { chiave: 'storico', class: 'sezione' }, h('h2', { class: 'sezione-titolo' }, 'Votazioni della serata'), h('div', { class: 'scheda' }, elenco.map(([p, e]) => { const x = e ?? (rete.esiti[p.id] ? V.esito(p, rete.esiti[p.id].conti, rete.esiti[p.id].votanti) : null); return h('details', { chiave: p.id, class: 'giro votazione-finita' }, h('summary', null, h('span', { class: 'riga-testo' }, h('span', { class: 'riga-nome' }, p.domanda), h('span', { class: 'riga-nota' }, !x ? '…' : !x.votanti ? 'Nessun voto' : `${x.pari ? 'Pari: ' : ''}${x.vincitori.map((v) => v.testo).join(', ')}`)), icona('giu', 'fioca')), h('div', { class: 'dentro' }, Risultati(p, x))); })));

// ── La finestra che si apre da sola ──
/** Apre la votazione davanti a tutto. Se è già aperta, resta quella. */
export function apriVotazione(id) {
  if (foglio === id) return; foglio = id; fermi = performance.now() + 500;
  void apri({ titolo: 'Votazione', classe: 'media foglio-voto', suChiusura: () => { if (foglio === id) foglio = null; }, corpo: () => { const p = trova(id); return p ? Votazione(p) : h('p', { class: 'testo' }, 'Questa votazione non c’è più.'); }, piede: (chiudi) => { const p = trova(id); return p && V.fase(p, ora()) === 'mostrata' && h('button', { class: 'tasto pieno', type: 'button', onclick: () => chiudi() }, 'Fatto'); } });
}
export const foglioAperto = () => foglio;
/** All'host, che di solito è il telefono collegato alle casse, tocca il rullo di tamburi. */
export const suona = (suono) => { if (imp().effetti) app.motore.suona({ suono, sezione: 'board', insieme: 'sovrapponi', chiave: 'votazione' }); };

// ── Prepararne una ──
const IDEE = ['Chi è il più caotico della serata?', 'Qual è il miglior meme?', 'Quale suono rappresenta meglio questa serata?', 'Chi merita il titolo di Drama Queen?', 'Qual è stato il momento più assurdo?'];
const vuotaBozza = () => ({ domanda: '', opzioni: ['', ''], durata: 60e3, multipla: false, cambio: false, mano: false, host: true, chi: null }); let bozza = vuotaBozza(), parte = false;

export function nuova(da = null) {
  if (da) bozza = { ...vuotaBozza(), ...da }; const cambia = (m) => { Object.assign(bozza, m); ridisegna(); }, metti = (i, t) => { const o = [...bozza.opzioni]; o[i] = t; if (i === o.length - 1 && t.trim() && o.length < S.LIMITI.opzioni) o.push(''); bozza.opzioni = o; ridisegnaSubito(); };
  void apri({
    titolo: 'Nuova votazione', classe: 'alta', corpo: () => {
      const s = rete.stanza; if (!s) return null; const gente = s.persone.filter((p) => !p.uscita), nomi = gente.map((p) => p.nome), suoni = V.opzioniPulite(s.tavola.tasti.filter((t) => !t.tolto).map((t) => t.nome)), riempi = (o) => cambia({ opzioni: o.length < S.LIMITI.opzioni ? [...o, ''] : o });
      return [
        h('label', { class: 'campo' }, h('span', null, 'Domanda'), h('textarea', { class: 'domanda-campo', rows: 2, maxlength: S.LIMITI.domanda, value: bozza.domanda, placeholder: 'Che cosa volete decidere?', autofocus: !bozza.domanda, oninput: (e) => { bozza.domanda = e.target.value; ridisegnaSubito(); } })),
        !bozza.domanda.trim() && h('div', { chiave: 'idee', class: 'idee', 'aria-label': 'Qualche idea' }, IDEE.map((x) => h('button', { chiave: x, class: 'idea', type: 'button', onclick: () => cambia({ domanda: x, ...(x.startsWith('Chi') && !V.opzioniPulite(bozza.opzioni).length ? { opzioni: [...nomi, ''].slice(0, S.LIMITI.opzioni) } : {}) }) }, x))),
        h('fieldset', { class: 'risposte-campo' }, h('legend', null, 'Risposte'), bozza.opzioni.map((o, i) => h('div', { chiave: `r${i}`, class: 'risposta-campo' }, h('input', { type: 'text', maxlength: S.LIMITI.opzione, value: o, placeholder: i < 2 ? `Risposta ${i + 1}` : 'Un’altra risposta', 'aria-label': `Risposta ${i + 1}`, autocomplete: 'off', oninput: (e) => metti(i, e.target.value) }), bozza.opzioni.length > 2 && o && h('button', { class: 'tondo piano', type: 'button', 'aria-label': `Togli la risposta ${i + 1}`, onclick: () => cambia({ opzioni: bozza.opzioni.filter((_, k) => k !== i) }) }, icona('chiudi')))),
          h('div', { class: 'riempi' }, h('button', { class: 'tasto piccolo', type: 'button', disabled: nomi.length < 2, onclick: () => riempi(nomi) }, icona('persone'), 'I nomi di chi c’è'), h('button', { class: 'tasto piccolo', type: 'button', disabled: suoni.length < 2, onclick: () => riempi(suoni) }, icona('note'), 'I suoni'))),
        h('div', { class: 'campo' }, h('span', null, 'Quanto dura'), scelta({ nome: 'durata', etichetta: 'Quanto dura', classe: 'durate', valore: bozza.durata, opzioni: V.DURATE.map(([v, t]) => [v, t.replace(' secondi', ' s').replace(' minuti', ' min').replace(' minuto', ' min')]), cambia: (durata) => cambia({ durata }) })),
        h('details', { class: 'altre-scelte' }, h('summary', null, h('span', null, 'Altre scelte'), icona('giu', 'fioca')), h('div', { class: 'scheda' }, interruttore({ nome: 'Più risposte', nota: 'Ognuno ne può scegliere più d’una', acceso: bozza.multipla, cambia: (multipla) => cambia({ multipla }) }), interruttore({ nome: 'Si può cambiare idea', nota: 'Finché è aperta. Il server tiene la risposta fino alla chiusura, ma non la mostra a nessuno', acceso: bozza.cambio, cambia: (cambio) => cambia({ cambio }) }),
          interruttore({ nome: 'I risultati li mostro io', nota: 'Altrimenti, finito il tempo, compaiono da soli', acceso: bozza.mano, cambia: (mano) => cambia({ mano }) }), interruttore({ nome: 'Voto anch’io', acceso: bozza.host, cambia: (host) => cambia({ host }) }), interruttore({ nome: 'Votano solo alcune persone', acceso: !!bozza.chi, cambia: (x) => cambia({ chi: x ? gente.map((p) => p.id) : null }) }),
          bozza.chi && h('div', { chiave: 'chi', class: 'chi-vota' }, gente.map((p) => h('label', { chiave: p.id, class: 'chi-vota-uno' }, h('input', { type: 'checkbox', checked: bozza.chi.includes(p.id), onchange: (e) => cambia({ chi: e.target.checked ? [...bozza.chi, p.id] : bozza.chi.filter((x) => x !== p.id) }) }), faccia(p), h('span', null, p.nome)))))),
      ];
    },
    piede: (chiudi) => { const manca = V.manchevole(bozza); return h('button', { class: 'tasto pieno', type: 'button', disabled: !!manca || parte, onclick: () => void avvia(chiudi) }, parte ? 'Un momento…' : manca ?? 'Avvia la votazione'); },
  });
}
async function avvia(chiudi) {
  const s = rete.stanza; if (!s || parte || V.manchevole(bozza)) return; if (V.inCorso(s.votazioni, ora())) { avviso('C’è già una votazione in corso: chiudila prima.', { tipo: 'guaio' }); return; }
  parte = true; ridisegna(); const va = await comanda(S.nuovoVoto({ v: S.prossimoVoto(s.votazioni), domanda: V.domandaPulita(bozza.domanda), opzioni: V.opzioniPulite(bozza.opzioni), multipla: bozza.multipla, cambio: bozza.cambio, host: bozza.host, mano: bozza.mano, durata: bozza.durata, chi: bozza.chi })); parte = false; if (va) { const { durata } = bozza; bozza = { ...vuotaBozza(), durata }; chiudi(); } ridisegna();
}
export const pulisciVoti = () => { scelte.clear(); ricambio.clear(); foglio = null; bozza = vuotaBozza(); };
