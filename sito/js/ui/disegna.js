// Dallo stato allo schermo: ogni schermata è una funzione che descrive com'è fatta la pagina, e qui si cambiano solo i pezzi diversi da prima.
// Gli elementi che restano sono gli stessi: non perdono il dito che li preme, il testo che si sta scrivendo o la posizione di scorrimento.
const SVG = new Set(['svg', 'path', 'circle', 'line', 'g', 'rect', 'polyline', 'use']);
const PROPRIETA = new Set(['value', 'checked', 'disabled', 'open', 'tabIndex', 'indeterminate', 'scrollLeft']);

/**
 * Descrive un elemento. Proprietà speciali: chiave (chi è, in un elenco che cambia ordine), rif (chiamata quando l'elemento nasce; può restituire la pulizia),
 * opaco (i figli li gestisce qualcun altro), style (oggetto, anche con --variabili). «on…» sono gli eventi.
 */
export function h(tag, prop, ...figli) { const p = prop ?? {}; return { tag, prop: p, figli: appiattisci(figli), chiave: p.chiave }; }
function appiattisci(x, r = []) { for (const f of x) { if (Array.isArray(f)) appiattisci(f, r); else if (f !== null && f !== undefined && f !== false && f !== true && f !== '') r.push(typeof f === 'object' ? f : { tag: '#', testo: String(f) }); } return r; }

function metti(el, k, v, prima) {
  if (k === 'chiave' || k === 'rif' || k === 'opaco') return;
  if (k === 'style') { const a = v ?? {}, b = prima ?? {}; for (const n of Object.keys(b)) if (!(n in a)) el.style.removeProperty(n); for (const [n, x] of Object.entries(a)) if (b[n] !== x) { if (x === null || x === undefined) el.style.removeProperty(n); else el.style.setProperty(n, x); } return; }
  if (k.startsWith('on')) { el[k] = v ?? null; return; }
  if (PROPRIETA.has(k)) { if (el[k] !== v) el[k] = v ?? (typeof el[k] === 'boolean' ? false : ''); return; }
  if (v === null || v === undefined || v === false) el.removeAttribute(k); else el.setAttribute(k, v === true ? '' : v);
}

function crea(v) {
  if (v.tag === '#') { v.el = document.createTextNode(v.testo); return v.el; }
  const el = (v.el = SVG.has(v.tag) ? document.createElementNS('http://www.w3.org/2000/svg', v.tag) : document.createElement(v.tag));
  for (const f of v.figli) el.appendChild(crea(f));
  for (const [k, x] of Object.entries(v.prop)) metti(el, k, x);
  if (v.prop.rif) nati.push(v);
  return el;
}
let nati = [];
function pulisci(v) { v.fine?.(); if (v.figli) for (const f of v.figli) pulisci(f); }

function aggiorna(prima, dopo) {
  const el = (dopo.el = prima.el); dopo.fine = prima.fine;
  if (dopo.tag === '#') { if (prima.testo !== dopo.testo) el.data = dopo.testo; return; }
  if (dopo.prop.opaco) dopo.figli = prima.figli; else figli(el, prima.figli, dopo.figli);
  const a = prima.prop, b = dopo.prop; for (const k of Object.keys(a)) if (!(k in b)) metti(el, k, undefined, a[k]);
  for (const [k, x] of Object.entries(b)) if (a[k] !== x || PROPRIETA.has(k)) metti(el, k, x, a[k]);
}

function figli(el, prima, dopo) {
  const conChiave = new Map(), senza = []; for (const p of prima) if (p.chiave !== undefined) conChiave.set(p.chiave, p); else senza.push(p);
  let i = 0; const usati = new Set();
  for (const d of dopo) {
    let p; if (d.chiave !== undefined) { p = conChiave.get(d.chiave); if (p && (p.tag !== d.tag || usati.has(p))) p = undefined; } else { while (i < senza.length && senza[i].tag !== d.tag) i++; p = senza[i++]; }
    if (p) { usati.add(p); aggiorna(p, d); } else crea(d);
  }
  for (const p of prima) if (!usati.has(p)) { pulisci(p); p.el.remove(); }
  let qui = el.firstChild; const fuoco = document.activeElement; let mosso = false;
  for (const d of dopo) { if (d.el === qui) qui = qui.nextSibling; else { if (d.el.contains?.(fuoco)) mosso = true; el.insertBefore(d.el, qui); } }
  if (mosso && document.activeElement !== fuoco) fuoco.focus({ preventScroll: true });
}

/** Porta «dove» a essere come descritto. */
export function disegna(dove, descrizione) {
  const nuovi = appiattisci([descrizione]); figli(dove, dove._disegno ?? [], nuovi); dove._disegno = nuovi;
  const n = nati; nati = []; for (const v of n) v.fine = v.prop.rif(v.el) || undefined;
}

let chi = null, previsto = false;
/** Chi disegna l'app intera. */
export function pittore(f) { chi = f; }
/** Chiede di ridisegnare al prossimo fotogramma. Chiamarla dieci volte costa come chiamarla una. */
export function ridisegna() { if (previsto) return; previsto = true; requestAnimationFrame(() => { previsto = false; chi?.(); }); }
export function ridisegnaSubito() { chi?.(); }
