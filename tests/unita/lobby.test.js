import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as L from '../../sito/js/nucleo/lobby.js';

const persone = [['anna', 'Anna'], ['bruno', 'Bruno'], ['carla', 'Carla']].map(([id, nome], colore) => ({ id, nome, colore }));
const lobby = () => L.inizia(L.nuova({ id: 'l', quando: 1, persone })); let n = 0;
const fai = (l, chi, ...tipi) => tipi.reduce((x, tipo) => L.registra(x, { id: `a${++n}`, chi, tipo, quando: 1000 + n }), l);

test('ogni azione va a chi stava giocando', () => { let l = fai(lobby(), 'anna', 'smash', 'smash', 'megaSmash'); l = fai(l, 'bruno', 'pass', 'megaPass'); const c = L.conti(l); assert.deepEqual(c.get('anna'), { smash: 2, pass: 0, megaSmash: 1, megaPass: 0 }); assert.deepEqual(c.get('bruno'), { smash: 0, pass: 1, megaSmash: 0, megaPass: 1 }); assert.equal(L.totali(l).totale, 5); });
test('si registra solo a lobby attiva e solo per chi c’è', () => { const p = L.nuova({ id: 'l', quando: 1, persone }); assert.equal(fai(p, 'anna', 'smash'), p); const l = lobby(), q = L.pausa(l); assert.equal(fai(q, 'anna', 'smash'), q); assert.equal(fai(l, 'zoe', 'smash'), l); const f = L.termina(l); assert.equal(fai(f, 'anna', 'smash'), f); assert.equal(L.riprendi(q).stato, 'attiva'); });
test('la stessa azione arrivata due volte conta una volta', () => { const a = { id: 'x', chi: 'anna', tipo: 'smash', quando: 5 }; const l = L.registra(lobby(), a); assert.equal(L.registra(l, a), l); });
test('classifica per ogni criterio', () => { let l = fai(lobby(), 'anna', 'smash', 'smash', 'pass'); l = fai(l, 'bruno', 'pass', 'pass', 'pass', 'megaPass'); l = fai(l, 'carla', 'megaSmash', 'megaSmash'); const nomi = (c) => L.classifica(l, c).map((r) => r.persona.nome); assert.deepEqual(nomi('smash'), ['Anna', 'Bruno', 'Carla']); assert.deepEqual(nomi('pass'), ['Bruno', 'Anna', 'Carla']); assert.deepEqual(nomi('megaSmash'), ['Carla', 'Anna', 'Bruno']); assert.deepEqual(nomi('megaPass'), ['Bruno', 'Anna', 'Carla']); assert.deepEqual(nomi('totale'), ['Bruno', 'Anna', 'Carla']); });
test('i pareggi hanno lo stesso posto e quello dopo si salta', () => { let l = fai(lobby(), 'carla', 'smash', 'smash'); l = fai(l, 'anna', 'smash', 'smash'); l = fai(l, 'bruno', 'smash'); assert.deepEqual(L.classifica(l, 'smash').map((r) => [r.persona.nome, r.posto, r.pari]), [['Anna', 1, true], ['Carla', 1, true], ['Bruno', 3, false]]); });
test('percentuale Smash: Smash e Mega Smash sul totale', () => { const l = fai(lobby(), 'anna', 'smash', 'megaSmash', 'pass'); assert.equal(L.classifica(l)[0].percSmash, 67); });
test('annullare, rimettere, correggere', () => {
  let l = fai(lobby(), 'anna', 'smash', 'pass'); const u = L.ultima(l); assert.equal(u.tipo, 'pass'); l = L.annulla(l, u.id); assert.equal(L.conti(l).get('anna').pass, 0); assert.equal(L.ultima(l).tipo, 'smash'); l = L.rimetti(l, u.id); assert.equal(L.conti(l).get('anna').pass, 1);
  l = L.correggi(l, u.id, { chi: 'bruno' }); assert.equal(L.conti(l).get('bruno').pass, 1); assert.equal(L.conti(l).get('anna').pass, 0); l = L.correggi(l, u.id, { tipo: 'megaSmash' }); assert.equal(L.conti(l).get('bruno').megaSmash, 1); assert.equal(L.correggi(l, u.id, { tipo: 'boh' }), l); assert.equal(L.correggi(l, u.id, { chi: 'zoe' }), l);
});
test('azzerare una persona o tutti', () => { let l = fai(fai(lobby(), 'anna', 'smash', 'smash'), 'bruno', 'pass'); l = L.azzera(l, 'anna'); assert.equal(L.conti(l).get('anna').smash, 0); assert.equal(L.conti(l).get('bruno').pass, 1); assert.equal(L.totali(L.azzeraTutto(l)).totale, 0); assert.equal(L.azzeraTutto(l).persone.length, 3); });
test('togliere una persona toglie le sue azioni e passa la mano', () => { let l = fai(lobby(), 'anna', 'smash'); assert.equal(l.attivo, 'anna'); l = L.togli(l, 'anna'); assert.equal(l.attivo, 'bruno'); assert.equal(L.totali(l).totale, 0); l = L.togli(L.togli(l, 'bruno'), 'carla'); assert.equal(l.attivo, null); l = L.aggiungi(l, { id: 'z', nome: 'Zoe' }); assert.equal(l.attivo, 'z'); });
test('terminare e riaprire', () => { let l = L.termina(fai(lobby(), 'anna', 'smash')); assert.equal(l.stato, 'finita'); l = L.riapri(l); assert.equal(l.stato, 'attiva'); assert.equal(L.totali(l).totale, 1); });
test('dopo ore di gioco le azioni vecchie si sommano e la classifica resta giusta', () => {
  let l = lobby(); const vero = { anna: 0, bruno: 0, carla: 0 }, chi = Object.keys(vero); let annullate = 0; for (let i = 0; i < 2500; i++) { const p = chi[i % 3]; l = L.registra(l, { id: `k${i}`, chi: p, tipo: 'smash', quando: i + 1 }); vero[p]++; if (i % 50 === 0) { l = L.annulla(l, `k${i}`); vero[p]--; annullate++; } }
  assert.ok(l.azioni.length <= L.DETTAGLIO + L.BLOCCO); for (const p of chi) assert.equal(L.conti(l).get(p).smash, vero[p]); assert.equal(L.totali(l).totale, 2500 - annullate); l = L.azzera(l, 'anna'); assert.equal(L.conti(l).get('anna').smash, 0); assert.equal(L.conti(l).get('bruno').smash, vero.bruno);
});
