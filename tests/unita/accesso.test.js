// L'ingresso nel server: l'identità anonima, l'indirizzo che si può mettere in links.json, il QR dell'invito.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { afterEach, test } from 'node:test';

const memoria = new Map(); globalThis.localStorage = { getItem: (k) => memoria.get(k) ?? null, setItem: (k, v) => memoria.set(k, String(v)), removeItem: (k) => memoria.delete(k), key: (i) => [...memoria.keys()][i] ?? null, get length() { return memoria.size; } };
const { validaServer } = await import('../../sito/js/piattaforma/collegamenti.js'), { identita, dimentica, perFirebase } = await import('../../sito/js/rete/identita.js'), { qr, tracciato } = await import('../../sito/js/nucleo/qr.js');
const CONF = { apiKey: 'AIza-di-prova-xxxxxxxxxxxxxxxx', databaseURL: 'https://smash-default-rtdb.europe-west1.firebasedatabase.app' }, capo = (x) => Buffer.from(JSON.stringify(x)).toString('base64url'), gettone = (uid, dura = 3600) => `${capo({ alg: 'none' })}.${capo({ sub: uid, user_id: uid, exp: Math.floor(Date.now() / 1000) + dura })}.x`;
let chieste = []; /** Un Google finto: risponde con ciò che la prova ha preparato, in ordine. */
const google = (...risposte) => { chieste = []; globalThis.fetch = async (url, o) => { chieste.push([new URL(url).hostname, String(o?.body)]); const r = risposte.length > 1 ? risposte.shift() : risposte[0]; if (r instanceof Error) throw r; const [stato, corpo] = r; return { ok: stato === 200, status: stato, json: async () => corpo }; }; };
const nuovo = (uid, dura) => [200, { idToken: gettone(uid, dura), refreshToken: `r-${uid}`, expiresIn: String(dura ?? 3600), localId: uid }], rinnovato = (uid) => [200, { id_token: gettone(uid), access_token: gettone(uid), refresh_token: `r2-${uid}`, expires_in: '3600', user_id: uid }];
/** Il modulo come lo trova una pagina riaperta: niente in memoria, solo ciò che era rimasto scritto. */
const aperte = [dimentica], riaperta = async (nome) => { const m = await import(`../../sito/js/rete/identita.js?${nome}`); aperte.push(m.dimentica); return m; };
afterEach(() => { for (const f of aperte) f(); memoria.clear(); }); // ognuna ha una sveglia per il rinnovo: senza spegnerla la prova non finirebbe mai

test('prima volta: una sola identità, anche se la chiedono in tanti insieme; poi resta quella', async () => { google(nuovo('anna')); const v = await Promise.all([identita(CONF), identita(CONF), identita(CONF)]); assert.deepEqual(new Set(v.map((x) => x.uid)), new Set(['anna'])); assert.equal(chieste.length, 1); assert.equal(chieste[0][0], 'identitytoolkit.googleapis.com'); assert.equal((await identita(CONF)).uid, 'anna'); assert.equal(chieste.length, 1); });
test('su questo dispositivo resta solo ciò che serve a rinnovare, non il permesso in corso', async () => { google(nuovo('anna')); const i = await identita(CONF); const scritto = [...memoria.values()].join(' '); assert.ok(scritto.includes('r-anna')); assert.ok(!scritto.includes(i.gettone ?? gettone('anna')) && !scritto.includes('eyJ'), scritto); });
test('riaprendo la pagina si rinnova la stessa persona; se il server non la conosce più se ne crea una nuova', async () => {
  google(nuovo('anna')); await identita(CONF); const tenuto = [...memoria.entries()], altra = await riaperta('subito'); google(rinnovato('anna')); assert.equal((await altra.identita(CONF)).uid, 'anna'); assert.deepEqual(chieste.map((x) => x[0]), ['securetoken.googleapis.com']);
  memoria.clear(); for (const [k, v] of tenuto) memoria.set(k, v); const terza = await riaperta('dopo'); google([400, { error: { message: 'USER_NOT_FOUND' } }], nuovo('bea')); assert.equal((await terza.identita(CONF)).uid, 'bea'); assert.equal(chieste.length, 2);
});
test('ogni guasto ha il suo perché, e un errore di rete non crea persone nuove', async () => {
  const perche = async () => { try { await identita(CONF); return 'nessuno'; } catch (e) { return e.perche; } };
  for (const [r, atteso] of [[[400, { error: { message: 'ADMIN_ONLY_OPERATION' } }], 'anonimi'], [[400, { error: { message: 'OPERATION_NOT_ALLOWED' } }], 'anonimi'], [[400, { error: { message: 'API key not valid. Please pass a valid API key.' } }], 'chiave'], [[403, { error: { message: 'Requests from referer https://x are blocked.' } }], 'chiave'], [[400, { error: { message: 'TOO_MANY_ATTEMPTS_TRY_LATER' } }], 'troppi'], [[500, null], 'server'], [new TypeError('Failed to fetch'), 'rete']]) { google(r); assert.equal(await perche(), atteso, JSON.stringify(r)); }
  google(nuovo('anna')); await identita(CONF); const altra = await riaperta('senzarete'); google(new TypeError('Failed to fetch')); await assert.rejects(altra.identita(CONF), (e) => e.perche === 'rete'); assert.equal(chieste.length, 1, 'senza rete non chiede una persona nuova'); assert.ok([...memoria.values()].join().includes('r-anna'), 'e non butta quella di prima');
});
test('per la libreria di Firebase: dà il permesso, e lo rinnova quando glielo chiede', async () => { google(nuovo('anna'), rinnovato('anna')); const f = perFirebase(CONF), t = await f.getToken(false); assert.ok(t.accessToken.length > 20); await f.getToken(true); assert.equal(chieste.length, 2); assert.equal(f.getUid(), 'anna'); });
test('links.json: si accetta solo un database Firebase vero, in https; il resto vale come «non acceso»', () => {
  assert.deepEqual(validaServer(CONF), { ...CONF, casa: false }); assert.equal(validaServer({ ...CONF, databaseURL: `${CONF.databaseURL}/` }).databaseURL, CONF.databaseURL);
  for (const x of [null, {}, { apiKey: '', databaseURL: '' }, { ...CONF, apiKey: 'corta' }, { ...CONF, apiKey: `${CONF.apiKey}&x=1` }, ...['http://smash.europe-west1.firebasedatabase.app', 'https://firebasedatabase.app.example.com', 'https://x.europe-west1.firebasedatabase.app.evil.com', 'https://x.europe-west1.firebasedatabase.app/stanze', 'javascript:alert(1)', 'http://localhost:9000?ns=x', 'https://user@x.europe-west1.firebasedatabase.app'].map((databaseURL) => ({ ...CONF, databaseURL }))]) assert.equal(validaServer(x), null, JSON.stringify(x));
});
test('QR: la forma è quella dello standard, e la stessa provata con un lettore vero', () => {
  const impronta = (m) => createHash('sha256').update(m.map((r) => r.map(Number).join('')).join('\n')).digest('hex').slice(0, 16), link = 'https://mashaup.github.io/Smash/#gruppo/online/ABC234', m = qr(link), n = m.length; assert.equal(n, 33); assert.deepEqual([qr('HELLO'), m, qr('x'.repeat(150))].map(impronta), ['c346c75add569873', '751af5a1af764808', '9782fa7f0642d3e6']);
  const occhio = ['1111111', '1000001', '1011101', '1011101', '1011101', '1000001', '1111111']; for (const [r, c] of [[0, 0], [0, n - 7], [n - 7, 0]]) assert.deepEqual(m.slice(r, r + 7).map((x) => x.slice(c, c + 7).map(Number).join('')), occhio); for (let i = 8; i < n - 8; i++) assert.equal(Number(m[6][i]), i % 2 ? 0 : 1); assert.match(tracciato(m), /^(M\d+ \d+h\d+v1h-\d+z)+$/); assert.throws(() => qr('x'.repeat(4000)));
});
