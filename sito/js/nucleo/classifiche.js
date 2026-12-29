// Le classifiche della lobby su più telefoni. Si calcolano tutte dagli stessi conti, che sono la somma delle sole azioni valide: quelle annullate non ci arrivano.
import { TIPI } from './conteggi.js';

/** [chiave, nome, come si chiama ciò che si conta: una, molte] */
export const CATEGORIE = [
  ['tutto', 'Generale', 'azione', 'azioni'], ['smash', 'Smash', 'Smash', 'Smash'], ['pass', 'Pass', 'Pass', 'Pass'], ['megaSmash', 'Mega Smash', 'Mega Smash', 'Mega Smash'], ['megaPass', 'Mega Pass', 'Mega Pass', 'Mega Pass'],
  ['due', 'Smash e Pass', 'azione', 'azioni'], ['mega', 'Mega', 'Mega', 'Mega'], ['suoni', 'Soundboard', 'suono', 'suoni'], ['diversi', 'Suoni diversi', 'pulsante', 'pulsanti'],
];
export const eCategoria = (k) => CATEGORIE.some(([c]) => c === k);

/** Tutti i numeri di una persona. «due» sono Smash e Pass normali, «mega» i due Mega, «diversi» quanti pulsanti diversi della Soundboard ha usato. */
export function numeri(c) {
  const suoni = Object.values(c.suoni).reduce((n, x) => n + x, 0), due = c.smash + c.pass, mega = c.megaSmash + c.megaPass;
  return { ...Object.fromEntries(TIPI.map((t) => [t, c[t]])), due, mega, suoni, diversi: Object.values(c.suoni).filter((x) => x > 0).length, tutto: due + mega + suoni, tasti: c.suoni };
}

/**
 * Pari punti, pari posto: 1°, 1°, 3°. Dentro il pareggio, in ordine alfabetico.
 * @param {{ id: string, nome: string }[]} persone @param {(id: string) => number} quanto
 */
export function ordina(persone, quanto) {
  const righe = persone.map((persona) => ({ persona, n: quanto(persona.id) })).sort((a, b) => b.n - a.n || a.persona.nome.localeCompare(b.persona.nome, 'it') || (a.persona.id < b.persona.id ? -1 : 1));
  return righe.map((r) => ({ ...r, posto: 1 + righe.filter((q) => q.n > r.n).length, pari: righe.filter((q) => q.n === r.n).length > 1 }));
}
/** @param {Map<string, ReturnType<typeof numeri>>} tutti @param {string} categoria una di CATEGORIE, oppure un pulsante della Soundboard: «b3» */
export const classifica = (persone, tutti, categoria) => ordina(persone, (id) => { const n = tutti.get(id); return n ? (eCategoria(categoria) ? n[categoria] : (n.tasti[categoria] ?? 0)) : 0; });

/** Pulsante per pulsante, dal più premuto: chi lo ha usato, in ordine. Quelli mai premuti non ci sono. */
export function perPulsante(persone, tutti, tasti) {
  return tasti.map((tasto) => { const righe = classifica(persone, tutti, tasto.id).filter((r) => r.n > 0); return { tasto, righe, totale: righe.reduce((n, r) => n + r.n, 0) }; }).filter((x) => x.totale).sort((a, b) => b.totale - a.totale || a.tasto.nome.localeCompare(b.tasto.nome, 'it'));
}
export function totali(persone, tutti) { const t = { smash: 0, pass: 0, megaSmash: 0, megaPass: 0, suoni: 0, tutto: 0 }; for (const p of persone) { const n = tutti.get(p.id); if (n) for (const k of Object.keys(t)) t[k] += n[k]; } return t; }
