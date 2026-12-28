// «Cerca aggiornamento» e passaggio alla versione nuova. Sul sito ci pensa il service worker: scarica tutto, controlla ogni file, e solo quando la versione
// è completa propone di passare. Nell'app Android si scarica l'APK dalla release e lo si controlla prima di consegnarlo al telefono.
import { android, infoAndroid } from './piattaforma.js';
import { GREZZO, rileggi } from './collegamenti.js';
import { VERSIONE } from './versione.js';

/** Positivo se a è più nuova di b. */
export function confronta(a, b) { const [x, y] = [a, b].map((v) => String(v).split('.').map(Number)); for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0); return 0; }
export const leggibile = (j) => (j && /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(j.version) ? { versione: j.version, data: /^\d{4}-\d{2}-\d{2}$/.test(j.date) ? j.date : '', novita: (Array.isArray(j.notes) ? j.notes : []).filter((n) => typeof n === 'string' && n.trim()).slice(0, 12).map((n) => n.slice(0, 300)) } : null);

export const agg = { registro: null, inAttesa: null, nuova: null, prontaSenzaRete: false, ultimo: 0, sentinelle: new Set() };
const avvisa = () => { for (const f of agg.sentinelle) f(); };
export const suCambio = (f) => { agg.sentinelle.add(f); };

/** App Android presa da un file: nessuno store la avvisa. Guarda da sola, al massimo ogni 12 ore e in silenzio: se è uscita una versione nuova lo dice un puntino sulle Impostazioni. */
const OGNI = 12 * 3600e3, CHIAVE = 'smash-versione', ricorda = (versione) => { agg.nuova = versione && confronta(versione, VERSIONE) > 0 ? versione : null; try { localStorage.setItem(CHIAVE, JSON.stringify({ quando: Date.now(), versione })); } catch { /* si riguarderà */ } avvisa(); };
export async function guarda() {
  if (!android || infoAndroid()?.daPlay) return;
  let m = {}; try { m = JSON.parse(localStorage.getItem(CHIAVE)) ?? {}; } catch { /* mai guardato */ }
  if (typeof m.versione === 'string' && confronta(m.versione, VERSIONE) > 0 && agg.nuova !== m.versione) { agg.nuova = m.versione; avvisa(); }
  if (Math.abs(Date.now() - (m.quando ?? 0)) < OGNI) return;
  try { const r = await fetch(`${GREZZO}version.json`, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(12000) }), v = r.ok ? leggibile(await r.json()) : null; if (v) ricorda(v.versione); } catch { /* senza rete: la prossima volta */ }
}

/** @returns {Promise<{ esito: 'uguale'|'nuova'|'guaio'|'presto', versione?: string, novita?: string[], data?: string, testo?: string }>} */
export async function cerca() {
  if (Date.now() - agg.ultimo < 15000) return { esito: 'presto', testo: 'Hai appena controllato: riprova tra qualche secondo.' };
  agg.ultimo = Date.now(); void rileggi({ subito: true });
  let r; try { r = await fetch(`${GREZZO}version.json`, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(12000) }); } catch { return { esito: 'guaio', testo: navigator.onLine === false ? 'Sei senza rete: Smash! funziona lo stesso, ma per cercare aggiornamenti serve una connessione.' : 'GitHub non risponde. Riprova più tardi.' }; }
  if (r.status === 404) return { esito: 'guaio', testo: 'Su GitHub non trovo il file della versione: il progetto potrebbe essere stato spostato.' };
  if (r.status === 403 || r.status === 429) return { esito: 'guaio', testo: 'GitHub ha ricevuto troppe richieste da questa rete. Riprova tra qualche minuto.' };
  if (!r.ok) return { esito: 'guaio', testo: `GitHub ha risposto con un errore (${r.status}). Riprova più tardi.` };
  let v = null; try { v = leggibile(await r.json()); } catch { /* sotto */ }
  if (!v) return { esito: 'guaio', testo: 'Il file della versione su GitHub non è leggibile.' };
  if (android) ricorda(v.versione); else await agg.registro?.update().catch(() => {});
  return { esito: confronta(v.versione, VERSIONE) > 0 ? 'nuova' : 'uguale', ...v };
}

// ── Sito: service worker ──
export async function avviaServizio() {
  if (android || !('serviceWorker' in navigator)) return;
  let ricarico = false; const eraControllata = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!eraControllata && !agg.voluta) return; if (agg.voluta && !ricarico) { ricarico = true; location.reload(); } else if (eraControllata) { agg.inAttesa = null; agg.altrove = true; avvisa(); } });
  try {
    const r = (agg.registro = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }));
    const guarda = (w) => { if (!w) return; const vedi = () => { if (w.state === 'installed' && navigator.serviceWorker.controller) { agg.inAttesa = w; avvisa(); } if (w.state === 'activated') { agg.prontaSenzaRete = true; avvisa(); } }; w.addEventListener('statechange', vedi); vedi(); };
    if (r.active) agg.prontaSenzaRete = true; if (r.waiting && navigator.serviceWorker.controller) { agg.inAttesa = r.waiting; } guarda(r.installing); r.addEventListener('updatefound', () => guarda(r.installing)); avvisa();
    setInterval(() => { if (document.visibilityState === 'visible') r.update().catch(() => {}); }, 3 * 3600e3);
  } catch (e) { agg.errore = e; avvisa(); }
}
/** Passa alla versione già scaricata: il lavoro è salvato, la pagina si ricarica. */
export function passa() { if (!agg.inAttesa) { location.reload(); return; } agg.voluta = true; agg.inAttesa.postMessage({ tipo: 'passa' }); setTimeout(() => location.reload(), 4000); }
