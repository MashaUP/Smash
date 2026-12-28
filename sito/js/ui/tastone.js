// Il pulsante grande: Smash o Pass. Collega dita, mouse, tastiera e screen reader al riconoscitore di pressioni, e mostra subito che cosa sta succedendo.
import { h } from './disegna.js';
import { segno } from './pezzi.js';
import { Pressioni } from '../nucleo/pressione.js';

const MARGINE = 26; // quanti pixel può scivolare fuori il dito prima che il tocco si annulli
const NOMI = { smash: 'Smash', pass: 'Pass' };

/**
 * Una coppia di pulsanti che lavorano insieme.
 * @param {object} o
 * @param {() => { mega: boolean, soglia: number, subito?: boolean, contesto?: any } | null} o.leggi com'è adesso; null: i pulsanti sono fermi
 * @param {(tipo: string, info: { gesto: number, contesto: any }) => void} o.suAzione tipo: smash, pass, megaSmash, megaPass
 */
export function coppia({ leggi, suAzione }) {
  const nodi = {}, conclusa = {};
  const pressioni = new Pressioni({
    suAzione(azione, p) { conclusa[p.tasto] = performance.now(); suAzione(azione === 'lunga' ? { smash: 'megaSmash', pass: 'megaPass' }[p.tasto] : p.tasto, { gesto: azione === 'lunga' ? 0 : p.fine ?? p.inizio, contesto: p.contesto }); scoppio(nodi[p.tasto], azione === 'lunga'); },
    suCambio(p) {
      const el = nodi[p.tasto]; if (!el) return;
      if (p.stato === 'attesa') { el.style.setProperty('--soglia', `${p.soglia}ms`); el.dataset.giu = p.soglia > 1e6 ? 'si' : 'carica'; }
      else if (p.stato === 'lunga') el.dataset.giu = 'mega'; else if (!pressioni.inAttesa(p.tasto)) { delete el.dataset.giu; if (p.stato === 'annullata') conclusa[p.tasto] = performance.now(); }
      if (p.stato === 'lunga') setTimeout(() => { if (el.dataset.giu === 'mega') delete el.dataset.giu; }, 420);
    },
  });
  const giu = (tasto, dito, ora) => { const s = leggi(); if (!s) return; pressioni.giu({ dito, tasto, ora, soglia: s.mega ? s.soglia : s.subito === false ? 1e9 : null, contesto: s.contesto }); };
  const su = (dito, ora) => { const p = pressioni.attive.get(dito); if (p) p.fine = ora; pressioni.su({ dito, ora }); };

  function collega(tasto, el) {
    nodi[tasto] = el;
    const eventi = {
      pointerdown(e) { if (e.button !== 0) return; conclusa[tasto] = performance.now(); try { el.setPointerCapture(e.pointerId); } catch { /* il dito è già andato via */ } giu(tasto, e.pointerId, e.timeStamp); },
      pointermove(e) { if (!pressioni.attive.has(e.pointerId)) return; const r = el.getBoundingClientRect(); if (e.clientX < r.left - MARGINE || e.clientX > r.right + MARGINE || e.clientY < r.top - MARGINE || e.clientY > r.bottom + MARGINE) pressioni.annulla(e.pointerId); },
      pointerup(e) { conclusa[tasto] = performance.now(); su(e.pointerId, e.timeStamp); }, pointercancel(e) { pressioni.annulla(e.pointerId); }, lostpointercapture(e) { pressioni.annulla(e.pointerId); },
      keydown(e) { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); if (!e.repeat) giu(tasto, `tasto-${e.key}`, e.timeStamp); },
      keyup(e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); su(`tasto-${e.key}`, e.timeStamp); } },
      blur() { pressioni.annulla('tasto- '); pressioni.annulla('tasto-Enter'); }, contextmenu(e) { e.preventDefault(); }, dragstart(e) { e.preventDefault(); },
      // Uno screen reader manda solo il «click»: qui diventa un tocco breve. Dopo un tocco vero, il click che lo segue si ignora
      click(e) { e.preventDefault(); if (performance.now() - (conclusa[tasto] ?? -1e9) < 900) return; const s = leggi(); if (s) { suAzione(tasto, { gesto: e.timeStamp, contesto: s.contesto }); scoppio(el, false); } },
    };
    for (const [n, f] of Object.entries(eventi)) el.addEventListener(n, f);
    return () => { if (nodi[tasto] === el) delete nodi[tasto]; for (const d of [...pressioni.attive.values()]) if (d.tasto === tasto) pressioni.annulla(d.dito); };
  }
  return {
    annulla: () => pressioni.annullaTutte(), occupata: () => pressioni.attive.size > 0,
    /** Scorciatoie da tastiera valide in tutta la schermata: S e P. */
    tasto(e, premuto) { const t = { s: 'smash', p: 'pass' }[e.key.toLowerCase()]; if (!t || !nodi[t]) return false; if (premuto) { if (!e.repeat) giu(t, `lettera-${t}`, e.timeStamp); } else su(`lettera-${t}`, e.timeStamp); return true; },
    mega(tipo, gesto) { const s = leggi(); if (!s) return; suAzione(tipo, { gesto, contesto: s.contesto }); scoppio(nodi[tipo === 'megaSmash' ? 'smash' : 'pass'], true); },
    disegna: ({ mega, fermi = false }) => h('div', { chiave: 'palco', class: 'palco' }, h('div', { class: 'coppia' }, ['smash', 'pass'].map((t) => h('button', { chiave: `tastone-${t}`, type: 'button', class: `tastone ${t}`, 'data-tasto': t, 'aria-label': mega ? `${NOMI[t]}. Tieni premuto per Mega ${NOMI[t]}` : NOMI[t], 'aria-keyshortcuts': t[0].toUpperCase(), 'aria-disabled': fermi ? 'true' : null, rif: (el) => collega(t, el) },
      h('span', { class: 'raggi', 'aria-hidden': 'true' }, raggi()), h('span', { class: 'scoppi', opaco: true, 'aria-hidden': 'true' }), h('span', { class: 'corpo' }, h('span', { class: 'carica', 'aria-hidden': 'true' }), segno(t), h('span', { class: 'parola' }, NOMI[t].toUpperCase())))))),
  };
}

/** Le lineette intorno al pulsante, come nei fumetti. */
const raggi = () => ['as', 'as2', 'ad', 'ad2', 'bs', 'bs2', 'bd', 'bd2'].map((c) => h('i', { chiave: c, class: c }));

/** Schegge che partono dal pulsante. Come sono fatte e come si muovono lo decide il tema. */
export function scoppio(el, mega) {
  const dove = el?.querySelector('.scoppi'); if (!dove) return; const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const s = document.createElement('span'), n = calmo ? 0 : mega ? 26 : 12; s.className = `scoppio ${mega ? 'mega' : ''}`;
  for (let i = 0; i < n; i++) { const p = document.createElement('i'), a = ((i + Math.random() * 0.6) / n) * 360; p.style.setProperty('--a', `${a}deg`); p.style.setProperty('--d', (0.75 + Math.random() * 0.5).toFixed(2)); p.style.setProperty('--g', `${Math.round(Math.random() * 540 - 270)}deg`); p.className = `t${i % 4}`; s.append(p); }
  dove.append(s); while (dove.childElementCount > 5) dove.firstElementChild.remove(); setTimeout(() => s.remove(), mega ? 1100 : 750);
}
