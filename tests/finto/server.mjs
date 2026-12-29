// Un Firebase finto per le prove: il sito, l'accesso anonimo e Realtime Database sulla stessa porta, con le regole vere del progetto. Niente librerie.
// Parla il protocollo che usa la libreria ufficiale (letto dal suo codice, @firebase/database 1.1): se l'app si collega qui, usa la stessa strada che userebbe con il server vero.
// Non è Firebase: che le regole valgano anche là lo dice l'emulatore ufficiale, su GitHub (.github/workflows/regole.yml).
//
// Uso: node tests/finto/server.mjs [--porta 8080] [--cartella sito]      poi apri l'indirizzo che scrive: l'app sa già che il suo server è questo. Un'altra persona è un'altra finestra, anonima o di un altro browser
// Le prove, invece, gli fanno succedere guai con POST /__prova { cosa: … }
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { servi } from '../../scripts/servi.mjs';
import { metti, pezzi, prendi, Regole, risolvi } from './regole.js';

const RADICE = resolve(import.meta.dirname, '../..'), b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64url'), uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b), dentro = (via, in_) => in_.length <= via.length && in_.every((k, i) => k === via[i]);

// ── WebSocket, il minimo che serve (RFC 6455) ──
class Filo {
  constructor(presa, { suTesto, suFine }) { Object.assign(this, { presa, suTesto, suFine, resto: Buffer.alloc(0), pezzi: [], chiuso: false }); presa.on('data', (b) => this.#arriva(b)); presa.on('close', () => this.#fine()); presa.on('error', () => this.#fine()); }
  #fine() { if (this.chiuso) return; this.chiuso = true; this.suFine(); }
  #arriva(b) {
    this.resto = Buffer.concat([this.resto, b]);
    for (;;) {
      const r = this.resto; if (r.length < 2) return; let n = r[1] & 127, i = 2; if (n === 126) { if (r.length < 4) return; n = r.readUInt16BE(2); i = 4; } else if (n === 127) { if (r.length < 10) return; n = Number(r.readBigUInt64BE(2)); i = 10; }
      const m = r[1] & 128 ? r.subarray(i, (i += 4)) : null; if (r.length < i + n) return; const d = Buffer.from(r.subarray(i, i + n)); if (m) for (let k = 0; k < n; k++) d[k] ^= m[k % 4]; this.resto = r.subarray(i + n);
      const op = r[0] & 15; if (op === 8) { this.presa.end(); this.#fine(); return; } if (op === 9) { this.#manda(10, d); continue; } if (op > 2) continue; this.pezzi.push(d); if (r[0] & 128) { const t = Buffer.concat(this.pezzi).toString('utf8'); this.pezzi = []; this.suTesto(t); }
    }
  }
  #manda(op, d) { if (this.chiuso) return; const n = d.length, c = n < 126 ? Buffer.from([128 | op, n]) : n < 65536 ? Buffer.from([128 | op, 126, n >> 8, n & 255]) : (() => { const x = Buffer.alloc(10); x[0] = 128 | op; x[1] = 127; x.writeBigUInt64BE(BigInt(n), 2); return x; })(); this.presa.write(Buffer.concat([c, d])); }
  manda(x) { this.#manda(1, Buffer.from(JSON.stringify(x), 'utf8')); }
  taglia() { this.presa.destroy(); }
}

/** Ciò che vede un ascolto con un limite («le ultime trenta»). */
function finestra(x, q) {
  if (!q || x === null || typeof x !== 'object') return x; let k = Object.keys(x).sort(); if (q.sp !== undefined) k = k.filter((y) => (q.sin === false ? y > q.sp : y >= q.sp)); if (q.ep !== undefined) k = k.filter((y) => (q.ein === false ? y < q.ep : y <= q.ep));
  if (q.l) k = q.vf === 'r' ? k.slice(-q.l) : k.slice(0, q.l); return k.length ? Object.fromEntries(k.map((y) => [y, x[y]])) : null;
}

export class Finto {
  constructor(regole) { Object.assign(this, { regole: new Regole(regole), dati: null, fili: new Set(), scarto: 0, ritardo: 0, spento: 0, durata: 3600, rinnovi: 0, persone: 0, registro: [], ultimaOra: 0 }); }
  /** L'ora di questo server: può essere diversa da quella dei telefoni, e non torna mai indietro. */
  ora() { return Date.now() + this.scarto; }

  // ── Accesso anonimo ──
  #gettone(uid) { const s = Math.floor(this.ora() / 1000); return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: 'https://securetoken.google.com/smash', aud: 'smash', iat: s, exp: s + this.durata, sub: uid, user_id: uid, provider_id: 'anonymous', firebase: { sign_in_provider: 'anonymous' } })}.finta`; }
  accesso(via, corpo) {
    if (via.endsWith('accounts:signUp')) { if (this.senzaAnonimi) return [400, { error: { code: 400, message: 'ADMIN_ONLY_OPERATION', status: 'INVALID_ARGUMENT' } }]; const uid = `persona${String(++this.persone).padStart(3, '0')}${Math.random().toString(36).slice(2, 12).padEnd(10, 'x')}`; return [200, { kind: 'identitytoolkit#SignupNewUserResponse', idToken: this.#gettone(uid), refreshToken: `rinnovo-${uid}`, expiresIn: String(this.durata), localId: uid }]; }
    const uid = /refresh_token=rinnovo-(\w+)/.exec(decodeURIComponent(corpo))?.[1]; if (!uid || this.scordati?.has(uid)) return [400, { error: { code: 400, message: uid ? 'USER_NOT_FOUND' : 'INVALID_REFRESH_TOKEN', status: 'INVALID_ARGUMENT' } }];
    this.rinnovi++; const g = this.#gettone(uid); return [200, { access_token: g, expires_in: String(this.durata), token_type: 'Bearer', refresh_token: `rinnovo-${uid}`, id_token: g, user_id: uid, project_id: '1' }];
  }

  // ── Dati ──
  scrivi(modifiche, auth) {
    const ora = this.ora(), prima = this.dati, e = this.regole.scrive(prima, modifiche, auth, ora); if (!e.bene) { this.registro.push(`no ${e.dove}`); return e; }
    this.dati = e.dati; this.#racconta(prima, Object.keys(modifiche).map(pezzi)); return e;
  }
  semina(via, valore) { const prima = this.dati; this.dati = metti(prima, via, risolvi(valore, prendi(prima, via), this.ora())); this.#racconta(prima, [pezzi(via)]); }
  #racconta(prima, vie) {
    for (const f of this.fili) for (const [k, a] of f.ascolti) {
      if (!this.regole.legge(this.dati, a.via.join('/'), f.auth, this.ora(), a.domanda)) { f.ascolti.delete(k); f.manda({ t: 'd', d: { a: 'c', b: { p: a.via.join('/'), ...(a.q ? { q: [a.q] } : {}) } } }); continue; }
      if (a.q) { const x = finestra(prendi(this.dati, a.via), a.q); if (!uguali(x, a.ultimo)) { a.ultimo = x; f.manda({ t: 'd', d: { a: 'd', b: { p: a.via.join('/'), d: x, t: a.t } } }); } continue; }
      for (const v of vie) { const dove = dentro(v, a.via) ? v : dentro(a.via, v) ? a.via : null; if (!dove) continue; const x = prendi(this.dati, dove); if (!uguali(x, prendi(prima, dove))) f.manda({ t: 'd', d: { a: 'd', b: { p: dove.join('/'), d: x } } }); }
    }
  }

  // ── Un telefono collegato ──
  /** casa: il nome con cui il telefono deve richiamare. Quello vero ne dà uno suo (s-…firebasedatabase.app), e la libreria da lì in poi usa quello. */
  collega(presa, casa) {
    if (this.spento > Date.now()) { presa.destroy(); return; }
    const f = { auth: null, ascolti: new Map(), addio: [], coda: [], conta: 0 }, invia = (x) => filo.manda(x), filo = new Filo(presa, { suTesto: (t) => this.#testo(f, t), suFine: () => this.#finito(f) });
    f.manda = (x) => (this.ritardo ? setTimeout(() => invia(x), this.ritardo) : invia(x)); f.taglia = () => filo.taglia(); this.fili.add(f); f.manda({ t: 'c', d: { t: 'h', d: { ts: this.ora(), v: '5', h: casa, s: `s${this.fili.size}` } } });
  }
  #testo(f, t) { if (t === '0') return; if (f.conta) { f.coda.push(t); if (--f.conta) return; t = f.coda.join(''); f.coda = []; } else if (/^\d{1,6}$/.test(t)) { f.conta = Number(t); return; } const m = JSON.parse(t); if (this.ritardo) setTimeout(() => this.#capisci(f, m), this.ritardo); else this.#capisci(f, m); }
  #capisci(f, m) {
    if (m.t !== 'd') { if (m.d?.t === 'p') f.manda({ t: 'c', d: { t: 'o', d: null } }); return; }
    const { r, a, b } = m.d, risposta = (s, d = '') => f.manda({ t: 'd', d: { r, b: { s, d } } }), via = pezzi(b?.p), modifiche = (x) => Object.fromEntries(Object.entries(x).map(([k, v]) => [[...via, ...pezzi(k)].join('/'), v])), negato = () => risposta('permission_denied', 'Permission denied');
    const domanda = b?.q && { orderByKey: b.q.i === '.key', orderByValue: b.q.i === '.value', orderByChild: null, startAt: b.q.sp ?? null, endAt: b.q.ep ?? null, equalTo: null, limitToFirst: b.q.vf === 'r' ? null : (b.q.l ?? null), limitToLast: b.q.vf === 'r' ? (b.q.l ?? null) : null };
    switch (a) {
      case 'auth': { try { const p = JSON.parse(Buffer.from(b.cred.split('.')[1], 'base64url')); if (p.exp * 1000 < this.ora()) { risposta('expired_token', 'Token expired'); return; } f.auth = { uid: p.sub, token: p }; clearTimeout(f.scade); f.scade = setTimeout(() => this.#scaduto(f), Math.min(2e9, p.exp * 1000 - this.ora())); risposta('ok', { auth: { uid: p.sub }, expires: p.exp }); } catch { risposta('invalid_token', 'Could not parse auth token.'); } return; }
      case 'unauth': f.auth = null; risposta('ok'); return;
      case 'q': { if (!this.regole.legge(this.dati, via.join('/'), f.auth, this.ora(), domanda)) { negato(); return; } const x = finestra(prendi(this.dati, via), b.q); f.ascolti.set(`${via.join('/')}|${b.t ?? ''}`, { via, q: b.q, t: b.t, ultimo: x, domanda }); f.manda({ t: 'd', d: { a: 'd', b: { p: via.join('/'), d: x, ...(b.t ? { t: b.t } : {}) } } }); risposta('ok', {}); return; }
      case 'n': f.ascolti.delete(`${via.join('/')}|${b.t ?? ''}`); risposta('ok'); return;
      case 'g': if (this.regole.legge(this.dati, via.join('/'), f.auth, this.ora(), domanda)) risposta('ok', finestra(prendi(this.dati, via), b.q)); else negato(); return;
      case 'p': case 'm': { const e = this.scrivi(a === 'p' ? { [via.join('/')]: b.d } : modifiche(b.d), f.auth); if (e.bene) { if (this.perdiRisposta) { this.perdiRisposta--; f.taglia(); return; } risposta('ok'); } else negato(); return; }
      case 'o': f.addio.push({ [via.join('/')]: b.d }); risposta('ok'); return;
      case 'om': f.addio.push(modifiche(b.d)); risposta('ok'); return;
      case 'oc': f.addio = []; risposta('ok'); return;
      default: risposta('ok');
    }
  }
  /** Scaduto il permesso, il server vero lo dice («ac») e da lì in poi tratta il telefono come uno sconosciuto. */
  #scaduto(f) { f.auth = null; f.manda({ t: 'd', d: { a: 'ac', b: { s: 'expired_token', d: 'Auth token is expired.' } } }); this.#racconta(this.dati, []); }
  #finito(f) { clearTimeout(f.scade); if (!this.fili.delete(f)) return; for (const x of f.addio) this.scrivi(x, f.auth); }

  // ── REST: quello che serve alle prove sulle regole ──
  rest(metodo, u, corpo, capo) {
    const via = u.pathname.replace(/^\/|\.json$/g, ''); if (via === '.settings/rules') { this.regole = new Regole(JSON.parse(corpo)); return [200, { status: 'ok' }]; }
    const g = u.searchParams.get('auth'), auth = g ? { uid: JSON.parse(Buffer.from(g.split('.')[1], 'base64url')).sub } : null, no = [401, { error: 'Permission denied' }], x = corpo ? JSON.parse(corpo) : null;
    if (metodo === 'GET') return capo || this.regole.legge(this.dati, via, auth, this.ora()) ? [200, prendi(this.dati, via)] : no;
    if (capo) { this.semina(via, x); return [200, x]; } return this.scrivi(metodo === 'PATCH' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [[...pezzi(via), ...pezzi(k)].join('/'), v])) : { [via]: x }, auth).bene ? [200, x] : no;
  }
  /** I guai a comando, e uno sguardo ai dati. */
  prova({ cosa, ...x }) {
    if (cosa === 'dati') return prendi(this.dati, x.via ?? ''); if (cosa === 'semina') { this.semina(x.via, x.valore); return true; }
    if (cosa === 'taglia') { for (const f of [...this.fili]) if (!x.uid || f.auth?.uid === x.uid) f.taglia(); return true; }
    if (cosa === 'spegni') { this.spento = Date.now() + x.ms; for (const f of [...this.fili]) f.taglia(); return true; }
    if (cosa === 'imposta') { Object.assign(this, x.valori); return true; } if (cosa === 'scorda') { (this.scordati ??= new Set()).add(x.uid); return true; }
    if (cosa === 'stato') return { collegati: this.fili.size, chi: [...this.fili].map((f) => f.auth?.uid ?? null), ascolti: [...this.fili].map((f) => [...f.ascolti.keys()]), rifiuti: this.registro.slice(-40), rinnovi: this.rinnovi, ora: this.ora() }; if (cosa === 'zitto') { this.registro = []; return true; } return null;
  }
}

/** Il sito, ma con un altro server scritto in config.js. Cambia anche il service worker, che di ogni file conosce l'impronta. */
function collegato(conf, cartella) {
  const via = 'js/config.js', testo = `export const firebaseConfig = ${JSON.stringify(conf)};\n`, corta = (x, n) => createHash('sha256').update(x).digest('hex').slice(0, n), sw = readFileSync(resolve(cartella, 'sw.js'), 'utf8').replace(new RegExp(`'${via}': '\\w+'`), `'${via}': '${corta(testo, 16)}'`);
  return new Map([[via, testo], ['sw.js', sw.replace(/IMPRONTA = '\w+'/, `IMPRONTA = '${corta(sw, 8)}'`)]]);
}

/** @returns {Promise<{ server: import('node:http').Server, finto: Finto }>} */
export async function avvia({ porta = 0, cartella = resolve(RADICE, 'sito'), regole = JSON.parse(readFileSync(resolve(RADICE, 'firebase/database.rules.json'), 'utf8')) } = {}) {
  const finto = new Finto(regole), server = await servi({ porta, cartella }), [sito] = server.listeners('request'); server.removeAllListeners('request');
  const acceso = collegato({ apiKey: 'chiave-di-prova-xxxxxxxxxxxxxxxx', databaseURL: `http://localhost:${server.address().port}?ns=smash` }, cartella), spento = collegato({ apiKey: '', databaseURL: '' }, cartella);
  server.on('request', (q, r) => {
    const u = new URL(q.url, 'http://x'), suo = (finto.scollegato ? spento : acceso).get(u.pathname.replace('/Smash/', '')); if (suo) { r.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache' }).end(suo); return; }
    const mio = /^\/(identitytoolkit|securetoken)\.googleapis\.com\//.test(u.pathname) ? 'accesso' : u.pathname === '/__prova' ? 'prova' : u.pathname.endsWith('.json') && !u.pathname.startsWith('/Smash/') ? 'rest' : null; if (!mio) { sito(q, r); return; }
    let t = ''; q.setEncoding('utf8').on('data', (x) => { t += x; }).on('end', () => { let e; try { e = mio === 'accesso' ? finto.accesso(u.pathname, t) : mio === 'prova' ? [200, finto.prova(JSON.parse(t))] : finto.rest(q.method, u, t, q.headers.authorization === 'Bearer owner'); } catch (x) { e = [400, { error: String(x.message) }]; } r.writeHead(e[0], { 'content-type': 'application/json' }).end(JSON.stringify(e[1])); });
  });
  server.on('upgrade', (q, presa) => {
    if (!q.url.startsWith('/.ws')) { presa.destroy(); return; } const chiave = createHash('sha1').update(`${q.headers['sec-websocket-key']}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64');
    presa.setNoDelay(true); presa.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${chiave}\r\n\r\n`); finto.collega(presa, q.headers.host);
  });
  return { server, finto };
}

if (process.argv[1]?.endsWith('server.mjs')) { const opzione = (n) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; }, { server } = await avvia({ porta: Number(opzione('porta') ?? 0), ...(opzione('cartella') ? { cartella: resolve(opzione('cartella')) } : {}) }), casa = `http://localhost:${server.address().port}/Smash/`; console.log(casa); console.log(`Per provare la lobby a mano: ${casa}#gruppo`); }
