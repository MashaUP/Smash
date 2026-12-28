import assert from 'node:assert/strict';
import { test } from 'node:test';
import { eWebhook, manda, messaggio, testoPerDiscord } from '../../scripts/annuncio.mjs';
import { codice } from '../../scripts/apk.mjs';

const R = { tagName: 'v1.2.0', name: 'Smash! 1.2.0', body: 'Più suoni.', url: 'https://github.com/MashaUP/Smash/releases/tag/v1.2.0', assets: [{ name: 'Smash.apk', size: 1890000 }, { name: 'Smash.apk.sha256' }] };
test('il numero di versione per Android cresce sempre, nell’ordine giusto', () => { const v = ['0.9.9', '1.0.0', '1.0.1', '1.1.0', '1.10.0', '1.99.99', '2.0.0', '12.3.4'].map(codice); assert.deepEqual(v, [...v].sort((a, b) => a - b)); assert.equal(new Set(v).size, v.length); assert.equal(codice('1.0.0'), 10000); for (const x of ['1.0', '1.100.0', '1.0.100', 'x.y.z', '-1.0.0']) assert.throws(() => codice(x)); });
test('annuncio: sito, APK solo se c’è, nessuna menzione possibile', () => {
  const m = messaggio(R, 'MashaUP/Smash'), c = m.embeds[0].fields; assert.match(c[0].value, /https:\/\/mashaup\.github\.io\/Smash\//); assert.match(c[1].value, /releases\/download\/v1\.2\.0\/Smash\.apk\), 1,9 MB/); assert.deepEqual(m.allowed_mentions, { parse: [] });
  assert.equal(messaggio({ ...R, assets: [] }, 'MashaUP/Smash').embeds[0].fields.length, 1); assert.match(messaggio({ ...R, assets: [{ name: 'Smash-prova.apk' }] }, 'MashaUP/Smash').embeds[0].fields[1].name, /prova/);
});
test('annuncio: testo ripulito, e se è lungo si taglia alla fine di una riga', () => { assert.equal(testoPerDiscord('<b>Ciao</b>\r\n\n\n\n#### Titolo'), 'Ciao\n\n**Titolo**'); const l = testoPerDiscord(Array.from({ length: 200 }, (_, i) => `Riga numero ${i}`).join('\n'), 'https://x'), [testo, dopo] = l.split('\n\n'), righe = testo.split('\n'); assert.equal(dopo, '[Continua a leggere](https://x)'); assert.equal(righe.at(-1), `Riga numero ${righe.length - 1}`); assert.ok(l.length < 1600); });
test('annuncio: aspetta quando Discord lo chiede, non ripete dopo un errore', async () => {
  const risposte = [{ status: 429, headers: new Headers({ 'retry-after': '2' }) }, { status: 204, headers: new Headers() }], attese = []; let n = 0;
  assert.equal((await manda({}, 'https://x', { prendi: async () => risposte[n++], aspetta: async (s) => { attese.push(s); } })).bene, true); assert.deepEqual(attese, [2]); assert.equal(n, 2);
  n = 0; const e = await manda({}, 'https://x', { prendi: async () => { n++; return { status: 500, headers: new Headers() }; } }); assert.equal(e.bene, false); assert.equal(n, 1); assert.match((await manda({}, 'https://x', { prendi: async () => { throw new TypeError('rete'); } })).perche, /Guarda nel canale/); assert.match((await manda({}, 'https://x', { prendi: async () => ({ status: 404, headers: new Headers() }) })).perche, /webhook/);
});
test('si riconosce solo un vero webhook di Discord', () => { assert.ok(eWebhook('https://discord.com/api/webhooks/123/abc-D_e')); for (const u of ['http://discord.com/api/webhooks/1/a', 'https://discord.com.example/api/webhooks/1/a', 'https://discord.com/channels/1/2', '']) assert.ok(!eWebhook(u), u); });
