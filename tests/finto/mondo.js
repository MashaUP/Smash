// Un server su cui provare le regole. Di norma è il motore di regole.js, qui dentro; con FIREBASE_DATABASE_EMULATOR_HOST è l'emulatore ufficiale di Firebase, con le stesse identiche prove.
import { regole } from '../../firebase/regole.mjs';
import { GIORNO, strada } from '../../sito/js/nucleo/stanza.js';
import { metti, prendi, Regole } from './regole.js';

const VERO = process.env.FIREBASE_DATABASE_EMULATOR_HOST, b64 = (x) => Buffer.from(JSON.stringify(x)).toString('base64url');
/** Un gettone non firmato: l'emulatore lo accetta, il server vero no. */
export const gettone = (uid, progetto = 'demo-smash') => { const s = Math.floor(Date.now() / 1000); return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: `https://securetoken.google.com/${progetto}`, aud: progetto, iat: s, auth_time: s, exp: s + 3600, sub: uid, user_id: uid, provider_id: 'anonymous', firebase: { identities: {}, sign_in_provider: 'anonymous' } })}.`; };

class Dentro {
  constructor() { this.r = new Regole(regole()); this.x = null; }
  async semina(via, valore) { this.x = metti(this.x, via, valore); }
  async dati(via) { return prendi(this.x, via); }
  async scrivi(uid, modifiche) { const e = this.r.scrive(this.x, modifiche, uid ? { uid } : null, Date.now()); this.x = e.dati; this.perche = e.dove; return e.bene; }
  async leggi(uid, via) { return this.r.legge(this.x, via, uid ? { uid } : null, Date.now()) ? { bene: true, dati: prendi(this.x, via) } : { bene: false }; }
}
let numero = 0;
class Fuori {
  constructor() { this.ns = `smash-${process.pid}-${++numero}`; }
  #u(via, altro = '') { return `http://${VERO}/${via}.json?ns=${this.ns}${altro}`; }
  async #chiedi(metodo, u, corpo, capo) { const r = await fetch(u, { method: metodo, headers: { 'content-type': 'application/json', ...(capo ? { authorization: 'Bearer owner' } : {}) }, ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }) }); const t = await r.text(); if (![200, 401, 403].includes(r.status)) throw new Error(`${metodo} ${u.replace(/auth=[^&]+/, 'auth=…')}: ${r.status} ${t}`); return { bene: r.status === 200, dati: r.status === 200 && t ? JSON.parse(t) : null, testo: t }; }
  async prepara() { const r = await this.#chiedi('PUT', `http://${VERO}/.settings/rules.json?ns=${this.ns}`, regole(), true); if (!r.bene) throw new Error(`le regole non passano: ${r.testo}`); return this; }
  async semina(via, valore) { await this.#chiedi('PUT', this.#u(via), valore, true); }
  async dati(via) { return (await this.#chiedi('GET', this.#u(via), undefined, true)).dati; }
  async scrivi(uid, modifiche) { const r = await this.#chiedi('PATCH', this.#u('', uid ? `&auth=${gettone(uid)}` : ''), modifiche); this.perche = r.testo; return r.bene; }
  async leggi(uid, via) { const r = await this.#chiedi('GET', this.#u(via, uid ? `&auth=${gettone(uid)}` : '')); return r.bene ? { bene: true, dati: r.dati } : { bene: false }; }
}
export const nuovoMondo = async () => (VERO ? new Fuori().prepara() : new Dentro());
export const dove = VERO ? `emulatore di Firebase su ${VERO}` : 'motore delle prove';

/** Una stanza sola, con percorsi relativi: quasi tutte le prove parlano di questo. */
export class Stanza {
  constructor(m, codice) { this.m = m; this.codice = codice; this.via = strada(codice, Date.now()); }
  get perche() { return this.m.perche; }
  tutti(x) { return Object.fromEntries(Object.entries(x).map(([k, v]) => [`${this.via}/${k}`, v])); }
  scrivi(uid, modifiche) { return this.m.scrivi(uid, this.tutti(modifiche)); }
  leggi(uid, via) { return this.m.leggi(uid, `${this.via}/${via}`); }
  dati(via) { return this.m.dati(via ? `${this.via}/${via}` : this.via); }
  semina(via, valore) { return this.m.semina(`${this.via}/${via}`, valore); }
  /** La cartella del giorno, come la prepara l'app prima di creare la stanza. */
  apriGiorno(uid, fine) { const g = this.via.split('/')[1]; return this.m.scrivi(uid, { [`stanze/${g}/fine`]: fine ?? (Number(g.slice(1)) + 8) * GIORNO }); }
}
