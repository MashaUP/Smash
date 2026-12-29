// Votazioni anonime: a che punto sono, chi può votare, com'è andata. L'ora è sempre quella del server: il telefono di chi vota non c'entra.
import { percentuali, testoPulito } from './base.js';
import { LIMITI } from './stanza.js';

/** Dalla fine del voto ai risultati passa un attimo di suspense: serve anche a dare a tutti i telefoni il tempo di averli già, così compaiono insieme. */
export const SUSPENSE = 2600;
export const DURATE = [[0, 'Senza tempo'], [30e3, '30 secondi'], [60e3, '1 minuto'], [120e3, '2 minuti'], [300e3, '5 minuti'], [600e3, '10 minuti']];

/** Quando scade, se è a tempo e il tempo sta scorrendo. */
export const scade = (p) => (p.stato === 'aperta' && p.resta !== null && p.da !== null ? p.da + p.resta : null);
/** Quanto manca, in millesimi. Null se non è a tempo. */
export const manca = (p, ora) => (p.resta === null ? null : p.stato === 'pausa' || p.da === null ? p.resta : Math.max(0, p.da + p.resta - ora));
/** L'istante in cui i voti si possono contare: lo stesso per tutti. Null finché nessuno può. */
export const siVedeDa = (p) => (p.stato === 'annullata' || p.stato === 'pausa' ? null : p.mostrata ?? (!p.mano && p.resta !== null && p.da !== null ? p.da + p.resta : null));

/** 'aperta' | 'pausa' | 'chiusa' (i risultati li mostrerà l'host) | 'suspense' | 'mostrata' | 'annullata' */
export function fase(p, ora) {
  if (p.stato === 'annullata' || p.stato === 'pausa') return p.stato;
  const vede = siVedeDa(p); if (vede !== null && ora >= vede) return ora < vede + SUSPENSE ? 'suspense' : 'mostrata';
  const fine = scade(p); return p.stato === 'aperta' && (fine === null || ora < fine) ? 'aperta' : 'chiusa';
}
/** Quella in corso: l'ultima non annullata, finché i risultati non si sono visti. */
export const inCorso = (votazioni, ora) => { const p = votazioni.findLast((x) => x.stato !== 'annullata'); return p && fase(p, ora) !== 'mostrata' ? p : null; };
export const concluse = (votazioni, ora) => votazioni.filter((p) => fase(p, ora) === 'mostrata');

export const puoVotare = (p, uid, host) => (p.chi === null || p.chi.includes(uid)) && (p.votaHost || uid !== host);
/** Chi può votare tra chi c'è adesso. */
export const aventi = (p, s) => s.persone.filter((x) => !x.uscita && puoVotare(p, x.id, s.host));

/** Con così poche persone un voto anonimo si indovina. */
export const POCHI = 3;

/**
 * I risultati. Con una scelta sola le percentuali sommano a 100; con più scelte dicono quanti, tra chi ha votato, hanno scelto quella risposta.
 * @param {any} p @param {Record<string, number>} conti @param {number} votanti
 */
export function esito(p, conti, votanti) {
  const voti = p.opzioni.map((o) => Math.max(0, conti?.[o.id] ?? 0)), quote = p.multipla ? voti.map((n) => (votanti ? Math.round((n * 100) / votanti) : 0)) : percentuali(voti), massimo = Math.max(0, ...voti);
  const righe = p.opzioni.map((o, i) => ({ ...o, voti: voti[i], quota: quote[i], vince: massimo > 0 && voti[i] === massimo }));
  return { votanti, righe, vincitori: righe.filter((r) => r.vince), pari: righe.filter((r) => r.vince).length > 1 };
}
/** Le risposte in ordine di voti; a pari voti restano nell'ordine in cui le ha scritte l'host. */
export const inFila = (e) => [...e.righe].sort((a, b) => b.voti - a.voti);

// ── Prepararne una ──
export const domandaPulita = (t) => testoPulito(t, LIMITI.domanda);
/** Senza vuote e senza doppioni. */
export function opzioniPulite(elenco) { const viste = new Set(); return elenco.map((o) => testoPulito(o, LIMITI.opzione)).filter((o) => { const k = o.toLocaleLowerCase('it'); return o && !viste.has(k) && viste.add(k); }).slice(0, LIMITI.opzioni); }
/** Che cosa manca per farla partire, detto a chi la prepara. Null se è pronta. */
export function manchevole({ domanda, opzioni, chi }) {
  if (!domandaPulita(domanda)) return 'Scrivi la domanda';
  if (opzioniPulite(opzioni).length < 2) return 'Servono almeno due risposte diverse';
  if (chi && chi.length < POCHI) return `Scegli almeno ${POCHI} persone, o si capisce chi ha votato cosa`;
  return null;
}
