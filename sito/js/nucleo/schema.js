// La forma dei dati salvati. Tutto ciò che arriva da fuori (memoria del browser, backup) passa di qui: ciò che non torna si scarta o prende il valore di serie.
import { fra, testoPulito } from './base.js';
import { esiste, MODELLI, PACCHETTI } from './catalogo.js';
import * as Conteggi from './conteggi.js';
import { aggiungi, prima } from './emoji.js';
import * as Lobby from './lobby.js';
import { pulisci as pulisciRiepilogo } from './riepilogo.js';
import * as Scelte from './scelte.js';
import * as Board from './soundboard.js';
import { codicePulito, LIMITI as STANZA } from './stanza.js';
import * as Turni from './turni.js';

/** Aumenta quando cambia la forma dei dati: serve una migrazione in MIGRAZIONI e una riga in docs/ARCHITECTURE.md. */
export const SCHEMA = 1;
/** MIGRAZIONI[n] porta tutti i documenti dallo schema n allo schema n + 1. */
export const MIGRAZIONI = {};

export const TEMI = ['neon', 'arcade', 'chiaro', 'festa'];
export const SOGLIA = { minima: 300, massima: 1200, passo: 50, diSerie: 500 };

export const impostazioni = () => ({ tema: 'neon', volume: 0.9, effetti: true, vibrazione: true, insieme: 'sovrapponi', esclusivo: false, silenzioso: true, mega: true, soglia: SOGLIA.diSerie, tastiMega: false, visto: {} });

/** Tutti i documenti, con i valori di partenza. */
export const DOCUMENTI = {
  impostazioni,
  voci: Scelte.iniziali,
  conteggi: Conteggi.vuoti,
  soundboard: Board.iniziale,
  suoni: () => ({ elenco: [] }),
  turni: () => ({ aperta: null, partite: [] }),
  lobby: () => ({ aperta: null, lobby: [] }),
  /** La lobby su più telefoni, vista da questo: il nome usato l'ultima volta, le proprie emoji rapide (barra null: quelle di partenza), le lobby in cui si è entrati e il riepilogo di quelle finite. */
  online: () => ({ nome: '', colore: null, rapide: true, barra: null, stanze: [] }),
};
export const daCapo = () => Object.fromEntries(Object.entries(DOCUMENTI).map(([k, f]) => [k, f()]));
export const STORICO = 30; // partite e lobby conservate

// ── Mattoni ──
const oggetto = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const bool = (x, d) => (typeof x === 'boolean' ? x : d);
const num = (x, min, max, d) => (typeof x === 'number' && Number.isFinite(x) ? fra(min, x, max) : d);
const intero = (x, max = 1e9) => Math.round(num(x, 0, max, 0));
const quando = (x) => (typeof x === 'number' && x > 0 && x < 1e14 ? Math.round(x) : null);
const uno = (x, tra, d) => (tra.includes(x) ? x : d);
const id = (x) => (typeof x === 'string' && /^[\w-]{1,80}$/.test(x) ? x : null);
/** Elenco pulito, senza doppioni di id. */
const elenco = (x, f, max = 1000) => { const visti = new Set(); return (Array.isArray(x) ? x : []).slice(0, max * 2).map((y) => f(oggetto(y))).filter((y) => y && (!('id' in y) || (!visti.has(y.id) && visti.add(y.id)))).slice(0, max); };

// ── Un pulitore per documento. miei: gli id dei suoni importati che esistono davvero ──
export const PULISCI = {
  impostazioni(x) {
    const d = impostazioni(); x = oggetto(x);
    return {
      tema: uno(x.tema, TEMI, d.tema), volume: num(x.volume, 0, 1, d.volume), effetti: bool(x.effetti, d.effetti), vibrazione: bool(x.vibrazione, d.vibrazione), insieme: uno(x.insieme, ['sovrapponi', 'una'], d.insieme), esclusivo: bool(x.esclusivo, d.esclusivo), silenzioso: bool(x.silenzioso, d.silenzioso),
      mega: bool(x.mega, d.mega), soglia: Math.round(num(x.soglia, SOGLIA.minima, SOGLIA.massima, d.soglia)), tastiMega: bool(x.tastiMega, d.tastiMega), visto: Object.fromEntries(Object.entries(oggetto(x.visto)).filter(([k, v]) => /^\w{1,20}$/.test(k) && v === true).slice(0, 20)),
    };
  },
  voci(x, miei) {
    x = oggetto(x); const v = Scelte.iniziali(), tipi = Conteggi.TIPI;
    const mio = (s) => Scelte.eMio(s) && miei.has(Scelte.idMio(s));
    v.pacchetto = uno(x.pacchetto, PACCHETTI.map((p) => p.id), v.pacchetto); v.caso = bool(x.caso, false);
    for (const t of tipi) v.mie[t] = [...new Set((Array.isArray(oggetto(x.mie)[t]) ? x.mie[t] : []).filter(mio))];
    for (const p of PACCHETTI) for (const t of tipi) { const s = oggetto(oggetto(x.scelte)[p.id])[t]; if (typeof s === 'string' && Scelte.tutte(v, t).includes(s) && s !== p[t][0]) v.scelte[p.id][t] = s; }
    for (const t of ['smash', 'pass']) v.esclusi[t] = [...new Set((Array.isArray(oggetto(x.esclusi)[t]) ? x.esclusi[t] : []).filter((s) => Scelte.tutte(v, t).includes(s)))];
    return v;
  },
  conteggi(x) {
    x = oggetto(x); const c = Conteggi.vuoti(); for (const t of Conteggi.TIPI) c[t] = intero(x[t]);
    c.dal = quando(x.dal); c.ultime = elenco(x.ultime, (u) => (Conteggi.TIPI.includes(u.tipo) && quando(u.quando) ? { tipo: u.tipo, quando: quando(u.quando) } : null), Conteggi.ULTIME); return c;
  },
  soundboard(x, miei) {
    x = oggetto(x); const L = Board.LIMITI, suono = (s) => (typeof s === 'string' && (esiste(s) || (Scelte.eMio(s) && miei.has(Scelte.idMio(s)))) ? s : null), presi = new Set();
    const pulsante = (b) => { const i = id(b.id); if (!i || presi.has(i)) return null; presi.add(i); const originale = esiste(b.originale) ? b.originale : null; return { id: i, nome: testoPulito(b.nome, L.nome) || null, icona: icona(b.icona), colore: intero(b.colore, Board.COLORI - 1), suono: suono(b.suono) ?? originale, originale, ripeti: bool(b.ripeti, false) }; };
    const pagina = (p) => (id(p.id) ? { id: p.id, nome: testoPulito(p.nome, L.nome) || 'Pagina', pulsanti: elenco(p.pulsanti, pulsante, L.pulsanti) } : null);
    const configurazioni = elenco(x.configurazioni, (c) => { const pagine = elenco(c.pagine, pagina, L.pagine); if (!id(c.id) || !pagine.length) return null; return { id: c.id, nome: testoPulito(c.nome, L.nome) || 'Soundboard', modello: Object.hasOwn(MODELLI, c.modello) ? c.modello : null, misura: uno(c.misura, Board.MISURE, 'normale'), insieme: uno(c.insieme, Board.INSIEME, 'sovrapponi'), iniziale: pagine.some((p) => p.id === c.iniziale) ? c.iniziale : pagine[0].id, pagine }; }, L.configurazioni);
    if (!configurazioni.length) return Board.iniziale();
    return { attiva: configurazioni.some((c) => c.id === x.attiva) ? x.attiva : configurazioni[0].id, configurazioni };
  },
  suoni(x) {
    return { elenco: elenco(oggetto(x).elenco, (s) => (id(s.id) ? { id: s.id, nome: testoPulito(s.nome, 40) || 'Suono', tipo: /^[\w.+/-]{0,60}$/.test(s.tipo) ? s.tipo : '', byte: intero(s.byte), durata: num(s.durata, 0, 3600, 0), sha: /^[0-9a-f]{64}$/.test(s.sha) ? s.sha : '', creato: quando(s.creato) ?? 1, guadagno: num(s.guadagno, 0.05, 8, 1), onda: (Array.isArray(s.onda) ? s.onda : []).slice(0, 64).map((v) => Math.round(num(v, 0, 100, 0))) } : null), 500) };
  },
  turni(x) {
    x = oggetto(x);
    const partite = elenco(x.partite, (p) => {
      const giocatori = elenco(p.giocatori, (g) => (id(g.id) && testoPulito(g.nome, Turni.NOME) ? { id: g.id, nome: testoPulito(g.nome, Turni.NOME), colore: intero(g.colore, Board.COLORI - 1), ...(g.uscito === true ? { uscito: true } : {}) } : null), 200), c = new Set(giocatori.map((g) => g.id));
      if (!id(p.id)) return null;
      const giri = elenco(p.giri, (g) => (id(g.id) ? { id: g.id, soggetto: testoPulito(g.soggetto, Turni.SOGGETTO), voti: Object.fromEntries(Object.entries(oggetto(g.voti)).filter(([k, v]) => c.has(k) && ['smash', 'pass'].includes(v))), saltati: [...new Set((Array.isArray(g.saltati) ? g.saltati : []).filter((k) => c.has(k)))], chiuso: bool(g.chiuso, false) } : null), 2000);
      const attivi = giocatori.filter((g) => !g.uscito), ultimo = giri[giri.length - 1]; let stato = uno(p.stato, ['preparazione', 'in corso', 'finita'], 'preparazione'), tocca = c.has(p.tocca) ? p.tocca : null;
      if (stato === 'in corso') { if (!ultimo) stato = 'preparazione'; else if (!ultimo.chiuso && !attivi.some((g) => g.id === tocca && !(g.id in ultimo.voti))) { tocca = attivi.find((g) => !(g.id in ultimo.voti) && !ultimo.saltati.includes(g.id))?.id ?? null; if (!tocca) ultimo.chiuso = true; } }
      return { id: p.id, creata: quando(p.creata) ?? 1, mossa: quando(p.mossa) ?? 1, stato, segreta: bool(p.segreta, false), giocatori, giri, tocca: stato === 'in corso' && !ultimo.chiuso ? tocca : null, consegna: stato === 'in corso' && !ultimo.chiuso && bool(p.consegna, false) };
    }, STORICO);
    return { aperta: partite.some((p) => p.id === x.aperta) ? x.aperta : null, partite };
  },
  lobby(x) {
    x = oggetto(x);
    const lobby = elenco(x.lobby, (l) => {
      if (!id(l.id)) return null;
      const persone = elenco(l.persone, (p) => (id(p.id) && testoPulito(p.nome, Lobby.NOME) ? { id: p.id, nome: testoPulito(p.nome, Lobby.NOME), colore: intero(p.colore, Board.COLORI - 1) } : null), Lobby.PERSONE), c = new Set(persone.map((p) => p.id));
      const azioni = elenco(l.azioni, (a) => (id(a.id) && c.has(a.chi) && Conteggi.TIPI.includes(a.tipo) ? { id: a.id, chi: a.chi, tipo: a.tipo, quando: quando(a.quando) ?? 1, ...(a.annullata === true ? { annullata: true } : {}) } : null), Lobby.DETTAGLIO + Lobby.BLOCCO);
      const vecchie = Object.fromEntries(Object.entries(oggetto(l.vecchie)).filter(([k]) => c.has(k)).map(([k, v]) => [k, Object.fromEntries(Conteggi.TIPI.map((t) => [t, intero(oggetto(v)[t])]))]));
      return { id: l.id, creata: quando(l.creata) ?? 1, mossa: quando(l.mossa) ?? 1, stato: uno(l.stato, ['preparazione', 'attiva', 'pausa', 'finita'], 'preparazione'), persone, attivo: c.has(l.attivo) ? l.attivo : (persone[0]?.id ?? null), azioni, vecchie, criterio: uno(l.criterio, Lobby.CRITERI.map(([k]) => k), 'smash') };
    }, STORICO);
    return { aperta: lobby.some((l) => l.id === x.aperta) ? x.aperta : null, lobby };
  },
  online(x) {
    x = oggetto(x);
    const stanze = elenco(x.stanze, (s) => { const codice = codicePulito(s.codice); if (!codice || !quando(s.quando)) return null; const riepilogo = s.riepilogo ? pulisciRiepilogo(s.riepilogo) : null; return { id: `${codice}-${quando(s.nata) ?? 1}`, codice, nata: quando(s.nata) ?? 1, nome: testoPulito(s.nome, STANZA.nome) || '?', host: bool(s.host, false), quando: quando(s.quando), stato: riepilogo ? 'finita' : uno(s.stato, ['aperta', 'lasciata'], 'lasciata'), riepilogo }; }, STORICO);
    return { nome: testoPulito(x.nome, STANZA.nome), colore: typeof x.colore === 'number' ? intero(x.colore, Board.COLORI - 1) : null, rapide: bool(x.rapide, true), barra: Array.isArray(x.barra) ? x.barra.reduce((r, e) => aggiungi(r, String(e).slice(0, 80)), []) : null, stanze };
  },
};

/** Icona di un pulsante: il nome di una di quelle dell'app, oppure un'emoji scritta da chi la usa. */
export function icona(x) {
  if (typeof x !== 'string') return null;
  if (/^[a-z0-9-]{1,30}$/.test(x)) return x;
  const e = x.startsWith('emoji:') ? emoji(x.slice(6)) : null; return e ? `emoji:${e}` : null;
}
/** L'emoji con cui comincia un testo: qualunque emoji, ma non una lettera. */
export function emoji(testo) { const e = prima(testo); return e && e.length <= 40 ? e : null; }

/** Pulisce tutti i documenti insieme, nell'ordine giusto: prima i suoni importati, poi chi li usa. */
export function pulisciTutto(dati) {
  const suoni = PULISCI.suoni(dati.suoni), miei = new Set(suoni.elenco.map((s) => s.id));
  return Object.fromEntries(Object.keys(DOCUMENTI).map((k) => [k, k === 'suoni' ? suoni : dati[k] === undefined ? DOCUMENTI[k]() : PULISCI[k](dati[k], miei)]));
}

export class SchemaFuturo extends Error {}
/** Porta i dati alla forma di oggi, un passo alla volta. Dati più nuovi dell'app non si toccano. */
export function migra(dati, schema, { arrivo = SCHEMA, migrazioni = MIGRAZIONI } = {}) {
  if (!Number.isInteger(schema) || schema < 1) throw new Error('Schema non valido');
  if (schema > arrivo) throw new SchemaFuturo(`Dati con schema ${schema}, l'app arriva a ${arrivo}`);
  let d = dati; for (let n = schema; n < arrivo; n++) { if (!migrazioni[n]) throw new Error(`Manca la migrazione da ${n} a ${n + 1}`); d = migrazioni[n](structuredClone(d)); }
  return d;
}
