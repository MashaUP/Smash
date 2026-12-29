// Piccoli attrezzi usati ovunque. Niente DOM, niente memoria: solo conti.

/** Identificativo corto e unico. */
export function nuovoId() {
  const b = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(b, (x) => (x % 36).toString(36)).join('') + (Date.now() % 1679616).toString(36).padStart(4, '0');
}

export const fra = (min, x, max) => Math.min(max, Math.max(min, x));

/** Testo scritto da una persona: senza a capo, senza spazi doppi, non più lungo di «max». */
export const testoPulito = (x, max = 40) => (typeof x === 'string' ? x : '').replace(/[\s\u200b-\u200f\u2028-\u202e]+/g, ' ').trim().slice(0, max).trim();

/** Cambia un elemento di un elenco senza toccare gli altri. Se la modifica non cambia niente, restituisce lo stesso elenco. */
export function cambiaIn(elenco, id, modifica) {
  let toccato = false;
  const nuovo = elenco.map((x) => { if (x.id !== id) return x; const y = modifica(x); if (y !== x) toccato = true; return y; });
  return toccato ? nuovo : elenco;
}

export function sposta(elenco, da, a) {
  if (da < 0 || da >= elenco.length) return elenco;
  const verso = fra(0, a, elenco.length - 1);
  if (verso === da) return elenco;
  const nuovo = elenco.slice(), [x] = nuovo.splice(da, 1);
  nuovo.splice(verso, 0, x);
  return nuovo;
}

/** Percentuali intere che sommano sempre a 100 (metodo dei resti più grandi). Se non c'è niente da contare, tutti zero. */
export function percentuali(valori) {
  const totale = valori.reduce((a, b) => a + b, 0);
  if (!totale) return valori.map(() => 0);
  const esatte = valori.map((v) => (v * 100) / totale), intere = esatte.map(Math.floor);
  let resto = 100 - intere.reduce((a, b) => a + b, 0);
  const ordine = esatte.map((e, i) => [e - intere[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (const [, i] of ordine) { if (resto <= 0) break; intere[i]++; resto--; }
  return intere;
}

const NUMERO = new Intl.NumberFormat('it-IT', { useGrouping: 'always' });
export const numero = (n) => NUMERO.format(n);
export const quanti = (n, uno, molti) => `${numero(n)} ${n === 1 ? uno : molti}`;

export function dimensione(byte) {
  if (byte < 1024) return `${byte} B`;
  if (byte < 1048576) return `${Math.round(byte / 1024)} KB`;
  if (byte < 1000 * 1048576) return `${(byte / 1048576).toLocaleString('it-IT', { maximumFractionDigits: 1 })} MB`;
  return `${(byte / 1073741824).toLocaleString('it-IT', { maximumFractionDigits: 1 })} GB`;
}

export function durata(s) {
  if (s < 10) return `${s.toLocaleString('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;
  const intero = Math.round(s);
  return intero < 60 ? `${intero} s` : `${Math.floor(intero / 60)}:${String(intero % 60).padStart(2, '0')} min`;
}

/** «29 dicembre 2026» */
export const giornoPieno = (t) => new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });

/** «adesso», «5 min fa», «ieri alle 21:40», «12 dic alle 21:40» */
export function quandoFu(t, ora = Date.now()) {
  const min = Math.floor((ora - t) / 60000), d = new Date(t), orario = d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  if (min < 1) return 'adesso';
  if (min < 60) return `${min} min fa`;
  const giorno = (x) => { const y = new Date(x); return new Date(y.getFullYear(), y.getMonth(), y.getDate()).getTime(); };
  const giorni = Math.round((giorno(ora) - giorno(t)) / 86400000);
  if (giorni === 0) return `oggi alle ${orario}`;
  if (giorni === 1) return `ieri alle ${orario}`;
  return `${d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date(ora).getFullYear() ? { year: 'numeric' } : {}) })} alle ${orario}`;
}
