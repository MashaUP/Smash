// Finestre: fogli dal basso sul telefono, riquadri al centro sul computer. Sono <dialog> veri: il browser tiene dentro il fuoco, chiude con Esc e con il tasto Indietro di Android.
import { h, ridisegna, ridisegnaSubito } from './disegna.js';
import { icona } from './pezzi.js';

const aperte = []; let numero = 0;

/** @param {{ titolo: string, corpo: (chiudi: (x?: any) => void) => any, piede?: (chiudi: (x?: any) => void) => any, classe?: string, suChiusura?: () => void }} o @returns {Promise<any>} ciò che si passa a chiudi(), oppure undefined */
export function apri(o) { return new Promise((ok) => { const f = { ...o, n: ++numero, ok }; f.chiudi = (x) => { const i = aperte.indexOf(f); if (i < 0) return; aperte.splice(i, 1); f.suChiusura?.(); ok(x); ridisegna(); }; aperte.push(f); ridisegna(); }); }
export const qualcunaAperta = () => aperte.length > 0;
/** Tasto Indietro: chiude quella in cima. */
export function chiudiUltima() { const f = aperte.at(-1); if (!f) return false; f.chiudi(); return true; }
export function chiudiTutte() { while (aperte.length) aperte.at(-1).chiudi(); }

/** @param {() => any} avvisi i messaggi vanno dentro la finestra in cima: fuori, il browser li coprirebbe e non si potrebbero premere */
export function Finestre(avvisi) {
  return aperte.map((f, k) => h('dialog', {
    chiave: `finestra-${f.n}`, class: `finestra ${f.classe ?? ''}`, 'aria-labelledby': `titolo-${f.n}`,
    rif: (el) => {
      // tra quando si chiude e quando sparisce passa un attimo, più lungo se il telefono è affaticato: il secondo tocco, o il secondo Invio, non deve rifare la stessa cosa
      for (const t of ['click', 'submit']) el.addEventListener(t, (e) => { if (!aperte.includes(f)) { e.preventDefault(); e.stopPropagation(); } }, true);
      el.showModal(); const c = el.querySelector('[autofocus]'); if (c) { c.focus(); if (c.matches('input[type=text]')) c.select(); }
      return () => el.close();
    },
    oncancel: (e) => { e.preventDefault(); f.chiudi(); },
    // un tocco sullo sfondo chiude, ma solo se è cominciato lì: trascinando un cursore fuori dal riquadro non deve sparire tutto
    onpointerdown: (e) => { f.fuori = e.target === e.currentTarget; }, onclick: (e) => { if (f.fuori && e.target === e.currentTarget) f.chiudi(); },
  }, h('div', { class: 'foglio' },
    h('header', { class: 'foglio-testa' }, h('h2', { id: `titolo-${f.n}` }, f.titolo), h('button', { class: 'tondo piano', type: 'button', 'aria-label': 'Chiudi', onclick: () => f.chiudi() }, icona('chiudi'))),
    h('div', { class: 'foglio-corpo' }, f.corpo(f.chiudi)), f.piede && h('footer', { class: 'foglio-piede' }, f.piede(f.chiudi))), k === aperte.length - 1 && avvisi()));
}

/** Chiede conferma prima di qualcosa che non si può annullare. «cosa» è il verbo del pulsante: lo stesso della domanda. */
export const conferma = ({ titolo, testo, cosa, pericolo = true }) => apri({
  titolo, classe: 'piccola', corpo: () => h('p', { class: 'testo' }, testo),
  piede: (chiudi) => [h('button', { class: 'tasto', type: 'button', autofocus: true, onclick: () => chiudi(false) }, 'Annulla'), h('button', { class: `tasto pieno ${pericolo ? 'pericolo' : ''}`, type: 'button', onclick: () => chiudi(true) }, cosa)],
}).then((x) => x === true);

/** Chiede un nome. Restituisce il testo, oppure undefined se si rinuncia. */
export function chiediNome({ titolo, etichetta = 'Nome', valore = '', max = 24, cosa = 'Salva' }) {
  let testo = valore; const id = `nome-${numero + 1}`;
  return apri({
    titolo, classe: 'piccola',
    corpo: (chiudi) => h('form', { id, onsubmit: (e) => { e.preventDefault(); if (testo.trim()) chiudi(testo.trim()); } }, h('label', { class: 'campo' }, h('span', null, etichetta), h('input', { type: 'text', value: testo, maxlength: max, autofocus: true, enterkeyhint: 'done', autocomplete: 'off', oninput: (e) => { testo = e.target.value; ridisegnaSubito(); } }))),
    piede: (chiudi) => [h('button', { class: 'tasto', type: 'button', onclick: () => chiudi() }, 'Annulla'), h('button', { class: 'tasto pieno', type: 'submit', form: id, disabled: !testo.trim() }, cosa)],
  });
}

/** Un menu di azioni: [{ icona, nome, fai, pericolo?, spento? }] */
export const menu = ({ titolo, voci }) => apri({
  titolo, classe: 'piccola', corpo: (chiudi) => h('div', { class: 'menu' }, voci.filter(Boolean).map((v) => h('button', { class: `voce-menu ${v.pericolo ? 'pericolo' : ''}`, type: 'button', disabled: !!v.spento, onclick: () => { chiudi(); v.fai(); } }, icona(v.icona), h('span', null, v.nome)))),
});
