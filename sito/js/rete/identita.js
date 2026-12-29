// Chi sono, per il server della lobby su più telefoni: un identificativo anonimo, senza nome, email o password. Lo dà Firebase la prima volta che si crea una lobby o ci si entra.
// Il gettone di accesso dura un'ora e sta solo nella memoria della pagina. Quello di rinnovo resta nella memoria del browser, perché chi ricarica o perde la rete deve rientrare come la stessa persona:
// non finisce nel backup né nel report, e «Cancella tutto» lo butta.
const CHIAVE = 'smash-identita', ATTESA = 12000, ANTICIPO = 5 * 60e3;

/** perche: 'rete' | 'anonimi' (su Firebase manca l'accesso anonimo) | 'chiave' (Firebase non la riconosce) | 'troppi' | 'server' */
export class Accesso extends Error { constructor(perche, dettaglio = '') { super(`Accesso anonimo: ${perche}${dettaglio ? ` (${dettaglio})` : ''}`); this.name = 'Accesso'; this.perche = perche; } }

let io = null, inCorso = null, sveglia = 0; const ascoltatori = new Set();
const ricorda = (conf) => { try { localStorage.setItem(CHIAVE, JSON.stringify({ progetto: conf.databaseURL, uid: io.uid, rinnovo: io.rinnovo })); } catch { /* chiudendo la pagina si rientrerà come una persona nuova */ } };
const ricordata = (conf) => { try { const x = JSON.parse(localStorage.getItem(CHIAVE)); return x?.progetto === conf.databaseURL && typeof x.uid === 'string' && typeof x.rinnovo === 'string' ? x : null; } catch { return null; } };

async function chiedi(conf, via, corpo) {
  const testo = typeof corpo === 'string'; let r, j = null;
  try { r = await fetch(`${conf.casa ? `${new URL(conf.databaseURL).origin}/` : 'https://'}${via}?key=${conf.apiKey}`, { method: 'POST', headers: { 'content-type': testo ? 'application/x-www-form-urlencoded' : 'application/json' }, body: testo ? corpo : JSON.stringify(corpo), credentials: 'omit', signal: AbortSignal.timeout(ATTESA) }); } catch { throw new Accesso('rete'); }
  try { j = await r.json(); } catch { /* sotto */ } if (r.ok && j) return j;
  const m = String(j?.error?.message ?? r.status); if (/ADMIN_ONLY_OPERATION|OPERATION_NOT_ALLOWED|CONFIGURATION_NOT_FOUND/.test(m)) throw new Accesso('anonimi'); if (/API.?KEY|PERMISSION_DENIED|referer/i.test(m)) throw new Accesso('chiave', m.slice(0, 60)); if (/TOO_MANY|QUOTA/.test(m) || r.status === 429) throw new Accesso('troppi'); throw new Accesso(/TOKEN|USER_/.test(m) ? 'scaduta' : 'server', m.slice(0, 60));
}

function tieni(conf, { uid, gettone, rinnovo, durata }) {
  const nuovo = io?.gettone !== gettone; io = { progetto: conf.databaseURL, uid, gettone, rinnovo, scade: Date.now() + Number(durata) * 1000 }; ricorda(conf);
  // Si rinnova un po' prima della scadenza, a collegamento aperto: altrimenti il server chiuderebbe e bisognerebbe riaprire
  clearTimeout(sveglia); sveglia = setTimeout(() => { if (ascoltatori.size) void prendi(conf, true).catch(() => {}); }, Math.max(30e3, io.scade - Date.now() - ANTICIPO)); if (nuovo) for (const f of ascoltatori) f(gettone); return io;
}
const nuova = async (conf) => { const r = await chiedi(conf, 'identitytoolkit.googleapis.com/v1/accounts:signUp', { returnSecureToken: true }); return tieni(conf, { uid: r.localId, gettone: r.idToken, rinnovo: r.refreshToken, durata: r.expiresIn }); };
const rinnova = async (conf, x) => { const r = await chiedi(conf, 'securetoken.googleapis.com/v1/token', `grant_type=refresh_token&refresh_token=${encodeURIComponent(x.rinnovo)}`); return tieni(conf, { uid: r.user_id, gettone: r.id_token, rinnovo: r.refresh_token, durata: r.expires_in }); };

function prendi(conf, forza = false) {
  if (io && io.progetto !== conf.databaseURL) io = null;
  if (!forza && io && io.scade - Date.now() > ANTICIPO / 5) return Promise.resolve(io);
  inCorso ??= (async () => {
    const x = io ?? ricordata(conf); if (!x) return nuova(conf);
    try { return await rinnova(conf, x); } catch (e) { if (e.perche !== 'scaduta') throw e; io = null; return nuova(conf); } // l'identità non vale più: se ne prende un'altra, e nelle lobby di prima si rientra come persona nuova
  })().finally(() => { inCorso = null; });
  return inCorso;
}
/** Chi sono: la stessa persona di prima, se si può. @returns {Promise<{ uid: string }>} */
export const identita = (conf) => prendi(conf);
export function dimentica() { io = null; clearTimeout(sveglia); try { localStorage.removeItem(CHIAVE); for (const k of Object.keys(localStorage)) if (k.startsWith('firebase:')) localStorage.removeItem(k); } catch { /* niente da togliere */ } }

/** Come la libreria di Firebase chiede il gettone. La loro libreria per l'accesso peserebbe quanto mezza app, e qui serve solo questo. */
export const perFirebase = (conf) => ({
  getUid: () => io?.uid ?? null, getToken: async (forza) => { const x = await prendi(conf, forza); return { accessToken: x.gettone }; },
  addAuthTokenListener: (f) => { ascoltatori.add(f); if (io) f(io.gettone); }, removeAuthTokenListener: (f) => { ascoltatori.delete(f); },
});
