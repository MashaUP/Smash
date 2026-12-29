// La lobby su più telefoni: ognuno gioca dal suo. Come ci si entra sta in online-ingresso.js; votazioni, reazioni e riepilogo nei file accanto.
import { app } from '../contesto.js';
import { numero, quanti, testoPulito } from '../nucleo/base.js';
import { NOMI } from '../nucleo/conteggi.js';
import * as S from '../nucleo/stanza.js';
import * as V from '../nucleo/votazioni.js';
import * as Rete from '../rete/collegamento.js';
import { avviso } from './avvisi.js';
import { imp, suonaAzione } from './azioni.js';
import { Classifiche, Miei } from './classifiche.js';
import { h, ridisegna } from './disegna.js';
import { apri, chiediNome, chiudiTutte, conferma, menu, qualcunaAperta } from './finestre.js';
import { Finale, pulisciFinale } from './online-finale.js';
import { apriInvito, Attesa, diciEsclusi, entraConCodice, Ingresso, Invito, memoria, Messaggio, PERCHE, pulisciIngresso, testa } from './online-ingresso.js';
import { appena, apriBarra, Feed, pulisciReazioni, Reazioni, Volo } from './online-reazioni.js';
import { apriVotazione, foglioAperto, nuova as nuovaVotazione, pulisciVoti, suona, Voti } from './online-voti.js';
import { dallAlto, faccia, icona, iconaSuono, interruttore, rigaTasto, scelta, vuoto } from './pezzi.js';
import { qui, vai } from './rotte.js';
import { coppia } from './tastone.js';

const { rete } = Rete, vista = { scheda: 'smash', destra: 'classifica', pagina: null }, larga = matchMedia('(min-width: 1000px) and (min-height: 521px)'); larga.addEventListener('change', ridisegna);
const sonoQui = () => { const r = qui(); return r[0] === 'gruppo' && r[1] === 'online' && S.codicePulito(r[2]) === rete.codice; };
const comanda = async (x, fatto) => { if (await Rete.manda(x)) { if (fatto) avviso(fatto, { tipo: 'bene', chiave: 'comando' }); return true; } avviso(rete.collegato ? 'Il server non ha accettato. Riprova.' : 'Sei senza rete: riprova appena torna.', { tipo: 'guaio', chiave: 'comando' }); return false; };

// ── Le schermate ──
export function Online(grezzo) {
  const codice = S.codicePulito(grezzo); if (!codice) return Messaggio({ icona: 'domanda', titolo: 'Questo codice non può esistere', testo: 'Un codice ha sei caratteri, senza zero, uno, I, L e O.', tasto: h('button', { class: 'tasto pieno', type: 'button', onclick: entraConCodice }, 'Scrivi un altro codice') });
  const salvato = memoria().stanze.find((x) => x.codice === codice && x.riepilogo)?.riepilogo;
  if (rete.codice !== codice) { if (salvato) { dallAlto(`finale-${codice}`); return Finale(salvato, { vivo: false }); } queueMicrotask(() => { if (rete.codice !== codice && S.codicePulito(qui()[2]) === codice) { pulisci(); void Rete.apri(codice); } }); return Attesa(codice); }
  const s = rete.stanza;
  switch (rete.fase) {
    case 'guasto': return Messaggio({ icona: 'attenzione', titolo: rete.perche === 'spento' ? 'Non ancora accesa' : 'Non riesco a collegarmi', testo: PERCHE[rete.perche] ?? PERCHE.server, tasto: h('button', { class: 'tasto pieno', type: 'button', onclick: Rete.riprova }, icona('aggiorna'), 'Riprova') });
    case 'manca': return Messaggio({ icona: 'domanda', titolo: 'Non trovo questa lobby', testo: `Il codice ${codice} non esiste, oppure la lobby è scaduta: dopo una settimana si cancella.`, tasto: h('button', { class: 'tasto pieno', type: 'button', onclick: entraConCodice }, 'Scrivi un altro codice') });
    // Il server dice solo «no». Ma chi c'era può sempre leggere: se gli dice di no, è perché l'host l'ha tolto
    case 'negata': if (!memoria().stanze.some((x) => x.codice === codice)) return Messaggio({ icona: 'lucchetto', titolo: 'Questa lobby è finita', testo: 'Il riepilogo lo può aprire solo chi c’era, a meno che l’host non lo condivida.' });
    // eslint-disable-next-line no-fallthrough
    case 'tolta': return Messaggio({ icona: 'lucchetto', titolo: 'Sei fuori dalla lobby', testo: 'L’host ti ha tolto. Se è stato uno sbaglio può riammetterti: poi premi Riprova.', tasto: h('button', { class: 'tasto pieno', type: 'button', onclick: Rete.riprova }, icona('aggiorna'), 'Riprova') });
    case 'fuori': if (s.stato !== 'finita') return Ingresso(s); // finita, ma l'host ha aperto il riepilogo a chi ha il link
    // eslint-disable-next-line no-fallthrough
    case 'dentro': if (s.stato !== 'finita') break; dallAlto(`finale-${codice}`); return rete.riepilogo ? Finale(rete.riepilogo, { vivo: true }) : Attesa(codice, 'Raccolgo i numeri della serata…'); default: return Attesa(codice);
  }
  dallAlto(`${codice}-${s.stato === 'attesa' ? 'attesa' : 'gioco'}`); return s.stato === 'attesa' ? Sala(s) : Gioco(s);
}
const Etichette = (p, s) => [p.id === rete.uid && 'tu', p.id === s.host && 'host', p.uscita ? 'uscito' : !p.collegata && 'senza rete'].filter(Boolean);
/** Le facce di chi c'è. Quando uno manda un'emoji, per un attimo la sua faccia diventa quella. */
const Presenti = (s) => h('button', { chiave: 'presenti', class: 'presenti', type: 'button', 'aria-haspopup': 'dialog', 'aria-label': `Chi c’è: ${quanti(s.persone.filter((p) => !p.uscita).length, 'persona', 'persone')}`, onclick: apriPersone }, h('span', { class: 'presenti-nastro' }, [...s.persone].sort((a, b) => (b.id === rete.uid) - (a.id === rete.uid) || !!a.uscita - !!b.uscita || a.entrata - b.entrata).map((p) => { const r = appena(p.id); return h('span', { chiave: p.id, class: `presente ${p.collegata ? '' : 'assente'}` }, r ? h('span', { chiave: r.id, class: 'faccia-emoji', 'aria-label': `${p.nome}: ${r.emoji.join(' ')}` }, r.emoji.slice(0, 1).join('')) : faccia(p), h('span', { class: 'presente-nome' }, p.id === rete.uid ? 'Tu' : p.nome)); })), h('span', { class: 'presenti-quanti', 'aria-hidden': 'true' }, icona('persone'), s.persone.filter((p) => !p.uscita).length));

function Sala(s) {
  const host = Rete.sonoHost(), h1 = s.persone.find((p) => p.id === s.host);
  return h('div', { class: 'schermata gruppo stretta online sala' }, testa(`Lobby di ${s.nome}`, Menu(s)), Avvertenze(s), Invito(rete.codice),
    h('section', { class: 'sezione' }, h('h2', { class: 'sezione-titolo', 'aria-live': 'polite' }, `Chi c’è (${s.persone.filter((p) => !p.uscita).length})`), Presenti(s)),
    host ? [h('div', { chiave: 'imposta', class: 'scheda' }, Impostazioni(s)), h('button', { chiave: 'via', class: 'tasto pieno grande', type: 'button', onclick: () => void comanda(S.inizia(false)) }, icona('play'), 'Inizia'), s.persone.length < 2 && h('p', { chiave: 'solo', class: 'nota centro' }, 'Si può entrare anche a serata iniziata.')] : h('p', { chiave: 'aspetta', class: 'testo centro' }, `Quando ${h1?.nome ?? 'l’host'} dà il via si comincia. Intanto puoi salutare con un’emoji.`), Volo(), Reazioni());
}

// ── Giocare ──
const tasti = coppia({
  leggi: () => { const i = imp(); return rete.fase === 'dentro' && rete.stanza.stato === 'attiva' ? { mega: i.mega, soglia: i.soglia, contesto: rete.codice } : null; },
  suAzione(tipo, { gesto, contesto }) { if (contesto === rete.codice && Rete.premi(tipo)) suonaAzione(tipo, { gesto }); },
});
export const annullaPressioni = () => { tasti.annulla(); dita.clear(); };
export function tastiera(e, giu) {
  if (rete.fase !== 'dentro' || !sonoQui()) return false; const s = rete.stanza; if (s.stato !== 'attiva') return false; if (sinistra() === 'smash') return tasti.tasto(e, giu);
  const t = giu && !e.repeat && /^[1-9]$/.test(e.key) ? pagina(s)?.tasti[Number(e.key) - 1] : null; if (!t) return false; suonaTasto(t, e.timeStamp); return true;
}
const sinistra = () => (['smash', 'suoni'].includes(vista.scheda) ? vista.scheda : larga.matches ? 'smash' : vista.scheda), pagina = (s) => s.tavola.pagine.find((p) => p.id === vista.pagina) ?? s.tavola.pagine[0];
const mostra = (scheda) => { tasti.annulla(); if (larga.matches && ['classifica', 'voti', 'reazioni'].includes(scheda)) vista.destra = scheda; else vista.scheda = scheda; if (scheda === 'suoni') preparaTavola(); ridisegna(); const c = document.getElementById('contenuto'); if (c && !larga.matches) c.scrollTop = 0; };
const preparaTavola = () => { const s = rete.stanza; if (s) void app.motore.deposito?.preparaTutti([...(pagina(s)?.tasti ?? []), ...s.tavola.tasti].map((t) => t.suono)); };
const Schede = (voci, ora) => h('div', { class: 'schede', role: 'tablist' }, voci.map(([k, n, segno]) => h('button', { chiave: k, type: 'button', role: 'tab', class: 'scheda-tasto', 'aria-selected': String(k === ora), onclick: () => mostra(k) }, n, segno && h('span', { chiave: 'segno', class: 'segno-scheda' }, h('span', { class: 'letto' }, segno)))));

function Gioco(s) {
  const l = larga.matches, a = sinistra(), aperta = V.inCorso(s.votazioni, Rete.ora()), daVotare = aperta && V.puoVotare(aperta, rete.uid, s.host) && rete.votate[aperta.id] === 'aperto', voti = ['voti', 'Voti', aperta && (daVotare ? 'c’è da votare' : 'votazione in corso')];
  const dentro = { smash: Smash, suoni: Suoni, classifica: Classifica, voti: Voti, reazioni: () => h('section', { class: 'classifica' }, h('header', null, h('h2', null, 'Ultime reazioni')), Feed()) };
  const banda = aperta && !(l ? vista.destra === 'voti' : a === 'voti') && h('button', { chiave: 'banda', class: `banda ${daVotare ? 'chiama' : ''}`, type: 'button', onclick: () => (daVotare ? apriVotazione(aperta.id) : mostra('voti')) }, icona('nascosto'), h('span', null, aperta.domanda), h('strong', null, daVotare ? 'Vota' : 'Guarda'));
  return h('div', { class: `schermata gruppo partita online gioco-${a}` }, testa(h('button', { class: 'gettone codice-testata', type: 'button', 'aria-haspopup': 'dialog', 'aria-label': `Lobby ${rete.codice}. Invita qualcuno`, onclick: apriInvito }, h('span', null, rete.codice), icona('aggiungi-persona')), Rete.sonoHost() && h('button', { chiave: 'pausa', class: 'tondo piano', type: 'button', 'aria-label': s.stato === 'pausa' ? 'Riprendi' : 'Metti in pausa', onclick: () => void comanda(s.stato === 'pausa' ? S.inizia(true) : S.imposta('stato', 'pausa')) }, icona(s.stato === 'pausa' ? 'play' : 'pausa')), Menu(s)),
    Avvertenze(s), Presenti(s), banda,
    h('div', { class: 'online-campo' }, h('div', { class: 'online-gioco' }, Schede(l ? [['smash', 'Smash e Pass'], ['suoni', 'Soundboard']] : [['smash', 'Smash'], ['suoni', 'Suoni'], ['classifica', 'Classifica'], voti], a), h('div', { chiave: `scheda-${a}`, class: `online-scheda scheda-${a}`, role: 'tabpanel' }, dentro[a](s)), ['smash', 'suoni'].includes(a) && Ultima()),
      l && h('aside', { chiave: 'lato', class: 'online-lato' }, Schede([['classifica', 'Classifica'], voti, ['reazioni', 'Reazioni']], vista.destra), h('div', { chiave: `lato-${vista.destra}`, class: 'online-scheda' }, dentro[vista.destra](s)))), Volo(), Reazioni());
}
const Ultima = () => { const t = Rete.ultimaMia(), nome = t && (NOMI[t] ?? rete.stanza.tavola.tasti.find((x) => x.id === t)?.nome), n = rete.conti.get(rete.uid); return h('div', { chiave: 'ultima', class: 'ultima' }, t ? [h('span', { class: t.endsWith('mash') ? 'smash' : t.endsWith('ass') ? 'pass' : '' }, nome ?? 'Suono'), h('span', { class: 'mie' }, `${numero(n?.tutto ?? 0)} in tutto`), h('button', { class: 'tasto piccolo', type: 'button', 'aria-label': `Annulla l’ultima: ${nome ?? 'suono'}`, onclick: () => { Rete.annullaUltima(); ridisegna(); } }, icona('annulla'), 'Annulla')] : h('span', null, 'Ogni volta che premi, conta a tuo nome.')); };
const InPausa = (s) => s.stato === 'pausa' && h('div', { chiave: 'in-pausa', class: 'in-pausa' }, h('strong', null, 'In pausa'), Rete.sonoHost() ? h('button', { class: 'tasto pieno', type: 'button', onclick: () => void comanda(S.inizia(true)) }, icona('play'), 'Riprendi') : h('p', null, 'L’host riprende tra poco'));
function Smash(s) { const i = imp(), fermi = s.stato !== 'attiva'; return h('div', { class: `arena ${fermi ? 'bloccata' : ''}` }, tasti.disegna({ mega: i.mega, fermi }), i.mega && i.tastiMega && h('div', { chiave: 'mega', class: 'tasti-mega' }, ['megaSmash', 'megaPass'].map((t) => h('button', { chiave: t, class: `tasto-mega ${t === 'megaSmash' ? 'smash' : 'pass'}`, type: 'button', disabled: fermi, onclick: (e) => tasti.mega(t, e.timeStamp) }, NOMI[t]))), InPausa(s)); }

// La Soundboard della serata: quella scelta dall'host, uguale per tutti. Il suono parte sul telefono di chi preme
const dita = new Map(); let toccato = { id: null, ora: 0 };
function suonaTasto(t, gesto) {
  const s = rete.stanza, m = app.motore, chiave = `lobby-${t.id}`; if (t.ripeti && m.inCorso('board', chiave).length) { m.fermaChiave('board', chiave); return; } // fermare una base non è un'altra pressione
  if (s.stato !== 'attiva' || !Rete.premi(t.id)) return; if (m.acceso) m.suona({ suono: t.suono, sezione: 'board', insieme: s.tavola.insieme, ripeti: t.ripeti, chiave, gesto });
}
const Pad = (t, i, fermi) => { const una = app.motore.inCorso('board', `lobby-${t.id}`).at(-1); return h('div', { chiave: t.id, class: 'cella' }, h('button', { type: 'button', class: `pad ${una ? 'suona' : ''}`, style: { '--tinta': `var(--tinta-${t.colore})` }, 'data-suono': t.id, disabled: fermi, 'aria-label': `${t.nome}${t.ripeti ? ', si ripete' : ''}`, 'aria-pressed': t.ripeti ? String(!!una) : null,
  onpointerdown: (e) => { if (e.button !== 0) return; if (e.pointerType === 'mouse') { toccato = { id: t.id, ora: performance.now() }; suonaTasto(t, e.timeStamp); } else dita.set(e.pointerId, { id: t.id, x: e.clientX, y: e.clientY }); }, onpointerup: (e) => { const d = dita.get(e.pointerId); dita.delete(e.pointerId); if (!d || d.id !== t.id || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 14) return; toccato = { id: t.id, ora: performance.now() }; suonaTasto(t, e.timeStamp); }, onpointercancel: (e) => dita.delete(e.pointerId), onclick: (e) => { if (toccato.id === t.id && performance.now() - toccato.ora < 700) return; suonaTasto(t, e.timeStamp); }, oncontextmenu: (e) => e.preventDefault(),
}, una && h('span', { chiave: `avanza-${una.n}`, class: `avanza ${t.ripeti ? 'gira' : ''}`, 'aria-hidden': 'true', style: { '--durata': `${(una.durata ?? 1).toFixed(2)}s` } }), h('span', { class: 'pad-icona' }, iconaSuono(t.icona)), h('span', { class: 'pad-nome' }, t.nome), t.ripeti && icona('ripeti', 'pad-segno'), i < 9 && h('kbd', { 'aria-hidden': 'true' }, i + 1))); };
function Suoni(s) {
  const p = pagina(s), fermi = s.stato !== 'attiva', suonano = app.motore.inCorso('board').length; if (!p) return vuoto({ icona: 'griglia', titolo: 'Nessun pulsante', testo: Rete.sonoHost() ? 'In questa Soundboard ci sono solo suoni importati, che restano sul tuo telefono. Scegline un’altra dal menu.' : 'L’host non ha ancora scelto una Soundboard.' });
  return h('div', { class: 'board-lobby misura-normale' }, h('div', { class: 'fila-pagine' }, h('div', { class: 'linguette', role: 'group', 'aria-label': 'Pagine' }, s.tavola.pagine.length > 1 && s.tavola.pagine.map((x) => h('button', { chiave: x.id, class: 'linguetta', type: 'button', 'aria-pressed': String(x === p), onclick: () => { vista.pagina = x.id; preparaTavola(); ridisegna(); } }, x.nome))), h('button', { class: `ferma-tutto ${suonano ? 'attivo' : ''}`, type: 'button', 'aria-label': 'Ferma i suoni', onclick: () => app.motore.ferma('board') }, icona('stop'), h('span', null, 'Stop'))), h('div', { class: 'griglia' }, p.tasti.map((t, i) => Pad(t, i, fermi))), InPausa(s));
}
function Classifica(s) {
  if (s.visibile === 'tutti' || (s.visibile === 'host' && Rete.sonoHost())) return Classifiche({ persone: s.persone, tutti: rete.conti, tasti: s.tavola.tasti, io: rete.uid, titolo: s.visibile === 'host' ? 'Classifica (la vedi solo tu)' : 'Classifica' });
  return h('section', { class: 'classifica' }, h('div', { class: 'velata' }, icona('nascosto'), h('h2', null, s.visibile === 'host' ? 'La vede solo l’host' : 'Classifiche nascoste'), h('p', null, 'Le posizioni si scoprono alla fine. Intanto ogni pressione conta.')), h('h3', { class: 'titoletto' }, 'I tuoi numeri'), Miei(rete.conti.get(rete.uid)));
}

/** Ciò che non va, detto subito: senza rete, host sparito. */
const Avvertenze = (s) => [
  !rete.collegato && h('p', { chiave: 'filo', class: 'striscia-guaio', role: 'status' }, icona('attenzione'), h('span', null, rete.attesa ? `Senza rete. Continua pure: ${quanti(rete.attesa, 'azione parte', 'azioni partono')} appena torna.` : 'Senza rete. Mi ricollego da solo.')),
  s.host !== rete.uid && S.hostSparito(s, Rete.ora()) && h('p', { chiave: 'host', class: 'striscia-guaio' }, icona('corona'), h('span', null, 'L’host non c’è più. Qualcuno può prendere il suo posto.'), h('button', { class: 'tasto piccolo', type: 'button', onclick: () => void comanda(S.imposta('host', rete.uid), 'Adesso l’host sei tu.') }, 'Lo faccio io')),
];

// ── Persone, invito, comandi ──
function apriPersone() {
  void apri({ titolo: 'Chi c’è', classe: 'media', corpo: () => { const s = rete.stanza; if (!s) return null; const host = Rete.sonoHost(), tolte = s.tutte.filter((p) => p.cacciata);
    return [h('ul', { class: 'elenco-presenti' }, s.persone.map((p) => h('li', { chiave: p.id, class: p.uscita ? 'uscito' : '' }, faccia(p), h('span', { class: 'riga-testo' }, h('span', { class: 'riga-nome' }, p.nome), h('span', { class: 'riga-nota' }, Etichette(p, s).join(', '))), p.id === rete.uid ? h('button', { class: 'tondo piano', type: 'button', 'aria-label': 'Cambia il tuo nome', onclick: () => void cambiaNome(p, s) }, icona('matita')) : host && h('button', { class: 'tondo piano', type: 'button', 'aria-label': `Altro su ${p.nome}`, 'aria-haspopup': 'dialog', onclick: () => modera(p) }, icona('altro'))))),
      host && tolte.length > 0 && h('section', { chiave: 'tolte', class: 'sezione' }, h('h3', { class: 'titoletto' }, 'Tolti dalla lobby'), tolte.map((p) => h('div', { chiave: p.id, class: 'voce' }, faccia(p), h('span', { class: 'riga-testo riga-nome' }, p.nome), h('button', { class: 'tasto piccolo', type: 'button', onclick: () => void comanda(S.caccia(p.id, false), `${p.nome} può rientrare.`) }, 'Riammetti')))),
      s.stato !== 'attesa' && !larga.matches && h('section', { chiave: 'reazioni', class: 'sezione' }, h('h3', { class: 'titoletto' }, 'Ultime reazioni'), Feed())]; },
  });
}
async function cambiaNome(p, s) { const n = await chiediNome({ titolo: 'Come ti chiami?', valore: p.nome, max: S.LIMITI.nome }); if (!n || n === p.nome) return; if (s.persone.some((x) => x.id !== p.id && x.nome.toLocaleLowerCase('it') === n.toLocaleLowerCase('it'))) { avviso(`C’è già «${n}».`, { tipo: 'guaio' }); return; } if (!(await Rete.cambiaNome(testoPulito(n, S.LIMITI.nome)))) avviso('Il nome non è cambiato. Riprova.', { tipo: 'guaio' }); }
const modera = (p) => void menu({ titolo: p.nome, voci: [!p.uscita && { icona: 'corona', nome: 'Passagli il ruolo di host', fai: async () => { if (await conferma({ titolo: `${p.nome} diventa host?`, testo: 'Potrà cambiare le impostazioni, lanciare votazioni e chiudere la serata. Tu resti nella lobby.', cosa: 'Passa il ruolo', pericolo: false })) void comanda(S.imposta('host', p.id), `Adesso l’host è ${p.nome}.`); } }, { icona: 'cestino', nome: 'Togli dalla lobby', pericolo: true, fai: async () => { if (await conferma({ titolo: `Togliere ${p.nome}?`, testo: 'Esce subito e sparisce dalle classifiche con le sue azioni. Puoi riammetterlo da «Chi c’è».', cosa: 'Togli' })) void comanda(S.caccia(p.id)); } }] });

const NOTE_VISTA = { tutti: 'Le vedono tutti, in tempo reale', host: 'Tu le segui, gli altri le scoprono alla fine', nessuno: 'Non le vede nessuno, nemmeno tu, fino alla fine' };
/** Le scelte dell'host: le stesse nella sala d'attesa e nel menu. */
const Impostazioni = (s) => [
  h('div', { chiave: 'classifiche', class: 'riga colonna' }, h('span', { class: 'riga-testo' }, h('span', { class: 'riga-nome' }, 'Classifiche'), h('span', { class: 'riga-nota' }, NOTE_VISTA[s.visibile])), scelta({ nome: 'visibile', etichetta: 'Chi vede le classifiche', valore: s.visibile, classe: 'larga', opzioni: [['tutti', 'Tutti'], ['host', 'Solo io'], ['nessuno', 'Nascoste']], cambia: (x) => void comanda(S.imposta('visibile', x)) })),
  rigaTasto({ icona: 'griglia', nome: 'Soundboard', nota: `${s.tavola.nome}, ${quanti(s.tavola.tasti.filter((t) => !t.tolto).length, 'pulsante', 'pulsanti')}`, fai: () => void cambiaTavola() }),
  interruttore({ nome: 'Reazioni con le emoji', acceso: s.reazioni, cambia: (x) => void comanda(S.imposta('reazioni', x)) }), interruttore({ nome: 'Si può ancora entrare', acceso: s.porte, cambia: (x) => void comanda(S.imposta('porte', x)) }),
];
async function cambiaTavola() {
  const id = await apri({ titolo: 'La Soundboard della serata', classe: 'media', corpo: (chiudi) => [h('p', { class: 'testo' }, 'È uguale per tutti. Quella di ognuno, sul suo telefono, non cambia.'), h('div', { class: 'elenco-conf' }, app.stato.leggi('soundboard').configurazioni.map((c) => { const t = S.leggiTavola(S.tavolaDa(c)), e = S.esclusi(c), n = t.tasti.length; return h('div', { chiave: c.id, class: 'voce' }, h('button', { class: 'voce-tasto', type: 'button', disabled: !n, onclick: () => chiudi(c.id) }, icona('griglia'), h('span', { class: 'riga-testo' }, h('span', { class: 'riga-nome' }, c.nome), h('span', { class: 'riga-nota' }, `${quanti(n, 'pulsante', 'pulsanti')}${e.importati ? `. ${quanti(e.importati, 'suono importato resta', 'suoni importati restano')} sul tuo telefono` : ''}${e.troppi ? `. ${e.troppi} non ci stanno` : ''}`)))); }))] });
  const c = id && app.stato.leggi('soundboard').configurazioni.find((x) => x.id === id); if (c && rete.stanza && (await comanda({ 'pubblico/tavola': S.tavolaDa(c, rete.stanza.grezza) }, `Soundboard: ${c.nome}.`))) diciEsclusi(c);
}
const Menu = (s) => h('button', { chiave: 'menu', class: 'tondo piano', type: 'button', 'aria-label': Rete.sonoHost() ? 'Gestisci la lobby' : 'Altro', 'aria-haspopup': 'dialog', onclick: () => (Rete.sonoHost() ? gestisci() : void menu({ titolo: `Lobby di ${s.nome}`, voci: [{ icona: 'aggiungi-persona', nome: 'Fai entrare qualcuno', fai: apriInvito }, { icona: 'persone', nome: 'Chi c’è', fai: apriPersone }, { icona: 'cuore', nome: 'Emoji rapide', fai: apriBarra }, { icona: 'fuori', nome: 'Esci dalla lobby', pericolo: true, fai: () => void esci() }] })) }, icona(Rete.sonoHost() ? 'ingranaggio' : 'altro'));
function gestisci() {
  tasti.annulla(); void apri({
    titolo: 'Gestisci la lobby', classe: 'media', corpo: (chiudi) => { const s = rete.stanza; if (!s || !Rete.sonoHost()) return h('p', { class: 'testo' }, 'Non sei più l’host di questa lobby.'); const dopo = (f) => () => { chiudi(); f(); };
      return [h('div', { class: 'scheda' }, s.stato !== 'attesa' && rigaTasto({ icona: 'nascosto', nome: 'Nuova votazione', nota: 'Anonima, dal telefono di ognuno', fai: dopo(() => nuovaVotazione()) }), rigaTasto({ icona: 'persone', nome: 'Chi c’è', nota: 'Togliere qualcuno, passare il ruolo di host', fai: dopo(apriPersone) }), rigaTasto({ icona: 'aggiungi-persona', nome: 'Fai entrare qualcuno', fai: dopo(apriInvito) })), h('div', { class: 'scheda' }, Impostazioni(s), rigaTasto({ icona: 'cuore', nome: 'Le tue emoji rapide', nota: 'Qualsiasi emoji, solo su questo telefono', fai: dopo(apriBarra) })),
        h('div', { class: 'azioni-basse' }, h('button', { class: 'tasto', type: 'button', onclick: dopo(() => void esci()) }, 'Esci'), s.stato !== 'attesa' ? h('button', { chiave: 'fine', class: 'tasto pieno', type: 'button', onclick: dopo(() => void termina()) }, icona('traguardo'), 'Chiudi la serata') : h('button', { chiave: 'via', class: 'tasto pericolo', type: 'button', onclick: dopo(() => void sciogli()) }, icona('cestino'), 'Elimina la lobby'))]; },
  });
}
export async function termina() { const p = V.inCorso(rete.stanza.votazioni, Rete.ora()); if (!(await conferma({ titolo: 'Chiudere la serata?', testo: `Si passa a classifiche finali, premi e riepilogo, su tutti i telefoni.${p ? ' La votazione in corso si chiude e se ne vedono i risultati.' : ''} Se cambi idea puoi riaprirla.`, cosa: 'Chiudi la serata', pericolo: false }))) return; const aperta = p && p.stato !== 'chiusa' ? p.id : null, x = S.termina(aperta); if (p?.stato === 'chiusa' && !p.mostrata) Object.assign(x, S.mostraVoto(p.id, true)); if ((await comanda(x)) && imp().effetti) app.motore.suona({ suono: 'vittoria', sezione: 'home', insieme: 'una' }); }
async function sciogli() { if (!(await conferma({ titolo: 'Eliminare la lobby?', testo: 'Chi è già entrato viene mandato fuori, e il codice non vale più.', cosa: 'Elimina' }))) return; const c = rete.codice; if (await Rete.cancella()) { Rete.chiudi(); app.stato.cambia({ online: (o) => ({ ...o, stanze: o.stanze.filter((x) => x.codice !== c) }) }); vai('gruppo', { sostituisci: true }); } else avviso('Non riesco a eliminarla. Riprova.', { tipo: 'guaio' }); }
async function esci() {
  const s = rete.stanza; if (!s) return; const altri = s.persone.filter((p) => p.id !== rete.uid && p.collegata), erede = S.erede(s);
  if (Rete.sonoHost() && altri.length) { if (!(await conferma({ titolo: 'Uscire dalla lobby?', testo: `Sei l’host: il ruolo passa a ${erede.nome}. La serata continua, e le tue azioni restano in classifica.`, cosa: 'Esci' }))) return; if (!(await comanda(S.imposta('host', erede.id)))) return; } else if (!(await conferma({ titolo: 'Uscire dalla lobby?', testo: 'Le tue azioni restano in classifica. Con lo stesso codice puoi rientrare.', cosa: 'Esci' }))) return;
  await Rete.esci(); pulisci(); vai('gruppo', { sostituisci: true });
}
function pulisci() { pulisciIngresso(); pulisciReazioni(); pulisciVoti(); pulisciFinale(); Object.assign(vista, { scheda: 'smash', destra: 'classifica', pagina: null }); visti.clear(); }

// ── Ciò che succede da solo ──
const visti = new Set(); const una = (k) => !visti.has(k) && !!visti.add(k);
/** A ogni notizia dal server, e quando si torna qui da un'altra pagina: una votazione nuova si apre davanti a tutti, e i risultati anche, nello stesso istante. Chi è altrove nell'app riceve un avviso; la votazione la trova aperta quando arriva. */
function guarda() {
  const s = rete.stanza; if (rete.fase !== 'dentro') return; const persi = Rete.perseAdesso(), t = Rete.ora(), davanti = sonoQui(), host = Rete.sonoHost(), casa = `gruppo/online/${rete.codice}`;
  if (persi) avviso(`${quanti(persi, 'azione non è stata contata', 'azioni non sono state contate')}: la lobby era ferma quando ${persi === 1 ? 'è arrivata' : 'sono arrivate'}.`, { tipo: 'guaio', chiave: 'perse' });
  for (const p of s.votazioni) {
    const f = V.fase(p, t), vede = V.siVedeDa(p), appenaChiusa = vede !== null && t >= vede && t - vede < 12e3 && s.stato !== 'finita';
    if (f === 'aperta' && rete.votate[p.id] === 'aperto' && V.puoVotare(p, rete.uid, s.host)) {
      if (davanti && una(`voto-${p.id}`)) { tasti.annulla(); if (!(host && qualcunaAperta())) apriVotazione(p.id); } else if (!davanti && una(`avviso-${p.id}`)) avviso(`Votazione: ${p.domanda}`, { chiave: 'votazione', azione: { nome: 'Vota', fai: () => vai(casa) } });
    }
    if (!appenaChiusa) continue; if (host && una(`rullo-${p.id}`)) suona('rullo'); if (davanti && una(`fine-${p.id}`)) { tasti.annulla(); apriVotazione(p.id); }
    if (f === 'mostrata' && rete.esiti[p.id] && una(`esito-${p.id}`)) { if (host) suona('tada'); if (!davanti) avviso('Ci sono i risultati della votazione.', { chiave: 'votazione', azione: { nome: 'Guarda', fai: () => { vista.scheda = vista.destra = 'voti'; vai(casa); } } }); }
  }
  if (s.stato !== 'attiva') annullaPressioni(); if (s.stato !== 'attesa' && una('tavola')) preparaTavola();
  // Finita la serata si lascia lo schermo ai premi: resta aperta solo la votazione che si stava guardando
  if (s.stato !== 'finita') visti.delete('finita'); else if (una('finita')) { if (!davanti) avviso('La serata è finita: ci sono i premi.', { azione: { nome: 'Guarda', fai: () => vai(casa) } }); else if (!foglioAperto()) chiudiTutte(); }
}
Rete.ascolta(() => { guarda(); ridisegna(); });
/** Si è appena arrivati qui da un'altra pagina. */
export const arrivo = () => { if (sonoQui()) guarda(); };
/** C'è una lobby aperta su questo telefono? */
export const inCorso = () => rete.fase === 'dentro' && rete.stanza.stato !== 'finita';
/** Cambiando pagina la lobby resta collegata solo se la serata è in corso: chi non è entrato, o guarda un riepilogo, non tiene occupato un posto sul server. */
export const lascia = () => { if (rete.codice && (rete.fase !== 'dentro' || rete.stanza.stato === 'finita')) { Rete.chiudi(); pulisci(); } };
