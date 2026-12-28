// Tutto ciò che cambia tra sito e app Android sta qui: il resto dell'app non sa dove sta girando.
// Nell'app Android «SmashAndroid» è il ponte verso il telefono (android/java/…/Ponte.java); nel browser non c'è.
const ponte = globalThis.SmashAndroid ?? null, ua = globalThis.navigator?.userAgent ?? '';

export const android = !!ponte;
export const iOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
export const installata = () => android || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const tocco = () => matchMedia('(pointer: coarse)').matches;

let info = null;
/** Dati dell'app Android: { versione, sdk, daPlay, firma, carattere }. Null nel browser. */
export function infoAndroid() { if (!ponte) return null; try { info ??= JSON.parse(ponte.info()); } catch { info = {}; } return info; }

// ── Messaggi dal telefono ──
const ascoltatori = new Map();
export const suEvento = (nome, f) => { ascoltatori.set(nome, f); };
if (ponte) globalThis.smashDaAndroid = (nome, dati) => ascoltatori.get(nome)?.(dati ?? {});

// ── Vibrazione ──
export const vibraDisponibile = () => typeof globalThis.navigator?.vibrate === 'function' && !iOS;
export function vibra(schema) { try { navigator.vibrate?.(schema); } catch { /* alcuni browser la rifiutano prima del primo tocco */ } }

// ── Audio degli altri ──
/** Smash! sta per suonare: su Android la musica delle altre app si abbassa, oppure si ferma se l'audio è esclusivo. */
export function fuocoAudio(suona, esclusivo) {
  try { if (suona) ponte?.chiediFuoco(!!esclusivo); else ponte?.lasciaFuoco(); } catch { /* non è indispensabile */ }
}
/** Su iPhone bisogna scegliere (WebKit, DOMAudioSession.cpp): «playback» si sente anche con l'interruttore del silenzioso, ma ferma la musica delle altre app; «transient» la lascia andare, ma in silenzioso tace. */
export const haSilenzioso = iOS && !!globalThis.navigator?.audioSession;
export function tipoAudio({ silenzioso, esclusivo }) { try { if (navigator.audioSession) navigator.audioSession.type = silenzioso || esclusivo ? 'playback' : 'transient'; } catch { /* versioni vecchie */ } }

// ── File ──
/** Salva un file dove vuole chi usa l'app. @returns {Promise<boolean>} false se ha rinunciato */
export async function salvaFile(blob, nome) {
  if (!ponte) {
    const u = URL.createObjectURL(blob), a = Object.assign(document.createElement('a'), { href: u, download: nome }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); return true;
  }
  if (!ponte.salvaInizio()) throw new Error('Non riesco a preparare il file: controlla lo spazio libero.');
  for (let q = 0; q < blob.size; q += 393216) if (!ponte.salvaPezzo(await base64(blob.slice(q, q + 393216)))) throw new Error('Non riesco a scrivere il file: controlla lo spazio libero.');
  return new Promise((ok, no) => { suEvento('salvato', (d) => (d.esito === 'fatto' ? ok(true) : d.esito === 'annullato' ? ok(false) : no(new Error('Il telefono non è riuscito a salvare il file.')))); ponte.salvaFine(nome, blob.type || 'application/octet-stream'); });
}
const base64 = (b) => new Promise((ok, no) => { const l = new FileReader(); l.onload = () => ok(String(l.result).slice(String(l.result).indexOf(',') + 1)); l.onerror = () => no(l.error); l.readAsDataURL(b); });

// ── Aspetto ──
/** Colora le barre del sistema come il tema. */
export function coloraBarre(colore, chiaro) { document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colore); try { ponte?.barre(colore, !!chiaro); } catch { /* resta com'era */ } }

/** Nell'app la dimensione dei caratteri scelta nel telefono la applica la pagina: tutte le misure sono in rem, quindi si ridispone tutto (nel browser ci pensa il browser). */
export function scalaCaratteri(s) { document.documentElement.style.fontSize = s > 0 && s !== 1 ? `${Math.round(Math.min(2, Math.max(0.85, s)) * 100)}%` : ''; }

// ── Uscita e aggiornamento (solo Android) ──
export const esci = () => ponte?.esci();
export const scaricaApk = (versione) => ponte?.aggiorna(versione);
export const memoriaPersistente = async () => { try { return (await navigator.storage?.persisted?.()) || (await navigator.storage?.persist?.()) || false; } catch { return false; } };
export async function spazio() { try { const { usage, quota } = await navigator.storage.estimate(); return { usati: usage ?? 0, liberi: Math.max(0, (quota ?? 0) - (usage ?? 0)) }; } catch { return null; } }
