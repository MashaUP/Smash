// Il deposito dei suoni pronti: scarica, decodifica e misura una volta sola, poi tutto parte dalla memoria.
import { BORDO_GIRO, esiste, percorso, SUONI } from '../nucleo/catalogo.js';
import { eMio, idMio } from '../nucleo/scelte.js';
import { campioni, misura } from '../nucleo/suono-file.js';

export class Assente extends Error {}
/** Spazio massimo per gli audio importati già decodificati. Oltre, si dimentica quello usato meno di recente (si ricarica da solo quando serve). */
export const MASSIMO = 80 * 1048576;
/** Una rete o un decodificatore che non rispondono non devono lasciare un suono in attesa per sempre. */
const ATTESA = 15000;
const entro = (promessa, ms, che) => { let t; return Promise.race([promessa, new Promise((_, no) => { t = setTimeout(() => no(new Error(`${che}: nessuna risposta`)), ms); })]).finally(() => clearTimeout(t)); };

export class Deposito {
  /** @param {{ contesto: BaseAudioContext, leggiMio: (id: string) => Promise<{ dati: ArrayBuffer, guadagno: number } | null> }} o */
  constructor({ contesto, leggiMio, massimo = MASSIMO, attesa = ATTESA }) { Object.assign(this, { contesto, leggiMio, massimo, attesa, pronti: new Map(), inArrivo: new Map() }); }

  /** Il suono, se è già pronto: niente attese. */
  subito(suono) { const s = this.pronti.get(suono); if (s) s.usato = performance.now(); return s ?? null; }

  prepara(suono) {
    const c = this.subito(suono); if (c) return Promise.resolve(c);
    let p = this.inArrivo.get(suono);
    if (!p) {
      p = this.#carica(suono).then((s) => { if (this.inArrivo.get(suono) === p) { this.pronti.set(suono, s); this.#sfoltisci(suono); } return s; }).finally(() => { if (this.inArrivo.get(suono) === p) this.inArrivo.delete(suono); });
      this.inArrivo.set(suono, p);
    }
    return p;
  }

  /** Prepara un elenco pochi alla volta, dal primo all'ultimo. Gli errori si vedranno quando il suono servirà davvero. */
  async preparaTutti(suoni, insieme = 3) {
    const coda = [...new Set(suoni)].filter((s) => s && !this.pronti.has(s));
    const uno = async () => { while (coda.length) await this.prepara(coda.shift()).catch(() => {}); };
    await Promise.all(Array.from({ length: insieme }, uno));
  }

  /** Un audio importato è cambiato o è stato eliminato. Senza dire quale: tutti quelli importati. */
  dimentica(suono) { for (const m of [this.pronti, this.inArrivo]) for (const k of [...m.keys()]) if (suono === undefined ? eMio(k) : k === suono) m.delete(k); }

  get byte() { let n = 0; for (const s of this.pronti.values()) n += s.byte; return n; }

  async #carica(suono) {
    let dati, guadagno = 1;
    if (eMio(suono)) { const m = await this.leggiMio(idMio(suono)); if (!m) throw new Assente(suono); dati = m.dati.slice(0); guadagno = m.guadagno; } // slice: la decodifica si porta via i dati
    else {
      if (!esiste(suono)) throw new Assente(suono);
      dati = await entro(fetch(percorso(suono)).then((r) => { if (!r.ok) throw new Error(`${suono}: ${r.status}`); return r.arrayBuffer(); }), this.attesa, suono);
    }
    const buffer = await entro(this.contesto.decodeAudioData(dati), this.attesa, suono), giro = SUONI[suono]?.giro;
    return { suono, buffer, guadagno, inizio: giro ? BORDO_GIRO : misura(campioni(buffer), buffer.sampleRate, 1).inizio, giro: giro ? { da: BORDO_GIRO, a: BORDO_GIRO + giro } : null, byte: buffer.length * buffer.numberOfChannels * 4, usato: performance.now() };
  }

  #sfoltisci(tieni) {
    const miei = [...this.pronti.values()].filter((s) => eMio(s.suono)).sort((a, b) => a.usato - b.usato); let n = miei.reduce((t, s) => t + s.byte, 0);
    for (const s of miei) { if (n <= this.massimo) break; if (s.suono === tieni) continue; this.pronti.delete(s.suono); n -= s.byte; }
  }
}
