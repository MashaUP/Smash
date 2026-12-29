// I premi della serata. Li decidono i numeri: ogni premio dice chi, perché, e con quale dato. Se i dati non bastano, o se vincerebbero tutti, il premio non c'è.
import { percentuali, quanti } from './base.js';
import { MODELLI, SUONI } from './catalogo.js';
import { numeri } from './classifiche.js';
import { NOMI, TIPI } from './conteggi.js';

/** Fino a tre a pari merito. Oltre, un premio non dice più niente. */
export const INSIEME = 3;
const MEME = new Set(MODELLI.meme.pagine[0].pulsanti.map(([s]) => s));

/** Premi per i suoni più famosi: il nome vale se il pulsante si chiama ancora così, altrimenti prende quello che ha adesso. */
const FAMOSI = {
  bruh: { nome: 'Regina del Bruh', con: (n) => `Regina di «${n}»`, testo: 'Una parola sola, detta al momento giusto.', icona: 'mah', colore: 0 },
  applausi: { nome: 'CEO degli Applausi', con: (n) => `CEO di «${n}»`, testo: 'Applaude tutto, anche i disastri.', icona: 'applausi', colore: 3 },
  risate: { nome: 'Re delle Risate', con: (n) => `Re di «${n}»`, testo: 'Ride anche alle battute brutte.', icona: 'sorriso', colore: 4 },
  wow: { nome: 'Wow Specialist', con: (n) => `«${n}» Specialist`, testo: 'Ogni cosa è una meraviglia.', icona: 'stella-cadente', colore: 1 },
  fail: { nome: 'Fail Master', con: (n) => `«${n}» Master`, testo: 'Sempre sul posto quando va storto qualcosa.', icona: 'ko', colore: 2 },
};

/** Quanto sono sparse le azioni: 0 tutte su una cosa sola, 1 in parti uguali su tutte. */
const sparse = (valori, tra = valori.length) => { const t = valori.reduce((a, b) => a + b, 0); if (!t || tra < 2) return 0; return -valori.filter((v) => v > 0).reduce((s, v) => s + (v / t) * Math.log(v / t), 0) / Math.log(tra); };
const volte = (n) => quanti(n, 'volta', 'volte');

/**
 * @param {{ persone: any[], tasti: any[] }} r il riepilogo della serata (nucleo/riepilogo.js)
 * @returns {{ id: string, nome: string, testo: string, icona: string, colore: number, vincitori: any[], dato: string }[]}
 */
export function assegna({ persone, tasti }) {
  const gente = persone.map((p) => { const n = numeri(p.conti), tutti = [...TIPI.map((t) => [t, p.conti[t]]), ...Object.entries(p.conti.suoni)].filter(([, x]) => x > 0).sort((a, b) => b[1] - a[1]); return { p, n, tutti, quota: n.tutto ? (tutti[0]?.[1] ?? 0) / n.tutto : 0 }; }).filter((g) => g.n.tutto > 0);
  if (gente.length < 2) return []; // da soli non si vince contro nessuno
  const tasto = new Map(tasti.map((t) => [t.id, t])), nomeDi = (k) => NOMI[k] ?? tasto.get(k)?.nome ?? '?', premi = [];
  /** quanto: i punti di ognuno, o null se non può vincere. Vince chi ne ha di più; a pari punti insieme. dato: la prova, con i numeri di chi ha vinto. */
  const premio = (id, nome, testo, icona, colore, quanto, dato) => {
    const punti = gente.map((g) => [g, quanto(g)]).filter(([, x]) => x !== null && x > 0); if (!punti.length) return; const massimo = Math.max(...punti.map(([, x]) => x)), primi = punti.filter(([, x]) => Math.abs(x - massimo) < 1e-9).map(([g]) => g);
    if (primi.length > INSIEME || primi.length === gente.length) return; premi.push({ id, nome, testo, icona, colore, vincitori: primi.map((g) => g.p), dato: dato(primi[0]) });
  };
  const almeno = (min, f) => (g) => { const x = f(g); return x >= min ? x : null; }, conDati = (min, f) => (g) => (g.n.tutto >= min ? f(g) : null);
  const somma = (g, chi) => tasti.filter(chi).reduce((n, t) => n + (g.p.conti.suoni[t.id] ?? 0), 0);

  // ── Smash e Pass ──
  premio('attivo', 'Il partecipante più attivo', 'Le dita non si sono fermate un secondo.', 'fulmine', 1, almeno(5, (g) => g.n.tutto), (g) => quanti(g.n.tutto, 'azione', 'azioni'));
  premio('smash', 'Smash Queen / King', 'Cuore grande, porta sempre aperta.', 'corona', 3, almeno(3, (g) => g.n.smash), (g) => `${g.n.smash} Smash`);
  premio('pass', 'Pass Master', 'Standard altissimi, pietà pochissima.', 'pollice-giu', 2, almeno(3, (g) => g.n.pass), (g) => `${g.n.pass} Pass`);
  premio('mega', 'Mega Energy', 'Perché premere, quando si può tenere premuto?', 'bomba', 5, almeno(2, (g) => g.n.mega), (g) => `${g.n.mega} Mega: ${g.n.megaSmash} Smash e ${g.n.megaPass} Pass`);
  const quota = (campo) => conDati(10, (g) => { const q = g.n[campo] / g.n.tutto; return q >= 0.4 ? q : null; }), detto = (campo) => (g) => `${NOMI[campo]} il ${percentuali([g.n[campo], g.n.tutto - g.n[campo]])[0]}% delle volte (${g.n[campo]} su ${g.n.tutto})`;
  premio('smash-quota', 'Smash Addict', 'Dice di sì prima ancora di guardare.', 'cuore', 7, quota('smash'), detto('smash'));
  premio('pass-quota', 'Pass Lover', 'No. Nemmeno. Avanti il prossimo.', 'no', 6, quota('pass'), detto('pass'));

  // ── Soundboard: valgono i pulsanti che c'erano davvero, con il nome e il suono che avevano ──
  const visti = new Set();
  for (const [suono, f] of Object.entries(FAMOSI)) {
    const suoi = tasti.filter((t) => t.suono === suono); if (!suoi.length) continue; for (const t of suoi) visti.add(t.id);
    const quello = suoi.reduce((a, b) => (gente.reduce((n, g) => n + (g.p.conti.suoni[b.id] ?? 0), 0) > gente.reduce((n, g) => n + (g.p.conti.suoni[a.id] ?? 0), 0) ? b : a)), suo = quello.nome === SUONI[suono].nome;
    premio(`suono-${suono}`, suo ? f.nome : f.con(quello.nome), f.testo, f.icona, f.colore, almeno(3, (g) => somma(g, (t) => t.suono === suono)), (g) => `${quello.nome}, ${volte(somma(g, (t) => t.suono === suono))}`);
  }
  premio('meme', 'Meme Lord', 'Ormai parla solo per citazioni.', 'maschera', 8, almeno(5, (g) => somma(g, (t) => MEME.has(t.suono) || /meme/i.test(t.pagina))), (g) => `${somma(g, (t) => MEME.has(t.suono) || /meme/i.test(t.pagina))} suoni Meme`);
  premio('dj', 'DJ della Serata', 'Ha provato tutta la consolle.', 'vinile', 9, almeno(4, (g) => g.n.diversi), (g) => `${g.n.diversi} suoni diversi`);
  premio('suoni', 'Soundboard Addict', 'Il silenzio non fa per tutti.', 'radio', 4, almeno(5, (g) => g.n.suoni), (g) => `${g.n.suoni} pressioni sulla Soundboard`);
  // Gli altri pulsanti, anche quelli inventati dall'host: un premio ai tre più usati
  const altri = tasti.filter((t) => !visti.has(t.id)).map((t) => [t, gente.reduce((n, g) => n + (g.p.conti.suoni[t.id] ?? 0), 0)]).filter(([, n]) => n >= 5).sort((a, b) => b[1] - a[1]).slice(0, 3);
  for (const [t] of altri) premio(`tasto-${t.id}`, `Fan n. 1 di «${t.nome}»`, 'Ha trovato il suo suono e non lo molla più.', t.icona, t.colore, almeno(3, (g) => g.p.conti.suoni[t.id] ?? 0), (g) => `${t.nome}, ${volte(g.p.conti.suoni[t.id])}`);

  // ── Che tipo sei ──
  const pagine = [...new Set(tasti.map((t) => t.pagina))], reparti = (g) => [...TIPI.map((t) => g.p.conti[t]), ...pagine.map((x) => somma(g, (t) => t.pagina === x))];
  premio('equilibrato', 'Il più equilibrato', 'Un po’ di tutto, come al buffet.', 'pace', 6, conDati(12, (g) => { const v = [g.n.smash, g.n.pass, g.n.mega, g.n.suoni], s = sparse(v); return v.filter((x) => x > 0).length >= 3 && s >= 0.75 ? s : null; }), (g) => { const v = percentuali([g.n.smash, g.n.pass, g.n.mega, g.n.suoni]); return `Smash ${v[0]}%, Pass ${v[1]}%, Mega ${v[2]}%, suoni ${v[3]}%`; });
  premio('monotematico', 'Il monotematico', 'Perché cambiare, se funziona?', 'bersaglio', 0, conDati(10, (g) => (g.quota >= 0.75 ? g.quota : null)), (g) => `${nomeDi(g.tutti[0][0])} il ${Math.round(g.quota * 100)}% delle volte (${g.tutti[0][1]} su ${g.n.tutto})`);
  premio('tuttofare', 'Il tuttofare', 'Nessun reparto è rimasto scoperto.', 'mondo', 1, almeno(4, (g) => reparti(g).filter((x) => x > 0).length), (g) => `${reparti(g).filter((x) => x > 0).length} categorie diverse`);
  premio('martellatore', 'Il martellatore', 'Il pulsante ha chiesto pietà.', 'martello', 2, almeno(8, (g) => g.p.serie?.n ?? 0), (g) => `${nomeDi(g.p.serie.t)}, ${g.p.serie.n} volte di fila`);
  premio('imprevedibile', 'Il più imprevedibile', 'Nemmeno le sue dita sanno che cosa premeranno.', 'dado', 5, conDati(12, (g) => { const diversi = g.tutti.length, s = sparse(g.tutti.map(([, n]) => n)); return diversi >= 5 && s >= 0.7 ? Math.exp(s * Math.log(diversi)) : null; }), (g) => `${g.tutti.length} pulsanti diversi, il preferito solo il ${Math.round(g.quota * 100)}% delle volte`);
  return premi;
}

/** Quelli da mostrare uno alla volta: pochi, e se si può ogni volta una persona diversa. Gli altri si leggono con calma nell'elenco. */
export function inScena(premi, quanti = 6) {
  const visti = new Set(), scelti = []; for (const giro of [true, false]) for (const p of premi) { if (scelti.length >= quanti) break; if (scelti.includes(p) || (giro && p.vincitori.every((v) => visti.has(v.id)))) continue; scelti.push(p); for (const v of p.vincitori) visti.add(v.id); }
  return premi.filter((p) => scelti.includes(p)).reverse(); // il più importante per ultimo
}
