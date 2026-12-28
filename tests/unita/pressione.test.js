// La regola più importante dell'app: una pressione, un'azione. Mai la breve e poi la lunga.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Pressioni } from '../../sito/js/nucleo/pressione.js';

/** Un banco di prova con l'orologio fermo: il tempo passa solo quando lo dice la prova. */
function banco() {
  let ora = 0; const attese = new Map(); let n = 0; const fatte = [], stati = [];
  const p = new Pressioni({ suAzione: (a, x) => fatte.push([a, x.tasto, x.contesto]), suCambio: (x) => stati.push(x.stato), orologio: { fra: (f, ms) => { attese.set(++n, { f, quando: ora + ms }); return n; }, ferma: (x) => attese.delete(x) } });
  const passa = (ms) => { ora += ms; for (const [k, a] of [...attese]) if (a.quando <= ora) { attese.delete(k); a.f(); } };
  return { p, fatte, stati, passa, attese, giu: (dito, tasto, soglia = 500, contesto) => p.giu({ dito, tasto, ora, soglia, contesto }), su: (dito) => p.su({ dito, ora }), avanti: (ms) => { ora += ms; } };
}

test('tocco breve: parte solo il suono normale', () => { const b = banco(); b.giu(1, 'smash'); b.passa(120); b.su(1); b.passa(2000); assert.deepEqual(b.fatte.map((x) => x[0]), ['breve']); assert.equal(b.attese.size, 0); });
test('pressione lunga: parte solo il Mega, e il rilascio non aggiunge niente', () => { const b = banco(); b.giu(1, 'smash'); b.passa(500); assert.deepEqual(b.fatte.map((x) => x[0]), ['lunga']); b.passa(3000); b.su(1); assert.equal(b.fatte.length, 1); });
test('rilascio un attimo prima della soglia: normale. Esattamente alla soglia: Mega', () => { const a = banco(); a.giu(1, 'pass'); a.passa(499); a.su(1); assert.equal(a.fatte[0][0], 'breve'); const b = banco(); b.giu(1, 'pass'); b.avanti(500); b.su(1); assert.equal(b.fatte[0][0], 'lunga'); assert.equal(b.fatte.length, 1); });
test('telefono occupato: il timer arriva tardi, ma conta quanto è durata la pressione', () => { const b = banco(); b.giu(1, 'smash'); b.avanti(900); b.su(1); assert.deepEqual(b.fatte.map((x) => x[0]), ['lunga']); b.passa(1000); assert.equal(b.fatte.length, 1); });
test('dito scivolato via, chiamata, cambio di schermata: niente', () => { const b = banco(); b.giu(1, 'smash'); b.passa(100); b.p.annulla(1); b.su(1); b.passa(1000); assert.equal(b.fatte.length, 0); assert.equal(b.stati.at(-1), 'annullata'); b.giu(2, 'smash'); b.giu(3, 'pass'); b.p.annullaTutte(); b.passa(1000); assert.equal(b.fatte.length, 0); assert.equal(b.attese.size, 0); });
test('annullare dopo il Mega non lo cancella e non lo ripete', () => { const b = banco(); b.giu(1, 'smash'); b.passa(500); b.p.annulla(1); b.passa(1000); assert.deepEqual(b.fatte.map((x) => x[0]), ['lunga']); });
test('due dita su due pulsanti: due azioni indipendenti', () => { const b = banco(); b.giu(1, 'smash'); b.passa(200); b.giu(2, 'pass'); b.passa(100); b.su(2); b.passa(200); assert.deepEqual(b.fatte.map((x) => x.slice(0, 2)), [['breve', 'pass'], ['lunga', 'smash']]); });
test('due dita sullo stesso pulsante tenute giù: un Mega solo', () => { const b = banco(); b.giu(1, 'smash'); b.passa(80); b.giu(2, 'smash'); b.passa(900); b.su(1); b.su(2); assert.deepEqual(b.fatte.map((x) => x[0]), ['lunga']); });
test('due pollici che si alternano sullo stesso pulsante: nessun tocco si perde', () => { const b = banco(); for (let i = 0; i < 20; i++) { b.giu(i, 'smash'); b.passa(40); if (i > 0) b.su(i - 1); b.passa(20); } b.su(19); assert.equal(b.fatte.length, 20); assert.ok(b.fatte.every((x) => x[0] === 'breve')); });
test('Mega spento: il suono parte appena il dito tocca', () => { const b = banco(); b.giu(1, 'smash', null); assert.deepEqual(b.fatte.map((x) => x[0]), ['breve']); b.passa(2000); b.su(1); assert.equal(b.fatte.length, 1); });
test('il contesto è quello di quando si è cominciato a premere', () => { const b = banco(); const persona = { chi: 'anna' }; b.giu(1, 'smash', 500, { ...persona }); persona.chi = 'luca'; b.passa(100); b.su(1); assert.deepEqual(b.fatte[0][2], { chi: 'anna' }); });
test('lo stesso dito che scende due volte non apre due pressioni', () => { const b = banco(); b.giu(1, 'smash'); b.giu(1, 'smash'); b.passa(50); b.su(1); b.su(1); assert.equal(b.fatte.length, 1); });
test('mille pressioni non lasciano niente in memoria', () => { const b = banco(); for (let i = 0; i < 1000; i++) { b.giu(i, i % 2 ? 'smash' : 'pass'); b.passa(i % 7 ? 30 : 600); b.su(i); } assert.equal(b.fatte.length, 1000); assert.equal(b.p.attive.size, 0); assert.equal(b.attese.size, 0); });
