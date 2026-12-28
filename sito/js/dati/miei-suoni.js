// I suoni importati: un posto solo per tutta l'app. Ogni file si salva una volta, anche se lo usano dieci pulsanti.
import { nuovoId, testoPulito } from '../nucleo/base.js';
import * as Scelte from '../nucleo/scelte.js';
import * as Board from '../nucleo/soundboard.js';

export const MASSIMI = 300;
export const trova = (stato, id) => stato.leggi('suoni').elenco.find((s) => s.id === id) ?? null;
export const uguale = (stato, sha) => stato.leggi('suoni').elenco.find((s) => s.sha === sha) ?? null;
export const spazio = (stato) => stato.leggi('suoni').elenco.reduce((n, s) => n + s.byte, 0);

const scheda = (id, f, nome, creato) => ({ id, nome, tipo: f.tipo, byte: f.byte, durata: f.durata, sha: f.sha, creato, guadagno: f.guadagno, onda: f.onda });

/** Salva un file già controllato. Se c'era già, restituisce quello. */
export async function salva(stato, f, nome) {
  const c = uguale(stato, f.sha); if (c) return { id: c.id, giaCera: true, nome: c.nome };
  const id = nuovoId(), n = testoPulito(nome, 40) || f.nome, quando = Date.now();
  await stato.cambiaConAudio({ suoni: (s) => (s.elenco.length >= MASSIMI ? s : { elenco: [...s.elenco, scheda(id, f, n, quando)] }) }, { metti: [[id, f.dati]] });
  return { id, giaCera: false, nome: n };
}

/** Cambia il file e tiene il posto: chi usava il vecchio suona il nuovo. */
export async function sostituisci(stato, id, f) { await stato.cambiaConAudio({ suoni: (s) => ({ elenco: s.elenco.map((x) => (x.id === id ? scheda(id, f, x.nome, x.creato) : x)) }) }, { metti: [[id, f.dati]] }); }

export const rinomina = (stato, id, nome) => { const n = testoPulito(nome, 40); if (n) stato.cambia({ suoni: (s) => ({ elenco: s.elenco.map((x) => (x.id === id && x.nome !== n ? { ...x, nome: n } : x)) }) }); };

/** Dove viene usato un suono: serve prima di eliminarlo. */
export function usi(stato, id) { const s = Scelte.mio(id); return { voci: Scelte.usi(stato.leggi('voci'), s), pulsanti: Board.usi(stato.leggi('soundboard'), s) }; }

/** Elimina il file e sistema chi lo usava: le voci tornano a quella di serie, i pulsanti al suono originale o restano senza suono. */
export async function elimina(stato, id) {
  const s = Scelte.mio(id);
  await stato.cambiaConAudio({ suoni: (x) => ({ elenco: x.elenco.filter((y) => y.id !== id) }), voci: (v) => Scelte.senzaSuono(v, s), soundboard: (b) => Board.senzaSuono(b, s) }, { togli: [id] });
}
