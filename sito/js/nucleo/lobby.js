// Lobby locale: si sceglie chi sta giocando, si preme, e l'azione va a suo nome. Classifica in tempo reale, tutto su questo dispositivo.
import { cambiaIn, percentuali, testoPulito } from './base.js';
import { TIPI } from './conteggi.js';

export const NOME = 20, PERSONE = 30;
/** Quante azioni restano correggibili una per una. Le più vecchie si sommano: la classifica non cambia e il salvataggio resta veloce anche dopo ore. */
export const DETTAGLIO = 800, BLOCCO = 200;
export const CRITERI = [['smash', 'Più Smash'], ['pass', 'Più Pass'], ['megaSmash', 'Più Mega Smash'], ['megaPass', 'Più Mega Pass'], ['totale', 'Più azioni']];

const zero = () => ({ smash: 0, pass: 0, megaSmash: 0, megaPass: 0 });
export const nuova = ({ id, quando, persone = [] }) => ({ id, creata: quando, mossa: quando, stato: 'preparazione', persone, attivo: persone[0]?.id ?? null, azioni: [], vecchie: {}, criterio: 'smash' });

// ── Persone ──
export function aggiungi(l, { id, nome, colore = 0 }) {
  const n = testoPulito(nome, NOME);
  if (!n || l.stato === 'finita' || l.persone.length >= PERSONE || l.persone.some((p) => p.id === id)) return l;
  return { ...l, persone: [...l.persone, { id, nome: n, colore }], attivo: l.attivo ?? id };
}
export const rinomina = (l, id, nome) => { const n = testoPulito(nome, NOME); return n ? { ...l, persone: cambiaIn(l.persone, id, (p) => ({ ...p, nome: n })) } : l; };
export const scegli = (l, id) => (l.attivo !== id && l.persone.some((p) => p.id === id) ? { ...l, attivo: id } : l);
/** Toglie una persona e tutte le sue azioni. */
export function togli(l, id) {
  if (!l.persone.some((p) => p.id === id)) return l;
  const persone = l.persone.filter((p) => p.id !== id), vecchie = { ...l.vecchie }, i = l.persone.findIndex((p) => p.id === id); delete vecchie[id];
  return { ...l, persone, vecchie, azioni: l.azioni.filter((a) => a.chi !== id), attivo: l.attivo === id ? (persone[Math.min(i, persone.length - 1)]?.id ?? null) : l.attivo };
}

// ── Sessione ──
export const inizia = (l) => (l.stato === 'preparazione' && l.persone.length >= 1 ? { ...l, stato: 'attiva', attivo: l.attivo ?? l.persone[0].id } : l);
export const pausa = (l) => (l.stato === 'attiva' ? { ...l, stato: 'pausa' } : l);
export const riprendi = (l) => (l.stato === 'pausa' ? { ...l, stato: 'attiva' } : l);
export const termina = (l) => (l.stato === 'attiva' || l.stato === 'pausa' ? { ...l, stato: 'finita' } : l);
export const riapri = (l) => (l.stato === 'finita' ? { ...l, stato: 'attiva', attivo: l.attivo ?? l.persone[0]?.id ?? null } : l);
export const criterio = (l, c) => (l.criterio !== c && CRITERI.some(([k]) => k === c) ? { ...l, criterio: c } : l);

/** «chi» è la persona scelta quando è cominciata la pressione, non quella scelta adesso. */
export function registra(l, { id, chi, tipo, quando }) {
  if (l.stato !== 'attiva' || !TIPI.includes(tipo) || !l.persone.some((p) => p.id === chi) || l.azioni.some((a) => a.id === id)) return l;
  return compatta({ ...l, azioni: [...l.azioni, { id, chi, tipo, quando }], mossa: quando });
}
function compatta(l) {
  if (l.azioni.length <= DETTAGLIO + BLOCCO) return l;
  const vecchie = { ...l.vecchie };
  for (const a of l.azioni.slice(0, BLOCCO)) if (!a.annullata) vecchie[a.chi] = { ...zero(), ...vecchie[a.chi], [a.tipo]: (vecchie[a.chi]?.[a.tipo] ?? 0) + 1 };
  return { ...l, vecchie, azioni: l.azioni.slice(BLOCCO) };
}

// ── Correzioni ──
export const ultima = (l) => l.azioni.findLast((a) => !a.annullata) ?? null;
export const annulla = (l, id) => ({ ...l, azioni: cambiaIn(l.azioni, id, (a) => (a.annullata ? a : { ...a, annullata: true })) });
export const rimetti = (l, id) => ({ ...l, azioni: cambiaIn(l.azioni, id, (a) => { if (!a.annullata) return a; const b = { ...a }; delete b.annullata; return b; }) });
export const correggi = (l, id, { tipo, chi }) => ((tipo !== undefined && !TIPI.includes(tipo)) || (chi !== undefined && !l.persone.some((p) => p.id === chi)) ? l : { ...l, azioni: cambiaIn(l.azioni, id, (a) => ({ ...a, tipo: tipo ?? a.tipo, chi: chi ?? a.chi })) });
export const azzera = (l, id) => { const vecchie = { ...l.vecchie }; delete vecchie[id]; return { ...l, vecchie, azioni: l.azioni.filter((a) => a.chi !== id) }; };
export const azzeraTutto = (l) => ({ ...l, azioni: [], vecchie: {} });

// ── Classifica ──
export function conti(l) {
  const c = new Map(l.persone.map((p) => [p.id, { ...zero(), ...l.vecchie[p.id] }]));
  for (const a of l.azioni) if (!a.annullata && c.has(a.chi)) c.get(a.chi)[a.tipo]++;
  return c;
}
/** Pari punti, pari posto: 1°, 1°, 3°. Dentro il pareggio, in ordine alfabetico. La percentuale Smash conta anche i Mega Smash. */
export function classifica(l, per = l.criterio) {
  const c = conti(l), righe = l.persone.map((persona) => { const x = c.get(persona.id), totale = TIPI.reduce((n, t) => n + x[t], 0); return { persona, ...x, totale, percSmash: percentuali([x.smash + x.megaSmash, x.pass + x.megaPass])[0] }; });
  righe.sort((a, b) => b[per] - a[per] || a.persona.nome.localeCompare(b.persona.nome, 'it'));
  return righe.map((r) => ({ ...r, posto: 1 + righe.filter((q) => q[per] > r[per]).length, pari: righe.filter((q) => q[per] === r[per]).length > 1 }));
}
export function totali(l) { const s = zero(); for (const x of conti(l).values()) for (const t of TIPI) s[t] += x[t]; return { ...s, totale: TIPI.reduce((n, t) => n + s[t], 0) }; }
