import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { eWebhook, manda, messaggio, testoPerDiscord } from '../../scripts/annuncio.mjs';
import { codice, PUBBLICA, scegli } from '../../scripts/apk.mjs';

const R = { tagName: 'v1.2.0', name: 'Smash! 1.2.0', body: 'Più suoni.', url: 'https://github.com/MashaUP/Smash/releases/tag/v1.2.0', assets: [{ name: 'Smash.apk', size: 1890000 }, { name: 'Smash.apk.sha256' }] };
test('il numero di versione per Android cresce sempre, nell’ordine giusto', () => { const v = ['0.9.9', '1.0.0', '1.0.1', '1.1.0', '1.10.0', '1.99.99', '2.0.0', '12.3.4'].map(codice); assert.deepEqual(v, [...v].sort((a, b) => a - b)); assert.equal(new Set(v).size, v.length); assert.equal(codice('1.0.0'), 10000); for (const x of ['1.0', '1.100.0', '1.0.100', 'x.y.z', '-1.0.0']) assert.throws(() => codice(x)); });
test('annuncio: sito, APK solo se c’è, nessuna menzione possibile', () => {
  const m = messaggio(R, 'MashaUP/Smash'), c = m.embeds[0].fields; assert.match(c[0].value, /https:\/\/mashaup\.github\.io\/Smash\//); assert.match(c[1].value, /releases\/download\/v1\.2\.0\/Smash\.apk\), 1,9 MB/); assert.deepEqual(m.allowed_mentions, { parse: [] });
  assert.equal(messaggio({ ...R, assets: [] }, 'MashaUP/Smash').embeds[0].fields.length, 1);
});
test('annuncio: testo ripulito, e se è lungo si taglia alla fine di una riga', () => { assert.equal(testoPerDiscord('<b>Ciao</b>\r\n\n\n\n#### Titolo'), 'Ciao\n\n**Titolo**'); const l = testoPerDiscord(Array.from({ length: 200 }, (_, i) => `Riga numero ${i}`).join('\n'), 'https://x'), [testo, dopo] = l.split('\n\n'), righe = testo.split('\n'); assert.equal(dopo, '[Continua a leggere](https://x)'); assert.equal(righe.at(-1), `Riga numero ${righe.length - 1}`); assert.ok(l.length < 1600); });
test('annuncio: aspetta quando Discord lo chiede, non ripete dopo un errore', async () => {
  const risposte = [{ status: 429, headers: new Headers({ 'retry-after': '2' }) }, { status: 204, headers: new Headers() }], attese = []; let n = 0;
  assert.equal((await manda({}, 'https://x', { prendi: async () => risposte[n++], aspetta: async (s) => { attese.push(s); } })).bene, true); assert.deepEqual(attese, [2]); assert.equal(n, 2);
  n = 0; const e = await manda({}, 'https://x', { prendi: async () => { n++; return { status: 500, headers: new Headers() }; } }); assert.equal(e.bene, false); assert.equal(n, 1); assert.match((await manda({}, 'https://x', { prendi: async () => { throw new TypeError('rete'); } })).perche, /Guarda nel canale/); assert.match((await manda({}, 'https://x', { prendi: async () => ({ status: 404, headers: new Headers() }) })).perche, /webhook/);
});
test('si riconosce solo un vero webhook di Discord', () => { assert.ok(eWebhook('https://discord.com/api/webhooks/123/abc-D_e')); for (const u of ['http://discord.com/api/webhooks/1/a', 'https://discord.com.example/api/webhooks/1/a', 'https://discord.com/channels/1/2', '']) assert.ok(!eWebhook(u), u); });
const WORKFLOW = new URL('../../.github/workflows/', import.meta.url), leggi = (f) => readFileSync(new URL(f, WORKFLOW), 'utf8');
test('workflow: prima di installare un pacchetto si aggiorna l’elenco, che sui server di GitHub è vecchio (se no: 404, codice 100)', () => {
  let trovati = 0; for (const f of readdirSync(WORKFLOW)) for (const passo of leggi(f).split(/\n {6}- /)) if (passo.includes('apt-get install')) { trovati++; assert.ok(passo.includes('apt-get update') && passo.indexOf('apt-get update') < passo.indexOf('apt-get install'), `${f}: manca «apt-get update» prima di «${passo.split('\n')[0]}»`); }
  assert.ok(trovati > 0);
});
test('workflow: l’APK si costruisce a ogni push su main, e la release mette tra i suoi file quello costruito per il suo tag', () => {
  const apk = leggi('apk.yml'), release = leggi('release.yml'), app = (t) => [...t.matchAll(/uses: actions\/(\w+)-artifact@v\d+\n {8}with:\n {10}name: app-android\n {10}path: (\S+)/g)].map((m) => `${m[1]} ${m[2]}`);
  assert.match(apk, /\non:\n {2}push:\n {4}branches: \[main\]\n/); assert.match(release, /uses: \.\/\.github\/workflows\/apk\.yml\n {4}with:\n {6}ref: \$\{\{ needs\.controlli\.outputs\.tag \}\}\n {4}secrets: inherit/);
  assert.deepEqual(app(apk), ['upload dist/Smash.apk*', 'download dist']); assert.deepEqual(app(release), ['download dist']); assert.match(release, /gh release upload "\$TAG" dist\/Smash\.apk dist\/Smash\.apk\.sha256 --clobber/); // stesso nome da una parte e dall'altra, o la release resta senza APK
});
test('APK: tra le piattaforme installate si usa quella dichiarata, mai una beta o un’estensione', () => {
  const github = ['android-34', 'android-34-ext10', 'android-34-ext8', 'android-35', 'android-35-ext14', 'android-36', 'android-36-ext19', 'android-36.1', 'android-37.0', 'android-37.2', 'android-37.2-beta1', 'android-37.2-beta3']; // com'erano sul server il 29/11/2026
  for (const l of [github, [...github].reverse()]) { assert.equal(scegli(l, 'android-35'), 'android-35'); assert.equal(scegli(l.filter((n) => !n.startsWith('android-35')), 'android-35'), 'android-37.2'); assert.equal(scegli(l), 'android-37.2'); }
  assert.equal(scegli(['android-9', 'android-23', 'android-10']), 'android-23'); assert.equal(scegli(['35.0.1', '36.0.0-rc1', '36.0.0', '9.0.0']), '36.0.0'); assert.equal(scegli(['android-37.2-beta3']), undefined);
});
test('firma: la chiave del progetto è quella di sempre, git non la scarta e non la tocca', () => {
  const radice = (f) => new URL(`../../${f}`, import.meta.url), ignora = readFileSync(radice('.gitignore'), 'utf8').split('\n');
  assert.equal(createHash('sha256').update(readFileSync(radice(PUBBLICA.file))).digest('hex'), 'bdb361f18fa635817be3093168a4f5ce88202623a9265112de1e3e22b275c517', 'con un’altra chiave chi ha già l’app non può aggiornarla'); assert.ok(ignora.indexOf(`!${PUBBLICA.file}`) > ignora.indexOf('*.jks')); assert.match(readFileSync(radice('.gitattributes'), 'utf8'), /^\*\.jks binary$/m);
});
test('cambiare solo links.json, per esempio per accendere la lobby, non ferma il controllo; cambiare versione, regole o un file del sito sì', () => {
  const t = mkdtempSync(join(tmpdir(), 'smash-')), qui = (f) => join(t, f), controlla = () => spawnSync(process.execPath, [qui('scripts/prepara.mjs'), '--controlla'], { encoding: 'utf8' }), dentro = (f, da, a, che) => { const prima = readFileSync(qui(f), 'utf8'); assert.ok(prima.includes(da), `${f}: ${da}`); writeFileSync(qui(f), prima.replace(da, a)); const x = controlla(); writeFileSync(qui(f), prima); assert.equal(x.status, 1, che); };
  try {
    for (const f of ['scripts/prepara.mjs', 'firebase', 'sito', 'version.json', 'links.json', 'package.json']) cpSync(new URL(`../../${f}`, import.meta.url), qui(f), { recursive: true }); assert.equal(controlla().status, 0);
    const l = JSON.parse(readFileSync(qui('links.json'), 'utf8')); l.revision++; l.online = { apiKey: `AIza${'x'.repeat(35)}`, databaseURL: 'https://altro-default-rtdb.europe-west1.firebasedatabase.app' }; l.links.kofi.label = 'Altro nome'; writeFileSync(qui('links.json'), JSON.stringify(l)); const x = controlla(); assert.equal(x.status, 0, x.stderr); assert.match(x.stdout, /più nuovo dei valori di riserva/);
    dentro('version.json', '"notes": [', '"notes": ["Una in più",', 'le novità dentro l’app'); dentro('sito/js/avvio.js', 'import', ' import', 'un file cambiato senza rifare l’elenco'); dentro('sito/js/piattaforma/versione.js', 'export const VERSIONE = \'', 'export const VERSIONE = \'9', 'la versione scritta a mano'); dentro('firebase/regole.mjs', "'newData.val() == now'", "'newData.isNumber()'", 'le regole da incollare');
    assert.equal(spawnSync(process.execPath, [qui('scripts/prepara.mjs')]).status, 0); assert.equal(controlla().stdout.trim(), 'File generati: a posto.'); assert.ok(readFileSync(qui('sito/js/piattaforma/versione.js'), 'utf8').includes(l.online.apiKey), 'preparando la versione dopo, la riserva si aggiorna'); appendFileSync(qui('sito/css/base.css'), '\n'); assert.equal(controlla().status, 1);
  } finally { rmSync(t, { recursive: true, force: true }); }
});
test('le prove delle regole non dipendono dalla velocità del computer: passano a orologio fermo, e con uno che salta avanti a ogni sguardo', () => {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k !== 'NODE_TEST_CONTEXT' && k !== 'FIREBASE_DATABASE_EMULATOR_HOST')), prove = fileURLToPath(new URL('regole.test.js', import.meta.url)); // senza la prima, Node crede di essere già dentro una prova e salta tutto
  for (const [nome, js] of [['fermo', 'const t = Date.now(); Date.now = () => t;'], ['a salti', 'const v = Date.now.bind(Date); let s = 0; Date.now = () => v() + (s += 250);']]) {
    const x = spawnSync(process.execPath, ['--import', `data:text/javascript,${encodeURIComponent(js)}`, '--test', '--test-reporter=tap', prove], { encoding: 'utf8', env }), fatte = Number(/^# pass (\d+)/m.exec(x.stdout)?.[1] ?? 0); assert.ok(x.status === 0 && fatte > 30, `orologio ${nome}: ${fatte} superate; ${[...x.stdout.matchAll(/error: (?:\|-\s*)?(.+)/g)].map((m) => m[1]).slice(0, 3).join(' · ') || x.stderr.slice(-300)}`);
  }
});
test('gli a capo sono gli stessi su ogni computer: il service worker controlla l’impronta di ogni file', () => { assert.match(readFileSync(new URL('../../.gitattributes', import.meta.url), 'utf8'), /^\* text=auto eol=lf$/m); });
