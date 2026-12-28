// La memoria del dispositivo (IndexedDB). Due cassetti: «documenti» per impostazioni, soundboard, partite…; «audio» per i file importati.
// Ogni scrittura è una transazione sola: o entra tutto, o niente. Un audio non può restare senza la sua scheda, né il contrario.
import { migra, pulisciTutto, SCHEMA, SchemaFuturo } from '../nucleo/schema.js';

const META = '_meta', chiedi = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const fine = (t) => new Promise((ok, no) => { t.oncomplete = () => ok(); t.onabort = t.onerror = () => no(t.error ?? new DOMException('Scrittura interrotta', 'AbortError')); });

export class Archivio {
  constructor(db) { this.db = db; }

  static apri({ nome = 'smash', attesa = 5000 } = {}) {
    return new Promise((ok, no) => {
      if (!globalThis.indexedDB) { no(new Error('IndexedDB non c’è')); return; }
      const t = setTimeout(() => no(new Error('La memoria non risponde')), attesa), r = indexedDB.open(nome, 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('documenti'); r.result.createObjectStore('audio'); };
      r.onsuccess = () => { clearTimeout(t); const a = new Archivio(r.result); r.result.onversionchange = () => r.result.close(); ok(a); };
      r.onerror = () => { clearTimeout(t); no(r.error); };
    });
  }
  chiudi() { this.db.close(); }

  /** Legge tutto e, se i dati sono di una versione vecchia, li aggiorna. I vecchi restano da parte fino all'aggiornamento seguente. */
  async leggiTutto({ schema = SCHEMA, migrazioni } = {}) {
    const t = this.db.transaction(['documenti', 'audio'], 'readwrite'), d = t.objectStore('documenti'), audio = t.objectStore('audio'), finita = fine(t); finita.catch(() => {});
    const [chiavi, valori, idAudio] = await Promise.all([chiedi(d.getAllKeys()), chiedi(d.getAll()), chiedi(audio.getAllKeys())]);
    const tutto = Object.fromEntries(chiavi.map((k, i) => [k, valori[i]])), meta = tutto[META], grezzi = Object.fromEntries(Object.entries(tutto).filter(([k]) => !k.startsWith('_')).map(([k, v]) => [k, v?.dati]));
    if (!meta) d.put({ schema, creato: Date.now() }, META);
    let dati = grezzi, cambiati = false;
    if (meta && meta.schema !== schema) {
      try { dati = migra(grezzi, meta.schema, { arrivo: schema, ...(migrazioni ? { migrazioni } : {}) }); } catch (e) { t.abort(); if (e instanceof SchemaFuturo) throw e; throw new Error(`Non riesco ad aggiornare i dati: ${e.message}`, { cause: e }); }
      d.put({ schema: meta.schema, quando: Date.now(), dati: grezzi }, '_prima'); d.put({ ...meta, schema }, META); cambiati = true;
    }
    // Schede e file devono corrispondere: ciò che è rimasto spaiato si toglie
    const file = new Set(idAudio), schede = Array.isArray(dati.suoni?.elenco) ? dati.suoni.elenco : [], buone = schede.filter((s) => file.has(s?.id));
    if (buone.length !== schede.length) dati = { ...dati, suoni: { elenco: buone } };
    const puliti = pulisciTutto(dati), tenuti = new Set(puliti.suoni.elenco.map((s) => s.id)); for (const id of idAudio) if (!tenuti.has(id)) audio.delete(id);
    const rev = {}; for (const k of Object.keys(puliti)) { rev[k] = (tutto[k]?.rev ?? 0) + (cambiati ? 1 : 0); if (cambiati) d.put({ rev: rev[k], dati: puliti[k] }, k); }
    await finita; return { dati: puliti, rev, nuovo: !meta };
  }

  async leggi(chiave) { return chiedi(this.db.transaction('documenti').objectStore('documenti').get(chiave)); }
  async audio(id) { return chiedi(this.db.transaction('audio').objectStore('audio').get(id)); }

  /**
   * Scrive un gruppo di modifiche in una transazione.
   * @param {{ modifiche: Record<string, (d: any) => any>, audio?: { metti?: [string, ArrayBuffer][], togli?: string[], svuota?: boolean } }[]} lotto
   * @param {Record<string, any>} foto i documenti come sono nella memoria di questa scheda, con le modifiche già fatte
   * @param {Record<string, number>} rev la versione da cui questa scheda è partita. Se nel frattempo un'altra scheda ha scritto, le modifiche si rifanno sui suoi dati
   * @param {Record<string, any>} vuoti i valori di partenza
   */
  async scrivi(lotto, foto, rev, vuoti) {
    const t = this.db.transaction(['documenti', 'audio'], 'readwrite'), d = t.objectStore('documenti'), a = t.objectStore('audio'), finita = fine(t); finita.catch(() => {});
    const chiavi = [...new Set(lotto.flatMap((l) => Object.keys(l.modifiche)))], esito = {};
    try {
      const salvati = await Promise.all(chiavi.map((k) => chiedi(d.get(k))));
      chiavi.forEach((k, i) => {
        const s = salvati[i], altrui = (s?.rev ?? 0) !== (rev[k] ?? 0); let nuovo = foto[k];
        if (altrui) { nuovo = s?.dati ?? vuoti[k]; for (const l of lotto) if (l.modifiche[k]) nuovo = l.modifiche[k](nuovo); }
        esito[k] = { rev: Math.max(s?.rev ?? 0, rev[k] ?? 0) + 1, dati: nuovo, altrui }; d.put({ rev: esito[k].rev, dati: nuovo }, k);
      });
      for (const { audio } of lotto) { if (audio?.svuota) a.clear(); for (const id of audio?.togli ?? []) a.delete(id); for (const [id, b] of audio?.metti ?? []) a.put(b, id); }
    } catch (e) { try { t.abort(); } catch { /* si era già fermata */ } throw e; }
    await finita; return esito;
  }

  async cancellaTutto() { const t = this.db.transaction(['documenti', 'audio'], 'readwrite'); t.objectStore('documenti').clear(); t.objectStore('audio').clear(); await fine(t); }
}
