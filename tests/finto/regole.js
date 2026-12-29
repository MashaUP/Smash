// Un motore per le regole di Realtime Database, severo come quello vero: un confronto tra tipi diversi, un numero sommato a niente o un metodo che non c'è sono errori, e un errore vuol dire «no».
// Serve a provare firebase/regole.mjs senza rete. Su GitHub le stesse prove girano anche sull'emulatore ufficiale (.github/workflows/regole.yml): è lui ad avere l'ultima parola.

// ── Dal testo all'albero ──
const SEGNI = /\s*(?:(\d+(?:\.\d+)?)|('(?:[^'\\]|\\.)*')|(===|!==|==|!=|<=|>=|&&|\|\||[()[\].,?:!<>+\-*/%])|([$A-Za-z_][$\w]*))/y;
function parti(testo) {
  const r = []; let i = 0;
  while (i < testo.length) {
    if (!testo.slice(i).trim()) break; const prima = r.at(-1);
    // Una barra dopo una parentesi aperta è l'inizio di un'espressione regolare, altrimenti è una divisione
    if (/^\s*\//.test(testo.slice(i)) && prima?.v === '(') { const m = /^\s*\/((?:[^/\\]|\\.)+)\/(i?)/.exec(testo.slice(i)); if (!m) throw new Error(`espressione regolare non chiusa: ${testo.slice(i, i + 30)}`); r.push({ t: 'regex', v: regex(m[1], m[2]) }); i += m[0].length; continue; }
    SEGNI.lastIndex = i; const m = SEGNI.exec(testo); if (!m) throw new Error(`non capisco «${testo.slice(i, i + 20)}»`); i = SEGNI.lastIndex;
    r.push(m[1] !== undefined ? { t: 'numero', v: Number(m[1]) } : m[2] !== undefined ? { t: 'testo', v: m[2].slice(1, -1).replace(/\\(.)/g, '$1') } : m[3] ? { t: 'segno', v: m[3] } : { t: 'nome', v: m[4] });
  }
  return r;
}
/** Firebase accetta solo una parte delle espressioni regolari: ciò che non c'è si rifiuta anche qui. */
function regex(x, i) { if (/\(\?|\\[bBkpP\d]|[^\\][*+?}]\?/.test(x) || /.\^(?![^[]*\])/.test(x.replace(/\[\^/g, '[')) || /(?<!\\)\$./.test(x)) throw new Error(`espressione regolare non ammessa da Firebase: ${x}`); return new RegExp(x, i); }

export function analizza(testo, variabili) {
  const s = parti(testo); let i = 0; const vede = (v) => s[i]?.t === 'segno' && s[i].v === v, prende = (v) => (vede(v) ? (i++, true) : false), vuole = (v) => { if (!prende(v)) throw new Error(`manca «${v}» in: ${testo.slice(0, 120)}`); };
  const catena = (sotto, segni) => () => { let a = sotto(); while (s[i]?.t === 'segno' && segni.includes(s[i].v)) { const op = s[i++].v; a = { op, a, b: sotto() }; } return a; };
  const base = () => {
    const p = s[i++]; if (!p) throw new Error('espressione incompleta');
    if (p.t === 'numero' || p.t === 'testo' || p.t === 'regex') return { op: 'valore', v: p.v };
    if (p.t === 'nome') { if (p.v === 'true' || p.v === 'false') return { op: 'valore', v: p.v === 'true' }; if (p.v === 'null') return { op: 'valore', v: null }; if (!variabili.includes(p.v)) throw new Error(`variabile sconosciuta «${p.v}»`); return { op: 'nome', v: p.v }; }
    if (p.v === '(') { const x = scelta(); vuole(')'); return x; }
    if (p.v === '[') { const r = []; do r.push(scelta()); while (prende(',')); vuole(']'); return { op: 'elenco', r }; }
    throw new Error(`non mi aspettavo «${p.v}»`);
  };
  const dopo = () => { let a = base(); while (prende('.')) { const n = s[i++]; if (n?.t !== 'nome') throw new Error('manca un nome dopo il punto'); if (prende('(')) { const arg = []; if (!vede(')')) do arg.push(scelta()); while (prende(',')); vuole(')'); a = { op: 'chiama', a, n: n.v, arg }; } else a = { op: 'punto', a, n: n.v }; } return a; };
  const uno = () => (prende('!') ? { op: 'no', a: uno() } : prende('-') ? { op: 'meno', a: uno() } : dopo());
  const per = catena(uno, ['*', '/', '%']), somma = catena(per, ['+', '-']), ordine = catena(somma, ['<', '>', '<=', '>=']), uguale = catena(ordine, ['==', '!=', '===', '!==']), e = catena(uguale, ['&&']), o = catena(e, ['||']);
  function scelta() { const a = o(); if (!prende('?')) return a; const b = scelta(); vuole(':'); return { op: 'se', a, b, c: scelta() }; }
  const albero = scelta(); if (i < s.length) throw new Error(`resta fuori «${s.slice(i, i + 4).map((x) => x.v).join(' ')}» in: ${testo.slice(0, 120)}`); return albero;
}

// ── Dall'albero alla risposta ──
const tipo = (x) => (x === null ? 'null' : x instanceof Foto ? 'foto' : x instanceof RegExp ? 'regex' : typeof x), male = (t) => { throw new TypeError(t); };
const TESTO = { contains: (t, x) => t.includes(x), beginsWith: (t, x) => t.startsWith(x), endsWith: (t, x) => t.endsWith(x), replace: (t, a, b) => t.replaceAll(a, b), toLowerCase: (t) => t.toLowerCase(), toUpperCase: (t) => t.toUpperCase(), matches: (t, r) => r.test(t) };
function calcola(x, v) {
  switch (x.op) {
    case 'valore': return x.v;
    case 'nome': return v[x.v];
    case 'elenco': return x.r.map((y) => calcola(y, v));
    case 'no': { const a = calcola(x.a, v); return typeof a === 'boolean' ? !a : male('! vuole un sì o un no'); }
    case 'meno': { const a = calcola(x.a, v); return typeof a === 'number' ? -a : male('- vuole un numero'); }
    case '&&': case '||': { const a = calcola(x.a, v); if (typeof a !== 'boolean') male(`${x.op} vuole un sì o un no`); if (a === (x.op === '||')) return a; const b = calcola(x.b, v); return typeof b === 'boolean' ? b : male(`${x.op} vuole un sì o un no`); }
    case 'se': { const a = calcola(x.a, v); return typeof a === 'boolean' ? calcola(a ? x.b : x.c, v) : male('? vuole un sì o un no'); }
    case 'punto': { const a = calcola(x.a, v); if (x.n === 'length' && typeof a === 'string') return a.length; if (a && typeof a === 'object' && !(a instanceof Foto)) return a[x.n] ?? null; return male(`.${x.n} di ${tipo(a)}`); }
    case 'chiama': {
      const a = calcola(x.a, v), arg = x.arg.map((y) => calcola(y, v));
      if (a instanceof Foto) { if (!METODI.has(x.n)) male(`${x.n} non c'è`); return a[x.n](...arg); }
      if (typeof a === 'string' && Object.hasOwn(TESTO, x.n)) { for (const y of arg) if (typeof y !== 'string' && !(x.n === 'matches' && y instanceof RegExp)) male(`${x.n} vuole un testo`); return TESTO[x.n](a, ...arg); }
      return male(`${x.n} di ${tipo(a)}`);
    }
  }
  const a = calcola(x.a, v), b = calcola(x.b, v), ta = tipo(a), tb = tipo(b);
  if (x.op === '==' || x.op === '===') return [ta, tb].includes('foto') ? male('si confrontano valori, non dati') : a === b;
  if (x.op === '!=' || x.op === '!==') return [ta, tb].includes('foto') ? male('si confrontano valori, non dati') : a !== b;
  if (['<', '>', '<=', '>='].includes(x.op)) { if (ta !== tb || !['number', 'string'].includes(ta)) male(`${ta} ${x.op} ${tb}`); return x.op === '<' ? a < b : x.op === '>' ? a > b : x.op === '<=' ? a <= b : a >= b; }
  if (x.op === '+') { if (![ta, tb].every((t) => ['number', 'string'].includes(t))) male(`${ta} + ${tb}`); return a + b; }
  if (ta !== 'number' || tb !== 'number') male(`${ta} ${x.op} ${tb}`); return x.op === '-' ? a - b : x.op === '*' ? a * b : x.op === '/' ? a / b : a % b;
}

// ── I dati ──
export const pezzi = (via) => String(via ?? '').split('/').filter(Boolean);
export function prendi(dati, via) { let x = dati; for (const k of Array.isArray(via) ? via : pezzi(via)) { if (x === null || typeof x !== 'object' || !Object.hasOwn(x, k)) return null; x = x[k]; } return x ?? null; }
/** Come sul server: ciò che è vuoto non esiste. */
export function pulito(x) { if (x === null || x === undefined) return null; if (typeof x !== 'object') return x; const r = {}; let n = 0; for (const [k, v] of Object.entries(x)) { if (/[.#$/[\]]/.test(k) || k === '') throw new Error(`chiave non ammessa: «${k}»`); const y = pulito(v); if (y !== null) { r[k] = y; n++; } } return n ? r : null; }
export function metti(dati, via, valore) {
  const [k, ...resto] = Array.isArray(via) ? via : pezzi(via); if (k === undefined) return pulito(valore);
  const r = dati && typeof dati === 'object' ? { ...dati } : {}, y = resto.length ? metti(r[k] ?? null, resto, valore) : pulito(valore); if (y === null) delete r[k]; else r[k] = y; return Object.keys(r).length ? r : null;
}
/** I valori che mette il server: la sua ora, e gli incrementi su ciò che c'è adesso. */
export function risolvi(valore, prima, ora) {
  if (valore === null || typeof valore !== 'object') return valore;
  if ('.sv' in valore) { const s = valore['.sv']; if (s === 'timestamp') return ora; if (typeof s?.increment === 'number') return typeof prima === 'number' ? prima + s.increment : s.increment; throw new Error('valore del server sconosciuto'); }
  return Object.fromEntries(Object.entries(valore).map(([k, v]) => [k, risolvi(v, prendi(prima, [k]), ora)]));
}
const METODI = new Set(['val', 'child', 'parent', 'exists', 'hasChild', 'hasChildren', 'isNumber', 'isString', 'isBoolean', 'getPriority']);
class Foto {
  constructor(radice, via) { this.radice = radice; this.via = via; }
  get x() { return prendi(this.radice, this.via); }
  val() { const x = this.x; return x !== null && typeof x === 'object' ? { oggetto: true } : x; }
  exists() { return this.x !== null; }
  /** Un percorso vuoto è il punto stesso, e le barre in più non contano: Google fa così (visto sull'emulatore ufficiale). Chi scrive un testo vuoto al posto di un nome passerebbe quindi ogni «esiste?». */
  child(p) { if (typeof p !== 'string') male('child vuole un percorso'); if (/[.#$[\]]/.test(p)) male(`percorso non ammesso: ${p}`); return new Foto(this.radice, [...this.via, ...pezzi(p)]); }
  parent() { return this.via.length ? new Foto(this.radice, this.via.slice(0, -1)) : male('la radice non ha un genitore'); }
  hasChild(p) { return this.child(p).exists(); }
  hasChildren(e) { if (e === undefined) return this.x !== null && typeof this.x === 'object'; if (!e.length) male('hasChildren vuole almeno un nome'); return e.every((p) => this.hasChild(p)); }
  isNumber() { return typeof this.x === 'number'; } isString() { return typeof this.x === 'string'; } isBoolean() { return typeof this.x === 'boolean'; }
  getPriority() { return null; }
}

// ── Le regole ──
const VARIABILI = ['auth', 'now', 'root', 'data'], SCRIVE = [...VARIABILI, 'newData'], LEGGE = [...VARIABILI, 'query'];
export class Regole {
  /** @param {{ rules: any }} json */
  constructor(json) { if (!json?.rules || Object.keys(json).length !== 1) throw new Error('le regole hanno una sola radice: «rules»'); this.radice = this.#nodo(json.rules, []); }
  #nodo(x, jolly) {
    const n = { figli: new Map(), jolly: null, nome: null };
    for (const [k, v] of Object.entries(x)) {
      if (k === '.indexOn') continue;
      if (k.startsWith('.')) { if (!['.read', '.write', '.validate'].includes(k)) throw new Error(`regola sconosciuta ${k}`); n[k] = analizza(String(v), [...(k === '.read' ? LEGGE : SCRIVE), ...jolly]); } else if (k.startsWith('$')) { if (n.jolly) throw new Error(`due nomi liberi nello stesso punto: ${k}`); if (jolly.includes(k)) throw new Error(`${k} c'è già più in alto`); n.jolly = this.#nodo(v, [...jolly, k]); n.nome = k; } else n.figli.set(k, this.#nodo(v, jolly));
    }
    return n;
  }
  #figlio(n, k, nomi) { if (n?.figli.has(k)) return [n.figli.get(k), nomi]; return n?.jolly ? [n.jolly, { ...nomi, [n.nome]: k }] : [null, nomi]; }
  #vale(regola, v) { try { return calcola(regola, v) === true; } catch (e) { if (process.env.REGOLE) console.log('   errore nella regola:', e.message); return false; } }

  /** Può leggere? @param {any} dati @param {string} via @param {{ uid: string } | null} auth */
  legge(dati, via, auth, ora, query = null) {
    let n = this.radice, nomi = {}; const p = pezzi(via), root = new Foto(dati, []);
    for (let i = 0; i <= p.length; i++) { if (n?.['.read'] && this.#vale(n['.read'], { auth, now: ora, root, query, data: new Foto(dati, p.slice(0, i)), ...nomi })) return true; if (i < p.length) [n, nomi] = this.#figlio(n, p[i], nomi); if (!n) return false; }
    return false;
  }

  /** Scrive tutte le modifiche insieme, o nessuna. @param {Record<string, any>} modifiche percorso → valore @returns {{ bene: boolean, dove?: string, dati: any }} */
  scrive(dati, modifiche, auth, ora) {
    let nuovi = dati; for (const [via, x] of Object.entries(modifiche)) nuovi = metti(nuovi, via, risolvi(x, prendi(dati, via), ora));
    for (const via of Object.keys(modifiche)) { const no = this.#controlla(dati, nuovi, pezzi(via), auth, ora); if (no) return { bene: false, dove: `${no} (${via})`, dati }; }
    return { bene: true, dati: nuovi };
  }
  #controlla(dati, nuovi, p, auth, ora) {
    let n = this.radice, nomi = {}, permesso = false; const root = new Foto(dati, []), quadro = (q) => ({ auth, now: ora, root, data: new Foto(dati, q), newData: new Foto(nuovi, q), ...nomi });
    for (let i = 0; i <= p.length; i++) {
      const q = p.slice(0, i); if (n && !permesso && n['.write']) permesso = this.#vale(n['.write'], quadro(q));
      // «.validate» vale per ciò che resta scritto, dalla radice al punto toccato; una cancellazione non ci passa
      if (n?.['.validate'] && prendi(nuovi, q) !== null && prendi(nuovi, p) !== null && !this.#vale(n['.validate'], quadro(q))) return `.validate ${q.join('/')}`;
      if (i < p.length) [n, nomi] = this.#figlio(n, p[i], nomi);
    }
    if (!permesso) return `.write ${p.join('/')}`;
    return prendi(nuovi, p) === null ? null : this.#sotto(n, p, nomi, dati, nuovi, auth, ora, root);
  }
  #sotto(n, p, nomi, dati, nuovi, auth, ora, root) {
    const x = prendi(nuovi, p); if (!n || x === null || typeof x !== 'object') return null;
    for (const k of Object.keys(x)) { const q = [...p, k], [f, m] = this.#figlio(n, k, nomi); if (!f) continue; if (f['.validate'] && !this.#vale(f['.validate'], { auth, now: ora, root, data: new Foto(dati, q), newData: new Foto(nuovi, q), ...m })) return `.validate ${q.join('/')}`; const no = this.#sotto(f, q, m, dati, nuovi, auth, ora, root); if (no) return no; }
    return null;
  }
}
