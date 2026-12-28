// I contatori della Home. Contano le azioni fatte nella Home: non le anteprime, non la Soundboard, non i voti dei giochi di gruppo.
import { percentuali } from './base.js';

export const TIPI = ['smash', 'pass', 'megaSmash', 'megaPass'];
export const NOMI = { smash: 'Smash', pass: 'Pass', megaSmash: 'Mega Smash', megaPass: 'Mega Pass' };
export const ULTIME = 60;

export const vuoti = () => ({ smash: 0, pass: 0, megaSmash: 0, megaPass: 0, dal: null, ultime: [] });

export function conta(c, tipo, quando) {
  if (!TIPI.includes(tipo)) return c;
  return { ...c, [tipo]: c[tipo] + 1, dal: c.dal ?? quando, ultime: [{ tipo, quando }, ...c.ultime].slice(0, ULTIME) };
}

export const totale = (c) => TIPI.reduce((n, t) => n + c[t], 0);

export function riepilogo(c) {
  const quote = percentuali(TIPI.map((t) => c[t])), [siSmash, siPass] = percentuali([c.smash + c.megaSmash, c.pass + c.megaPass]);
  return { totale: totale(c), quote: Object.fromEntries(TIPI.map((t, i) => [t, quote[i]])), siSmash, siPass };
}
