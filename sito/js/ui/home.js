// Home: due pulsanti, e basta. Tutto il resto sta ai bordi.
import { app } from '../contesto.js';
import { numero, quandoFu, quanti } from '../nucleo/base.js';
import { conta, NOMI, riepilogo, TIPI, vuoti } from '../nucleo/conteggi.js';
import * as Scelte from '../nucleo/scelte.js';
import { ondina } from '../audio/ondina.js';
import { cambiaImp, imp, suonaAzione } from './azioni.js';
import { h } from './disegna.js';
import { apri, conferma } from './finestre.js';
import { barra, icona, marchio } from './pezzi.js';
import { coppia } from './tastone.js';
import { apriVoci } from './voci.js';

export const tasti = coppia({
  leggi: () => { const i = imp(); return { mega: i.mega, soglia: i.soglia }; },
  suAzione(tipo, { gesto }) {
    suonaAzione(tipo, { gesto }); const quando = Date.now(); app.stato.cambia({ conteggi: (c) => conta(c, tipo, quando) });
    if (tipo.startsWith('mega') && !imp().visto.mega) cambiaImp({ visto: { ...imp().visto, mega: true } });
  },
});

export function Home() {
  const i = imp(), v = app.stato.leggi('voci'), c = app.stato.leggi('conteggi'), r = riepilogo(c), suona = app.motore.inCorso('home').length > 0;
  return h('div', { class: 'schermata home' },
    h('header', { class: 'testata' }, marchio('h1'), h('div', { class: 'testata-tasti' },
      !i.effetti && h('button', { chiave: 'muto', class: 'gettone acceso', type: 'button', 'aria-label': 'I suoni sono spenti: accendili', onclick: () => { cambiaImp({ effetti: true }); } }, icona('muto'), h('span', null, 'Suoni spenti')),
      h('button', { chiave: 'voci', class: 'gettone', type: 'button', 'aria-haspopup': 'dialog', 'aria-label': `Voci e pacchetti. Adesso: ${v.caso ? 'a caso' : Scelte.pacchetto(v).nome}`, onclick: () => apriVoci() }, icona(v.caso ? 'caso' : 'note'), h('span', null, v.caso ? 'A caso' : Scelte.pacchetto(v).nome), icona('giu', 'fioca')))),
    h('div', { class: 'arena' }, tasti.disegna({ mega: i.mega }), i.mega && i.tastiMega && h('div', { chiave: 'mega', class: 'tasti-mega' }, ['megaSmash', 'megaPass'].map((t) => h('button', { chiave: t, class: `tasto-mega ${t === 'megaSmash' ? 'smash' : 'pass'}`, type: 'button', onclick: (e) => tasti.mega(t, e.timeStamp) }, NOMI[t])))),
    h('footer', { class: 'sotto' },
      h('div', { class: 'striscia' }, h('canvas', { class: 'onda', 'aria-hidden': 'true', rif: (el) => ondina(el, app.motore) }),
        suona ? h('button', { chiave: 'ferma', class: 'tondo piccolo ferma', type: 'button', 'aria-label': 'Ferma il suono', onclick: () => app.motore.ferma('home') }, icona('stop')) : h('p', { chiave: 'frase', class: 'frase' }, !r.totale ? 'Premi un pulsante e ascolta il suono!' : i.mega && !i.visto.mega ? 'Tieni premuto per il Mega.' : '')),
      h('button', { class: 'conti', type: 'button', 'aria-haspopup': 'dialog', 'aria-label': `Statistiche: ${quanti(r.totale, 'azione', 'azioni')}`, onclick: apriStatistiche }, [['smash', 'pass'], ['megaSmash', 'megaPass']].map((due) => h('span', { chiave: due[0], class: 'conti-due' }, due.filter((t) => i.mega || !t.startsWith('mega') || c[t]).map((t) => h('span', { chiave: t, class: `conto ${t.endsWith('mash') ? 'smash' : 'pass'}` }, h('b', null, numero(c[t])), h('span', null, NOMI[t]))))))));
}

function apriStatistiche() {
  apri({
    titolo: 'Statistiche', corpo: () => {
      const c = app.stato.leggi('conteggi'), r = riepilogo(c);
      if (!r.totale) return h('p', { class: 'testo' }, 'Qui si contano gli Smash e i Pass che premi nella Home. Le anteprime, la Soundboard e i giochi di gruppo hanno conti separati.');
      return [
        h('div', { class: 'totale' }, h('b', null, numero(r.totale)), h('span', null, r.totale === 1 ? 'azione in tutto' : 'azioni in tutto')),
        barra(r.siSmash, r.siPass), h('p', { class: 'legenda' }, h('span', null, `Smash ${r.siSmash}%`), h('span', null, `Pass ${r.siPass}%`)),
        h('dl', { class: 'tabella' }, TIPI.map((t) => h('div', { chiave: t, class: t.endsWith('mash') ? 'smash' : 'pass' }, h('dt', null, NOMI[t]), h('dd', null, h('b', null, numero(c[t])), h('span', null, `${r.quote[t]}%`))))),
        h('h3', { class: 'titoletto' }, 'Ultime azioni'), h('ol', { class: 'cronologia' }, c.ultime.slice(0, 12).map((u, k) => h('li', { chiave: `${u.quando}-${k}`, class: u.tipo.endsWith('mash') ? 'smash' : 'pass' }, h('span', null, NOMI[u.tipo]), h('time', null, quandoFu(u.quando))))),
        h('p', { class: 'nota' }, 'Contano solo le azioni della Home, dal ', new Date(c.dal ?? Date.now()).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }), '.'),
      ];
    },
    piede: () => riepilogo(app.stato.leggi('conteggi')).totale > 0 && h('button', { class: 'tasto pericolo', type: 'button', onclick: azzera }, icona('ripristina'), 'Azzera i contatori'),
  });
}
async function azzera() { if (await conferma({ titolo: 'Azzerare i contatori?', testo: 'I numeri della Home e la cronologia tornano a zero. I risultati dei giochi di gruppo non cambiano.', cosa: 'Azzera' })) app.stato.cambia({ conteggi: () => vuoti() }); }
