// L'app Android da scaricare: il file sta nella release più recente di GitHub, a un indirizzo che non cambia mai.
// Che versione sia lo dice GitHub, e glielo si chiede solo aprendo la pagina «Scarica l'app». Se non risponde, il file si scarica lo stesso.
import { link } from './collegamenti.js';

const RELEASE = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/releases\/latest$/, FILE = 'Smash.apk', TIENI = 10 * 60e3;

/** Da dove si prende. Null se in links.json il link «android» è spento, o non è la pagina dell'ultima release di un progetto. */
export function fonte(l = link('android')) { const m = l && RELEASE.exec(l.url); return m ? { file: `${l.url}/download/${FILE}`, pagina: l.url, domanda: `https://api.github.com/repos/${m[1]}/releases/latest` } : null; }

/** Dalla risposta di GitHub: che versione è, e se il file c'è già. Nei primi minuti dopo la pubblicazione la release c'è e l'APK no. */
export function leggi(j) {
  const versione = /^v?(\d{1,4}\.\d{1,4}\.\d{1,4})$/.exec(j?.tag_name)?.[1]; if (!versione) return { fase: 'ignota' };
  const a = Array.isArray(j.assets) ? j.assets.find((x) => x?.name === FILE && x.state === 'uploaded' && x.size > 0) : null, quando = Date.parse(j.published_at);
  return a ? { fase: 'pronta', versione, uscita: Number.isFinite(quando) ? quando : null, peso: a.size } : { fase: 'manca', versione };
}

/** fase: 'chiedo' | 'pronta' | 'manca' (il file non c'è ancora) | 'ignota' (GitHub non l'ha detto) | 'rete' (senza rete non si scarica) */
let sa = { fase: 'chiedo' }, quando = 0, inCorso = null;
export const ultima = () => sa;
/** Lo chiede a GitHub, al massimo ogni dieci minuti: di più non serve, e GitHub risponde a poche domande all'ora. @param {{ subito?: boolean }} [o] subito: l'ha chiesto una persona */
export function chiedi({ subito = false } = {}) {
  const f = fonte(); if (!f || inCorso) return inCorso ?? Promise.resolve(); if (!subito && !['chiedo', 'rete'].includes(sa.fase) && Date.now() - quando < TIENI) return Promise.resolve();
  return (inCorso = (async () => {
    if (navigator.onLine === false) return { fase: 'rete' };
    try { const r = await fetch(f.domanda, { headers: { accept: 'application/vnd.github+json' }, credentials: 'omit', signal: AbortSignal.timeout(10000) }); return r.ok ? leggi(await r.json()) : { fase: r.status === 404 ? 'manca' : 'ignota' }; } catch { return { fase: navigator.onLine === false ? 'rete' : 'ignota' }; }
  })().then((x) => { sa = x; quando = Date.now(); inCorso = null; }));
}
