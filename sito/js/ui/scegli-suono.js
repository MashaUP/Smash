// Scegliere un suono: quelli dell'app divisi per genere, i propri, oppure uno nuovo da importare.
import { app } from '../contesto.js';
import { GENERI, SUONI } from '../nucleo/catalogo.js';
import { mio } from '../nucleo/scelte.js';
import { h, ridisegna } from './disegna.js';
import { apri } from './finestre.js';
import { importa } from './importa.js';
import { icona, iconaSuono } from './pezzi.js';
import { tastoProva } from './voci.js';

/** @returns {Promise<string | undefined>} il suono scelto */
export function scegliSuono({ titolo = 'Scegli un suono', attuale = null } = {}) {
  let cerca = '';
  return apri({
    titolo, classe: 'alta', suChiusura: () => app.motore.ferma('prova'), corpo: (chiudi) => {
      const q = cerca.trim().toLocaleLowerCase('it'), va = (n) => !q || n.toLocaleLowerCase('it').includes(q), miei = app.stato.leggi('suoni').elenco.filter((s) => va(s.nome));
      const riga = (s, nome, ic) => h('div', { chiave: s, class: `voce ${s === attuale ? 'scelta-ora' : ''}` }, tastoProva(s, nome), h('button', { class: 'voce-tasto', type: 'button', onclick: () => chiudi(s) }, ic, h('span', { class: 'riga-nome' }, nome), s === attuale && icona('fatto')));
      const gruppi = GENERI.map((g) => ({ ...g, suoni: g.suoni.filter((s) => va(SUONI[s].nome) || va(g.nome)) })).filter((g) => g.suoni.length);
      const nuovo = async () => { const id = await importa(); if (id) chiudi(mio(id)); };
      return [
        h('div', { class: 'cerca' }, h('input', { type: 'search', placeholder: 'Cerca un suono', 'aria-label': 'Cerca un suono', value: cerca, oninput: (e) => { cerca = e.target.value; ridisegna(); } }), h('button', { class: 'tasto pieno', type: 'button', onclick: () => void nuovo() }, icona('carica'), 'Importa')),
        miei.length > 0 && h('fieldset', { chiave: 'miei', class: 'gruppo-voci' }, h('legend', null, 'I miei suoni'), miei.map((s) => riga(mio(s.id), s.nome, icona('note')))),
        gruppi.map((g) => h('fieldset', { chiave: g.nome, class: 'gruppo-voci' }, h('legend', null, g.nome), g.suoni.map((s) => riga(s, SUONI[s].nome, SUONI[s].icona ? iconaSuono(SUONI[s].icona) : icona('microfono'))))),
        !miei.length && !gruppi.length && h('p', { class: 'testo' }, `Nessun suono si chiama «${cerca}».`),
      ];
    },
  });
}
