// Un pulsante della Soundboard: com'è fatto, che cosa suona, come si modifica.
import { app } from '../contesto.js';
import { SUONI } from '../nucleo/catalogo.js';
import { nuovoId } from '../nucleo/base.js';
import { emoji } from '../nucleo/schema.js';
import * as Board from '../nucleo/soundboard.js';
import { nomeDi } from './azioni.js';
import { h, ridisegna } from './disegna.js';
import { avviso } from './avvisi.js';
import { apri } from './finestre.js';
import { ICONE_SUONI } from './icone-suoni.js';
import { icona, iconaSuono, interruttore } from './pezzi.js';
import { scegliSuono } from './scegli-suono.js';

export const cambiaBoard = (f) => app.stato.cambia({ soundboard: f });
export const nomePad = (b) => b.nome ?? (b.suono ? nomeDi(b.suono) : b.originale ? SUONI[b.originale].nome : 'Senza suono');
export const iconaPad = (b) => b.icona ?? SUONI[b.suono]?.icona ?? SUONI[b.originale]?.icona ?? 'note';
const NOMI_COLORI = ['rosso', 'giallo', 'arancione', 'verde', 'blu', 'viola', 'acqua', 'rosa', 'indaco', 'fucsia'];

/** Preme un pulsante. Una base che gira, premuta di nuovo, si ferma. */
export function suonaPad(conf, b, gesto) {
  if (!b.suono) { avviso(`«${nomePad(b)}» non ha un suono.`, { azione: { nome: 'Scegline uno', fai: () => void cambiaSuono(conf.id, b) } }); return; }
  const m = app.motore, sue = m.inCorso('board', b.id); if (b.ripeti && sue.length) { m.fermaChiave('board', b.id); return; }
  if (!m.acceso) { avviso('I suoni sono spenti.', { chiave: 'muto', azione: { nome: 'Accendi', fai: () => app.stato.cambia({ impostazioni: (i) => ({ ...i, effetti: true }) }) } }); return; }
  m.suona({ suono: b.suono, sezione: 'board', insieme: conf.insieme, ripeti: b.ripeti, chiave: b.id, gesto });
}

async function cambiaSuono(conf, b) { const s = await scegliSuono({ attuale: b.suono }); if (s) cambiaBoard((x) => Board.cambiaPulsante(x, conf, b.id, { suono: s, ripeti: b.ripeti || !!SUONI[s]?.giro })); return s; }

/** Aggiunge un pulsante: prima il suono, poi il resto. */
export async function nuovoPad(conf, pag) {
  const s = await scegliSuono({ titolo: 'Che suono deve fare?' }); if (!s) return; const id = nuovoId(), quanti = Board.attiva(app.stato.leggi('soundboard')).pagine.find((p) => p.id === pag)?.pulsanti.length ?? 0;
  if (quanti >= Board.LIMITI.pulsanti) { avviso(`Questa pagina ha già ${Board.LIMITI.pulsanti} pulsanti: usane un’altra.`, { tipo: 'guaio' }); return; }
  cambiaBoard((x) => Board.aggiungiPulsante(x, conf, pag, { ...(SUONI[s] ? Board.pulsanteOriginale(id, s) : { id, nome: null, icona: null, suono: s, originale: null, ripeti: false }), colore: SUONI[s]?.colore ?? quanti % Board.COLORI, ripeti: !!SUONI[s]?.giro })); modificaPad(conf, id);
}

/** Elimina subito e lascia il tempo di ripensarci. */
function elimina(conf, id) {
  const t = Board.trova(app.stato.leggi('soundboard'), id); if (!t) return; app.motore.fermaChiave('board', id); cambiaBoard((x) => Board.eliminaPulsante(x, conf, id));
  avviso(`«${nomePad(t.pulsante)}» eliminato.`, { azione: { nome: 'Annulla', fai: () => cambiaBoard((x) => Board.spostaPulsante(Board.aggiungiPulsante(x, conf, t.pagina.id, t.pulsante), conf, id, t.pagina.id, t.indice)) } });
}

export function modificaPad(conf, id) {
  let provaEmoji = '';
  return apri({
    titolo: 'Modifica pulsante', classe: 'alta', suChiusura: () => app.motore.fermaChiave('board', id), corpo: () => {
      const t = Board.trova(app.stato.leggi('soundboard'), id); if (!t) return h('p', { class: 'testo' }, 'Questo pulsante non c’è più.');
      const b = t.pulsante, cambia = (m) => cambiaBoard((x) => Board.cambiaPulsante(x, conf, id, m)), ic = iconaPad(b), suona = app.motore.inCorso('board', id).length > 0;
      const metti = (testo) => { provaEmoji = testo; const e = emoji(testo); if (e) { cambia({ icona: `emoji:${e}` }); provaEmoji = ''; } ridisegna(); };
      return [
        h('div', { class: 'pad-vetrina' }, h('button', { type: 'button', class: `pad vetrina ${suona ? 'suona' : ''}`, style: { '--tinta': `var(--tinta-${b.colore})` }, 'aria-label': suona ? 'Ferma l’anteprima' : 'Ascolta l’anteprima', onclick: (e) => suonaPad(t.configurazione, b, e.timeStamp) }, h('span', { class: 'pad-icona' }, iconaSuono(ic)), h('span', { class: 'pad-nome' }, nomePad(b))),
          h('label', { class: 'campo' }, h('span', null, 'Nome'), h('input', { type: 'text', maxlength: Board.LIMITI.nome, value: b.nome ?? '', placeholder: b.suono ? nomeDi(b.suono) : 'Pulsante', autocomplete: 'off', oninput: (e) => cambia({ nome: e.target.value.trimStart().slice(0, Board.LIMITI.nome) || null }) }))),
        h('div', { class: 'riga premibile-doppia' }, h('span', { class: 'riga-testo' }, h('span', { class: 'riga-nome' }, 'Suono'), h('span', { class: 'riga-nota' }, b.suono ? nomeDi(b.suono) : 'Nessuno')), b.originale && b.suono !== b.originale && h('button', { chiave: 'originale', class: 'tasto piccolo', type: 'button', onclick: () => cambia({ suono: b.originale, ripeti: !!SUONI[b.originale].giro }) }, icona('ripristina'), 'Originale'), h('button', { chiave: 'cambia', class: 'tasto piccolo', type: 'button', onclick: () => void cambiaSuono(conf, b) }, 'Cambia')),
        interruttore({ nome: 'Si ripete', nota: 'Continua finché non lo premi di nuovo o premi Stop', acceso: b.ripeti, cambia: (x) => { app.motore.fermaChiave('board', id); cambia({ ripeti: x }); } }),
        h('fieldset', { class: 'colori' }, h('legend', null, 'Colore'), h('div', { class: 'colori-griglia' }, Array.from({ length: Board.COLORI }, (_, n) => h('label', { chiave: n, style: { '--tinta': `var(--tinta-${n})` } }, h('input', { type: 'radio', name: 'colore', 'aria-label': NOMI_COLORI[n], checked: b.colore === n, onchange: () => cambia({ colore: n }) }), h('span', null, b.colore === n && icona('fatto')))))),
        h('fieldset', { class: 'icone' }, h('legend', null, 'Icona'), h('label', { class: 'campo emoji-campo' }, h('span', null, 'Oppure un’emoji'), h('input', { type: 'text', inputmode: 'text', autocomplete: 'off', value: provaEmoji || (ic.startsWith('emoji:') ? ic.slice(6) : ''), placeholder: '🙂', oninput: (e) => metti(e.target.value) })),
          h('div', { class: 'icone-griglia' }, Object.keys(ICONE_SUONI).map((k) => h('label', { chiave: k }, h('input', { type: 'radio', name: 'icona', 'aria-label': k.replaceAll('-', ' '), checked: ic === k, onchange: () => cambia({ icona: k }) }), h('span', null, iconaSuono(k)))))),
        posizione(conf, t),
      ];
    },
    piede: (chiudi) => [h('button', { class: 'tasto pericolo', type: 'button', onclick: () => { chiudi(); elimina(conf, id); } }, icona('cestino'), 'Elimina'), h('button', { class: 'tasto pieno', type: 'button', onclick: () => chiudi() }, 'Fatto')],
  });
}

/** Spostare senza trascinare: per chi usa la tastiera, uno screen reader o ha tante pagine. */
function posizione(conf, t) {
  const b = t.pulsante, va = (pag, i) => cambiaBoard((x) => Board.spostaPulsante(x, conf, b.id, pag, i)), ultimo = t.pagina.pulsanti.length - 1;
  const passo = (di) => { const q = Board.trova(app.stato.leggi('soundboard'), b.id); if (q) va(q.pagina.id, q.indice + di); }; // da dov'è adesso, non da dov'era disegnato: due tocchi svelti fanno due passi
  return h('div', { class: 'posizione' }, h('span', { class: 'riga-nome' }, `Posto ${t.indice + 1} di ${ultimo + 1}`), h('button', { class: 'tondo', type: 'button', 'aria-label': 'Sposta indietro', disabled: t.indice === 0, onclick: () => passo(-1) }, icona('sinistra')), h('button', { class: 'tondo', type: 'button', 'aria-label': 'Sposta avanti', disabled: t.indice === ultimo, onclick: () => passo(1) }, icona('destra')),
    t.configurazione.pagine.length > 1 && h('label', { class: 'campo' }, h('span', null, 'Pagina'), h('select', { value: t.pagina.id, onchange: (e) => va(e.target.value) }, t.configurazione.pagine.map((p) => h('option', { chiave: p.id, value: p.id, selected: p.id === t.pagina.id }, p.nome)))));
}
