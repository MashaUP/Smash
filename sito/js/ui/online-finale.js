// La fine della serata: i premi uno alla volta, poi tutto il resto con calma. Le classifiche sono le stesse di prima, solo che adesso non si muovono più.
import { numero, quanti } from '../nucleo/base.js';
import { assegna, inScena } from '../nucleo/premi.js';
import { numeriDi, piuReattivi, totaliDi } from '../nucleo/riepilogo.js';
import * as S from '../nucleo/stanza.js';
import { esito } from '../nucleo/votazioni.js';
import * as Rete from '../rete/collegamento.js';
import { avviso } from './avvisi.js';
import { Classifiche, daCapo } from './classifiche.js';
import { h, ridisegna } from './disegna.js';
import { conferma, qualcunaAperta } from './finestre.js';
import { mostraImmagine } from './immagine.js';
import { condividi, crea, testa } from './online-ingresso.js';
import { Storico } from './online-voti.js';
import { faccia, icona, iconaSuono, interruttore, rigaTasto, vuoto } from './pezzi.js';
import { vai } from './rotte.js';
import { scoppio } from './tastone.js';

const PASSO = 1700, RITARDO = 900; let scena = { codice: null, passo: 0 }, pronti = { r: null };
/** I conti si fanno una volta sola: il riepilogo non cambia più. */
const calcola = (r) => (pronti.r === r ? pronti : (pronti = { r, premi: assegna(r), numeri: numeriDi(r), totali: totaliDi(r) }));
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const Vincitori = (p) => h('span', { class: 'vincitori' }, p.vincitori.map((v) => h('span', { chiave: v.id }, faccia(v), h('strong', null, v.nome))), p.vincitori.length > 1 && h('small', { chiave: 'pari' }, 'a pari merito'));
/** Un premio per volta, pochi e svelti. Si può saltare. */
function Palco(premi) {
  const elenco = inScena(premi); if (scena.passo >= elenco.length) return null; const p = elenco[scena.passo], passo = scena.passo;
  if (qualcunaAperta()) return h('section', { chiave: 'sipario', class: 'palcoscenico' }); // sta ancora guardando i risultati di una votazione: lo spettacolo comincia quando ha finito
  return h('section', { chiave: 'palco-premi', class: 'palcoscenico', style: { '--tinta': `var(--tinta-${p.colore})`, '--luce': `var(--tinta-${p.colore})` }, 'aria-live': 'polite' },
    h('div', { chiave: p.id, class: 'premio-scena', rif: (el) => { const b = setTimeout(() => scoppio(el, true), RITARDO), t = setTimeout(() => { if (scena.passo === passo) { scena.passo++; ridisegna(); } }, PASSO + RITARDO); return () => { clearTimeout(b); clearTimeout(t); }; } }, h('span', { class: 'scoppi', opaco: true, 'aria-hidden': 'true' }), h('span', { class: 'gemma grande' }, iconaSuono(p.icona)), h('h2', null, p.nome), h('div', { class: 'svela' }, Vincitori(p), h('p', null, p.dato))),
    h('footer', null, h('span', { class: 'pallini', 'aria-hidden': 'true' }, elenco.map((x, i) => h('i', { chiave: x.id, class: i === passo ? 'qui' : '' }))), h('button', { class: 'tasto piccolo', type: 'button', onclick: () => { scena.passo = Infinity; ridisegna(); } }, 'Salta')));
}
const Premio = (p) => h('li', { chiave: p.id, class: 'premio', style: { '--tinta': `var(--tinta-${p.colore})` } }, h('span', { class: 'gemma' }, iconaSuono(p.icona)), h('h3', null, p.nome), h('p', { class: 'riga-nota' }, p.testo), Vincitori(p), h('p', { class: 'dato' }, p.dato));

const Numeri = (t) => h('dl', { class: 'numeri' }, [['persone', 'Persone', t.persone], ['smash', 'Smash', t.smash], ['pass', 'Pass', t.pass], ['smash', 'Mega Smash', t.megaSmash], ['pass', 'Mega Pass', t.megaPass], ['suoni', 'Soundboard', t.suoni], ['emoji', 'Reazioni', t.reazioni], ['voti', 'Votazioni', t.votazioni]].map(([c, n, x]) => h('div', { chiave: n, class: c }, h('dd', null, numero(x)), h('dt', null, n))));
function Emoji(r) {
  if (!r.reazioni) return null; const primi = piuReattivi(r), massimo = r.emoji[0]?.n ?? 1;
  return h('section', { chiave: 'emoji', class: 'sezione' }, h('h2', { class: 'sezione-titolo' }, 'Emoji'), h('div', { class: 'scheda emoji-finali' }, h('p', { class: 'emoji-regina' }, h('span', { class: 'emoji-riga', 'aria-hidden': 'true' }, r.emoji[0]?.emoji), h('span', null, h('strong', null, 'La più usata'), h('span', { class: 'riga-nota' }, `${r.emoji[0]?.emoji ?? ''} ${quanti(massimo, 'volta', 'volte')}, su ${quanti(r.reazioni, 'reazione', 'reazioni')}`))),
    r.emoji.length > 1 && h('ol', { chiave: 'altre', class: 'emoji-altre' }, r.emoji.slice(1).map((e) => h('li', { chiave: e.emoji }, h('span', { class: 'emoji-riga' }, e.emoji), numero(e.n)))),
    h('p', { class: 'riga' }, icona('cuore'), h('span', { class: 'riga-testo' }, h('span', { class: 'riga-nome' }, primi.map((p) => p.nome).join(', ')), h('span', { class: 'riga-nota' }, `Più reazioni di tutti: ${primi[0].reazioni}${primi.length > 1 ? ', a pari merito' : ''}`))),
    r.persone.filter((p) => p.emoji.length).sort((a, b) => b.reazioni - a.reazioni).map((p) => h('p', { chiave: p.id, class: 'riga' }, faccia(p), h('span', { class: 'riga-testo riga-nome' }, p.nome), h('span', { class: 'emoji-riga' }, p.emoji.map((e) => e.emoji).join(' ')), h('span', { class: 'riga-valore' }, numero(p.reazioni))))));
}

/** Ciò che si può fare dopo. Il link lo accende l'host, e solo se vuole. */
function Dopo(r, vivo) {
  const s = Rete.rete.stanza, dentro = vivo && Rete.rete.fase === 'dentro', host = dentro && Rete.sonoHost(), tenuto = Date.now() < S.scadenza(r.codice, r.creata), comanda = async (x) => { if (!(await Rete.manda(x))) avviso('Non ci riesco: serve la rete. Riprova.', { tipo: 'guaio', chiave: 'comando' }); };
  return h('section', { chiave: 'dopo', class: 'sezione' }, h('h2', { class: 'sezione-titolo' }, 'Da portare via'), h('div', { class: 'scheda' },
    rigaTasto({ icona: 'scarica', nome: 'Un’immagine con premi e numeri', nota: 'Da mandare al gruppo o tenere', fai: () => void mostraImmagine(r, calcola(r)) }),
    host && interruttore({ nome: 'Chi ha il link vede il riepilogo', nota: `Spento, lo apre solo chi c’era. In ogni caso dopo una settimana il link smette di funzionare`, acceso: s.link, cambia: (x) => void comanda(S.imposta('link', x)) }), dentro && s.link && rigaTasto({ icona: 'fuori', nome: 'Manda il link del riepilogo', fai: () => void condividi(r.codice, `Com’è andata la serata di ${r.nome}`) }),
    !vivo && tenuto && rigaTasto({ icona: 'aggiorna', nome: 'Ricollegati alla lobby', nota: 'Per condividere il link, riaprirla o cancellarla dal server', fai: () => void Rete.apri(r.codice) }),
    host && rigaTasto({ icona: 'play', nome: 'Riapri la serata', nota: 'I conti ripartono da dove erano', fai: async () => { if (await conferma({ titolo: 'Riaprire la serata?', testo: 'Tutti tornano ai pulsanti. Classifiche e premi si rifaranno alla prossima chiusura.', cosa: 'Riapri', pericolo: false })) await comanda(S.riapri()); } }),
    host && rigaTasto({ icona: 'cestino', nome: 'Cancella la serata dal server', nota: 'Il riepilogo resta sui telefoni di chi c’era', fai: async () => { if (!(await conferma({ titolo: 'Cancellare dal server?', testo: 'Nomi, conti e votazioni spariscono dal server adesso, senza aspettare una settimana. Il link non funziona più.', cosa: 'Cancella' }))) return; if (await Rete.cancella()) { Rete.chiudi(); avviso('Cancellata. Il riepilogo resta qui.', { tipo: 'bene' }); ridisegna(); } else avviso('Non ci riesco: serve la rete. Riprova.', { tipo: 'guaio' }); } }),
    dentro || !vivo ? h('p', { chiave: 'dove', class: 'nota' }, 'Questo riepilogo è salvato su questo dispositivo: lo ritrovi in «Gruppo», anche senza rete.') : null),
  h('div', { class: 'azioni-basse' }, h('button', { class: 'tasto', type: 'button', onclick: () => vai('gruppo') }, 'Torna ai giochi'), h('button', { class: 'tasto pieno', type: 'button', onclick: crea }, icona('ripeti'), 'Nuova lobby')));
}

/** @param {any} r il riepilogo @param {{ vivo: boolean }} o vivo: la lobby è ancora collegata */
export function Finale(r, { vivo }) {
  const { premi, numeri, totali } = calcola(r), quando = new Date(r.finita).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  // Lo spettacolo si vede una volta sola, da chi c'era, appena finita la serata
  if (scena.codice !== r.codice) { daCapo(); scena = { codice: r.codice, passo: vivo && !calmo() && Rete.ora() - r.finita < 60e3 ? 0 : Infinity }; }
  const cima = testa(`La serata di ${r.nome}`, h('button', { class: 'tondo piano', type: 'button', 'aria-label': 'Condividi un’immagine', onclick: () => void mostraImmagine(r, calcola(r)) }, icona('fuori')));
  const palco = Palco(premi); if (palco) return h('div', { class: 'schermata gruppo stretta finale' }, cima, palco);
  return h('div', { class: 'schermata gruppo finale' }, cima, h('p', { class: 'nota' }, quando), Numeri(totali),
    totali.tutto || r.reazioni || r.votazioni.length ? [
      premi.length > 0 && h('section', { chiave: 'premi', class: 'sezione' }, h('h2', { class: 'sezione-titolo' }, 'Premi'), h('ul', { class: 'premi' }, premi.map(Premio))),
      totali.tutto > 0 && h('div', { chiave: 'classifiche' }, Classifiche({ persone: r.persone, tutti: numeri, tasti: r.tasti, io: Rete.rete.uid ?? undefined, titolo: 'Classifiche' })),
      r.votazioni.length > 0 && Storico(r.votazioni.map((p) => [p, esito(p, p.conti, p.votanti)])), Emoji(r),
    ] : vuoto({ icona: 'coppa', titolo: 'Nessuna azione', testo: 'La serata è finita prima di cominciare.' }), Dopo(r, vivo));
}
export const pulisciFinale = () => { scena = { codice: null, passo: 0 }; };
