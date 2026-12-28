// Pacchetti, voci e suono a caso.
import { app } from '../contesto.js';
import { PACCHETTI, SUONI } from '../nucleo/catalogo.js';
import { NOMI, TIPI } from '../nucleo/conteggi.js';
import * as Scelte from '../nucleo/scelte.js';
import { inProva, nomeDi, preparaSuoni, prova, provaPacchetto } from './azioni.js';
import { h, ridisegna } from './disegna.js';
import { apri } from './finestre.js';
import { importa } from './importa.js';
import { icona, interruttore, scelta } from './pezzi.js';

const cambia = (f) => { app.stato.cambia({ voci: f }); void preparaSuoni(); };
export const tastoProva = (suono, nome, chiave = suono) => h('button', { class: 'tondo prova', type: 'button', 'aria-label': `${inProva(chiave) ? 'Ferma' : 'Ascolta'} ${nome}`, onclick: () => prova(suono, chiave) }, icona(inProva(chiave) ? 'stop' : 'play'));

export const Pacchetti = () => { const v = app.stato.leggi('voci'); return h('div', { class: 'pacchetti', role: 'radiogroup', 'aria-label': 'Pacchetto audio' }, PACCHETTI.map((p) => { const suo = v.pacchetto === p.id, k = `pacchetto-${p.id}`; return h('div', { chiave: p.id, class: `pacchetto ${suo ? 'scelto' : ''}` },
  h('label', null, h('input', { type: 'radio', name: 'pacchetto', value: p.id, checked: suo, onchange: () => cambia((x) => Scelte.cambiaPacchetto(x, p.id)) }), h('span', { class: 'pacchetto-nome' }, p.nome, suo && icona('fatto')), h('span', { class: 'riga-nota' }, p.descrizione)),
  h('button', { class: 'tondo prova', type: 'button', 'aria-label': `${inProva(k) ? 'Ferma' : 'Ascolta'} il pacchetto ${p.nome}`, onclick: () => provaPacchetto(p) }, icona(inProva(k) ? 'stop' : 'play'))); })); };

/** L'elenco delle voci di un tipo. */
export function ElencoVoci(tipo) {
  const v = app.stato.leggi('voci'), ora = Scelte.scelto(v, tipo), conCaso = v.caso && (tipo === 'smash' || tipo === 'pass'), serie = Scelte.diSerie(v, tipo);
  const importane = async () => { const id = await importa({ titolo: `Importa un suono per ${NOMI[tipo]}` }); if (id) cambia((x) => Scelte.assegna(x, tipo, Scelte.mio(id))); };
  return h('div', { class: 'elenco-voci' },
    conCaso && h('p', { class: 'nota' }, `A ogni ${NOMI[tipo]} parte una voce diversa tra quelle con la spunta.`),
    Scelte.gruppi(v, tipo).map((g) => (g.suoni.length || g.id === 'mie') && h('fieldset', { chiave: g.id, class: 'gruppo-voci' }, h('legend', null, g.nome),
      g.suoni.map((s) => { const nome = nomeDi(s), dentro = !v.esclusi[tipo]?.includes(s); return h('div', { chiave: s, class: `voce ${!conCaso && s === ora ? 'scelta-ora' : ''}` }, tastoProva(s, nome),
        h('label', null, conCaso ? h('input', { chiave: 'caso', type: 'checkbox', checked: dentro, onchange: (e) => cambia((x) => Scelte.includi(x, tipo, s, e.target.checked)) }) : h('input', { chiave: 'una', type: 'radio', name: `voce-${tipo}`, checked: s === ora, onchange: () => { cambia((x) => Scelte.scegliVoce(x, tipo, s)); } }), h('span', { class: 'riga-testo' }, h('span', { class: 'riga-nome' }, nome, s === serie && h('small', null, 'di serie')), h('span', { class: 'riga-nota' }, SUONI[s]?.nota ?? 'Importato da te'))),
        g.id === 'mie' && h('button', { class: 'tondo piano', type: 'button', 'aria-label': `Togli ${nome} dalle voci di ${NOMI[tipo]}`, onclick: () => cambia((x) => Scelte.toglida(x, tipo, s)) }, icona('chiudi'))); }),
      g.id === 'mie' && h('button', { chiave: 'importa', class: 'tasto', type: 'button', onclick: () => void importane() }, icona('carica'), 'Importa un suono'))),
    ora !== serie && h('button', { chiave: 'serie', class: 'tasto', type: 'button', onclick: () => cambia((x) => Scelte.scegliVoce(x, tipo, null)) }, icona('ripristina'), 'Torna alla voce di serie'));
}

/** @param {string} [tipo] da quale scheda cominciare */
export function apriVoci(tipo = 'smash') {
  let qui = tipo;
  return apri({
    titolo: 'Voci e pacchetti', classe: 'alta', suChiusura: () => app.motore.ferma('prova'), corpo: () => {
      const v = app.stato.leggi('voci'), mega = app.stato.leggi('impostazioni').mega;
      return [Pacchetti(), interruttore({ nome: 'Voce a caso', nota: 'Ogni volta una voce diversa, mai due uguali di fila', acceso: v.caso, cambia: (x) => cambia((y) => Scelte.accendiCaso(y, x)) }),
        scelta({ nome: 'tipo-voce', etichetta: 'Voci di', classe: mega ? 'quattro' : 'larga', valore: qui, opzioni: TIPI.filter((t) => mega || !t.startsWith('mega')).map((t) => [t, NOMI[t]]), cambia: (t) => { qui = t; app.motore.ferma('prova'); ridisegna(); } }), h('div', { chiave: `voci-${qui}` }, ElencoVoci(qui))];
    },
  });
}
