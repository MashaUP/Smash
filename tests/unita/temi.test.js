// Leggibilità: in ogni tema i testi hanno un contrasto di almeno 4,5:1 con lo sfondo su cui stanno (3:1 le scritte grandi).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { TEMI } from '../../sito/js/nucleo/schema.js';

const css = readFileSync(new URL('../../sito/css/temi.css', import.meta.url), 'utf8');
const variabili = (t) => { const b = css.match(new RegExp(`\\[data-tema="${t}"\\] \\{([^}]+)\\}`))[1]; return Object.fromEntries([...b.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()])); };
const rgb = (h) => { const x = h.replace('#', ''), y = x.length === 3 ? [...x].map((c) => c + c).join('') : x; return [0, 2, 4].map((i) => parseInt(y.slice(i, i + 2), 16)); };
const luce = (c) => { const [r, g, b] = c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrasto = (a, b) => { const [x, y] = [luce(rgb(a)), luce(rgb(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

for (const t of TEMI) test(`tema ${t}: testi leggibili`, () => {
  const v = variabili(t), guai = [], prova = (a, b, minimo) => { const c = contrasto(v[a] ?? a, v[b] ?? b); if (c < minimo) guai.push(`${a} su ${b}: ${c.toFixed(2)}, serve ${minimo}`); };
  for (const s of ['fondo', 'pannello', 'foglio', 'sopra', 'campo']) { prova('testo', s, 7); prova('tenue', s, 4.5); }
  for (const s of ['fondo', 'pannello', 'foglio']) for (const x of ['smash-testo', 'pass-testo']) prova(x, s, 4.5);
  for (const s of ['pannello', 'foglio']) prova('pericolo', s, 4.5);
  prova('su-accento', 'accento', 4.5); prova('testo', 'spento', 4.5); prova('tenue', 'spento', 4.5); prova('su-smash', 'smash', 3); prova('su-pass', 'pass', 3); prova('#ffffff', 'pericolo-pieno', 4.5);
  for (const s of ['fondo', 'pannello']) prova('fuoco', s, 3); prova('nav-qui', 'pannello', 3);
  for (let i = 0; i < 10; i++) { prova('su-tinta', `tinta-${i}`, 4.5); if (t === 'neon') prova(`tinta-${i}`, 'pannello', 4.5); if (t === 'chiaro') prova(`tinta-${i}`, '#ffffff', 4.5); }
  assert.deepEqual(guai, []);
});
test('ogni tema definisce le stesse variabili', () => { const c = TEMI.map((t) => Object.keys(variabili(t)).filter((k) => !['pixel', 'accento-orlo'].includes(k)).sort().join()); for (const x of c) assert.equal(x, c[0]); });
