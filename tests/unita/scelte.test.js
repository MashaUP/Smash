import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { GENERI, MODELLI, PACCHETTI, percorso, SUONI } from '../../sito/js/nucleo/catalogo.js';
import * as S from '../../sito/js/nucleo/scelte.js';
import { ICONE_SUONI } from '../../sito/js/ui/icone-suoni.js';

const sito = new URL('../../sito/', import.meta.url);
test('ogni suono del catalogo ha il suo file, e nessun file avanza', () => { for (const k of Object.keys(SUONI)) assert.ok(existsSync(new URL(percorso(k), sito)), k); assert.deepEqual(readdirSync(new URL('suoni', sito)).map((f) => f.replace('.mp3', '')).sort(), Object.keys(SUONI).sort()); });
test('tre pacchetti completi: nome, descrizione, Smash, Pass e i due Mega', () => { assert.deepEqual(PACCHETTI.map((p) => p.nome), ['Classic', 'Arcade', 'Meme']); for (const p of PACCHETTI) { assert.ok(p.descrizione.length > 10); for (const t of ['smash', 'pass', 'megaSmash', 'megaPass']) { assert.ok(p[t].length >= 1); for (const s of p[t]) assert.ok(SUONI[s], s); } for (const s of p.smash) assert.match(s, /^smash-/); for (const s of p.pass) assert.match(s, /^pass-/); } });
test('le icone delle Soundboard pronte esistono tutte', () => { for (const [k, s] of Object.entries(SUONI)) if (s.icona) assert.ok(ICONE_SUONI[s.icona], `${k}: ${s.icona}`); for (const m of Object.values(MODELLI)) for (const p of m.pagine) for (const [s] of p.pulsanti) assert.ok(SUONI[s].icona, s); for (const g of GENERI) assert.ok(g.suoni.length); });
test('la prima pagina ha i cinque suoni chiesti', () => assert.deepEqual(MODELLI.meme.pagine[0].pulsanti.slice(0, 5).map(([s]) => s), ['bruh', 'wow', 'fail', 'applausi', 'risate']));

test('Smash e Pass si scelgono separatamente', () => { let v = S.iniziali(); v = S.scegliVoce(v, 'smash', 'smash-robot'); assert.equal(S.scelto(v, 'smash'), 'smash-robot'); assert.equal(S.scelto(v, 'pass'), 'pass-lui'); v = S.scegliVoce(v, 'pass', 'pass-eco'); assert.equal(S.scelto(v, 'smash'), 'smash-robot'); });
test('una voce di Pass non può finire su Smash', () => { const v = S.iniziali(); assert.equal(S.scegliVoce(v, 'smash', 'pass-lui'), v); assert.equal(S.scegliVoce(v, 'smash', 'bruh'), v); });
test('cambiare pacchetto cambia subito voce e non fa perdere le scelte', () => { let v = S.scegliVoce(S.iniziali(), 'smash', 'smash-lei'); v = S.cambiaPacchetto(v, 'arcade'); assert.equal(S.scelto(v, 'smash'), 'smash-annunciatore'); assert.equal(S.scelto(v, 'megaSmash'), 'mega-smash-arcade'); v = S.cambiaPacchetto(v, 'classic'); assert.equal(S.scelto(v, 'smash'), 'smash-lei'); assert.equal(S.cambiaPacchetto(v, 'boh'), v); });
test('tornare alla voce di serie', () => { let v = S.scegliVoce(S.iniziali(), 'smash', 'smash-robot'); v = S.scegliVoce(v, 'smash', null); assert.equal(S.scelto(v, 'smash'), 'smash-lui'); assert.equal(v.scelte.classic.smash, null); });
test('a caso: solo dalla categoria giusta, solo tra quelle con la spunta, mai due uguali di fila', () => {
  let v = S.accendiCaso(S.iniziali(), true); for (const s of S.tutte(v, 'smash')) if (!['smash-lui', 'smash-robot', 'smash-eco'].includes(s)) v = S.includi(v, 'smash', s, false);
  const visti = new Set(); let prima = null; for (let i = 0; i < 600; i++) { const s = S.suonoPer(v, 'smash', prima); assert.ok(['smash-lui', 'smash-robot', 'smash-eco'].includes(s)); assert.notEqual(s, prima); visti.add(s); prima = s; } assert.equal(visti.size, 3);
  prima = null; for (let i = 0; i < 300; i++) { const s = S.suonoPer(v, 'pass', prima); assert.match(s, /^pass-/); assert.notEqual(s, prima); prima = s; }
});
test('a caso con una sola voce la ripete; con nessuna torna quella scelta', () => { let v = S.accendiCaso(S.iniziali(), true); const t = S.tutte(v, 'smash'); for (const s of t) if (s !== 'smash-eco') v = S.includi(v, 'smash', s, false); assert.equal(S.suonoPer(v, 'smash', 'smash-eco'), 'smash-eco'); v = S.includi(v, 'smash', 'smash-eco', false); assert.equal(S.suonoPer(v, 'smash', null), 'smash-lui'); });
test('i Mega non si pescano a caso', () => { const v = S.accendiCaso(S.iniziali(), true); for (let i = 0; i < 20; i++) assert.equal(S.suonoPer(v, 'megaSmash', null), 'mega-smash-classic'); });
test('un suono importato si può assegnare, entra nel caso, e toglierlo non lascia riferimenti rotti', () => {
  let v = S.assegna(S.iniziali(), 'smash', 'mio:abc'); assert.equal(S.scelto(v, 'smash'), 'mio:abc'); assert.ok(S.nelCaso(v, 'smash').includes('mio:abc')); assert.ok(!S.nelCaso(v, 'pass').includes('mio:abc')); v = S.assegna(v, 'megaPass', 'mio:abc'); assert.deepEqual(S.usi(v, 'mio:abc'), ['smash', 'megaPass']);
  v = S.senzaSuono(v, 'mio:abc'); assert.ok(!JSON.stringify(v).includes('mio:abc')); assert.equal(S.scelto(v, 'smash'), 'smash-lui'); assert.equal(S.scelto(v, 'megaPass'), 'mega-pass-classic');
});
test('assegnare un suono dell’app non passa dall’elenco dei propri', () => { const v = S.iniziali(); assert.equal(S.assegna(v, 'smash', 'bruh'), v); });
