// Installazione come app (PWA). Nessun invito automatico: se il browser lo permette, la voce compare nelle Impostazioni e basta.
import { android, iOS, installata } from './piattaforma.js';

let invito = null; const sentinelle = new Set();
globalThis.addEventListener?.('beforeinstallprompt', (e) => { e.preventDefault(); invito = e; for (const f of sentinelle) f(); });
globalThis.addEventListener?.('appinstalled', () => { invito = null; for (const f of sentinelle) f(); });
export const suCambio = (f) => { sentinelle.add(f); };

/** 'gia' | 'subito' (c'è il pulsante) | 'ios' | 'menu' (si fa dal menu del browser) */
export const come = () => (android || installata() ? 'gia' : invito ? 'subito' : iOS ? 'ios' : 'menu');
export async function installa() { if (!invito) return false; const e = invito; invito = null; await e.prompt(); const { outcome } = await e.userChoice; return outcome === 'accepted'; }
