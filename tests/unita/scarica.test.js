// L'indirizzo dell'APK e ciò che si legge dalla risposta di GitHub.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fonte, leggi } from '../../sito/js/piattaforma/scarica.js';

const leggiFile = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8'), ANDROID = JSON.parse(leggiFile('links.json')).links.android;
/** La risposta vera di api.github.com per la release 1.0.0, letta il 29 dicembre 2026: solo le voci che servono, con i loro nomi. */
const APK = { name: 'Smash.apk', content_type: 'application/vnd.android.package-archive', state: 'uploaded', size: 1902874, browser_download_url: 'https://github.com/MashaUP/Smash/releases/download/v1.0.0/Smash.apk' }, IMPRONTA = { name: 'Smash.apk.sha256', state: 'uploaded', size: 76 };
const VERA = { tag_name: 'v1.0.0', name: 'Smash! 1.0.0', draft: false, prerelease: false, published_at: '2026-12-28T16:39:12Z', assets: [APK, IMPRONTA] };

test('scarica: dal link in links.json si ricavano il file dell’ultima release e la domanda da fare a GitHub', () => {
  assert.deepEqual(fonte(ANDROID), { file: 'https://github.com/MashaUP/Smash/releases/latest/download/Smash.apk', pagina: 'https://github.com/MashaUP/Smash/releases/latest', domanda: 'https://api.github.com/repos/MashaUP/Smash/releases/latest' });
  for (const url of ['https://github.com/MashaUP/Smash/releases', 'https://github.com/MashaUP/Smash/releases/latest/', 'https://github.com/a/b/c/releases/latest', 'https://github.com.example.org/a/b/releases/latest', 'http://github.com/a/b/releases/latest', 'https://play.google.com/store/apps', '']) assert.equal(fonte({ url }), null, url);
  assert.equal(fonte(null), null, 'link spento');
});
test('scarica: il file si chiama come quello che il lavoro Release allega davvero', () => { const nome = fonte(ANDROID).file.split('/').at(-1); assert.match(leggiFile('.github/workflows/release.yml'), new RegExp(`[\\s/"']${nome.replace('.', '\\.')}(?![.\\w])`)); });
test('scarica: versione, giorno e peso; senza l’APK si dice, e ciò che non si capisce non si inventa', () => {
  assert.deepEqual(leggi(VERA), { fase: 'pronta', versione: '1.0.0', uscita: Date.parse('2026-12-28T16:39:12Z'), peso: 1902874 });
  for (const assets of [[], [IMPRONTA], [{ ...APK, state: 'starter' }], [{ ...APK, size: 0 }], [null], null, undefined, 'x']) assert.deepEqual(leggi({ ...VERA, assets }), { fase: 'manca', versione: '1.0.0' }, JSON.stringify(assets));
  for (const x of [null, undefined, 'x', [], {}, { message: 'API rate limit exceeded' }, { ...VERA, tag_name: 'nightly' }, { ...VERA, tag_name: '1.0' }, { ...VERA, tag_name: 'v1.0.0-beta' }, { ...VERA, tag_name: ['v1.0.0', 'x'] }]) assert.deepEqual(leggi(x), { fase: 'ignota' }, JSON.stringify(x)?.slice(0, 60));
  assert.equal(leggi({ ...VERA, published_at: 'ieri' }).uscita, null); assert.equal(leggi({ ...VERA, tag_name: '2.10.3' }).versione, '2.10.3');
});
test('scarica: la versione di Android scritta nella pagina è quella di version.json', () => { const n = parseInt(JSON.parse(leggiFile('version.json')).minAndroid, 10); assert.ok(leggiFile('sito/js/ui/scarica.js').includes(`Serve Android ${n} o più recente`)); });
