// I link a GitHub, Discord e Ko-fi: si cambiano modificando links.json nel repository, senza pubblicare una versione nuova. Il server della lobby su più telefoni sta in config.js.
import { firebaseConfig } from '../config.js';
import { COLLEGAMENTI } from './versione.js';

/** I file del repository com'erano in un ramo o in una versione: main, v1.2.0… */
export const GREZZO = 'https://raw.githubusercontent.com/MashaUP/Smash/';
const HOST = { github: ['github.com'], android: ['github.com'], discord: ['discord.gg', 'discord.com'], kofi: ['ko-fi.com'] }, OVUNQUE = ['github.com', 'discord.gg', 'discord.com', 'ko-fi.com', 'mashaup.github.io'], OGNI = 12 * 3600e3, CHIAVE = 'smash-link';

/** Ogni voce si controlla da sola: una sbagliata resta quella di serie e non fa cadere le altre. */
export function valida(j, serie = COLLEGAMENTI) {
  const r = { ...serie }; if (j?.schemaVersion !== 1 || typeof j.links !== 'object' || !j.links) return r;
  for (const k of Object.keys(serie)) {
    const x = j.links[k]; if (!x || typeof x !== 'object') continue; let u; try { u = new URL(x.url); } catch { continue; }
    if (u.protocol !== 'https:' || u.username || u.port || !(HOST[k] ?? OVUNQUE).includes(u.hostname)) continue;
    r[k] = { url: u.href, enabled: x.enabled !== false, label: typeof x.label === 'string' && x.label.trim() ? x.label.trim().slice(0, 40) : serie[k].label };
  }
  return r;
}
/** Il progetto Firebase: la chiave (pubblica per natura: dice quale progetto è, non dà nessun permesso) e l'indirizzo del database. Null se non c'è o non torna. */
export function validaServer(x) {
  if (typeof x?.apiKey !== 'string' || !/^[\w-]{20,80}$/.test(x.apiKey)) return null; let u; try { u = new URL(x.databaseURL); } catch { return null; }
  // Un server sul proprio computer vale solo per una pagina aperta dallo stesso computer: serve alle prove
  const casa = u.protocol === 'http:' && u.hostname === 'localhost' && globalThis.location?.protocol === 'http:' && globalThis.location.hostname === 'localhost';
  return casa || (u.protocol === 'https:' && /^[a-z0-9-]+\.[a-z0-9-]+\.firebasedatabase\.app$/.test(u.hostname) && !u.port && !u.username && u.pathname === '/') ? { apiKey: x.apiKey, databaseURL: u.href.replace(/\/$/, ''), casa } : null;
}
const memoria = { leggi() { try { return JSON.parse(localStorage.getItem(CHIAVE)) ?? {}; } catch { return {}; } }, scrivi(x) { try { localStorage.setItem(CHIAVE, JSON.stringify(x)); } catch { /* si rileggerà */ } } };

let ora = COLLEGAMENTI; const server = validaServer(firebaseConfig);
/** Dove sta il server della lobby su più telefoni. Null se in config.js non c'è. */
export const online = () => server;
/** Il link, oppure null se è spento. */
export const link = (k) => (ora[k]?.enabled ? ora[k] : null);
const prendi = (j) => { ora = valida(j); };
export function dallaMemoria() { const m = memoria.leggi(); if (m.dati) prendi(m.dati); }
/** Rilegge i link al massimo ogni 12 ore. Senza rete restano gli ultimi buoni. */
export async function rileggi({ subito = false } = {}) {
  const m = memoria.leggi(); if (!subito && Date.now() - (m.quando ?? 0) < OGNI) return false;
  try { const r = await fetch(`${GREZZO}main/links.json`, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(10000) }); if (!r.ok) return false; const j = await r.json(); prendi(j); memoria.scrivi({ quando: Date.now(), dati: j }); return true; } catch { return false; }
}
