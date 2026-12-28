import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Assente, Deposito } from '../../sito/js/audio/deposito.js';

const buffer = (n = 480) => ({ length: n, numberOfChannels: 1, sampleRate: 48000, duration: n / 48000, copyFromChannel: (x) => x.fill(0.5) });
const deposito = (o = {}) => new Deposito({ contesto: { decodeAudioData: async () => buffer(o.lungo) }, leggiMio: async () => ({ dati: new ArrayBuffer(8), guadagno: 0.7 }), ...o });

test('un suono si decodifica una volta sola, anche se lo chiedono in dieci', async () => { let n = 0; const d = deposito({ contesto: { decodeAudioData: async () => { n++; return buffer(); } } }); const r = await Promise.all(Array.from({ length: 10 }, () => d.prepara('mio:a'))); assert.equal(n, 1); assert.ok(r.every((x) => x === r[0])); assert.equal(d.subito('mio:a').guadagno, 0.7); });
test('un decodificatore che non risponde non lascia il suono in attesa per sempre, e si può riprovare', async () => { let muto = true; const d = deposito({ attesa: 20, contesto: { decodeAudioData: () => (muto ? new Promise(() => {}) : Promise.resolve(buffer())) } }); await assert.rejects(d.prepara('mio:a'), /nessuna risposta/); assert.equal(d.subito('mio:a'), null); muto = false; await d.prepara('mio:a'); assert.ok(d.subito('mio:a')); });
test('una rete che non risponde: stesso limite', async () => { const vero = globalThis.fetch; globalThis.fetch = () => new Promise(() => {}); try { await assert.rejects(deposito({ attesa: 20 }).prepara('bruh'), /nessuna risposta/); } finally { globalThis.fetch = vero; } });
test('un suono che non esiste è «assente», non «rovinato»', async () => { await assert.rejects(deposito().prepara('inventato'), Assente); await assert.rejects(deposito({ leggiMio: async () => null }).prepara('mio:x'), Assente); });
test('oltre il limite di memoria si dimentica l’importato usato da più tempo, mai quello appena chiesto', async () => { const d = deposito({ massimo: 4000, lungo: 480 }); for (const s of ['mio:a', 'mio:b', 'mio:c']) { await d.prepara(s); await new Promise((r) => setTimeout(r, 3)); } assert.equal(d.subito('mio:a'), null); assert.ok(d.subito('mio:b') && d.subito('mio:c')); });
test('eliminato mentre si caricava: non torna dentro', async () => { let via; const d = deposito({ contesto: { decodeAudioData: () => new Promise((ok) => { via = () => ok(buffer()); }) } }); const p = d.prepara('mio:a'); await new Promise((r) => setTimeout(r, 5)); d.dimentica('mio:a'); via(); await p; assert.equal(d.subito('mio:a'), null); });
