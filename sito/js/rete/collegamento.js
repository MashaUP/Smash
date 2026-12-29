// La lobby su più telefoni, in rete: una stanza per volta, che resta collegata anche mentre si gira per l'app. Chi disegna legge «rete» e chiama le funzioni qui sotto; non parla mai con il server da solo.
//
// La libreria di Firebase (js/librerie) tiene il filo: si ricollega da sola, rimanda ciò che non era arrivato, dà l'ora del server. Qui si aggiunge ciò che le manca:
// un'azione rimandata due volte si conta una volta sola, una pagina chiusa a metà non perde le ultime pressioni, e ogni attesa ha un limite e una spiegazione.
import { app } from '../contesto.js';
import { numeri } from '../nucleo/classifiche.js';
import { prepara, ricevuta } from '../nucleo/emoji.js';
import { componi } from '../nucleo/riepilogo.js';
import * as S from '../nucleo/stanza.js';
import * as V from '../nucleo/votazioni.js';
import { annota } from '../piattaforma/diagnosi.js';
import { online, rileggi } from '../piattaforma/collegamenti.js';
import { identita, perFirebase } from './identita.js';

const ATTESA = 12000, CODA = 'smash-coda', PULIZIA = 'smash-pulizia', REAZIONI = 30;
/** perche: 'spento' (nessuno ha acceso il server) | 'rete' | 'libreria' | 'forma' (l'app è più vecchia della stanza) | quelli di Accesso */
class Guasto extends Error { constructor(perche) { super(`Lobby: ${perche}`); this.name = 'Guasto'; this.perche = perche; } }

const daCapo = () => ({
  /** 'spenta' | 'apro' | 'guasto' | 'manca' | 'negata' (finita per chi non c'era, o tolti dall'host) | 'fuori' (non ancora entrati) | 'dentro' | 'tolta' */
  codice: null, fase: 'spenta', perche: null, uid: null, stanza: null, io: null, collegato: false, attesa: 0, perse: 0,
  conti: new Map(), reazioni: [], votanti: 0, /* per votazione: 'aperto' | 'invio' | 'fatto' */ votate: {}, schede: {}, esiti: {}, riepilogo: null,
});
export const rete = daCapo();
const stacca = [];
let D = null, db = null, conf = null, giro = 0, scarto = 0, radice = '', contiDi = null, viaConti = null, votoDi = null, viaVoto = null, sveglia = 0, limite = 0, coda = [], fatte = [], ultimaReazione = 0, concludo = false, nascosta = 0;

const sentinelle = new Set(), suReazioni = new Set(); let piano = 0;
export const ascolta = (f) => { sentinelle.add(f); return () => sentinelle.delete(f); };
/** Una reazione appena arrivata: serve a farla volare sullo schermo. */
export const suReazione = (f) => { suReazioni.add(f); return () => suReazioni.delete(f); };
const avvisa = () => { clearTimeout(piano); piano = 0; for (const f of sentinelle) f(); };
/** Con trenta telefoni che premono arrivano decine di numeri al secondo: basta ridisegnare qualche volta. */
const avvisaPiano = () => { piano ||= setTimeout(avvisa, 120); };

/** L'ora del server. È quella che decide tutto: scadenze, ordine, chi è arrivato prima. */
export const ora = () => Date.now() + scarto;
const q = (via) => D.ref(db, via ? `${radice}/${via}` : radice), leggi = async (via) => (await D.get(q(via))).val();
const entro = (p, ms = ATTESA) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Guasto('rete')), ms); })]).finally(() => clearTimeout(t)); };

// ── Accendere ──
let libreria = null;
function carica() { libreria ??= Promise.all([import('../librerie/firebase-app.js'), import('../librerie/firebase-database.js')]).catch((e) => { libreria = null; throw Object.assign(new Guasto('libreria'), { cause: e }); }); return libreria; }
async function pronta() {
  conf = online(); if (!conf) { await rileggi({ subito: true }); conf = online(); } if (!conf) throw new Guasto(navigator.onLine === false ? 'rete' : 'spento');
  const [io, [A, X]] = await Promise.all([identita(conf), entro(carica(), 25e3)]); D = X;
  let a = A.getApps().find((x) => x.name === conf.databaseURL);
  if (!a) { a = A.initializeApp(conf, conf.databaseURL); D.forceWebSockets(); A._addOrOverwriteComponent(a, { name: 'auth-internal', type: 'PRIVATE', instanceFactory: () => perFirebase(conf), multipleInstances: false, serviceProps: {}, instantiationMode: 'LAZY', onInstanceCreated: null }); }
  db = D.getDatabase(a); D.goOnline(db); return io.uid;
}
/** Il primo valore di uno dei dati che la libreria tiene da sé («.info»): con «get» li chiederebbe al server, che non li ha. */
const saluto = (via, va) => new Promise((ok) => { const f = D.onValue(D.ref(db, `.info/${via}`), (x) => { if (!va(x.val())) return; queueMicrotask(() => f()); ok(x.val()); }); });
/** Aspetta che il server saluti: da lì si sa anche che ora è. */
const collegata = () => entro((async () => { await saluto('connected', (x) => x === true); scarto = (await saluto('serverTimeOffset', () => true)) ?? 0; })());

// ── Aprire una stanza ──
/** Si collega alla stanza con quel codice. Se ci siamo già, non fa niente. */
export async function apri(codice) {
  if (rete.codice === codice && !['spenta', 'guasto'].includes(rete.fase)) return;
  chiudi(); const mio = ++giro; Object.assign(rete, daCapo(), { codice, fase: 'apro' }); avvisa();
  try { const uid = await pronta(); if (mio !== giro) return; rete.uid = uid; radice = S.strada(codice, ora()); attacca(mio); } catch (e) { if (mio === giro) guasto(e); }
}
export function riprova() { const c = rete.codice; if (!c) return; rete.fase = 'spenta'; void apri(c); }
function guasto(e) { clearTimeout(limite); if (!['rete', 'spento'].includes(e?.perche)) annota('lobby', e?.cause ?? e); rete.fase = 'guasto'; rete.perche = e?.perche ?? 'server'; avvisa(); }

function attacca(mio) {
  const su = (dove, f, no) => stacca.push(D.onValue(dove, (x) => { if (mio === giro) f(x.val()); }, (e) => { if (mio === giro) no?.(e); }));
  su(D.ref(db, '.info/serverTimeOffset'), (x) => { scarto = x ?? 0; });
  su(D.ref(db, '.info/connected'), (x) => { const prima = rete.collegato; rete.collegato = x === true; if (x === true && rete.fase === 'dentro') presente(); if (x === true && rete.stanza?.stato === 'finita') void concludi(); if (prima !== rete.collegato) avvisa(); });
  su(q('pubblico'), arriva, () => { clearTimeout(limite); rete.fase = rete.fase === 'dentro' ? 'tolta' : 'negata'; if (rete.fase === 'tolta') segna({ stato: 'lasciata' }); avvisa(); });
  limite = setTimeout(() => { if (mio === giro && !rete.stanza) guasto(new Guasto('rete')); }, ATTESA);
}

/** Com'è adesso la stanza, a ogni cambiamento. */
function arriva(x) {
  clearTimeout(limite); const s = S.leggi(x), prima = rete.stanza; if (!s) { rete.stanza = null; rete.fase = 'manca'; avvisa(); return; }
  if (s.v !== S.FORMA) { guasto(new Guasto('forma')); return; }
  // La stima dell'ora del server ritarda di quanto ci mette la rete. Ma se il server ha già scritto un'ora, è almeno quella: senza questo, chi ha la rete lenta vedrebbe tardi il conto alla rovescia
  const vista = Math.max(...s.votazioni.map((p) => Math.max(p.da ?? 0, p.chiusa ?? 0, p.mostrata ?? 0)), 0); if (vista > ora()) scarto += vista - ora();
  const io = s.tutte.find((p) => p.id === rete.uid) ?? null, era = rete.fase; rete.stanza = s; rete.io = io; rete.perche = null; rete.fase = io?.cacciata ? 'tolta' : io ? 'dentro' : 'fuori';
  if (rete.fase === 'tolta') { if (era !== 'tolta') segna({ stato: 'lasciata' }); staccaConti(); avvisa(); return; }
  if (rete.fase === 'dentro' && era !== 'dentro') entrato();
  // Un'altra scheda con la stessa identità si è chiusa, e il server ci crede usciti: ci siamo ancora
  else if (rete.fase === 'dentro' && rete.collegato && s.stato !== 'finita' && !io.uscita && io.vista !== null && prima?.persone.find((p) => p.id === rete.uid)?.collegata) presente();
  if (s.stato !== 'finita' && prima?.stato === 'finita') { rete.riepilogo = null; segna({ stato: 'aperta', riepilogo: null }); }
  assesta(); avvisa();
}

/** Appena dentro, anche dopo aver ricaricato: si dice di esserci, si riprende la coda, si rilegge ciò che si era fatto. */
function entrato() {
  const mio = giro, uid = rete.uid; if (rete.io.uscita && rete.stanza.stato !== 'finita') void D.update(q(''), S.rientra(uid)).catch(() => {}); presente(); segna({ stato: 'aperta' });
  const via = D.onChildAdded(D.query(q('reazioni'), D.limitToLast(REAZIONI)), (x) => { if (mio !== giro) return; const r = x.val(), emoji = ricevuta(r?.e); if (!emoji.length || rete.reazioni.some((y) => y.id === x.key)) return; const y = { id: x.key, chi: r.chi, emoji, q: r.q }; rete.reazioni = [...rete.reazioni, y].slice(-REAZIONI); if (ora() - r.q < 4000) for (const f of suReazioni) f(y); avvisa(); }, () => {});
  stacca.push(via);
  try { const c = JSON.parse(localStorage.getItem(CODA)); if (c?.codice === rete.codice && c.uid === uid && Array.isArray(c.voci)) { const nuove = c.voci.filter((v) => typeof v?.id === 'string' && typeof v.t === 'string' && !coda.some((w) => w.id === v.id && !!w.x === !!v.x)); coda.push(...nuove); for (const v of nuove) invia(v); } } catch { /* niente da riprendere */ }
  void D.get(D.query(q(`azioni/${uid}`), D.limitToLast(20))).then((x) => { if (mio !== giro) return; const gia = new Set(fatte.map((v) => v.id)); fatte = [...Object.entries(x.val() ?? {}).filter(([id, t]) => !t.startsWith('-') && !gia.has(id)).map(([id, t]) => ({ id, t })), ...fatte]; avvisa(); }, () => {});
}
function presente() { if (rete.stanza?.stato === 'finita') return; const r = q(`pubblico/presenza/${rete.uid}`); D.onDisconnect(r).set(S.ORA).catch(() => {}); D.set(r, true).catch(() => {}); }

const staccaConti = () => { viaConti?.(); viaConti = null; contiDi = null; };
/** Sistema ciò che si ascolta secondo com'è adesso la stanza: i conti di tutti o solo i propri, la votazione aperta, i risultati appena si possono leggere. */
function assesta() {
  const s = rete.stanza, mio = giro; if (!s || !['dentro', 'fuori'].includes(rete.fase)) return; const finita = s.stato === 'finita', dentro = rete.fase === 'dentro';
  const quali = finita || !dentro ? null : s.visibile === 'tutti' || (s.visibile === 'host' && s.host === rete.uid) ? 'conti' : `conti/${rete.uid}`;
  if (quali !== contiDi) {
    staccaConti(); contiDi = quali; if (quali !== 'conti') rete.conti = new Map([...rete.conti].filter(([k]) => k === rete.uid));
    if (quali) viaConti = D.onValue(q(quali), (x) => { if (mio !== giro || contiDi !== quali) return; const v = x.val() ?? {}; rete.conti = new Map(Object.entries(quali === 'conti' ? v : { [rete.uid]: v }).map(([k, c]) => [k, numeri(S.contiDi(c))])); avvisaPiano(); }, () => { if (contiDi === quali) { contiDi = null; setTimeout(() => { if (mio === giro) assesta(); }, 1500); } });
  }
  const adesso = ora(), aperta = dentro ? V.inCorso(s.votazioni, adesso) : null;
  if ((aperta?.id ?? null) !== votoDi) {
    viaVoto?.(); viaVoto = null; votoDi = aperta?.id ?? null; rete.votanti = 0;
    if (aperta) { viaVoto = D.onValue(q(`voti/${aperta.id}/n`), (x) => { if (mio === giro) { rete.votanti = x.val() ?? 0; avvisa(); } }, () => {}); if (!rete.votate[aperta.id]) void leggi(`voti/${aperta.id}/chi/${rete.uid}`).then((x) => { if (mio !== giro || rete.votate[aperta.id]) return; rete.votate[aperta.id] = x?.q ? 'fatto' : 'aperto'; rete.schede[aperta.id] = S.scelteDa(x); avvisa(); }, () => {}); }
  }
  let prossima = Infinity;
  for (const p of s.votazioni) {
    const vede = V.siVedeDa(p), fine = V.scade(p); for (const t of [fine, vede, vede !== null ? vede + V.SUSPENSE : null]) if (t !== null && t > adesso) prossima = Math.min(prossima, t);
    if (vede !== null && adesso >= vede && !rete.esiti[p.id]) void spoglio(p.id);
  }
  clearTimeout(sveglia); if (prossima < Infinity) sveglia = setTimeout(() => { if (mio === giro) { assesta(); avvisa(); } }, Math.min(prossima - adesso + 40, 60e3));
  if (finita) void concludi();
}

/** I risultati di una votazione. Se l'orologio del server è un filo indietro risponde di no: si riprova subito. */
const spogliate = new Set();
async function spoglio(v) {
  const mio = giro, chiave = `${mio}-${v}`; if (spogliate.has(chiave)) return; spogliate.add(chiave);
  for (let i = 0; i < 15 && mio === giro; i++) {
    try { const [conti, votanti] = await Promise.all([leggi(`voti/${v}/conti`), leggi(`voti/${v}/n`)]); if (mio !== giro) break; rete.esiti[v] = { conti: conti ?? {}, votanti: votanti ?? 0 }; avvisa(); if (rete.stanza.host === rete.uid || !rete.stanza.persone.some((p) => p.id === rete.stanza.host && p.collegata)) void D.update(q(''), S.pulisciVoto(v)).catch(() => {}); break; } catch { await new Promise((ok) => setTimeout(ok, 250 + i * 150)); }
  }
  spogliate.delete(chiave);
}

/** La serata è finita: si raccoglie tutto e si fa il riepilogo, che resta su questo telefono. Se una votazione si chiude insieme alla serata, la notizia può arrivare un attimo dopo: allora si rifà. */
const finite = () => (rete.stanza?.stato === 'finita' ? V.concluse(rete.stanza.votazioni, Infinity) : []), firma = () => `${rete.stanza?.finita} ${finite().map((p) => p.id).join()}`; let conclusa = '';
async function concludi() {
  if (concludo || rete.stanza?.stato !== 'finita' || (rete.riepilogo && conclusa === firma())) return; concludo = true; const mio = giro; let ancora = 0;
  try {
    await new Promise((ok) => setTimeout(ok, 80)); if (mio !== giro || rete.stanza?.stato !== 'finita') return; const questa = firma(), forse = (via) => leggi(via).catch((e) => { if (/offline|disconnect/i.test(e?.message ?? '')) throw e; return null; });
    const [conti, azioni, reazioni, ...voti] = await entro(Promise.all([leggi('conti'), forse('azioni'), forse('reazioni'), ...finite().map(async (p) => [p.id, rete.esiti[p.id] ?? { conti: (await forse(`voti/${p.id}/conti`)) ?? {}, votanti: (await forse(`voti/${p.id}/n`)) ?? 0 }])]), 20000);
    if (mio !== giro || rete.stanza?.stato !== 'finita') return; rete.esiti = Object.fromEntries(voti); rete.riepilogo = componi({ codice: rete.codice, stanza: rete.stanza, conti, azioni, reazioni, esiti: rete.esiti }); conclusa = questa; if (rete.fase === 'dentro') segna({ stato: 'finita', riepilogo: rete.riepilogo });
  } catch (e) { annota('riepilogo', e); ancora = 4000; } finally { concludo = false; if (mio === giro) { avvisa(); if (ancora || (rete.stanza?.stato === 'finita' && conclusa !== firma())) setTimeout(() => { if (mio === giro) void concludi(); }, ancora); } }
}

/** Chiude il collegamento. Agli altri si risulta usciti; la stanza e i conti restano. */
export function chiudi() {
  giro++; clearTimeout(limite); clearTimeout(sveglia); for (const f of stacca.splice(0)) f(); staccaConti(); viaVoto?.(); viaVoto = votoDi = null; coda = []; fatte = []; concludo = false; if (db && rete.codice) D.goOffline(db); Object.assign(rete, daCapo());
}

/** Per «Cancella tutto»: si esce, e su questo telefono non resta niente. */
export async function scorda() { if (rete.fase === 'dentro') await esci(); else chiudi(); try { localStorage.removeItem(CODA); localStorage.removeItem(PULIZIA); } catch { /* niente da togliere */ } }

// ── Ciò che resta su questo telefono ──
function segna(m) {
  const { codice, stanza: s, uid } = rete; if (!s) return; const nata = s.creata;
  app.stato.cambia({ online: (o) => { const altra = (x) => x.codice !== codice || x.nata !== nata, gia = o.stanze.find((x) => !altra(x)), x = { id: `${codice}-${nata}`, codice, nata, stato: 'aperta', riepilogo: null, ...gia, nome: s.nome, host: s.host === uid, ...m, quando: Date.now() }; return { ...o, stanze: [x, ...o.stanze.filter(altra)].slice(0, 30) }; } });
}
const salvaCoda = () => { rete.attesa = coda.length; try { if (coda.length) localStorage.setItem(CODA, JSON.stringify({ codice: rete.codice, uid: rete.uid, voci: coda.slice(-400) })); else localStorage.removeItem(CODA); } catch { /* resta in memoria finché la pagina è aperta */ } };

// ── Premere ──
/** Conta un'azione. Falso se adesso non si può. Senza rete si conta lo stesso: parte appena torna. */
export function premi(tipo) { if (rete.fase !== 'dentro' || rete.stanza.stato !== 'attiva') return false; const v = { id: S.idAzione(ora()), t: tipo }; fatte.push(v); if (fatte.length > 60) fatte.shift(); metti(v); return true; }
export const ultimaMia = () => fatte.at(-1)?.t ?? null;
/** Annulla la propria ultima azione. */
export function annullaUltima() { const v = fatte.pop(); if (!v || rete.fase !== 'dentro' || rete.stanza.stato === 'finita') return null; metti({ ...v, x: true }); return v.t; }
function metti(v) { coda.push(v); salvaCoda(); invia(v); avvisaPiano(); }
function invia(v) {
  const mio = giro, uid = rete.uid, via = () => { coda = coda.filter((w) => w !== v); salvaCoda(); avvisaPiano(); };
  D.update(q(''), v.x ? S.annulla(uid, v.id, v.t) : S.azione(uid, v.id, v.t)).then(() => { if (mio === giro) via(); }, async () => {
    // Rifiutata: o era già arrivata prima che cadesse la rete (e allora è a posto), o la lobby era in pausa o finita
    let c; try { c = await leggi(`azioni/${uid}/${v.id}`); } catch { c = undefined; } if (mio !== giro) return; via();
    if (c === undefined || (v.x ? c === v.t : c === null)) { if (!v.x) { rete.perse++; fatte = fatte.filter((w) => w.id !== v.id); } avvisa(); }
  });
}
/** Quante azioni non sono state contate dall'ultima volta che lo si è chiesto. */
export function perseAdesso() { const n = rete.perse; rete.perse = 0; return n; }

/** @returns {Promise<'fatta'|'vuota'|'spente'|'rete'|'presto'|'negata'>} */
export async function reagisci(testo) {
  const p = prepara(testo); if (!p.emoji.length) return 'vuota'; if (rete.fase !== 'dentro' || !rete.stanza.reazioni) return 'spente'; if (!rete.collegato) return 'rete';
  if (Date.now() - ultimaReazione < 700) return 'presto'; ultimaReazione = Date.now(); const id = S.idAzione(ora());
  try { await D.update(q(''), S.reazione(rete.uid, id, p.testo)); return 'fatta'; } catch { rete.reazioni = rete.reazioni.filter((r) => r.id !== id); avvisa(); return 'negata'; }
}

/** @returns {Promise<'fatto'|'rete'|'tardi'>} */
export async function vota(p, scelte) {
  if (!rete.collegato) return 'rete'; const mio = giro, uid = rete.uid, rifa = rete.votate[p.id] === 'fatto'; rete.votate[p.id] = 'invio'; avvisa(); let esito = 'fatto';
  try { await D.update(q(''), S.voto(uid, p, scelte, rifa ? await leggi(`voti/${p.id}/chi/${uid}`) : null)); } catch { try { esito = !rifa && (await leggi(`voti/${p.id}/chi/${uid}`))?.q ? 'fatto' : 'tardi'; } catch { esito = 'rete'; } } // un voto già arrivato e rimandato dopo un vuoto di rete si riconosce: è scritto che ho votato
  if (mio !== giro) return esito; rete.votate[p.id] = esito === 'fatto' || rifa ? 'fatto' : 'aperto'; if (esito === 'fatto' && p.cambio) rete.schede[p.id] = scelte; avvisa(); return esito;
}

// ── Entrare, uscire, creare ──
const io = ({ nome, colore }) => app.stato.cambia({ online: (o) => ({ ...o, nome, colore }) });
/** @returns {Promise<'fatto'|'porte'|'piena'|'rete'|'no'>} */
export async function entra({ nome, colore }) {
  if (!rete.collegato) return 'rete'; io({ nome, colore }); const s = rete.stanza;
  try { await entro(D.update(q(''), S.entra({ uid: rete.uid, nome, colore }))); return 'fatto'; } catch (e) { return e?.perche === 'rete' ? 'rete' : rete.fase === 'dentro' ? 'fatto' : !s.porte ? 'porte' : s.tutte.length >= S.LIMITI.persone ? 'piena' : 'no'; }
}
export const cambiaNome = (nome) => { io({ nome, colore: rete.io.colore }); return manda(S.rinomina(rete.uid, nome)); };
/** Esce davvero: gli altri lo vedono, i conti restano in classifica. Con il codice si può rientrare. */
export async function esci() { if (rete.fase === 'dentro' && rete.collegato && rete.stanza.stato !== 'finita') { D.onDisconnect(q(`pubblico/presenza/${rete.uid}`)).cancel().catch(() => {}); await entro(D.update(q(''), S.esci(rete.uid)), 2500).catch(() => {}); } segna(rete.stanza?.stato === 'finita' ? {} : { stato: 'lasciata' }); chiudi(); }

/** Crea una lobby e restituisce il codice. @param {{ nome: string, colore: number, conf: any, visibile: string }} o conf: la Soundboard dell'host */
export async function crea({ nome, colore, conf: board, visibile }) {
  chiudi(); io({ nome, colore }); const uid = await pronta(); await collegata(); const tavola = S.tavolaDa(board);
  for (let i = 0; ; i++) {
    const codice = S.nuovoCodice(ora());
    try { await entro(D.update(D.ref(db, S.strada(codice, ora())), S.crea({ uid, nome, colore, tavola, visibile }))); spazza(); return codice; } catch (e) {
      // quattro codici rifiutati di fila non sono un caso: su Firebase le regole mancano, o sono di un'altra versione
      if (e?.perche || i === 3) { D.goOffline(db); throw e?.code === 'PERMISSION_DENIED' ? Object.assign(new Guasto('regole'), { cause: e }) : e; }
      await entro(D.set(D.ref(db, `stanze/${S.cartella(codice, ora())}/fine`), S.scadenza(codice, ora()))).catch(() => {}); // la prima del giorno prepara la cartella; se c'è già, il codice era preso: se ne prova un altro
    }
  }
}
/** Sul server non c'è nessun programma che butta le stanze vecchie: lo fa, una volta al giorno, chi ne crea una nuova. */
function spazza() { const oggi = String(Math.floor(ora() / S.GIORNO)); try { if (localStorage.getItem(PULIZIA) === oggi) return; localStorage.setItem(PULIZIA, oggi); } catch { return; } D.update(D.ref(db, 'stanze'), Object.fromEntries(S.daButtare(ora()).map((g) => [g, null]))).catch(() => {}); }

// ── L'host ──
/** Manda una modifica e dice se è passata. Senza rete non la tiene in coda: un comando dell'host che arriva dieci minuti dopo farebbe danni. */
export async function manda(x) { if (!rete.collegato) return false; try { await entro(D.update(q(''), x)); return true; } catch (e) { annota('lobby', e); return false; } }
export const sonoHost = () => !!rete.stanza && rete.stanza.host === rete.uid && rete.fase === 'dentro';
/** Cancella la stanza dal server prima della scadenza. I riepiloghi già sui telefoni restano. */
export async function cancella() { if (!rete.collegato) return false; try { await entro(D.remove(q(''))); return true; } catch (e) { annota('lobby', e); return false; } }

// Per il report: com'è messo il collegamento, senza codici né nomi
app.online = () => `server ${online() ? 'collegabile' : 'non configurato'}, ${rete.fase}${rete.perche ? ` (${rete.perche})` : ''}${rete.codice ? `, filo ${rete.collegato ? 'attaccato' : 'staccato'}, ${rete.attesa} azioni in attesa, orologio del server ${Math.round(scarto)} ms, ${rete.stanza ? `${rete.stanza.persone.length} persone, serata ${rete.stanza.stato}${sonoHost() ? ', host' : ''}` : 'stanza non letta'}` : ''}`;

// ── Il telefono dorme e si risveglia ──
globalThis.document?.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { nascosta = Date.now(); return; } // il filo può sembrare intero ed essere morto da un pezzo: se è passato del tempo si riattacca subito
  if (db && rete.codice && nascosta && Date.now() - nascosta > 15e3) { D.goOffline(db); D.goOnline(db); } nascosta = 0; });
globalThis.addEventListener?.('online', () => { if (rete.fase === 'guasto' && rete.perche === 'rete') riprova(); });
