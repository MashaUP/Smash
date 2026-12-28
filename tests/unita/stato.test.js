// Il salvataggio, con un IndexedDB vero nel comportamento ma in memoria (fake-indexeddb). Con quello del browser si prova in tests/e2e.
import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Archivio } from '../../sito/js/dati/archivio.js';
import * as Miei from '../../sito/js/dati/miei-suoni.js';
import { Stato } from '../../sito/js/dati/stato.js';
import { conta, totale } from '../../sito/js/nucleo/conteggi.js';
import * as Scelte from '../../sito/js/nucleo/scelte.js';
import { daCapo, SCHEMA, SchemaFuturo } from '../../sito/js/nucleo/schema.js';
import * as Board from '../../sito/js/nucleo/soundboard.js';

let n = 0; const nome = () => `prova-${++n}`, apri = async (nm, canale = null) => { const s = new Stato({ archivio: await Archivio.apri({ nome: nm }), canale }); await s.carica(); return s; };
const premi = (s, t = 'smash') => s.cambia({ conteggi: (c) => conta(c, t, 1000) }), file = (sha, x = 1) => ({ nome: 'File', tipo: 'audio/mpeg', byte: 3, durata: 1, sha: sha.repeat(64), guadagno: 1, onda: [1], dati: new Uint8Array([x, 2, 3]).buffer });

test('ciò che si cambia si ritrova riaprendo', async () => { const nm = nome(), a = await apri(nm); for (let i = 0; i < 50; i++) premi(a, i % 5 ? 'smash' : 'megaPass'); a.cambia({ impostazioni: (i) => ({ ...i, tema: 'festa' }) }); await a.svuota(); a.archivio.chiudi(); const b = await apri(nm); assert.deepEqual([b.leggi('conteggi').smash, b.leggi('conteggi').megaPass, b.leggi('impostazioni').tema], [40, 10, 'festa']); });
test('in memoria cambia subito, prima di essere scritto', async () => { const a = await apri(nome()); premi(a); assert.equal(a.leggi('conteggi').smash, 1); });
test('una modifica che non cambia niente non scrive e non avvisa', async () => { const a = await apri(nome()); let volte = 0; a.ascolta(() => volte++); a.cambia({ soundboard: (s) => s }); assert.equal(volte, 0); assert.equal(a.coda.length, 0); });
test('due schede aperte che premono insieme: non si perde niente', async () => { const nm = nome(), [a, b] = [await apri(nm), await apri(nm)]; for (let i = 0; i < 40; i++) { premi(a); premi(b, 'pass'); if (i % 7 === 0) await new Promise((r) => setTimeout(r)); } await a.svuota(); await b.svuota(); await a.svuota(); const c = await apri(nm); assert.deepEqual([c.leggi('conteggi').smash, c.leggi('conteggi').pass], [40, 40]); assert.equal(totale(c.leggi('conteggi')), 80); });
test('l’avviso di un’altra scheda arriva a metà di una scrittura: non si perde niente, da nessuna delle due parti', async () => {
  const nm = nome(), canale = { postMessage() {} }, a = await apri(nm, canale), b = await apri(nm), vero = a.archivio.scrivi.bind(a.archivio), poco = () => new Promise((r) => setTimeout(r, 15));
  premi(b, 'pass'); await b.svuota(); // b ha scritto, ma l'avviso ad a arriva solo adesso, mentre a sta scrivendo
  a.archivio.scrivi = async (...x) => { canale.onmessage({ data: { tipo: 'scritto', rev: { conteggi: b.rev.conteggi } } }); await poco(); return vero(...x); };
  premi(a); await a.svuota(); await poco(); a.archivio.scrivi = vero; const c = await apri(nm); assert.deepEqual([c.leggi('conteggi').smash, c.leggi('conteggi').pass], [1, 1], 'salvati'); assert.deepEqual([a.leggi('conteggi').smash, a.leggi('conteggi').pass], [1, 1], 'sullo schermo di a');
});
test('un avviso arrivato mentre si scriveva si recupera dopo: lo schermo non resta indietro', async () => {
  const nm = nome(), canale = { postMessage() {} }, a = await apri(nm, canale), b = await apri(nm), vero = a.archivio.scrivi.bind(a.archivio), poco = () => new Promise((r) => setTimeout(r, 15));
  a.archivio.scrivi = async (...x) => { const r = await vero(...x); premi(b, 'pass'); await b.svuota(); canale.onmessage({ data: { tipo: 'scritto', rev: { conteggi: b.rev.conteggi } } }); await poco(); return r; };
  premi(a); await a.svuota(); a.archivio.scrivi = vero; await poco(); assert.deepEqual([a.leggi('conteggi').smash, a.leggi('conteggi').pass], [1, 1]);
});
test('due schede con gli avvisi veri, duecento pressioni a tempi diversi: i conti tornano in entrambe', async () => {
  const nm = nome(), a = await apri(nm, new BroadcastChannel(nm)), b = await apri(nm, new BroadcastChannel(nm)), raffica = async (s, t, ms) => { for (let i = 0; i < 100; i++) { premi(s, t); await new Promise((r) => setTimeout(r, ms[i % ms.length])); } };
  await Promise.all([raffica(a, 'smash', [0, 1, 3, 2]), raffica(b, 'pass', [2, 0, 1, 4, 1])]); await a.svuota(); await b.svuota(); const conti = (s) => [s.leggi('conteggi').smash, s.leggi('conteggi').pass];
  for (let i = 0; i < 60 && (String(conti(a)) !== '100,100' || String(conti(b)) !== '100,100'); i++) await new Promise((r) => setTimeout(r, 10));
  const c = await apri(nm); a.canale.close(); b.canale.close(); assert.deepEqual([conti(c), conti(a), conti(b)], [[100, 100], [100, 100], [100, 100]]);
});
test('due schede si aggiornano a vicenda', async () => { const nm = nome(), a = await apri(nm, new BroadcastChannel(nm)), b = await apri(nm, new BroadcastChannel(nm)); a.cambia({ impostazioni: (i) => ({ ...i, tema: 'arcade' }) }); await a.svuota(); for (let i = 0; i < 40 && b.leggi('impostazioni').tema !== 'arcade'; i++) await new Promise((r) => setTimeout(r, 10)); assert.equal(b.leggi('impostazioni').tema, 'arcade'); a.canale.close(); b.canale.close(); });
test('audio: si salva, non si duplica, si sostituisce, si elimina senza lasciare buchi', async () => {
  const nm = nome(), a = await apri(nm), r = await Miei.salva(a, file('a'), 'Mio'); assert.equal(r.giaCera, false); const due = await Miei.salva(a, file('a'), 'Altro nome'); assert.deepEqual([due.id, due.giaCera, a.leggi('suoni').elenco.length], [r.id, true, 1]);
  a.cambia({ voci: (v) => Scelte.assegna(v, 'smash', Scelte.mio(r.id)), soundboard: (s) => Board.cambiaPulsante(s, 'meme', 'meme-p0-0', { suono: Scelte.mio(r.id) }) }); assert.deepEqual(Miei.usi(a, r.id).voci, ['smash']); assert.equal(Miei.usi(a, r.id).pulsanti.length, 1);
  await Miei.sostituisci(a, r.id, file('b', 9)); assert.equal(new Uint8Array(await a.audio(r.id))[0], 9); assert.equal(Miei.trova(a, r.id).nome, 'Mio'); await Miei.elimina(a, r.id); assert.equal(await a.audio(r.id), undefined);
  const b = await apri(nm); assert.equal(b.leggi('suoni').elenco.length, 0); assert.equal(Scelte.scelto(b.leggi('voci'), 'smash'), 'smash-lui'); assert.equal(Board.trova(b.leggi('soundboard'), 'meme-p0-0').pulsante.suono, 'bruh');
});
test('spazio finito durante un’importazione: resta tutto com’era', async () => { const a = await apri(nome()); premi(a); await a.svuota(); const vero = a.archivio.scrivi; a.archivio.scrivi = async () => { throw new DOMException('pieno', 'QuotaExceededError'); }; await assert.rejects(Miei.salva(a, file('c'), 'X'), { name: 'QuotaExceededError' }); assert.equal(a.leggi('suoni').elenco.length, 0); assert.equal(a.leggi('conteggi').smash, 1); a.archivio.scrivi = vero; assert.equal((await Miei.salva(a, file('c'), 'X')).giaCera, false); });
test('scrittura fallita: lo dice, tiene le modifiche e le riscrive appena può', async () => { const nm = nome(), a = await apri(nm), vero = a.archivio.scrivi; a.archivio.scrivi = async () => { throw new DOMException('pieno', 'QuotaExceededError'); }; premi(a); await a.svuota(); assert.equal(a.guasto, 'pieno'); assert.equal(a.leggi('conteggi').smash, 1); a.archivio.scrivi = vero; premi(a); await a.svuota(); assert.equal(a.guasto, null); clearTimeout(a.riprova); assert.equal((await apri(nm)).leggi('conteggi').smash, 2); });
test('una modifica fatta mentre si salva un audio non si perde e non si conta due volte', async () => { const nm = nome(), a = await apri(nm); premi(a); const p = Miei.salva(a, file('d'), 'X'); premi(a); await new Promise((r) => setTimeout(r)); premi(a); await p; await a.svuota(); assert.equal(a.leggi('conteggi').smash, 3); const b = await apri(nm); assert.equal(b.leggi('conteggi').smash, 3); assert.equal(b.leggi('suoni').elenco.length, 1); });
test('aggiornamento dei dati: si migra una volta e i vecchi restano da parte', async () => {
  const nm = nome(), a = await apri(nm); premi(a); await a.svuota(); a.archivio.chiudi(); const migrazioni = { [SCHEMA]: (d) => { d.conteggi.pass = 77; return d; } }, x = await Archivio.apri({ nome: nm }), r = await x.leggiTutto({ schema: SCHEMA + 1, migrazioni }); assert.deepEqual([r.dati.conteggi.smash, r.dati.conteggi.pass], [1, 77]); assert.equal((await x.leggi('_prima')).dati.conteggi.pass, 0);
  const y = await x.leggiTutto({ schema: SCHEMA + 1, migrazioni: { [SCHEMA]: () => assert.fail('rifatta') } }); assert.equal(y.dati.conteggi.pass, 77); await assert.rejects(x.leggiTutto({ schema: SCHEMA }), SchemaFuturo); assert.equal((await x.leggi('conteggi')).dati.pass, 77);
});
test('una migrazione che si rompe non tocca niente', async () => { const nm = nome(), a = await apri(nm); premi(a); await a.svuota(); const m = { [SCHEMA]: () => { throw new Error('ahi'); } }; await assert.rejects(a.archivio.leggiTutto({ schema: SCHEMA + 1, migrazioni: m }), /ahi/); const b = await apri(nm); assert.equal(b.leggi('conteggi').smash, 1); });
test('schede e file spaiati si sistemano all’avvio', async () => { const nm = nome(), a = await apri(nm), r = await Miei.salva(a, file('e'), 'X'); a.cambia({ voci: (v) => Scelte.assegna(v, 'smash', Scelte.mio(r.id)) }); await a.svuota(); const t = a.archivio.db.transaction('audio', 'readwrite'); t.objectStore('audio').delete(r.id); t.objectStore('audio').put(new ArrayBuffer(4), 'orfano'); await new Promise((ok) => { t.oncomplete = ok; }); const b = await apri(nm); assert.equal(b.leggi('suoni').elenco.length, 0); assert.equal(Scelte.scelto(b.leggi('voci'), 'smash'), 'smash-lui'); assert.equal(await b.audio('orfano'), undefined); });
test('ripristinare un backup sostituisce tutto in un colpo', async () => { const nm = nome(), a = await apri(nm); premi(a); await Miei.salva(a, file('f'), 'Vecchio'); const d = daCapo(); d.conteggi = conta(d.conteggi, 'pass', 5); d.suoni = { elenco: [{ id: 'nuovo', nome: 'N', tipo: 'audio/mpeg', byte: 1, durata: 1, sha: '9'.repeat(64), creato: 1, guadagno: 1, onda: [] }] }; await a.sostituisci(d, new Map([['nuovo', new ArrayBuffer(5)]])); const b = await apri(nm); assert.deepEqual([b.leggi('conteggi').smash, b.leggi('conteggi').pass, b.leggi('suoni').elenco[0].id], [0, 1, 'nuovo']); assert.equal((await b.audio('nuovo')).byteLength, 5); });
test('senza memoria si gioca lo stesso, e lo si dice', async () => { const a = new Stato(); await a.carica(); premi(a); assert.equal(a.leggi('conteggi').smash, 1); assert.equal(a.guasto, 'memoria'); const r = await Miei.salva(a, file('g'), 'X'); assert.equal((await a.audio(r.id)).byteLength, 3); });
