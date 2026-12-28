// Il file di backup: uno ZIP con smash.json (tutti i dati) e una cartella con gli audio importati. Si apre anche a mano.
// Serve a non perdere niente e a passare da un dispositivo all'altro: sito e app Android non condividono i dati da soli.
import { apriZip, creaZip, ZipNonValido } from './zip.js';
import { DOCUMENTI, migra, pulisciTutto, SCHEMA, SchemaFuturo } from './schema.js';
import { estensione, impronta, riconosci } from './suono-file.js';

export const FORMATO = 'smash-backup';
const MASSIMO_DATI = 30 * 1048576, MASSIMO_AUDIO = 25 * 1048576;

/** @param {{ dati: object, audio: Map<string, ArrayBuffer>, versione: string, quando: Date }} o */
export function creaBackup({ dati, audio, versione, quando }) {
  const presenti = dati.suoni.elenco.filter((s) => audio.has(s.id)), file = presenti.map((s) => ({ id: s.id, file: `audio/${s.id}.${estensione(s.tipo)}` }));
  const scheda = { format: FORMATO, schema: SCHEMA, versione, creato: quando.toISOString(), dati: { ...dati, suoni: { elenco: presenti } }, audio: file };
  return new Blob(creaZip([{ nome: 'smash.json', dati: new TextEncoder().encode(JSON.stringify(scheda)) }, ...file.map((f) => ({ nome: f.file, dati: new Uint8Array(audio.get(f.id)) }))], quando), { type: 'application/zip' });
}

export class BackupNonValido extends Error {}

/** Legge e controlla un backup senza toccare niente. Un audio rovinato non blocca il resto: si salta e lo si dice. */
export async function leggiBackup(blob) {
  let zip, scheda;
  try { zip = await apriZip(blob); } catch (e) { throw new BackupNonValido(e instanceof ZipNonValido ? e.message : 'Non riesco a leggere il file.'); }
  if (!zip.nomi.includes('smash.json')) throw new BackupNonValido('Questo ZIP non è un backup di Smash!.');
  try { scheda = JSON.parse(new TextDecoder().decode(await zip.leggi('smash.json', MASSIMO_DATI))); } catch (e) { throw new BackupNonValido(e instanceof ZipNonValido ? e.message : 'I dati dentro il backup sono rovinati.'); }
  if (scheda?.format !== FORMATO) throw new BackupNonValido('Questo ZIP non è un backup di Smash!.');
  let grezzi; try { grezzi = migra(scheda.dati ?? {}, scheda.schema); } catch (e) { throw new BackupNonValido(e instanceof SchemaFuturo ? 'Il backup viene da una versione più nuova di Smash!: aggiorna prima l’app.' : 'Il backup ha una forma che non conosco.'); }
  const audio = new Map(), saltati = [], nomi = new Map((Array.isArray(scheda.audio) ? scheda.audio : []).map((a) => [a?.id, a?.file])), voluti = Array.isArray(grezzi.suoni?.elenco) ? grezzi.suoni.elenco : [];
  for (const s of voluti) {
    try { const d = await zip.leggi(String(nomi.get(s.id)), MASSIMO_AUDIO); if (!riconosci(d) || (s.sha && (await impronta(d)) !== s.sha)) throw new ZipNonValido('contenuto'); audio.set(s.id, d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength)); } catch { saltati.push(String(s?.nome ?? '?').slice(0, 40)); }
  }
  const dati = pulisciTutto({ ...Object.fromEntries(Object.keys(DOCUMENTI).map((k) => [k, grezzi[k]])), suoni: { elenco: voluti.filter((s) => audio.has(s?.id)) } });
  for (const k of [...audio.keys()]) if (!dati.suoni.elenco.some((s) => s.id === k)) audio.delete(k);
  return { dati, audio, saltati, versione: String(scheda.versione ?? '').slice(0, 20), creato: Date.parse(scheda.creato) || null };
}
