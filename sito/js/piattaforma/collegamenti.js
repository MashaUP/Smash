// I link a GitHub, Discord e Ko-fi. Si cambiano modificando links.json nel repository, senza pubblicare una versione nuova.
import { COLLEGAMENTI } from './versione.js';

export const GREZZO = 'https://raw.githubusercontent.com/MashaUP/Smash/main/';
const HOST = { github: ['github.com'], discord: ['discord.gg', 'discord.com'], kofi: ['ko-fi.com'] }, OVUNQUE = ['github.com', 'discord.gg', 'discord.com', 'ko-fi.com', 'mashaup.github.io'], OGNI = 12 * 3600e3, CHIAVE = 'smash-link';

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
const memoria = { leggi() { try { return JSON.parse(localStorage.getItem(CHIAVE)) ?? {}; } catch { return {}; } }, scrivi(x) { try { localStorage.setItem(CHIAVE, JSON.stringify(x)); } catch { /* si rileggerà */ } } };

let ora = COLLEGAMENTI;
/** Il link, oppure null se è spento. */
export const link = (k) => (ora[k]?.enabled ? ora[k] : null);
export function dallaMemoria() { const m = memoria.leggi(); if (m.dati) ora = valida(m.dati); }
/** Rilegge i link al massimo ogni 12 ore. Senza rete restano gli ultimi buoni. */
export async function rileggi({ subito = false } = {}) {
  const m = memoria.leggi(); if (!subito && Date.now() - (m.quando ?? 0) < OGNI) return false;
  try { const r = await fetch(`${GREZZO}links.json`, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(10000) }); if (!r.ok) return false; const j = await r.json(); ora = valida(j); memoria.scrivi({ quando: Date.now(), dati: j }); return true; } catch { return false; }
}
