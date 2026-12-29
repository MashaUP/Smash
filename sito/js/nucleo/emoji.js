// Le emoji scritte dalla tastiera del telefono. Una famiglia, una bandiera o un pollice di un altro colore sono fatte di tanti pezzi, ma sono un'emoji sola.
// Le riconosce la forma che lo standard Unicode dà alle emoji (UTS 51), non un elenco. Valgono anche quelle più nuove del browser: per lui sono caratteri non ancora assegnati (Cn), ma nei posti che Unicode tiene da parte per le emoji.
const CODA = '(?:\\p{Emoji_Modifier}|\\uFE0F\\u20E3?|\\u20E3|[\\u{E0020}-\\u{E007E}]+\\u{E007F})?', UNA = `(?:\\p{Regional_Indicator}{2}|(?:\\p{Emoji}|(?=\\p{Cn})\\p{Extended_Pictographic})${CODA})`;
const FORMA = new RegExp(`${UNA}(?:\\u200D${UNA})*`, 'gu');
/** Cifre, # e * per lo standard sono «emoji», ma si vedono come tali solo dentro un tasto: 1️⃣. */
const buona = (e) => (/^[0-9#*]/.test(e) ? e.includes('\u20E3') : /\p{Extended_Pictographic}|\p{Regional_Indicator}{2}|^\p{Emoji_Modifier}/u.test(e));
/** Certe tastiere mandano ❤ senza il segno che chiede il disegno: da solo si vedrebbe in bianco e nero, come una lettera. */
const colorata = (e) => (/^\p{Extended_Pictographic}$/u.test(e) && !/^[\p{Emoji_Presentation}\p{Cn}]$/u.test(e) ? `${e}\uFE0F` : e);

export const INSIEME = 5, LUNGA = 200;
/** Quelle pronte sotto il dito, finché ognuno non mette le sue. Nella barra ce ne stanno al massimo SEDICI. */
export const RAPIDE = ['😂', '💀', '🔥', '👑', '😭', '❤️'], SEDICI = 16;

/** Le emoji dentro un testo, una per una. Tutto il resto non conta. */
export const cerca = (testo) => (String(testo ?? '').match(FORMA) ?? []).filter(buona).map(colorata);
/** L'emoji con cui comincia un testo, così com'è scritta. Null se comincia con altro. */
export function prima(testo) { const t = String(testo ?? '').trim(), e = t.match(FORMA)?.[0]; return e && t.startsWith(e) && buona(e) ? e : null; }
/**
 * Che cosa si può mandare di ciò che è stato scritto.
 * @returns {{ emoji: string[], testo: string, altro: boolean, troppe: boolean }} altro: c'erano anche lettere o segni. troppe: le ultime non partono
 */
export function prepara(scritto) {
  const tutte = cerca(scritto), emoji = []; let lunghe = 0; for (const e of tutte) { if (emoji.length >= INSIEME || lunghe + e.length > LUNGA) break; emoji.push(e); lunghe += e.length; }
  return { emoji, testo: emoji.join(''), altro: String(scritto ?? '').replace(FORMA, (e) => (buona(e) ? '' : e)).trim() !== '', troppe: emoji.length < tutte.length };
}
/** Una reazione arrivata dal server: si ricontrolla, perché chi la manda potrebbe non usare questa app. Vuota se non è fatta di sole emoji. */
export const ricevuta = (testo) => { const p = prepara(testo); return p.altro || p.troppe ? [] : p.emoji; };

/** ❤ e ❤️ sono la stessa emoji: per contarle si toglie il segno che chiede il disegno. */
export const chiave = (e) => e.replaceAll('\uFE0F', '');

/** Le emoji di un testo messe in fondo alla barra rapida, senza doppioni. */
export const aggiungi = (barra, testo) => { const r = [...barra]; for (const e of cerca(testo)) if (r.length < SEDICI && !r.some((x) => chiave(x) === chiave(e))) r.push(e); return r; };

/** Quante volte è stata usata ogni emoji, dalla più usata. @param {string[][]} reazioni */
export function conta(reazioni) {
  const m = new Map(); for (const r of reazioni) for (const e of r) { const k = chiave(e), x = m.get(k); if (x) x.n++; else m.set(k, { emoji: e, n: 1, da: m.size }); }
  return [...m.values()].sort((a, b) => b.n - a.n || a.da - b.da).map(({ emoji, n }) => ({ emoji, n }));
}
