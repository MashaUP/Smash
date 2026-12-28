import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

globalThis.matchMedia ??= () => ({ matches: false });
const { confronta, leggibile } = await import('../../sito/js/piattaforma/aggiornamenti.js'), { valida } = await import('../../sito/js/piattaforma/collegamenti.js'), { COLLEGAMENTI, VERSIONE } = await import('../../sito/js/piattaforma/versione.js');

test('confronto tra versioni', () => { assert.ok(confronta('1.10.0', '1.9.9') > 0); assert.ok(confronta('2.0.0', '10.0.0') < 0); assert.equal(confronta('1.2.3', '1.2.3'), 0); });
test('version.json del repository si legge; uno strano si rifiuta', () => { const v = leggibile(JSON.parse(readFileSync(new URL('../../version.json', import.meta.url), 'utf8'))); assert.equal(v.versione, VERSIONE); assert.ok(v.novita.length); for (const x of [null, {}, { version: 'ultima' }, { version: '1.0' }, { version: '1.0.0<b>' }]) assert.equal(leggibile(x), null); assert.deepEqual(leggibile({ version: '1.0.0', notes: 'x' }).novita, []); });
test('link: ogni voce si controlla da sola', () => {
  const r = valida({ schemaVersion: 1, links: { kofi: { url: 'https://ko-fi.com/altro' }, discord: { url: 'https://evil.example/x' }, github: { url: 'http://github.com/x' }, bugs: { url: 'https://github.com/x/y', enabled: false }, ideas: 'no', nuovo: { url: 'https://github.com' } } });
  assert.equal(r.kofi.url, 'https://ko-fi.com/altro'); assert.deepEqual(r.discord, COLLEGAMENTI.discord); assert.deepEqual(r.github, COLLEGAMENTI.github); assert.equal(r.bugs.enabled, false); assert.deepEqual(r.ideas, COLLEGAMENTI.ideas); assert.ok(!('nuovo' in r)); assert.deepEqual(valida(null), COLLEGAMENTI); assert.deepEqual(valida({ schemaVersion: 2, links: {} }), COLLEGAMENTI);
});
test('un sito finto non passa per Ko-fi', () => { for (const url of ['https://ko-fi.com.evil.example/x', 'https://user@ko-fi.com/x', 'https://ko-fi.com:8443/x', 'javascript:alert(1)']) assert.deepEqual(valida({ schemaVersion: 1, links: { kofi: { url } } }).kofi, COLLEGAMENTI.kofi); });
