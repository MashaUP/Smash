// Si parte da qui: dati, audio, schermo. In quest'ordine, e il prima possibile.
import { app } from './contesto.js';
import { Motore } from './audio/motore.js';
import { Archivio } from './dati/archivio.js';
import { Stato } from './dati/stato.js';
import { SUONI } from './nucleo/catalogo.js';
import * as Scelte from './nucleo/scelte.js';
import { SchemaFuturo } from './nucleo/schema.js';
import { agg, avviaServizio, guarda, passa, segna, suCambio as suAggiornamento } from './piattaforma/aggiornamenti.js';
import * as Link from './piattaforma/collegamenti.js';
import { annota } from './piattaforma/diagnosi.js';
import * as Installa from './piattaforma/installa.js';
import { android, coloraBarre, esci, fuocoAudio, infoAndroid, installata, scalaCaratteri, suEvento, tipoAudio, tocco } from './piattaforma/piattaforma.js';
import { fonte } from './piattaforma/scarica.js';
import { VERSIONE } from './piattaforma/versione.js';
import { Aggiornamenti, cercaOra } from './ui/aggiornamenti.js';
import { Avvisi, avviso, sgombera, togliAvviso } from './ui/avvisi.js';
import { audioTorna, guaioAudio, imp, preparaSuoni } from './ui/azioni.js';
import { disegna, h, pittore, ridisegna, ridisegnaSubito } from './ui/disegna.js';
import { chiudiUltima, Finestre, qualcunaAperta } from './ui/finestre.js';
import * as Lobby from './ui/gioco-lobby.js';
import * as Turni from './ui/gioco-turni.js';
import { Gruppo, inCorso, pulisciBozze } from './ui/gruppo.js';
import * as Home from './ui/home.js';
import { Impostazioni, Informazioni, Privacy, spiegaGuasto } from './ui/impostazioni.js';
import * as Online from './ui/online.js';
import { icona, marchio } from './ui/pezzi.js';
import { Raccolta } from './ui/raccolta.js';
import { comincia, qui, su, suRotta, vai } from './ui/rotte.js';
import { Scarica } from './ui/scarica.js';
import * as Board from './ui/soundboard.js';

const NAV = [['home', 'Home', 'casa'], ['soundboard', 'Soundboard', 'griglia'], ['gruppo', 'Gruppo', 'gruppo'], ['impostazioni', 'Impostazioni', 'ingranaggio']];
const scorrimenti = new Map(); let rotta = ['home'];

// ── Che cosa si vede ──
function Schermata() {
  const [a, b, c] = rotta;
  if (a === 'soundboard') return Board.Soundboard();
  if (a === 'gruppo') return b === 'turni' ? Turni.PartitaTurni(c) : b === 'lobby' ? Lobby.LobbyLocale(c) : b === 'online' ? Online.Online(c) : Gruppo();
  if (a === 'impostazioni') return b === 'suoni' ? Raccolta() : b === 'privacy' ? Privacy() : b === 'informazioni' ? Informazioni() : b === 'aggiornamenti' ? Aggiornamenti() : b === 'scarica' && !android ? Scarica() : Impostazioni();
  return Home.Home();
}
function App() {
  const suona = rotta[0] !== 'soundboard' && app.motore.inCorso('board').length > 0, giochi = rotta[0] !== 'gruppo' && (Online.inCorso() || inCorso().some((t) => t.x.stato !== 'preparazione')), kofi = Link.link('kofi'), discord = Link.link('discord');
  return [
    h('a', { chiave: 'salta', class: 'salta', href: '#contenuto', onclick: (e) => { e.preventDefault(); document.getElementById('contenuto').focus(); } }, 'Vai al contenuto'),
    h('nav', { chiave: 'nav', class: 'nav', 'aria-label': 'Sezioni' }, marchio(), h('div', { class: 'nav-voci' }, NAV.map(([k, n, i]) => { const attivo = rotta[0] === k, segnale = (k === 'soundboard' && suona && ', sta suonando') || (k === 'gruppo' && giochi && ', c’è un gioco in corso') || (k === 'impostazioni' && agg.nuova && `, è uscita la ${agg.nuova}`); return h('a', { chiave: k, href: `#${k}`, 'aria-current': attivo ? 'page' : null }, icona(attivo ? `${i}-pieno` : i), h('span', null, n), segnale && h('span', { chiave: 'segnale', class: 'segnale' }, h('span', { class: 'letto' }, segnale))); })),
      h('div', { class: 'nav-piede' }, !android && fonte() && h('a', { chiave: 'scarica', class: 'tasto piccolo', href: '#impostazioni/scarica' }, icona('scarica'), 'Scarica l’app'), h('span', null, `Versione ${VERSIONE}`), h('button', { type: 'button', onclick: () => { if (agg.inAttesa) passa(); else { vai('impostazioni/aggiornamenti'); cercaOra(); } } }, agg.inAttesa ? 'Aggiorna adesso' : 'Cerca aggiornamento'), h('div', null, kofi && h('a', { chiave: 'kofi', href: kofi.url, target: '_blank', rel: 'noopener noreferrer' }, icona('caffe'), kofi.label), discord && h('a', { chiave: 'discord', href: discord.url, target: '_blank', rel: 'noopener noreferrer' }, icona('discord'), discord.label)))),
    h('main', { chiave: 'main', id: 'contenuto', tabIndex: -1, class: `contenuto in-${rotta[0]}` }, h('div', { chiave: rotta.join('/'), class: 'telaio' }, Schermata())),
    !qualcunaAperta() && Avvisi(), ...Finestre(Avvisi),
  ];
}

// ── Cambio di schermata ──
suRotta((nuova, prima) => {
  if (!app.motore) return; // si sta ancora aprendo: dove andare lo chiederà avvia()
  const m = document.getElementById('contenuto'); if (prima && m) scorrimenti.set(prima.join('/'), m.scrollTop);
  Home.tasti.annulla(); Turni.annullaPressioni(); Lobby.annullaPressioni(); Online.annullaPressioni(); Board.esciDaModifica(); app.motore.ferma('prova'); sgombera(); rotta = nuova; if (prima?.[0] === 'gruppo' && nuova.length < 3) pulisciBozze(); if (prima?.[1] === 'online') Online.lascia();
  document.title = nuova[0] === 'home' ? 'Smash!' : `${NAV.find(([k]) => k === nuova[0])[1]} – Smash!`; try { localStorage.setItem('smash-dove', JSON.stringify({ dove: nuova.join('/'), quando: Date.now() })); } catch { /* si ripartirà dalla Home */ }
  ridisegnaSubito(); const c = document.getElementById('contenuto'); c.scrollTop = nuova.length < (prima?.length ?? 0) ? (scorrimenti.get(nuova.join('/')) ?? 0) : 0; c.focus({ preventScroll: true }); if (nuova[0] === 'soundboard') void app.motore.deposito?.preparaTutti(Board.suoniDellaPagina()); if (nuova[1] === 'online') Online.arrivo();
});

// ── Le impostazioni che valgono fuori dallo stato ──
const COLORI = { neon: ['#0a1019', false], arcade: ['#17103a', false], chiaro: ['#ffffff', true], festa: ['#ffd447', true] }; let vestito = '';
function applica() {
  const i = imp(); app.motore.imposta({ volume: i.volume, acceso: i.effetti, esclusivo: i.esclusivo }); tipoAudio(i); if (i.effetti) togliAvviso('muto');
  if (i.tema !== vestito) { vestito = i.tema; document.documentElement.dataset.tema = i.tema; coloraBarre(...COLORI[i.tema]); try { localStorage.setItem('smash-tema', i.tema); } catch { /* al prossimo avvio si vedrà per un attimo il tema di serie */ } }
}

// ── Tastiera ──
const scrive = (e) => e.ctrlKey || e.metaKey || e.altKey || qualcunaAperta() || e.target.closest?.('input:not([type=radio],[type=checkbox],[type=range]), textarea, select, [contenteditable]');
addEventListener('keydown', (e) => {
  if (!app.motore || scrive(e)) return; if (e.key === 'Escape') { app.motore.fermaTutto(); return; }
  const t = rotta[0] === 'home' ? Home.tasti.tasto(e, true) : rotta[0] === 'soundboard' ? Board.tasto(e) : rotta[1] === 'turni' ? Turni.tastiera(e, true) : rotta[1] === 'lobby' ? Lobby.tastiera(e, true) : rotta[1] === 'online' ? Online.tastiera(e, true) : false; if (t) e.preventDefault();
});
addEventListener('keyup', (e) => { if (rotta[0] === 'home') Home.tasti.tasto(e, false); else if (rotta[1] === 'turni') Turni.tastiera(e, false); else if (rotta[1] === 'lobby') Lobby.tastiera(e, false); else if (rotta[1] === 'online') Online.tastiera(e, false); });

// ── L'app perde o riprende l'attenzione ──
const lascia = () => { Home.tasti.annulla(); Turni.annullaPressioni(); Lobby.annullaPressioni(); Online.annullaPressioni(); };
addEventListener('blur', lascia);
document.addEventListener('visibilitychange', () => {
  const m = app.motore; if (!m) return;
  if (document.visibilityState === 'hidden') { lascia(); void app.stato.svuota(); if (tocco()) m.fermaTutto(); return; }
  m.sblocca(); // su iPhone, dopo una telefonata, l'orologio dell'audio a volte resta fermo pur dicendo di andare: una pausa lo rimette in moto
  const c = m.c; if (c?.state === 'running') { const prima = c.currentTime; setTimeout(() => { if (c.state === 'running' && c.currentTime === prima) void m.pausa().then(() => m.ripresa()); }, 250); }
});
addEventListener('pagehide', () => void app.stato?.svuota());
for (const t of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, () => app.motore?.sblocca(), { capture: true, passive: true });

// ── Il telefono parla (solo app Android) ──
// Può farlo anche mentre l'app si sta ancora aprendo, quando dati e audio non ci sono: basta uscire subito, o ricevere una telefonata in quell'istante. Allora si ricorda solo se si è davanti.
let daParte = false; const davanti = () => !daParte && document.visibilityState !== 'hidden';
suEvento('indietro', () => { if (chiudiUltima()) return; if (rotta[0] === 'soundboard' && Board.inModifica()) { Board.esciDaModifica(); ridisegna(); return; } if (!su()) esci(); });
suEvento('carattere', ({ scala }) => scalaCaratteri(scala)); if (android) scalaCaratteri(infoAndroid().carattere);
suEvento('pausa', () => { daParte = true; lascia(); void app.stato?.svuota(); void app.motore?.pausa(); });
suEvento('ripresa', () => { daParte = false; void app.motore?.ripresa(); void guarda(); });
suEvento('fuoco', ({ tipo }) => { app.motore?.fermaTutto(); if (tipo === 'negato') avviso('L’audio è occupato: forse c’è una chiamata in corso.', { tipo: 'guaio', chiave: 'audio' }); });
suEvento('aggiornamento', ({ fase, percento, perche }) => {
  segna({ fase, percento, perche }); if (rotta[1] === 'aggiornamenti') return; // la pagina lo racconta già
  if (fase === 'scarico') avviso(`Scarico l’aggiornamento… ${percento}%`, { chiave: 'apk', resta: true }); else if (fase === 'controllo') avviso('Controllo il file…', { chiave: 'apk', resta: true }); else togliAvviso('apk');
  if (fase === 'guaio') avviso(perche, { tipo: 'guaio', chiave: 'apk-guaio' });
});

// ── Errori ──
const guaio = (dove, e) => { annota(dove, e); avviso('Qualcosa non ha funzionato. Se si ripete, copia il report dalle Impostazioni e mandacelo.', { tipo: 'guaio', chiave: 'errore' }); };
addEventListener('error', (e) => { if (e.error) guaio('errore', e.error); }); addEventListener('unhandledrejection', (e) => guaio('promessa', e.reason));

async function avvia() {
  let archivio = null, guasto = null; try { archivio = await Archivio.apri(); } catch (e) { annota('memoria', e); }
  const canale = archivio && typeof BroadcastChannel === 'function' ? new BroadcastChannel('smash') : null; app.stato = new Stato({ archivio, canale });
  try { await app.stato.carica(); } catch (e) { annota('lettura', e); guasto = e instanceof SchemaFuturo ? 'futuro' : 'memoria'; app.stato = new Stato(); app.stato.guasto = guasto; }
  app.motore = new Motore({ leggiMio: async (id) => { const s = app.stato.leggi('suoni').elenco.find((x) => x.id === id), dati = s && (await app.stato.audio(id)); return dati ? { dati, guadagno: s.guadagno } : null; }, suFuoco: fuocoAudio, suGuaio: guaioAudio }).apri();
  if (app.motore.muto) avviso('Questo browser non sa riprodurre suoni: prova con uno più recente.', { tipo: 'guaio', resta: true });
  if (android) void (davanti() ? app.motore.ripresa() : app.motore.pausa());
  Link.dallaMemoria(); applica(); rotta = comincia();
  if (!location.hash && installata()) { try { const d = JSON.parse(localStorage.getItem('smash-dove')); if (d && Date.now() - d.quando < 30 * 60e3 && d.dove !== 'home') { vai(d.dove, { sostituisci: true }); rotta = qui(); } } catch { /* si parte dalla Home */ } }
  const radice = document.getElementById('app'); radice.replaceChildren(); pittore(() => disegna(radice, App())); ridisegnaSubito(); document.documentElement.dataset.pronta = 'si';

  app.stato.ascolta((chiavi) => { if (chiavi.includes('impostazioni')) applica(); ridisegna(); if (app.stato.guasto && app.stato.guasto !== guasto) avviso(spiegaGuasto(app.stato.guasto), { tipo: 'guaio', chiave: 'guasto', resta: true }); else if (!app.stato.guasto && guasto) togliAvviso('guasto'); guasto = app.stato.guasto; });
  app.motore.ascolta(() => { if (app.motore.pronto) audioTorna(); ridisegna(); });
  if (app.stato.guasto) avviso(spiegaGuasto(app.stato.guasto), { tipo: 'guaio', chiave: 'guasto', resta: true });
  suAggiornamento(() => {
    if (rotta[1] === 'aggiornamenti') togliAvviso('versione'); // la pagina lo dice già, e meglio
    else if (agg.inAttesa) avviso('È pronta una versione nuova di Smash!.', { chiave: 'versione', resta: true, azione: { nome: 'Aggiorna', fai: passa } });
    else if (agg.altrove) avviso('Smash! si è aggiornata in un’altra scheda.', { chiave: 'versione', resta: true, azione: { nome: 'Ricarica', fai: () => location.reload() } });
    ridisegna(); // che adesso funziona anche senza rete lo dicono le Impostazioni: nella Home un messaggio coprirebbe i contatori proprio al primo tocco
  });
  Installa.suCambio(ridisegna);

  await preparaSuoni(Board.suoniDellaPagina()); document.documentElement.dataset.suoni = 'si';
  void avviaServizio(); void guarda(); void Link.rileggi().then((x) => { if (x) ridisegna(); });
  const calma = globalThis.requestIdleCallback ?? ((f) => setTimeout(f, 800)); calma(() => { const v = app.stato.leggi('voci'); void app.motore.deposito?.preparaTutti([...Scelte.tutte(v, 'smash'), ...Scelte.tutte(v, 'pass'), ...Object.keys(SUONI)], 2); });
}
if (!document.documentElement.dataset.vecchio) avvia().catch((e) => { annota('avvio', e); const r = document.getElementById('app'); r.replaceChildren(Object.assign(document.createElement('p'), { className: 'sipario', textContent: `Smash! non riesce a partire: ${e?.message ?? e}. Ricarica la pagina.` })); });
