// Il riepilogo della serata: una fotografia di tutto, fatta quando la lobby finisce. Ogni telefono la calcola da sé sugli stessi dati, quindi è uguale per tutti; poi resta su quel telefono, anche quando il server ha già dimenticato la stanza.
import { fra, testoPulito } from './base.js';
import { esiste, SUONI } from './catalogo.js';
import { numeri, totali } from './classifiche.js';
import { TIPI } from './conteggi.js';
import { conta, ricevuta } from './emoji.js';
import { contiDi, LIMITI } from './stanza.js';

export const FORMA = 1, EMOJI = 12; // quante emoji si tengono in classifica

/** La fila più lunga di pressioni dello stesso pulsante, senza contare quelle annullate. @param {Record<string, string>} azioni identificativo → tipo, in ordine di tempo; annullata: «-tipo» */
export function serie(azioni) {
  let t = null, n = 0, meglio = null; for (const id of Object.keys(azioni ?? {}).sort()) { const x = azioni[id]; if (typeof x !== 'string' || x.startsWith('-')) continue; if (x === t) n++; else { t = x; n = 1; } if (!meglio || n > meglio.n) meglio = { t, n }; }
  return meglio;
}

/**
 * @param {object} o
 * @param {string} o.codice @param {any} o.stanza la stanza letta (nucleo/stanza.js) @param {any} o.conti @param {any} o.azioni @param {any} o.reazioni com'erano sul server
 * @param {Record<string, { conti: any, votanti: number }>} o.esiti i risultati delle votazioni mostrate
 */
export function componi({ codice, stanza, conti, azioni, reazioni, esiti }) {
  const mandate = new Map(stanza.persone.map((p) => [p.id, []])); for (const id of Object.keys(reazioni ?? {}).sort()) { const x = reazioni[id], e = ricevuta(x?.e); if (e.length) mandate.get(x.chi)?.push(e); }
  const persone = stanza.persone.map((p) => { const sue = mandate.get(p.id); return { id: p.id, nome: p.nome, colore: p.colore, conti: contiDi(conti?.[p.id]), serie: serie(azioni?.[p.id]), reazioni: sue.length, emoji: conta(sue).slice(0, 3) }; });
  const premuti = new Set(persone.flatMap((p) => Object.keys(p.conti.suoni))), pagina = new Map(stanza.tavola.pagine.map((q) => [q.id, q.nome]));
  return {
    forma: FORMA, codice, nome: stanza.nome, creata: stanza.creata, iniziata: stanza.iniziata, finita: stanza.finita, persone,
    tasti: stanza.tavola.tasti.filter((t) => !t.tolto || premuti.has(t.id)).map((t) => ({ id: t.id, nome: t.nome, icona: t.icona, colore: t.colore, suono: t.suono, pagina: pagina.get(t.pagina) ?? '' })),
    votazioni: stanza.votazioni.filter((p) => esiti?.[p.id]).map((p) => ({ id: p.id, domanda: p.domanda, opzioni: p.opzioni, multipla: p.multipla, votanti: esiti[p.id].votanti, conti: Object.fromEntries(p.opzioni.map((o) => [o.id, Math.max(0, esiti[p.id].conti?.[o.id] ?? 0)])) })),
    reazioni: [...mandate.values()].reduce((n, x) => n + x.length, 0), emoji: conta([...mandate.values()].flat()).slice(0, EMOJI),
  };
}
/** I numeri di ognuno, pronti per le classifiche. */
export const numeriDi = (r) => new Map(r.persone.map((p) => [p.id, numeri(p.conti)]));
export const totaliDi = (r) => ({ ...totali(r.persone, numeriDi(r)), persone: r.persone.length, reazioni: r.reazioni, votazioni: r.votazioni.length });
/** Chi ha mandato più reazioni; più d'uno se sono pari, nessuno se non ce ne sono. */
export const piuReattivi = (r) => { const m = Math.max(0, ...r.persone.map((p) => p.reazioni)); return m ? r.persone.filter((p) => p.reazioni === m) : []; };

// ── Rileggerlo dalla memoria o da un backup ──
const oggetto = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}), elenco = (x, max) => (Array.isArray(x) ? x.slice(0, max).map(oggetto) : []), intero = (x) => (typeof x === 'number' && Number.isFinite(x) ? fra(0, Math.round(x), 1e9) : 0), quando = (x) => (typeof x === 'number' && x > 0 && x < 1e14 ? x : null);
const emojiPulite = (x, max) => elenco(x, max).map((e) => ({ emoji: ricevuta(e.emoji)[0], n: intero(e.n) })).filter((e) => e.emoji && e.n);
/** Null se non è un riepilogo che questa versione sa leggere. */
export function pulisci(x) {
  x = oggetto(x); if (x.forma !== FORMA || typeof x.codice !== 'string' || !quando(x.finita)) return null;
  const persone = elenco(x.persone, 200).filter((p) => typeof p.id === 'string' && testoPulito(p.nome, LIMITI.nome)).map((p) => { const c = oggetto(p.conti); return { id: p.id, nome: testoPulito(p.nome, LIMITI.nome), colore: fra(0, intero(p.colore), 9), conti: { ...Object.fromEntries(TIPI.map((t) => [t, intero(c[t])])), suoni: Object.fromEntries(Object.entries(oggetto(c.suoni)).filter(([k, n]) => /^b\d{1,3}$/.test(k) && intero(n)).map(([k, n]) => [k, intero(n)])) }, serie: p.serie && typeof p.serie.t === 'string' && intero(p.serie.n) ? { t: p.serie.t, n: intero(p.serie.n) } : null, reazioni: intero(p.reazioni), emoji: emojiPulite(p.emoji, 3) }; });
  return {
    forma: FORMA, codice: x.codice.slice(0, 6), nome: testoPulito(x.nome, LIMITI.nome) || '?', creata: quando(x.creata) ?? 1, iniziata: quando(x.iniziata), finita: quando(x.finita), persone,
    tasti: elenco(x.tasti, 1000).filter((t) => /^b\d{1,3}$/.test(t.id) && esiste(t.suono)).map((t) => ({ id: t.id, nome: testoPulito(t.nome, LIMITI.nomeTasto) || SUONI[t.suono].nome, icona: typeof t.icona === 'string' ? t.icona.slice(0, 60) : 'note', colore: fra(0, intero(t.colore), 9), suono: t.suono, pagina: testoPulito(t.pagina, LIMITI.nomeTasto) })),
    votazioni: elenco(x.votazioni, 999).filter((p) => /^v\d{1,3}$/.test(p.id) && Array.isArray(p.opzioni)).map((p) => { const opzioni = elenco(p.opzioni, LIMITI.opzioni).filter((o) => /^o\d{1,2}$/.test(o.id)).map((o) => ({ id: o.id, testo: testoPulito(o.testo, LIMITI.opzione) || '?' })); return { id: p.id, domanda: testoPulito(p.domanda, LIMITI.domanda) || '?', opzioni, multipla: p.multipla === true, votanti: intero(p.votanti), conti: Object.fromEntries(opzioni.map((o) => [o.id, intero(oggetto(p.conti)[o.id])])) }; }),
    reazioni: intero(x.reazioni), emoji: emojiPulite(x.emoji, EMOJI),
  };
}
