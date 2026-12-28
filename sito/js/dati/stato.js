// Lo stato dell'app. In memoria cambia subito, così lo schermo risponde all'istante; sul dispositivo si scrive un attimo dopo, nell'ordine giusto.
// Ogni modifica è una funzione pura (documento → documento): se due schede aperte cambiano la stessa cosa, si rifà sui dati dell'altra e non si perde niente.
import { daCapo, DOCUMENTI, PULISCI } from '../nucleo/schema.js';

export class Stato {
  /** @param {{ archivio?: import('./archivio.js').Archivio | null, canale?: BroadcastChannel | null }} o archivio null: si gioca lo stesso, ma chiudendo si perde tutto */
  constructor({ archivio = null, canale = null } = {}) {
    Object.assign(this, { archivio, canale, dati: daCapo(), rev: {}, viste: {}, coda: [], inVolo: [], scrivendo: null, ascoltatori: new Set(), audioInMemoria: new Map(), guasto: archivio ? null : 'memoria' });
    if (canale) canale.onmessage = (e) => { if (e.data?.tipo === 'scritto') this.#altraScheda(e.data.rev); else if (e.data?.tipo === 'daccapo') location.reload(); };
  }

  async carica(opzioni) { if (!this.archivio) return { nuovo: true }; const { dati, rev, nuovo } = await this.archivio.leggiTutto(opzioni); this.dati = dati; this.rev = rev; this.#avvisa(Object.keys(dati)); return { nuovo }; }

  leggi(k) { return this.dati[k]; }

  /** Cambia uno o più documenti: cambia({ conteggi: (c) => … }) */
  cambia(modifiche) {
    const fatte = {};
    for (const [k, f] of Object.entries(modifiche)) { const n = f(this.dati[k]); if (n !== this.dati[k]) { this.dati[k] = n; fatte[k] = f; } }
    const chiavi = Object.keys(fatte); if (!chiavi.length) return;
    if (this.archivio) { this.coda.push({ modifiche: fatte }); queueMicrotask(() => void this.svuota()); }
    this.#avvisa(chiavi);
  }

  /** Come cambia(), ma con file audio: prima si scrive, e solo se è andata bene cambia anche ciò che si vede. Se lo spazio è finito, tutto resta com'era. */
  async cambiaConAudio(modifiche, audio) {
    if (!this.archivio) { if (audio.svuota) this.audioInMemoria.clear(); for (const id of audio.togli ?? []) this.audioInMemoria.delete(id); for (const [id, b] of audio.metti ?? []) this.audioInMemoria.set(id, b); this.cambia(modifiche); return; }
    // La coda dev'essere vuota: ciò che si scrive adesso non deve contenere modifiche che verranno riscritte dopo
    for (let i = 0; this.scrivendo || this.coda.length; i++) { await this.svuota(); if (this.guasto || i > 100) throw this.ultimoErrore ?? new Error('La memoria non risponde'); }
    const foto = { ...this.dati }; for (const [k, f] of Object.entries(modifiche)) foto[k] = f(foto[k]);
    const lavoro = this.#scrivi([{ modifiche, audio }], foto, true); this.scrivendo = lavoro.catch(() => {}); try { await lavoro; } finally { this.scrivendo = null; this.inVolo = []; void this.svuota(); }
  }

  async audio(id) { return this.archivio ? this.archivio.audio(id) : this.audioInMemoria.get(id); }

  /** Scrive tutto ciò che è in attesa. */
  svuota() {
    this.scrivendo ??= (async () => {
      while (this.coda.length) {
        const lotto = this.coda.splice(0);
        try { await this.#scrivi(lotto, { ...this.dati }, false); this.#guasto(null); } catch (e) { this.coda.unshift(...lotto); this.inVolo = []; this.#guasto(e?.name === 'QuotaExceededError' ? 'pieno' : 'errore', e); clearTimeout(this.riprova); this.riprova = setTimeout(() => void this.svuota(), 8000); break; }
      }
    })().finally(() => { this.scrivendo = null; });
    return this.scrivendo;
  }

  async #scrivi(lotto, foto, dopo) {
    // La foto vale per queste revisioni: si passa una copia, perché un avviso di un'altra scheda può arrivare a metà
    this.inVolo = lotto; const esito = await this.archivio.scrivi(lotto, foto, { ...this.rev }, daCapo()), cambiate = []; this.inVolo = [];
    for (const [k, r] of Object.entries(esito)) {
      this.rev[k] = r.rev; if (!r.altrui && !dopo) continue;
      let m = r.dati; for (const l of this.coda) if (l.modifiche[k]) m = l.modifiche[k](m); this.dati[k] = m; cambiate.push(k);
    }
    this.canale?.postMessage({ tipo: 'scritto', rev: Object.fromEntries(Object.entries(esito).map(([k, r]) => [k, r.rev])) }); if (cambiate.length) this.#avvisa(cambiate);
    void this.#altraScheda({}); // gli avvisi arrivati mentre si scriveva
  }

  /** Un documento con modifiche non ancora scritte non si rilegge: ci pensa la scrittura a unirle a quelle dell'altra scheda. */
  #miaMossa(k) { return this.coda.some((l) => l.modifiche[k]) || this.inVolo.some((l) => l.modifiche[k]); }

  async #altraScheda(rev) {
    for (const [k, r] of Object.entries(rev)) if (DOCUMENTI[k] && r > (this.viste[k] ?? 0)) this.viste[k] = r;
    const nuove = Object.keys(this.viste).filter((k) => this.viste[k] > (this.rev[k] ?? 0) && !this.#miaMossa(k)); if (!nuove.length || !this.archivio) return;
    try {
      const letti = await Promise.all(nuove.map((k) => this.archivio.leggi(k))), cambiate = [], conSuoni = nuove.indexOf('suoni');
      const miei = new Set((conSuoni >= 0 ? PULISCI.suoni(letti[conSuoni]?.dati) : this.dati.suoni).elenco.map((s) => s.id));
      nuove.forEach((k, i) => { if (letti[i] && letti[i].rev > (this.rev[k] ?? 0) && !this.#miaMossa(k)) { this.rev[k] = letti[i].rev; this.dati[k] = PULISCI[k](letti[i].dati, miei); cambiate.push(k); } });
      if (cambiate.length) this.#avvisa(cambiate);
    } catch { /* la prossima scrittura se ne accorge da sola */ }
  }

  /** Sostituisce ogni cosa (ripristino di un backup) o riporta tutto all'inizio. */
  async sostituisci(dati, audio = new Map()) { await this.cambiaConAudio(Object.fromEntries(Object.keys(DOCUMENTI).map((k) => [k, () => dati[k]])), { svuota: true, metti: [...audio] }); this.canale?.postMessage({ tipo: 'daccapo' }); }

  #guasto(g, e) { if (this.guasto !== g) { this.guasto = g; this.ultimoErrore = e; this.#avvisa([]); } }
  ascolta(f) { this.ascoltatori.add(f); return () => this.ascoltatori.delete(f); }
  #avvisa(chiavi) { for (const f of this.ascoltatori) f(chiavi); }
}
