// Gioco a turni: a ogni giro tutti dicono Smash o Pass sulla stessa cosa, uno alla volta. Le risposte possono restare segrete fino alla fine del giro.
import { cambiaIn, percentuali, testoPulito } from './base.js';

export const NOME = 20, SOGGETTO = 60, GIOCATORI = 30;

export const nuova = ({ id, quando, giocatori = [], segreta = false }) => ({ id, creata: quando, mossa: quando, stato: 'preparazione', segreta, giocatori, giri: [], tocca: null, consegna: false });

const giroNuovo = (id) => ({ id, soggetto: '', voti: {}, saltati: [], chiuso: false });
export const attivi = (p) => p.giocatori.filter((g) => !g.uscito);
export const giro = (p) => p.giri[p.giri.length - 1] ?? null;
const manca = (g, id) => !(id in g.voti) && !g.saltati.includes(id);
const conGiro = (p, id, f) => { const giri = cambiaIn(p.giri, id, f); return giri === p.giri ? p : { ...p, giri }; };

/** A chi tocca dopo «da»: il primo che in questo giro non ha ancora risposto. */
function prossimo(p, da = null) {
  const g = giro(p), a = attivi(p), i = da === null ? -1 : p.giocatori.findIndex((x) => x.id === da);
  const inOrdine = [...a.filter((x) => p.giocatori.indexOf(x) > i), ...a.filter((x) => p.giocatori.indexOf(x) <= i)];
  return inOrdine.find((x) => x.id !== da && manca(g, x.id))?.id ?? (da !== null && a.some((x) => x.id === da) && manca(g, da) ? da : null);
}
function avanti(p, da) {
  const tocca = prossimo(p, da);
  if (tocca) return { ...p, tocca, consegna: p.segreta && tocca !== da };
  return { ...conGiro(p, giro(p).id, (g) => ({ ...g, chiuso: true })), tocca: null, consegna: false };
}

// ── Partecipanti: si possono cambiare anche a partita iniziata ──
export function aggiungi(p, { id, nome, colore = 0 }) {
  const n = testoPulito(nome, NOME);
  if (!n || p.stato === 'finita' || attivi(p).length >= GIOCATORI || p.giocatori.some((g) => g.id === id)) return p;
  return { ...p, giocatori: [...p.giocatori, { id, nome: n, colore }] };
}
export const rinomina = (p, id, nome) => { const n = testoPulito(nome, NOME); return n ? { ...p, giocatori: cambiaIn(p.giocatori, id, (g) => ({ ...g, nome: n })) } : p; };

/** Chi non ha ancora risposto a niente sparisce; chi ha già giocato esce ma i suoi voti restano nei risultati. */
export function togli(p, id) {
  if (!p.giocatori.some((g) => g.id === id && !g.uscito)) return p;
  const haGiocato = p.giri.some((g) => id in g.voti), giocatori = haGiocato ? cambiaIn(p.giocatori, id, (g) => ({ ...g, uscito: true })) : p.giocatori.filter((g) => g.id !== id);
  const q = { ...p, giocatori };
  if (p.stato !== 'in corso' || !giro(p) || giro(p).chiuso) return q;
  if (!attivi(q).some((g) => manca(giro(q), g.id))) return { ...conGiro(q, giro(q).id, (g) => ({ ...g, chiuso: true })), tocca: null, consegna: false };
  if (p.tocca !== id) return q;
  const dopo = prossimo({ ...p, giocatori: cambiaIn(p.giocatori, id, (g) => ({ ...g, uscito: true })) }, id);
  return { ...q, tocca: dopo, consegna: p.segreta };
}

// ── Partita ──
export function inizia(p, idGiro) {
  if (p.stato !== 'preparazione' || attivi(p).length < 2) return p;
  return { ...p, stato: 'in corso', giri: [giroNuovo(idGiro)], tocca: attivi(p)[0].id, consegna: p.segreta };
}
export const pronto = (p) => (p.consegna ? { ...p, consegna: false } : p);
export const soggetto = (p, idGiro, testo) => conGiro(p, idGiro, (g) => ({ ...g, soggetto: testoPulito(testo, SOGGETTO) }));

/** Registra la risposta di chi è di turno. Un secondo tocco, o un tocco arrivato a turno già passato, non cambia niente. */
export function vota(p, { giro: idGiro, chi, voto }) {
  const g = giro(p);
  if (p.stato !== 'in corso' || p.consegna || !g || g.id !== idGiro || g.chiuso || p.tocca !== chi || chi in g.voti || !['smash', 'pass'].includes(voto)) return p;
  return avanti(conGiro(p, g.id, (x) => ({ ...x, voti: { ...x.voti, [chi]: voto }, saltati: x.saltati.filter((s) => s !== chi) })), chi);
}
export function salta(p, { giro: idGiro, chi }) {
  const g = giro(p);
  if (p.stato !== 'in corso' || !g || g.id !== idGiro || g.chiuso || p.tocca !== chi) return p;
  return avanti(conGiro(p, g.id, (x) => ({ ...x, saltati: [...x.saltati, chi] })), chi);
}
/** Rende il turno a chi ha appena risposto (o saltato): la risposta di prima si cancella e si vota di nuovo. */
export function ripensa(p, { giro: idGiro, chi }) {
  const g = giro(p);
  if (p.stato !== 'in corso' || !g || g.id !== idGiro || manca(g, chi) || !attivi(p).some((x) => x.id === chi)) return p;
  const q = conGiro(p, g.id, (x) => { const voti = { ...x.voti }; delete voti[chi]; return { ...x, voti, saltati: x.saltati.filter((s) => s !== chi), chiuso: false }; });
  return { ...q, tocca: chi, consegna: false };
}
/** Corregge un voto già dato, in qualunque giro. voto null: non ha risposto. */
export const correggi = (p, { giro: idGiro, chi, voto }) => conGiro(p, idGiro, (g) => {
  if (!p.giocatori.some((x) => x.id === chi) || (voto !== null && !['smash', 'pass'].includes(voto)) || (g.voti[chi] ?? null) === voto) return g;
  const voti = { ...g.voti }; if (voto === null) delete voti[chi]; else voti[chi] = voto;
  const senza = voto === null; return { ...g, voti, saltati: senza ? [...new Set([...g.saltati, chi])] : g.saltati.filter((s) => s !== chi) };
});
export function nuovoGiro(p, idGiro) {
  if (p.stato !== 'in corso' || !giro(p)?.chiuso || attivi(p).length < 1 || p.giri.some((g) => g.id === idGiro)) return p;
  return { ...p, giri: [...p.giri, giroNuovo(idGiro)], tocca: attivi(p)[0].id, consegna: p.segreta };
}
/** Chiude la partita. Un giro a cui nessuno ha risposto non conta. */
export function concludi(p) {
  if (p.stato !== 'in corso') return p;
  const giri = p.giri.filter((g) => Object.keys(g.voti).length).map((g) => (g.chiuso ? g : { ...g, chiuso: true }));
  return { ...p, stato: 'finita', giri, tocca: null, consegna: false };
}

// ── Risultati ──
const conto = (voti) => { const smash = voti.filter((v) => v === 'smash').length, pass = voti.length - smash, [percSmash, percPass] = percentuali([smash, pass]); return { smash, pass, totale: voti.length, percSmash, percPass }; };
export const risultatoGiro = (g) => conto(Object.values(g.voti));
export function risultati(p) {
  const chiusi = p.giri.filter((g) => g.chiuso || !p.segreta);
  return {
    ...conto(chiusi.flatMap((g) => Object.values(g.voti))), giri: chiusi.length,
    persone: p.giocatori.map((g) => ({ giocatore: g, ...conto(chiusi.filter((x) => g.id in x.voti).map((x) => x.voti[g.id])) })).filter((x) => x.totale || !x.giocatore.uscito),
  };
}
