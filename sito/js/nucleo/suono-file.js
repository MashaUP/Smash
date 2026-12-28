// Che cos'è questo file? Si guarda dentro, non il nome.
const inizia = (b, t, da = 0) => [...t].every((c, i) => b[da + i] === c.charCodeAt(0));

/** @returns {{ tipo: string, est: string, nome: string } | null} null se non somiglia a un audio */
export function riconosci(b) {
  if (b.length < 12) return null;
  if (inizia(b, 'RIFF') && inizia(b, 'WAVE', 8)) return { tipo: 'audio/wav', est: 'wav', nome: 'WAV' };
  if (inizia(b, 'OggS')) return { tipo: 'audio/ogg', est: 'ogg', nome: 'OGG' };
  if (inizia(b, 'fLaC')) return { tipo: 'audio/flac', est: 'flac', nome: 'FLAC' };
  if (inizia(b, 'ftyp', 4)) return { tipo: 'audio/mp4', est: 'm4a', nome: 'M4A' };
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { tipo: 'audio/webm', est: 'webm', nome: 'WebM' };
  if (inizia(b, 'FORM') && (inizia(b, 'AIFF', 8) || inizia(b, 'AIFC', 8))) return { tipo: 'audio/aiff', est: 'aiff', nome: 'AIFF' };
  if (inizia(b, '#!AMR')) return { tipo: 'audio/amr', est: 'amr', nome: 'AMR' };
  if (inizia(b, 'caff')) return { tipo: 'audio/x-caf', est: 'caf', nome: 'CAF' };
  if (inizia(b, 'ID3')) return { tipo: 'audio/mpeg', est: 'mp3', nome: 'MP3' };
  if (b[0] === 0xff && (b[1] & 0xf6) === 0xf0) return { tipo: 'audio/aac', est: 'aac', nome: 'AAC' };
  if (b[0] === 0xff && (b[1] & 0xe0) === 0xe0 && (b[1] & 0x06) !== 0) return { tipo: 'audio/mpeg', est: 'mp3', nome: 'MP3' };
  return null;
}
export const estensione = (tipo) => ({ 'audio/wav': 'wav', 'audio/ogg': 'ogg', 'audio/flac': 'flac', 'audio/mp4': 'm4a', 'audio/webm': 'webm', 'audio/aiff': 'aiff', 'audio/amr': 'amr', 'audio/x-caf': 'caf', 'audio/mpeg': 'mp3', 'audio/aac': 'aac' })[tipo] ?? 'audio';

/** Dal nome del file al nome del suono: «mio_suono-finale(1).mp3» → «mio suono finale (1)» */
export function nomeDaFile(nome) {
  const n = String(nome ?? '').replace(/^.*[/\\]/, '').replace(/\.[a-z0-9]{1,5}$/i, '').replace(/[_+]+/g, ' ').replace(/\s*-+\s*/g, ' ').replace(/(\S)\((\d+)\)$/, '$1 ($2)').replace(/\s+/g, ' ').trim().slice(0, 40).trim();
  return n ? n[0].toUpperCase() + n.slice(1) : 'Il mio suono';
}

/** Impronta del contenuto: due file uguali si riconoscono anche con nomi diversi. */
export async function impronta(dati) { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', dati)), (x) => x.toString(16).padStart(2, '0')).join(''); }

/** I campioni di un suono decodificato, in copia. Brave, e Safari in privato, ritoccano apposta ciò che una pagina legge dell'audio: leggendo l'originale cambierebbe anche ciò che si sente. */
export const campioni = (b) => Array.from({ length: b.numberOfChannels }, (_, i) => { const x = new Float32Array(b.length); b.copyFromChannel(x, i); return x; });
/** Misure di un suono decodificato: dove comincia davvero, quanto è forte, che forma ha. canali: Float32Array per ogni canale. */
export function misura(canali, frequenza, colonne = 48) {
  const n = canali[0].length, c = canali.length; let picco = 0;
  for (const d of canali) for (let i = 0; i < n; i++) { const a = Math.abs(d[i]); if (a > picco) picco = a; }
  // Inizio: il primo campione che si sente, con 3 millesimi di margine. Così un silenzio in testa al file non diventa un ritardo
  const soglia = Math.max(0.004, picco * 0.012); let primo = 0;
  fuori: for (; primo < n; primo++) for (const d of canali) if (Math.abs(d[primo]) > soglia) break fuori;
  const inizio = primo >= n ? 0 : Math.max(0, primo / frequenza - 0.003);
  // Forza: energia media dei 400 millesimi più forti, a passi di 100
  const passo = Math.max(1, Math.round(frequenza * 0.1)), blocchi = [];
  for (let a = 0; a < n; a += passo) { let s = 0; const z = Math.min(n, a + passo); for (const d of canali) for (let i = a; i < z; i += 2) s += d[i] * d[i]; blocchi.push((s * 2) / c / passo); }
  let forte = 0; for (let i = 0; i < blocchi.length; i++) { const v = (blocchi[i] + (blocchi[i + 1] ?? 0) + (blocchi[i + 2] ?? 0) + (blocchi[i + 3] ?? 0)) / 4; if (v > forte) forte = v; }
  const onda = [], largo = Math.max(1, Math.floor(n / colonne));
  for (let k = 0; k < colonne; k++) { let m = 0; for (let i = k * largo; i < Math.min(n, (k + 1) * largo); i += 4) for (const d of canali) m = Math.max(m, Math.abs(d[i])); onda.push(picco ? Math.round((m / picco) * 100) : 0); }
  return { picco, inizio, forza: Math.sqrt(forte), onda };
}
/** Quanto alzare o abbassare un suono importato perché suoni forte come quelli dell'app, senza farlo gracchiare. */
export function guadagnoPer({ picco, forza }, voluta = 0.2) {
  if (!picco || !forza) return 1;
  return Math.round(Math.min(voluta / forza, 0.97 / picco, 6) * 1000) / 1000;
}
