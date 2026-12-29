// Forma dei dati, migrazioni, ZIP, backup, riconoscimento dei file.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { BackupNonValido, creaBackup, FORMATO, leggiBackup } from '../../sito/js/nucleo/backup.js';
import { conta } from '../../sito/js/nucleo/conteggi.js';
import * as Lobby from '../../sito/js/nucleo/lobby.js';
import * as Scelte from '../../sito/js/nucleo/scelte.js';
import { daCapo, emoji, icona, migra, PULISCI, pulisciTutto, SchemaFuturo } from '../../sito/js/nucleo/schema.js';
import * as Board from '../../sito/js/nucleo/soundboard.js';
import { guadagnoPer, impronta, misura, nomeDaFile, riconosci } from '../../sito/js/nucleo/suono-file.js';
import * as Turni from '../../sito/js/nucleo/turni.js';
import { apriZip, crc32, creaZip, ZipNonValido } from '../../sito/js/nucleo/zip.js';

const suoni = new URL('../../sito/suoni/', import.meta.url), byte = (f) => new Uint8Array(readFileSync(new URL(f, suoni))), testo = (t) => new TextEncoder().encode(t);

test('i dati di partenza sono già puliti', () => assert.deepEqual(pulisciTutto(daCapo()), daCapo()));
test('dati qualsiasi non fanno cadere l’app: escono sempre documenti validi', () => {
  const mostri = [null, undefined, 7, 'x', [], {}, [null], { elenco: 'no' }, { configurazioni: [{}, null, { id: 1 }] }, { partite: [{ id: 'a', giri: [null], giocatori: [{}] }] }, { lobby: [{ id: 'a', azioni: [{}], persone: 4 }] }, { smash: -4, pass: NaN, ultime: [{ tipo: 'smash' }] }, { volume: 'forte', soglia: 1e9, tema: 'viola' }];
  for (const m of mostri) { const d = pulisciTutto(Object.fromEntries(Object.keys(daCapo()).map((k) => [k, m]))); assert.deepEqual(pulisciTutto(d), d); assert.ok(d.soundboard.configurazioni.length >= 1); assert.ok(Board.attiva(d.soundboard).pagine.length >= 1); }
  const i = PULISCI.impostazioni({ volume: 9, soglia: 5, tema: 'viola', mega: false }); assert.deepEqual([i.volume, i.soglia, i.tema, i.mega], [1, 300, 'neon', false]);
});
test('una partita e una lobby vere passano intatte', () => {
  const g = ['anna', 'bruno'].map((n, i) => ({ id: n, nome: n, colore: i })); let p = Turni.inizia(Turni.nuova({ id: 'p', quando: 5, giocatori: g, segreta: true }), 'g1'); p = Turni.vota(Turni.pronto(p), { giro: 'g1', chi: 'anna', voto: 'smash' }); let l = Lobby.inizia(Lobby.nuova({ id: 'l', quando: 5, persone: g })); l = Lobby.registra(l, { id: 'a1', chi: 'anna', tipo: 'megaPass', quando: 9 }); l = Lobby.annulla(l, 'a1');
  assert.deepEqual(PULISCI.turni({ aperta: 'p', partite: [p] }), { aperta: 'p', partite: [p] }); assert.deepEqual(PULISCI.lobby({ aperta: null, lobby: [l] }), { aperta: null, lobby: [l] });
});
test('una partita rovinata non resta bloccata: qualcuno tocca sempre, oppure il giro è chiuso', () => { const p = PULISCI.turni({ partite: [{ id: 'p', stato: 'in corso', giocatori: [{ id: 'a', nome: 'A' }, { id: 'b', nome: 'B' }], giri: [{ id: 'g', voti: { a: 'smash', z: 'pass' } }], tocca: 'zoe' }] }).partite[0]; assert.equal(p.tocca, 'b'); assert.deepEqual(p.giri[0].voti, { a: 'smash' }); const q = PULISCI.turni({ partite: [{ id: 'p', stato: 'in corso', giocatori: [{ id: 'a', nome: 'A' }], giri: [{ id: 'g', voti: { a: 'smash' } }], tocca: null }] }).partite[0]; assert.equal(q.giri[0].chiuso, true); });
test('riferimenti a suoni che non esistono più: tornano all’originale o restano vuoti', () => { const d = daCapo(); d.voci = Scelte.assegna(d.voci, 'smash', 'mio:sparito'); d.soundboard = Board.cambiaPulsante(d.soundboard, 'meme', 'meme-p0-0', { suono: 'mio:sparito' }); const p = pulisciTutto(d); assert.equal(Scelte.scelto(p.voci, 'smash'), 'smash-lui'); assert.equal(Board.trova(p.soundboard, 'meme-p0-0').pulsante.suono, 'bruh'); });
test('due pulsanti con lo stesso identificativo: ne resta uno', () => { const p = { id: 'a', suono: 'pop', originale: 'pop' }, s = PULISCI.soundboard({ configurazioni: [{ id: 'c', pagine: [{ id: 'p1', pulsanti: [p, p] }, { id: 'p2', pulsanti: [p] }] }] }, new Set()); assert.equal(s.configurazioni[0].pagine.flatMap((x) => x.pulsanti).length, 1); });
test('emoji e icone', () => { assert.equal(emoji(' 😂😂'), '😂'); assert.equal(emoji('👩‍👩‍👦'), '👩‍👩‍👦'); assert.equal(emoji('🇮🇹'), '🇮🇹'); for (const x of ['', 'ciao', '5', '<b>', null]) assert.equal(emoji(x), null); assert.equal(icona('emoji:🔥'), 'emoji:🔥'); assert.equal(icona('bomba'), 'bomba'); assert.equal(icona('emoji:abc'), null); assert.equal(icona('<svg>'), null); });
test('un’emoji come icona si legge anche dove manca Intl.Segmenter (Firefox fino alla 124): prima lì i dati non si aprivano', () => { const S = Intl.Segmenter; try { delete Intl.Segmenter; assert.equal(Intl.Segmenter, undefined); assert.equal(icona('emoji:👩‍👩‍👦'), 'emoji:👩‍👩‍👦'); assert.equal(emoji(' 🏳️‍🌈🔥'), '🏳️‍🌈'); const d = daCapo(); d.soundboard = Board.cambiaPulsante(d.soundboard, 'meme', 'meme-p0-0', { icona: 'emoji:🇮🇹' }); assert.equal(Board.trova(pulisciTutto(d).soundboard, 'meme-p0-0').pulsante.icona, 'emoji:🇮🇹'); } finally { Object.defineProperty(Intl, 'Segmenter', { value: S, writable: true, configurable: true }); } });

test('migrazioni: un passo alla volta, senza toccare i dati di partenza', () => {
  // Migrazioni finte: la 1.0.0 è la prima versione e quelle vere non esistono ancora. Si prova il meccanismo.
  const migrazioni = { 1: (d) => { d.a.push(2); return d; }, 2: (d) => ({ ...d, b: d.a.length }) }, prima = { a: [1] }; assert.deepEqual(migra(prima, 1, { arrivo: 3, migrazioni }), { a: [1, 2], b: 2 }); assert.deepEqual(prima, { a: [1] });
  assert.throws(() => migra(prima, 4, { arrivo: 3, migrazioni }), SchemaFuturo); assert.throws(() => migra(prima, 1, { arrivo: 9, migrazioni }), /Manca la migrazione/); assert.throws(() => migra(prima, 'x'), /non valido/);
});

test('ZIP: ciò che si scrive si rilegge', async () => { const f = [{ nome: 'a.txt', dati: testo('ciao') }, { nome: 'audio/è un suono.mp3', dati: byte('pop.mp3') }, { nome: 'vuoto', dati: new Uint8Array() }], z = await apriZip(new Blob(creaZip(f))); assert.deepEqual(z.nomi, f.map((x) => x.nome)); for (const x of f) assert.deepEqual(await z.leggi(x.nome), x.dati); });
test('ZIP: lo apre anche un altro programma, e noi apriamo quelli compressi da altri', async () => {
  const d = mkdtempSync(join(tmpdir(), 'smash-')), f = join(d, 'a.zip'), g = join(d, 'b.zip'); writeFileSync(f, Buffer.concat(creaZip([{ nome: 'smash.json', dati: testo('{"è":1}') }])));
  const py = 'import zipfile,sys\nz=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; t=z.read("smash.json")\nw=zipfile.ZipFile(sys.argv[2],"w",zipfile.ZIP_DEFLATED); w.writestr("smash.json",t*400); w.close(); print(len(t))';
  assert.equal(execFileSync('python3', ['-c', py, f, g], { encoding: 'utf8' }).trim(), String(testo('{"è":1}').length)); const z = await apriZip(new Blob([readFileSync(g)])); assert.equal(new TextDecoder().decode(await z.leggi('smash.json')), '{"è":1}'.repeat(400));
});
test('ZIP rovinati, a metà o finti: un messaggio, mai un blocco', async () => { const b = new Uint8Array(await new Blob(creaZip([{ nome: 'a', dati: testo('contenuto importante') }])).arrayBuffer()); await assert.rejects(apriZip(new Blob([b.slice(0, 40)])), ZipNonValido); await assert.rejects(apriZip(new Blob(['non sono uno zip'])), ZipNonValido); const r = b.slice(); r[35] ^= 255; await assert.rejects((await apriZip(new Blob([r]))).leggi('a'), ZipNonValido); await assert.rejects((await apriZip(new Blob([b]))).leggi('b'), ZipNonValido); await assert.rejects((await apriZip(new Blob([b]))).leggi('a', 3), ZipNonValido); assert.equal(crc32(testo('123456789')), 0xcbf43926); });

async function conSuono() { const dati = byte('bruh.mp3'), d = daCapo(), s = { id: 'abc', nome: 'Mio bruh', tipo: 'audio/mpeg', byte: dati.length, durata: 1.3, sha: await impronta(dati), creato: 10, guadagno: 1.2, onda: [1, 2, 3] }; d.suoni = { elenco: [s] }; d.voci = Scelte.assegna(d.voci, 'pass', 'mio:abc'); d.conteggi = conta(d.conteggi, 'smash', 7); d.soundboard = Board.cambiaPulsante(d.soundboard, 'meme', 'meme-p0-1', { suono: 'mio:abc', nome: 'Ehi', colore: 7 }); return { d, dati }; }
test('backup: andata e ritorno, audio compresi', async () => { const { d, dati } = await conSuono(), b = creaBackup({ dati: d, audio: new Map([['abc', dati.buffer.slice(dati.byteOffset, dati.byteOffset + dati.length)]]), versione: '1.0.0', quando: new Date(2026, 11, 28) }), r = await leggiBackup(b); assert.deepEqual(r.dati, d); assert.deepEqual(new Uint8Array(r.audio.get('abc')), dati); assert.deepEqual(r.saltati, []); assert.equal(r.versione, '1.0.0'); });
test('backup con un audio rovinato: si salta quello e il resto entra', async () => { const { d, dati } = await conSuono(), rotto = dati.slice(); rotto[500] ^= 255; const r = await leggiBackup(creaBackup({ dati: d, audio: new Map([['abc', rotto.buffer]]), versione: '1', quando: new Date() })); assert.deepEqual(r.saltati, ['Mio bruh']); assert.equal(r.dati.suoni.elenco.length, 0); assert.equal(r.dati.conteggi.smash, 1); assert.equal(Scelte.scelto(r.dati.voci, 'pass'), 'pass-lui'); assert.equal(Board.trova(r.dati.soundboard, 'meme-p0-1').pulsante.suono, 'wow'); });
test('dati e backup della 1.0.0, che non conosceva la lobby su più telefoni: tutto il resto è identico, la parte nuova parte vuota', async () => {
  const { d, dati } = await conSuono(), { online, ...vecchi } = d, atteso = { ...vecchi, online: daCapo().online }; assert.equal(online.stanze.length, 0); assert.deepEqual(pulisciTutto(vecchi), atteso);
  const r = await leggiBackup(creaBackup({ dati: vecchi, audio: new Map([['abc', dati.slice().buffer]]), versione: '1.0.0', quando: new Date() })); assert.deepEqual(r.dati, atteso); assert.deepEqual(r.saltati, []);
});
test('backup di altri o del futuro: rifiutati con una spiegazione', async () => {
  const con = (x) => new Blob(creaZip([{ nome: 'smash.json', dati: testo(typeof x === 'string' ? x : JSON.stringify(x)) }]));
  await assert.rejects(leggiBackup(new Blob(['ciao'])), BackupNonValido); await assert.rejects(leggiBackup(new Blob(creaZip([{ nome: 'x', dati: testo('1') }]))), /non è un backup/); await assert.rejects(leggiBackup(con('{rotto')), /rovinati/); await assert.rejects(leggiBackup(con({ format: 'altro' })), /non è un backup/); await assert.rejects(leggiBackup(con({ format: FORMATO, schema: 99, dati: {} })), /più nuova/); assert.deepEqual((await leggiBackup(con({ format: FORMATO, schema: 1, dati: {} }))).dati, daCapo());
});

test('si riconosce il tipo di un file dal contenuto', () => { const con = (...b) => new Uint8Array([...b, ...Array(16).fill(0)]), t = (s, da = 0) => { const b = new Uint8Array(20); [...s].forEach((c, i) => { b[da + i] = c.charCodeAt(0); }); return b; }; assert.equal(riconosci(byte('pop.mp3')).nome, 'MP3'); assert.equal(riconosci(t('OggS')).est, 'ogg'); assert.equal(riconosci(t('fLaC')).est, 'flac'); assert.equal(riconosci(t('ftypM4A ', 4)).est, 'm4a'); const w = t('RIFF'); [...'WAVE'].forEach((c, i) => { w[8 + i] = c.charCodeAt(0); }); assert.equal(riconosci(w).est, 'wav'); assert.equal(riconosci(con(0xff, 0xf1)).est, 'aac'); assert.equal(riconosci(con(0x89, 0x50, 0x4e, 0x47)), null); assert.equal(riconosci(testo('<html><body>ciao</body>')), null); assert.equal(riconosci(new Uint8Array(3)), null); });
test('nomi dai file', () => { assert.equal(nomeDaFile('mio_suono-finale(1).mp3'), 'Mio suono finale (1)'); assert.equal(nomeDaFile('C:\\x\\Ciao.WAV'), 'Ciao'); assert.equal(nomeDaFile('.mp3'), 'Il mio suono'); assert.equal(nomeDaFile(undefined), 'Il mio suono'); assert.ok(nomeDaFile('a'.repeat(99)).length <= 40); });
test('misure: il silenzio in testa si salta, il volume si pareggia senza superare il massimo', () => {
  const f = 44100, onda = new Float32Array(f); for (let i = f * 0.3; i < f; i++) onda[i] = 0.05 * Math.sin(i * 0.06); const m = misura([onda], f); assert.ok(Math.abs(m.inizio - 0.297) < 0.003, String(m.inizio)); assert.equal(m.onda.length, 48); assert.ok(guadagnoPer(m) > 3); const forte = misura([onda.map((x) => x * 19)], f); assert.ok(guadagnoPer(forte) * forte.picco <= 0.98); assert.equal(guadagnoPer({ picco: 0, forza: 0 }), 1); assert.equal(misura([new Float32Array(100)], f).inizio, 0);
});
