// Controlla un file audio prima di accettarlo: dimensione, contenuto, durata, silenzio. Il file resta sul dispositivo: qui si legge e basta.
import { dimensione, durata } from '../nucleo/base.js';
import { campioni, guadagnoPer, impronta, misura, nomeDaFile, riconosci } from '../nucleo/suono-file.js';

export const MASSIMO_BYTE = 20 * 1048576, MASSIMO_SECONDI = 180;
/** «audio/*» da solo su alcuni telefoni nasconde OGG, FLAC e M4A: le estensioni servono a farli comparire. */
export const ACCETTA = 'audio/*,.mp3,.wav,.ogg,.oga,.opus,.m4a,.aac,.flac,.webm,.aif,.aiff,.caf';

/** Un file rifiutato, con una spiegazione da mostrare così com'è. */
export class Rifiutato extends Error {}

/** @returns {Promise<{ nome: string, tipo: string, formato: string, byte: number, durata: number, sha: string, guadagno: number, onda: number[], dati: ArrayBuffer }>} */
export async function controlla(file, contesto) {
  if (!file || !file.size) throw new Rifiutato('Il file è vuoto.');
  if (file.size > MASSIMO_BYTE) throw new Rifiutato(`Il file pesa ${dimensione(file.size)}: il massimo è ${dimensione(MASSIMO_BYTE)}.`);
  let dati; try { dati = await file.arrayBuffer(); } catch { throw new Rifiutato('Non riesco a leggere il file. Se sta in un cloud, scaricalo prima sul dispositivo.'); }
  if (dati.byteLength !== file.size) throw new Rifiutato('Il file è arrivato a metà. Riprova.');
  const formato = riconosci(new Uint8Array(dati));
  if (!formato) throw new Rifiutato('Non sembra un file audio. Vanno bene MP3, WAV, OGG, M4A e FLAC.');
  let audio; try { audio = await contesto.decodeAudioData(dati.slice(0)); } catch { throw new Rifiutato(`È un file ${formato.nome}, ma qui non si apre: o è rovinato, o questo ${navigator.userAgent.includes('Android') ? 'telefono' : 'browser'} non legge il formato. Prova a convertirlo in MP3.`); }
  if (audio.duration < 0.02) throw new Rifiutato('Il suono è troppo corto.');
  if (audio.duration > MASSIMO_SECONDI) throw new Rifiutato(`Il suono dura ${durata(audio.duration)}: il massimo è ${durata(MASSIMO_SECONDI)}.`);
  const m = misura(campioni(audio), audio.sampleRate);
  if (m.picco < 0.001) throw new Rifiutato('Il file si apre, ma è muto.');
  return { nome: nomeDaFile(file.name), tipo: formato.tipo, formato: formato.nome, byte: file.size, durata: audio.duration, sha: await impronta(dati), guadagno: guadagnoPer(m), onda: m.onda, dati };
}
