// Le emoji scritte dalla tastiera: qualunque, una alla volta o in fila, e niente altro.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as E from '../../sito/js/nucleo/emoji.js';
import { PULISCI } from '../../sito/js/nucleo/schema.js';

/** Tutte le emoji ufficiali che questa versione di Node conosce e che si possono costruire: singole, con i cinque colori della pelle, bandiere, tasti, mestieri e coppie. */
function tutte() {
  const RGI = new RegExp('^\\p{RGI_Emoji}$', 'v'), r = new Set(), prova = (x) => { if (RGI.test(x)) r.add(x); }, pelli = ['', ...['1F3FB', '1F3FC', '1F3FD', '1F3FE', '1F3FF'].map((x) => String.fromCodePoint(parseInt(x, 16)))], uno = [];
  for (let c = 0x23; c < 0x1FB00; c++) { const x = String.fromCodePoint(c); if (!/\p{Emoji}/u.test(x)) continue; uno.push(x); prova(x); prova(`${x}\uFE0F`); prova(`${x}\uFE0F\u20E3`); for (const p of pelli) prova(x + p); }
  const lettere = Array.from({ length: 26 }, (_, i) => String.fromCodePoint(0x1F1E6 + i)); for (const a of lettere) for (const b of lettere) prova(a + b);
  for (const a of ['👨', '👩', '🧑', '👁️', '🏳️', '🏴', '❤️', '🐦', '🐻', '🐈', '🐕', '🍋', '🍄', '⛓️', '😮', '😵', '😶', '🙂', ...['🚶', '🏃', '🧎', '🙅', '🙆', '💁', '🙋', '🤷', '🤦', '🧏', '👮', '🕵️', '👷', '👳', '👱', '🏊', '🏄', '🚴', '🧘', '🧜', '🧝']]) for (const p of a.length > 2 ? [''] : pelli) for (const b of uno) for (const v of ['', '\uFE0F']) prova(`${a}${p}\u200D${b}${v}`);
  return [...r];
}
test('ogni emoji ufficiale vale una, da sola e in fila con le altre', () => {
  const t = tutte(); assert.ok(t.length > 2500, `ne ho costruite solo ${t.length}`); const male = t.filter((e) => { const p = E.prepara(e); return p.emoji.length !== 1 || p.altro || E.ricevuta(e).length !== 1; }); assert.deepEqual(male.slice(0, 10), []); assert.equal(new Set(t.map(E.chiave)).size, new Set(t.map((e) => E.chiave(E.cerca(e)[0]))).size);
  for (let i = 0; i + 3 <= t.length; i += 97) assert.equal(E.cerca(`${t[i]} ${t[i + 1]} ${t[i + 2]}`).length, 3, t.slice(i, i + 3).join(' '));
});
test('emoji di domani: un carattere che questo motore non conosce, ma che Unicode tiene per le emoji', () => { const nuova = String.fromCodePoint(0x1FFF0); assert.match(nuova, /\p{Cn}/u); assert.deepEqual(E.prepara(`${nuova}${nuova}`).emoji, [nuova, nuova]); assert.equal(E.prima(nuova), nuova); });
test('lettere, cifre, segni e HTML non passano; un testo con dentro un’emoji dà solo l’emoji', () => { for (const x of ['', '   ', 'ciao', '42', '#1 *', '<b>x</b>', 'è vero!', '日本', '→ ★', null, undefined]) { assert.deepEqual(E.prepara(x).emoji, [], String(x)); assert.deepEqual(E.ricevuta(x), []); } const p = E.prepara('ma dai 😂 1️⃣ no'); assert.deepEqual([p.emoji, p.altro], [['😂', '1️⃣'], true]); assert.deepEqual(E.ricevuta('ma dai 😂'), [], 'dal server una reazione mista non si mostra'); });
test('le composte non si spezzano, e le varianti di pelle restano diverse', () => { assert.deepEqual(E.cerca('👨‍👩‍👧‍👦🏳️‍🌈👍🏽👍🏿🇮🇹🇫🇷'), ['👨‍👩‍👧‍👦', '🏳️‍🌈', '👍🏽', '👍🏿', '🇮🇹', '🇫🇷']); assert.deepEqual(E.conta(['👍🏽', '👍🏿👍🏽', '❤', '❤️'].map(E.ricevuta)), [{ emoji: '👍🏽', n: 2 }, { emoji: '❤️', n: 2 }, { emoji: '👍🏿', n: 1 }], '❤ con e senza segno del disegno sono la stessa'); });
test('al massimo cinque per volta', () => { const p = E.prepara('😀😁😂🤣😃😄😅'); assert.equal(p.emoji.length, 5); assert.ok(p.troppe); assert.ok(!E.prepara('😀😁').troppe); assert.deepEqual(E.ricevuta('😀😁😂🤣😃😄'), []); });
test('la barra rapida: si aggiunge qualunque emoji, senza doppioni, fino a sedici; dalla memoria torna pulita', () => { const b = E.aggiungi(E.RAPIDE, 'ecco 🦄 😂 🦄 ❤'); assert.deepEqual(b, [...E.RAPIDE, '🦄']); const piena = E.aggiungi(b, '🍏🍎🍐🍊🍋🍌🍉🍇🍓🫐🍈🍒🍑'); assert.equal(piena.length, 16); assert.deepEqual(PULISCI.online({ barra: piena }).barra, piena); assert.equal(PULISCI.online({}).barra, null); assert.deepEqual(PULISCI.online({ barra: ['ciao', 7, null, '🦄', '🦄', {}] }).barra, ['🦄']); });
