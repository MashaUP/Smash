// La lobby su più telefoni, vista da vicino: com'è fatta una stanza sul server, come si legge e come si cambia.
// Qui non c'è rete: ogni funzione prepara la modifica da mandare, e le regole del server (firebase/regole.mjs) usano gli stessi limiti. Le prove controllano che vadano d'accordo.
//
//   stanze/g<giorno>/<CODICE>/
//     pubblico/    info, persone, presenza, fuori, tavola (la Soundboard della serata), votazioni: lo legge chi ha il codice
//     conti/       quante azioni ha fatto ognuno: si legge secondo la visibilità scelta dall'host
//     azioni/      ogni pressione, con il suo identificativo: la legge solo chi l'ha fatta, finché la serata non finisce
//     registro/    l'ultima azione e l'ultima reazione di ognuno: serve alle regole per non contare due volte
//     reazioni/    le emoji
//     voti/        quanti voti ha ogni risposta (si legge solo dopo la rivelazione) e chi ha già votato (non lo legge nessuno)
import { fra, testoPulito } from './base.js';
import { esiste, SUONI } from './catalogo.js';
import { TIPI } from './conteggi.js';

export const FORMA = 1; // la forma dei dati sul server. Un'app più vecchia della stanza lo dice, invece di sbagliare i conti
export const LIMITI = {
  persone: 30, nome: 20, tasti: 80, pagine: 40, nomeTasto: 24,
  opzioni: 30, domanda: 140, opzione: 60, durata: 3600e3, // una votazione a tempo dura al massimo un'ora
  reazione: 200, ogniReazione: 400, // caratteri, millesimi tra una reazione e l'altra
  subito: 100, alSecondo: 15, // azioni: cento di scorta, poi in media non più di quindici al secondo. Nessuna mano ci arriva
};
export const VISIBILE = [['tutti', 'Sempre visibili'], ['host', 'Solo all’host'], ['nessuno', 'Nascoste fino alla fine']];

/** I valori che scrive il server: la sua ora, e «uno in più di quanto c'è adesso». */
export const ORA = Object.freeze({ '.sv': 'timestamp' });
export const piu = (n) => ({ '.sv': { increment: n } });

// ── Il codice ──
// Sei caratteri senza quelli che si confondono (0 O, 1 I L). Il primo dice il giorno: così si sa dove cercare la stanza, e i giorni passati si buttano interi.
const LETTERE = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', GIRO = LETTERE.length;
export const GIORNO = 86400000;
/** Per quanti giorni, dopo quello in cui è nata, una stanza resta sul server. */
export const TENUTA = 7;
const giorno = (t) => Math.floor(t / GIORNO);
export function nuovoCodice(ora, caso = crypto.getRandomValues(new Uint32Array(5))) { return LETTERE[giorno(ora) % GIRO] + Array.from(caso, (x) => LETTERE[x % GIRO]).join(''); }
/** Come lo scrive una persona: minuscole, spazi e trattini vanno bene. Null se non può essere un codice. */
export function codicePulito(testo) { const c = String(testo ?? '').toUpperCase().replace(/[^0-9A-Z]/g, ''); return c.length === 6 && [...c].every((x) => LETTERE.includes(x)) ? c : null; }
/** Il giorno della stanza: tra domani (chi l'ha creata può essere già oltre la mezzanotte) e ventinove giorni fa. */
function giornoDi(codice, ora) { const domani = giorno(ora) + 1; return domani - (((domani % GIRO) - LETTERE.indexOf(codice[0]) + GIRO) % GIRO); }
export const cartella = (codice, ora) => `g${giornoDi(codice, ora)}`;
export const strada = (codice, ora) => `stanze/${cartella(codice, ora)}/${codice}`;
/** Fino a quando il server tiene le stanze di quel giorno. */
export const scadenza = (codice, ora) => (giornoDi(codice, ora) + 1 + TENUTA) * GIORNO;
/** Le cartelle dei giorni ormai scaduti: le cancella chi crea una stanza nuova, perché sul server non c'è nessun programma che lo faccia. */
export const daButtare = (ora, quanti = 60) => Array.from({ length: quanti }, (_, i) => `g${giorno(ora) - TENUTA - 1 - i}`);

let ultimo = 0;
/** Identificativo di un'azione: unico, e in ordine di tempo. */
export function idAzione(ora = Date.now()) { ultimo = Math.max(ultimo + 1, Math.floor(ora)); return ultimo.toString(36).padStart(9, '0') + Array.from(crypto.getRandomValues(new Uint8Array(5)), (x) => (x % 36).toString(36)).join(''); }

// ── La Soundboard della serata ──
const libera = (tasti) => { let n = 0; const presi = new Set(Object.keys(tasti)); return () => { while (presi.has(`b${n}`)) n++; presi.add(`b${n}`); return `b${n}`; }; };
/**
 * Prende una Soundboard dell'host e ne fa quella di tutti. Restano fuori i suoni importati: stanno solo sul suo dispositivo.
 * Se la serata è già cominciata, un pulsante che c'era prima tiene il suo posto nei conti anche se ha cambiato nome o suono; uno tolto non si preme più ma i suoi conti restano.
 * @param {any} conf @param {any} [prima] la tavola di adesso
 */
export function tavolaDa(conf, prima = null) {
  const vecchi = prima?.tasti ?? {}, chiavi = new Map(Object.entries(vecchi).map(([b, t]) => [t.k, b])), nuova = libera(vecchi), tasti = {}, pagine = {}; let quanti = 0;
  conf.pagine.slice(0, LIMITI.pagine).forEach((p, i) => {
    const buoni = p.pulsanti.filter((b) => b.suono && esiste(b.suono)); if (!buoni.length) return;
    for (const [o, b] of buoni.entries()) {
      if (quanti >= LIMITI.tasti) return; quanti++;
      const s = SUONI[b.suono], k = b.id.slice(0, 80); pagine[`p${i}`] ??= { n: p.nome, o: i };
      tasti[chiavi.get(k) ?? nuova()] = { n: testoPulito(b.nome ?? s.nome, LIMITI.nomeTasto) || s.nome, i: b.icona ?? s.icona ?? 'note', c: b.colore, s: b.suono, r: !!b.ripeti, p: `p${i}`, o, k };
    }
  });
  for (const [b, t] of Object.entries(vecchi)) if (!tasti[b]) tasti[b] = { ...t, x: true };
  return { nome: conf.nome, insieme: conf.insieme, ...(Object.keys(pagine).length ? { pagine, tasti } : Object.keys(tasti).length ? { tasti } : {}) };
}
/** Quanti pulsanti di una Soundboard restano fuori dalla lobby. */
export const esclusi = (conf) => { const tutti = conf.pagine.flatMap((p) => p.pulsanti), buoni = tutti.filter((b) => b.suono && esiste(b.suono)).length; return { importati: tutti.length - buoni, troppi: Math.max(0, buoni - LIMITI.tasti) }; };

// ── Le modifiche: percorso dentro la stanza → valore. O entrano tutte insieme, o nessuna ──
export const crea = ({ uid, nome, colore, tavola, visibile = 'tutti' }) => ({ pubblico: { info: { v: FORMA, nome, host: uid, stato: 'attesa', creata: ORA, visibile, reazioni: true, porte: true, link: false }, persone: { [uid]: { n: nome, c: colore, e: ORA } }, quanti: 1, tavola } });
export const entra = ({ uid, nome, colore }) => ({ [`pubblico/persone/${uid}`]: { n: nome, c: colore, e: ORA }, 'pubblico/quanti': piu(1) });
export const rientra = (uid) => ({ [`pubblico/persone/${uid}/v`]: null });
export const esci = (uid) => ({ [`pubblico/persone/${uid}/v`]: ORA, [`pubblico/presenza/${uid}`]: ORA });
export const rinomina = (uid, nome) => ({ [`pubblico/persone/${uid}/n`]: nome });

/** Una pressione. L'azione, il registro e il conto si scrivono insieme: se l'azione c'è già, il server rifiuta tutto e non la conta due volte. */
export const azione = (uid, id, tipo) => ({ [`azioni/${uid}/${id}`]: tipo, [`registro/${uid}/u`]: id, [`registro/${uid}/n`]: piu(1), [`conti/${uid}/${tipo}`]: piu(1) });
/** Annullare non cancella: l'azione resta segnata con un trattino, così una copia arrivata in ritardo non può rientrare. */
export const annulla = (uid, id, tipo) => ({ [`azioni/${uid}/${id}`]: `-${tipo}`, [`registro/${uid}/a`]: id, [`conti/${uid}/${tipo}`]: piu(-1) });
export const reazione = (uid, id, emoji) => ({ [`reazioni/${id}`]: { chi: uid, e: emoji, q: ORA }, [`registro/${uid}/r`]: ORA, [`registro/${uid}/w`]: id });

// Solo l'host
export const imposta = (campo, valore) => ({ [`pubblico/info/${campo}`]: valore });
export const inizia = (gia) => ({ 'pubblico/info/stato': 'attiva', ...(gia ? {} : { 'pubblico/info/iniziata': ORA }) });
export const termina = (aperta) => ({ 'pubblico/info/stato': 'finita', 'pubblico/info/finita': ORA, ...(aperta ? chiudiVoto(aperta, true) : {}) });
export const riapri = () => ({ 'pubblico/info/stato': 'attiva', 'pubblico/info/finita': null });
export const caccia = (uid, si = true) => ({ [`pubblico/fuori/${uid}`]: si ? true : null });

// ── Votazioni ──
/** Le risposte che una persona aveva già dato, da com'è scritta la sua scheda sul server. */
export const scelteDa = (scheda) => Object.keys(scheda ?? {}).filter((k) => /^o\d{1,2}$/.test(k));
/** @param {{ v: string, domanda: string, opzioni: string[], multipla: boolean, cambio: boolean, host: boolean, mano: boolean, durata: number, chi?: string[] | null }} o durata 0: finché l'host non chiude */
export const nuovoVoto = ({ v, domanda, opzioni, multipla, cambio, host, mano, durata, chi }) => ({
  [`pubblico/votazioni/${v}`]: { d: domanda, o: Object.fromEntries(opzioni.map((o, i) => [`o${i}`, o])), m: multipla, k: cambio, h: host, r: mano ? 'mano' : 'auto', a: ORA, da: ORA, s: 'aperta', ...(durata ? { t: durata, resta: durata } : {}), ...(chi ? { chi: Object.fromEntries(chi.map((u) => [u, true])) } : {}) },
});
/**
 * Il voto. Se non si può cambiare, di chi vota resta solo «ha votato» (q): la risposta va nel mucchio e nessuno, nemmeno il server, sa più di chi era.
 * Se si può cambiare deve restare anche la risposta: la legge solo chi l'ha data, e alla chiusura si cancella.
 * @param {string} uid @param {{ id: string, multipla: boolean, cambio: boolean }} p @param {string[]} scelte @param {any} [prima] la scheda di prima, se sta cambiando idea
 */
export function voto(uid, p, scelte, prima = null) {
  const qui = `voti/${p.id}`, scheda = `${qui}/chi/${uid}`, vecchie = scelteDa(prima), r = prima ? {} : { [`${scheda}/q`]: true, [`${qui}/n`]: piu(1) };
  if (!p.multipla) r[p.cambio ? `${scheda}/s` : `${qui}/ultima`] = scelte[0];
  for (const o of new Set([...scelte, ...vecchie])) { const si = scelte.includes(o), gia = vecchie.includes(o); if (si === gia) continue; r[`${qui}/conti/${o}`] = piu(si ? 1 : -1); if (p.cambio) r[`${scheda}/${o}`] = si ? true : null; }
  return r;
}
export const pausaVoto = (v, resta) => ({ [`pubblico/votazioni/${v}/s`]: 'pausa', [`pubblico/votazioni/${v}/da`]: null, ...(resta === null ? {} : { [`pubblico/votazioni/${v}/resta`]: Math.max(1000, Math.round(resta)) }) });
export const riprendiVoto = (v) => ({ [`pubblico/votazioni/${v}/s`]: 'aperta', [`pubblico/votazioni/${v}/da`]: ORA });
export const chiudiVoto = (v, mostra) => ({ [`pubblico/votazioni/${v}/s`]: 'chiusa', [`pubblico/votazioni/${v}/f`]: ORA, ...(mostra ? { [`pubblico/votazioni/${v}/x`]: ORA } : {}) });
export const mostraVoto = (v, chiusa) => (chiusa ? { [`pubblico/votazioni/${v}/x`]: ORA } : chiudiVoto(v, true));
export const annullaVoto = (v) => ({ [`pubblico/votazioni/${v}/s`]: 'annullata' });
/** A votazione chiusa non serve più sapere chi ha votato: lo cancella il primo che se ne accorge. */
export const pulisciVoto = (v) => ({ [`voti/${v}/chi`]: null, [`voti/${v}/ultima`]: null });

// ── Leggere: ciò che arriva dal server si controlla lo stesso, come tutto ciò che viene da fuori ──
const oggetto = (x) => (x && typeof x === 'object' ? x : {}), testo = (x, max) => testoPulito(x, max), num = (x, d = 0) => (typeof x === 'number' && Number.isFinite(x) ? x : d), quando = (x) => (typeof x === 'number' && x > 0 ? x : null);
const inOrdine = (x) => Object.entries(oggetto(x)).filter(([, v]) => v && typeof v === 'object');

/** Da com'è sul server a come la usa l'app. Null se non è una stanza. */
export function leggi(p) {
  const i = oggetto(p?.info); if (typeof i.host !== 'string' || !quando(i.creata)) return null; const fuori = oggetto(p.fuori), presenza = oggetto(p.presenza);
  const persone = inOrdine(p.persone).map(([id, x]) => ({ id, nome: testo(x.n, LIMITI.nome) || '?', colore: fra(0, Math.round(num(x.c)), 9), entrata: num(x.e), uscita: quando(x.v), collegata: presenza[id] === true && !x.v, vista: quando(presenza[id]), cacciata: fuori[id] === true })).sort((a, b) => a.entrata - b.entrata || (a.id < b.id ? -1 : 1));
  return {
    v: num(i.v), nome: testo(i.nome, LIMITI.nome) || '?', host: i.host, stato: ['attesa', 'attiva', 'pausa', 'finita'].includes(i.stato) ? i.stato : 'attesa', creata: num(i.creata), iniziata: quando(i.iniziata), finita: quando(i.finita),
    visibile: VISIBILE.some(([k]) => k === i.visibile) ? i.visibile : 'nessuno', reazioni: i.reazioni === true, porte: i.porte === true, link: i.link === true,
    tutte: persone, persone: persone.filter((x) => !x.cacciata), tavola: leggiTavola(p.tavola), grezza: p.tavola ?? null, votazioni: leggiVotazioni(p.votazioni),
  };
}
export function leggiTavola(x) {
  x = oggetto(x);
  const tasti = inOrdine(x.tasti).filter(([, t]) => esiste(t.s)).map(([id, t]) => ({ id, nome: testo(t.n, LIMITI.nomeTasto) || SUONI[t.s].nome, icona: typeof t.i === 'string' ? t.i : 'note', colore: fra(0, Math.round(num(t.c)), 9), suono: t.s, ripeti: t.r === true, pagina: String(t.p), ordine: num(t.o), tolto: t.x === true })).sort((a, b) => a.ordine - b.ordine);
  const pagine = inOrdine(x.pagine).map(([id, q]) => ({ id, nome: testo(q.n, LIMITI.nomeTasto) || 'Pagina', ordine: num(q.o) })).sort((a, b) => a.ordine - b.ordine).map((q) => ({ ...q, tasti: tasti.filter((t) => t.pagina === q.id && !t.tolto) })).filter((q) => q.tasti.length);
  // Nell'ordine in cui si vedono: prima quelli in uso, pagina per pagina, in fondo quelli tolti a serata iniziata
  return { nome: testo(x.nome, LIMITI.nomeTasto) || 'Soundboard', insieme: ['sovrapponi', 'una', 'coda'].includes(x.insieme) ? x.insieme : 'sovrapponi', pagine, tasti: [...pagine.flatMap((q) => q.tasti), ...tasti.filter((t) => t.tolto)] };
}
export function leggiVotazioni(x) {
  return inOrdine(x).filter(([v]) => /^v\d{1,3}$/.test(v)).map(([id, p]) => ({
    id, numero: Number(id.slice(1)), domanda: testo(p.d, LIMITI.domanda) || '?', opzioni: Object.entries(oggetto(p.o)).filter(([o]) => /^o\d{1,2}$/.test(o)).map(([o, t]) => ({ id: o, testo: testo(String(t), LIMITI.opzione) || '?' })).sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1))),
    multipla: p.m === true, cambio: p.k === true, votaHost: p.h === true, mano: p.r === 'mano', stato: ['aperta', 'pausa', 'chiusa', 'annullata'].includes(p.s) ? p.s : 'annullata',
    creata: num(p.a), da: quando(p.da), resta: typeof p.resta === 'number' ? p.resta : null, durata: num(p.t), chiusa: quando(p.f), mostrata: quando(p.x), chi: p.chi ? Object.keys(oggetto(p.chi)) : null,
  })).sort((a, b) => a.numero - b.numero);
}
/** I conti di una persona, con tutte le voci al loro posto. */
export const contiDi = (x) => { x = oggetto(x); const suoni = {}; for (const [k, n] of Object.entries(x)) if (/^b\d{1,3}$/.test(k) && num(n) > 0) suoni[k] = n; return { ...Object.fromEntries(TIPI.map((t) => [t, Math.max(0, num(x[t]))])), suoni }; };
/** Il numero della prossima votazione. */
export const prossimoVoto = (votazioni) => `v${1 + votazioni.reduce((n, p) => Math.max(n, p.numero), 0)}`;
/** Chi prende il posto dell'host se se ne va: il primo arrivato tra quelli collegati. */
export const erede = (s) => s.persone.find((p) => p.id !== s.host && p.collegata) ?? null;
/** Dopo quanto un altro può diventare host, se quello di prima è sparito. */
export const HOST_SPARITO = 60000;
export const hostSparito = (s, ora) => { const h = s.persone.find((p) => p.id === s.host); return !!h && !h.collegata && h.vista !== null && ora - h.vista > HOST_SPARITO; };
