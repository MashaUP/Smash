// Dove siamo: #home, #soundboard, #gruppo/lobby/<id>… L'indirizzo cambia davvero, così funzionano il tasto Indietro, i segnalibri e le scorciatoie dell'icona.
import { chiudiTutte } from './finestre.js';

export const SEZIONI = ['home', 'soundboard', 'gruppo', 'impostazioni'];
const ascoltatori = new Set();
const indirizzo = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } }; // un indirizzo storpiato non deve fermare l'app: si va alla Home
/** #scarica è un indirizzo corto, da mandare in giro: la pagina sta nelle Impostazioni. */
export const qui = () => { const p = indirizzo().split('/').filter(Boolean); return p[0] === 'scarica' ? ['impostazioni', 'scarica'] : SEZIONI.includes(p[0]) ? p : ['home']; };
export function vai(dove, { sostituisci = false } = {}) { if (`#${dove}` === location.hash) return; if (sostituisci) { history.replaceState(null, '', `#${dove}`); cambiata(); } else location.hash = dove; }
/** Un passo indietro verso l'alto: gruppo/lobby/x → gruppo → home. Falso se siamo già in cima. */
export function su() { const p = qui(); if (p[0] === 'home') return false; vai(p.length > 2 ? p[0] : p.length > 1 ? p[0] : 'home', { sostituisci: true }); return true; }
export const suRotta = (f) => { ascoltatori.add(f); };
let prima = null;
function cambiata() { const p = qui(), da = prima; prima = p; chiudiTutte(); for (const f of ascoltatori) f(p, da); }
globalThis.addEventListener?.('hashchange', cambiata);
export const comincia = () => { prima = qui(); return prima; };
