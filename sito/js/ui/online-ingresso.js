// La porta della lobby su più telefoni: crearla, entrarci con un codice, un link o un QR, dire chi si è. Il gioco vero è in online.js.
import { app } from '../contesto.js';
import { quanti, testoPulito } from '../nucleo/base.js';
import { qr, tracciato } from '../nucleo/qr.js';
import * as Board from '../nucleo/soundboard.js';
import * as S from '../nucleo/stanza.js';
import { link } from '../piattaforma/collegamenti.js';
import { annota } from '../piattaforma/diagnosi.js';
import { android } from '../piattaforma/piattaforma.js';
import * as Rete from '../rete/collegamento.js';
import { avviso } from './avvisi.js';
import { h, ridisegna, ridisegnaSubito } from './disegna.js';
import { apri } from './finestre.js';
import { coloreLibero } from './persone.js';
import { faccia, icona, vuoto } from './pezzi.js';
import { su, vai } from './rotte.js';

const { rete } = Rete; export const memoria = () => app.stato.leggi('online');
export const PERCHE = {
  spento: 'La lobby su più telefoni non è ancora accesa: chi pubblica Smash! deve collegare il server. Quella su un telefono solo funziona lo stesso.', libreria: 'Non riesco a caricare una parte dell’app. Controlla la rete e riprova.', forma: 'Questa lobby usa una versione più nuova di Smash!: aggiorna l’app, poi rientra con lo stesso codice.',
  anonimi: 'Il server non accetta ingressi anonimi: chi pubblica Smash! deve accenderli su Firebase.', regole: 'Il server rifiuta le lobby: chi pubblica Smash! deve pubblicare le regole su Firebase.', chiave: 'Il server non riconosce Smash!: chi lo pubblica deve controllare la chiave di Firebase.', troppi: 'Troppi ingressi da questa rete in poco tempo. Riprova tra qualche minuto.', server: 'Il server ha risposto con un errore. Riprova tra poco.',
  get rete() { return navigator.onLine === false ? 'Sei senza rete. Questa lobby ne ha bisogno; quella su un telefono solo no.' : 'Il server non risponde. Controlla la rete e riprova.'; },
};

// ── Creare ed entrare ──
/** Il nome con cui ci si presenta, e che cosa succede dopo. fai restituisce un messaggio se qualcosa non va. */
function chiediChi({ titolo, testo, cosa, corso, fai }) {
  let nome = memoria().nome, occupato = false, guaio = '';
  void apri({
    titolo, classe: 'piccola', corpo: (chiudi) => h('form', { id: 'chi-sei', class: 'ingresso', onsubmit: async (e) => { e.preventDefault(); const n = testoPulito(nome, S.LIMITI.nome); if (!n || occupato) return; occupato = true; guaio = ''; ridisegna(); guaio = (await fai(n)) ?? ''; occupato = false; if (guaio) ridisegna(); else chiudi(); } },
      h('p', { class: 'testo' }, testo), h('label', { class: 'campo' }, h('span', null, 'Il tuo nome'), h('input', { type: 'text', value: nome, maxlength: S.LIMITI.nome, autofocus: true, autocomplete: 'nickname', enterkeyhint: 'go', placeholder: 'Come ti chiamano?', oninput: (e) => { nome = e.target.value; ridisegnaSubito(); } })), guaio && h('p', { chiave: 'guaio', class: 'guaio', role: 'alert' }, icona('attenzione'), guaio)),
    piede: (chiudi) => [h('button', { class: 'tasto', type: 'button', onclick: () => chiudi() }, 'Annulla'), h('button', { class: 'tasto pieno', type: 'submit', form: 'chi-sei', disabled: !nome.trim() || occupato }, occupato ? corso : cosa)],
  });
}
/** Ciò che della Soundboard dell'host non può arrivare agli altri: si dice subito, non a serata iniziata. */
export function diciEsclusi(conf) { const e = S.esclusi(conf), n = e.importati; if (n || e.troppi) avviso(`${n ? `${quanti(n, 'suono importato resta', 'suoni importati restano')} solo su questo telefono` : ''}${n && e.troppi ? ', e ' : ''}${e.troppi ? `${quanti(e.troppi, 'pulsante non ci sta', 'pulsanti non ci stanno')}: la lobby ne tiene ${S.LIMITI.tasti}` : ''}.`, { chiave: 'esclusi' }); }
export const crea = () => chiediChi({
  titolo: 'Nuova lobby', testo: 'Ognuno gioca dal suo telefono: tu crei la lobby, gli altri entrano con un codice o un QR.', cosa: 'Crea', corso: 'La creo…', fai: async (nome) => {
    try { const o = memoria(), conf = Board.attiva(app.stato.leggi('soundboard')), codice = await Rete.crea({ nome, colore: o.colore ?? 0, conf, visibile: 'tutti' }); vai(`gruppo/online/${codice}`); diciEsclusi(conf); return null; } catch (e) { if (!e?.perche) annota('lobby', e); return PERCHE[e?.perche] ?? PERCHE.server; }
  },
});
export function entraConCodice() {
  let testo = ''; void apri({
    titolo: 'Entra in una lobby', classe: 'piccola', corpo: (chiudi) => h('form', { id: 'codice', class: 'ingresso', onsubmit: (e) => { e.preventDefault(); const c = S.codicePulito(testo); if (c) { chiudi(); vai(`gruppo/online/${c}`); } } }, h('label', { class: 'campo' }, h('span', null, 'Il codice, sei tra lettere e numeri'), h('input', { type: 'text', class: 'campo-codice', value: testo, maxlength: 9, autofocus: true, autocomplete: 'off', autocapitalize: 'characters', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go', placeholder: 'ABC 234', oninput: (e) => { testo = e.target.value; ridisegnaSubito(); } })), testo.replace(/[^0-9a-z]/gi, '').length >= 6 && !S.codicePulito(testo) && h('p', { chiave: 'no', class: 'nota' }, 'Questo codice non può esistere: ricontrollalo. Non ci sono mai zero, uno, I, L e O.'), h('p', { class: 'nota' }, 'Con il QR è più veloce: inquadralo con la fotocamera del telefono.')),
    piede: (chiudi) => [h('button', { class: 'tasto', type: 'button', onclick: () => chiudi() }, 'Annulla'), h('button', { class: 'tasto pieno', type: 'submit', form: 'codice', disabled: !S.codicePulito(testo) }, 'Avanti')],
  });
}
/** Il link porta al sito anche quando parte dall'app Android, che un indirizzo suo non ce l'ha. */
const casa = () => (android && link('site')?.url) || `${location.origin}${location.pathname}`;
export const indirizzo = (codice) => `${casa()}#gruppo/online/${codice}`;
export async function condividi(codice, testo) {
  const url = indirizzo(codice); if (navigator.share) try { await navigator.share({ title: 'Smash!', text: testo, url }); return; } catch (e) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); avviso('Link copiato: incollalo dove vuoi.', { tipo: 'bene' }); } catch { avviso(`Il link è ${url}`, { resta: true }); }
}
export const Codice = (c) => h('strong', { class: 'codice', 'aria-label': `Codice ${[...c].join(' ')}` }, h('span', { 'aria-hidden': 'true' }, c.slice(0, 3)), h('span', { 'aria-hidden': 'true' }, c.slice(3)));
const quadri = new Map(), Qr = (codice) => { const u = indirizzo(codice); if (!quadri.has(u)) { const m = qr(u); quadri.set(u, { n: m.length + 8, d: tracciato(m) }); } const { n, d } = quadri.get(u); return h('svg', { class: 'qr', viewBox: `-4 -4 ${n} ${n}`, role: 'img', 'aria-label': 'Codice QR per entrare nella lobby' }, h('rect', { x: -4, y: -4, width: n, height: n }), h('path', { d })); };
/** grande: nella sua finestra, per farlo inquadrare a chi sta un po' più in là. */
export const Invito = (codice, { grande = false } = {}) => h('section', { class: `invito ${grande ? 'grande' : ''}`, 'aria-label': 'Come entrare' }, h('p', { class: 'nota' }, 'Per entrare inquadra il QR, oppure apri Smash!, vai in Gruppo e scrivi il codice.'), grande ? Qr(codice) : h('button', { class: 'qr-tasto', type: 'button', 'aria-label': 'Ingrandisci il codice QR', 'aria-haspopup': 'dialog', onclick: apriInvito }, Qr(codice)), h('div', { class: 'invito-testo' }, Codice(codice), h('button', { class: `tasto ${grande ? '' : 'piccolo'}`, type: 'button', onclick: () => void condividi(codice, `Entra nella lobby di Smash! con il codice ${codice}`) }, icona('fuori'), 'Manda il link')));

export function apriInvito() { void apri({ titolo: 'Fai entrare qualcuno', classe: 'media', corpo: () => (rete.stanza ? [Invito(rete.codice, { grande: true }), !rete.stanza.porte && h('p', { chiave: 'porte', class: 'guaio' }, icona('lucchetto'), Rete.sonoHost() ? 'Gli ingressi sono chiusi: riaprili dal menu della lobby.' : 'L’host ha chiuso gli ingressi.')] : null) }); }

// ── Le schermate prima di entrare ──
export const testa = (titolo, ...altro) => h('header', { class: 'testata' }, h('button', { class: 'tondo piano', type: 'button', 'aria-label': 'Torna ai giochi', onclick: () => su() }, icona('sinistra')), h('h1', null, titolo), h('div', { class: 'testata-tasti' }, altro));
export const Messaggio = ({ icona: i, titolo, testo, tasto }) => h('div', { class: 'schermata gruppo stretta' }, testa('Lobby'), vuoto({ icona: i, titolo, testo, tasto: tasto ?? h('button', { class: 'tasto pieno', type: 'button', onclick: () => vai('gruppo') }, 'Torna ai giochi') }));

export const Attesa = (codice, testo = 'Un momento, cerco la lobby…') => h('div', { class: 'schermata gruppo stretta' }, testa('Lobby'), h('div', { class: 'cerco', role: 'status' }, Codice(codice), h('span', { class: 'girella', 'aria-hidden': 'true' }), h('p', null, testo)));

let presentazione = { codice: null, nome: '', occupato: false, guaio: '' };
export function Ingresso(s) {
  const p = presentazione.codice === rete.codice ? presentazione : (presentazione = { codice: rete.codice, nome: memoria().nome, occupato: false, guaio: '' }), n = testoPulito(p.nome, S.LIMITI.nome), gia = s.persone.some((x) => x.nome.toLocaleLowerCase('it') === n.toLocaleLowerCase('it')), piena = s.tutte.length >= S.LIMITI.persone;
  const no = !s.porte ? 'L’host ha chiuso gli ingressi.' : piena ? `La lobby è al completo: ${S.LIMITI.persone} persone.` : '';
  const va = async (e) => { e.preventDefault(); if (!n || gia || no || p.occupato) return; p.occupato = true; p.guaio = ''; ridisegna(); const presi = s.persone.map((x) => ({ colore: x.colore })), mio = memoria().colore, r = await Rete.entra({ nome: n, colore: mio !== null && !presi.some((x) => x.colore === mio) ? mio : coloreLibero(presi) }); p.occupato = false; p.guaio = r === 'fatto' ? '' : r === 'rete' ? PERCHE.rete : r === 'porte' ? 'L’host ha chiuso gli ingressi.' : r === 'piena' ? 'La lobby è al completo.' : 'Non riesco a farti entrare. Riprova.'; ridisegna(); };
  return h('div', { class: 'schermata gruppo stretta' }, testa(`Lobby di ${s.nome}`), h('div', { class: 'dentro-chi' }, h('div', { class: 'facce', 'aria-hidden': 'true' }, s.persone.slice(0, 7).map((x) => h('span', { chiave: x.id }, faccia(x)))), h('p', null, `${s.stato === 'attesa' ? 'Sta per cominciare' : 'È già cominciata'}. ${quanti(s.persone.length, 'persona', 'persone')}: ${s.persone.slice(0, 3).map((x) => x.nome).join(', ')}${s.persone.length > 3 ? '…' : ''}`)),
    no ? h('p', { chiave: 'no', class: 'guaio' }, icona('lucchetto'), no) : h('form', { chiave: 'chi', class: 'ingresso', onsubmit: (e) => void va(e) }, h('label', { class: 'campo' }, h('span', null, 'Il tuo nome'), h('input', { type: 'text', value: p.nome, maxlength: S.LIMITI.nome, autocomplete: 'nickname', enterkeyhint: 'go', placeholder: 'Come ti chiamano?', oninput: (e) => { p.nome = e.target.value; ridisegnaSubito(); } })), gia && h('p', { chiave: 'gia', class: 'nota' }, `C’è già «${n}»: aggiungi un’iniziale, così in classifica vi si distingue.`), p.guaio && h('p', { chiave: 'guaio', class: 'guaio', role: 'alert' }, icona('attenzione'), p.guaio), h('button', { class: 'tasto pieno grande', type: 'submit', disabled: !n || gia || p.occupato }, p.occupato ? 'Entro…' : 'Entra'), h('p', { class: 'nota' }, 'Agli altri si vedono il nome, le reazioni e, se l’host vuole, quante volte premi. I voti restano anonimi.')));
}
export const pulisciIngresso = () => { presentazione = { codice: null, nome: '', occupato: false, guaio: '' }; };
