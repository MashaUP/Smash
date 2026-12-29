// Gli aggiornamenti: se c'è una versione nuova, e come ci si passa. Sul sito ci pensa il service worker: scarica tutto, controlla ogni file, e solo quando la versione
// è completa propone di passare. Nell'app Android si scarica l'APK dalla release e lo si controlla prima di consegnarlo al telefono (Aggiornamento.java).
import { android, infoAndroid, scaricaApk } from './piattaforma.js';
import { GREZZO, rileggi } from './collegamenti.js';
import { chiedi, ultima } from './scarica.js';
import { VERSIONE } from './versione.js';

/** Positivo se a è più nuova di b. */
export function confronta(a, b) { const [x, y] = [a, b].map((v) => String(v).split('.').map(Number)); for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0); return 0; }
export const leggibile = (j) => (j && /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(j.version) ? { versione: j.version, data: /^\d{4}-\d{2}-\d{2}$/.test(j.date) ? j.date : '', novita: (Array.isArray(j.notes) ? j.notes : []).filter((n) => typeof n === 'string' && n.trim()).slice(0, 12).map((n) => n.slice(0, 300)) } : null);

/** fase, che cosa si sa: 'mai' | 'chiedo' | 'uguale' | 'nuova' | 'manca' (è uscita, ma il file non c'è ancora) | 'guaio' (perché, in testo). che: la versione trovata. nuova: il suo numero, se è più alto di questo; resta anche per il puntino.
 *  passo, a che punto è l'installazione su Android: { fase: 'scarico', percento } | { fase: 'controllo' } | { fase: 'pronto' } | { fase: 'guaio', perche } */
export const agg = { registro: null, inAttesa: null, nuova: null, prontaSenzaRete: false, fase: 'mai', che: null, testo: '', passo: null, ultimo: 0, sentinelle: new Set() };
const avvisa = () => { for (const f of agg.sentinelle) f(); };
export const suCambio = (f) => { agg.sentinelle.add(f); };

class Guaio extends Error {}
async function leggiVersione(dove) {
  let r; try { r = await fetch(`${GREZZO}${dove}/version.json`, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(12000) }); } catch { throw new Guaio(navigator.onLine === false ? 'Sei senza rete: Smash! funziona lo stesso, ma per cercare aggiornamenti serve una connessione.' : 'GitHub non risponde. Riprova più tardi.'); }
  if (r.status === 404) throw new Guaio('Su GitHub non trovo il file della versione: il progetto potrebbe essere stato spostato.');
  if (r.status === 403 || r.status === 429) throw new Guaio('GitHub ha ricevuto troppe richieste da questa rete. Riprova tra qualche minuto.');
  if (!r.ok) throw new Guaio(`GitHub ha risposto con un errore (${r.status}). Riprova più tardi.`);
  let v = null; try { v = leggibile(await r.json()); } catch { /* sotto */ } if (!v) throw new Guaio('Il file della versione su GitHub non è leggibile.'); return v;
}
/** L'ultima versione che si può avere davvero. Sul sito è quella di version.json. Nell'app Android conta la release con il suo APK, che arriva dopo; se GitHub non lo dice (a chi chiede troppo smette di rispondere) ci si accontenta di version.json. */
async function trova(subito) {
  if (android && !infoAndroid()?.daPlay) {
    await chiedi({ subito }); const { fase, versione, uscita, peso } = ultima();
    if (versione) return { data: '', novita: [], ...(confronta(versione, VERSIONE) > 0 ? await leggiVersione(`v${versione}`).catch(() => null) : null), versione, uscita, peso, manca: fase === 'manca' };
  }
  return leggiVersione('main');
}

/** App Android presa da un file: nessuno store la avvisa. Guarda da sola, al massimo ogni 12 ore e in silenzio: se è uscita una versione nuova lo dice un puntino sulle Impostazioni. */
const OGNI = 12 * 3600e3, CHIAVE = 'smash-versione', ricorda = (v) => { agg.nuova = confronta(v.versione, VERSIONE) > 0 ? v.versione : null; try { localStorage.setItem(CHIAVE, JSON.stringify({ quando: Date.now(), versione: v.versione })); } catch { /* si riguarderà */ } };
export async function guarda() {
  if (!android || infoAndroid()?.daPlay) return;
  let m = {}; try { m = JSON.parse(localStorage.getItem(CHIAVE)) ?? {}; } catch { /* mai guardato */ }
  if (typeof m.versione === 'string' && confronta(m.versione, VERSIONE) > 0 && agg.nuova !== m.versione) { agg.nuova = m.versione; avvisa(); }
  if (Math.abs(Date.now() - (m.quando ?? 0)) < OGNI) return;
  try { const v = await trova(false); if (!v.manca) { ricorda(v); avvisa(); } } catch { /* senza rete: la prossima volta */ }
}

/** Guarda adesso, perché lo chiede chi usa l'app. Com'è andata lo dicono agg.fase, agg.che e agg.testo. @returns {Promise<boolean>} falso se si era appena guardato */
export async function cerca() {
  if (Date.now() - agg.ultimo < 15000) return false;
  if (agg.passo?.fase === 'guaio' || agg.passo?.fase === 'pronto') agg.passo = null; agg.ultimo = Date.now(); agg.fase = 'chiedo'; avvisa(); void rileggi({ subito: true });
  try {
    const v = await trova(true), nuova = confronta(v.versione, VERSIONE) > 0; if (!nuova || !v.manca) { if (android) ricorda(v); else agg.nuova = nuova ? v.versione : null; }
    agg.che = v; agg.fase = nuova ? (v.manca ? 'manca' : 'nuova') : 'uguale'; if (!android) void agg.registro?.update().catch(() => {}); // il service worker la scarica, e avvisa quando è pronta
  } catch (e) { agg.fase = 'guaio'; agg.testo = e instanceof Guaio ? e.message : 'Qualcosa non ha funzionato. Riprova.'; }
  avvisa(); return true;
}

// ── App Android: l'APK ──
/** Un passo dell'installazione, raccontato dal telefono. */
export function segna(passo) { agg.passo = passo; avvisa(); }
export function installaApk(versione) { segna({ fase: 'scarico', percento: 0 }); scaricaApk(versione); }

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
