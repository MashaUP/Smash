// Tocco breve o pressione lunga? Qui si decide, una volta sola per ogni dito, quale azione parte.
// Nessun DOM: chi usa questo modulo passa i tempi e l'orologio, così le prove possono fermarlo e farlo ripartire.
//
//   giu ──(soglia)──▶ lunga            una sola azione per pressione: o breve o lunga, mai tutte e due
//    │
//    ├── su prima della soglia ──▶ breve
//    └── dito fuori, chiamata, cambio di schermata ──▶ niente

export class Pressioni {
  /**
   * @param {object} o
   * @param {(azione: 'breve'|'lunga', p: Pressione) => void} o.suAzione
   * @param {(p: Pressione) => void} [o.suCambio] stato: 'attesa' | 'lunga' | 'finita' | 'annullata'
   */
  constructor({ suAzione, suCambio = () => {}, orologio = { fra: (f, ms) => setTimeout(f, ms), ferma: (x) => clearTimeout(x) } }) {
    Object.assign(this, { suAzione, suCambio, orologio, attive: new Map() });
  }

  /** @param {{ dito: string|number, tasto: string, ora: number, soglia: number|null, contesto?: any }} o soglia null: la pressione lunga non c'è e l'azione parte subito */
  giu({ dito, tasto, ora, soglia, contesto }) {
    if (this.attive.has(dito)) return;
    const p = { dito, tasto, inizio: ora, soglia, contesto, stato: 'attesa' };
    this.attive.set(dito, p);
    if (soglia === null) { p.stato = 'finita'; this.suCambio(p); this.suAzione('breve', p); return; }
    p.timer = this.orologio.fra(() => this.#lunga(p), soglia);
    this.suCambio(p);
  }

  su({ dito, ora }) {
    const p = this.attive.get(dito);
    if (!p) return;
    this.attive.delete(dito);
    if (p.stato !== 'attesa') return;
    this.orologio.ferma(p.timer);
    // Se il telefono era occupato e il timer è in ritardo, conta quanto è durata davvero la pressione
    if (ora - p.inizio >= p.soglia) { this.#lunga(p); return; }
    p.stato = 'finita'; this.suCambio(p); this.suAzione('breve', p);
  }

  /** Il dito è scivolato via, il sistema ha preso il gesto, la schermata è cambiata: non parte niente. */
  annulla(dito) {
    const p = this.attive.get(dito);
    if (!p) return;
    this.attive.delete(dito);
    if (p.stato !== 'attesa') return;
    this.orologio.ferma(p.timer); p.stato = 'annullata'; this.suCambio(p);
  }

  annullaTutte() { for (const d of [...this.attive.keys()]) this.annulla(d); }

  inAttesa(tasto) { for (const p of this.attive.values()) if (p.tasto === tasto && p.stato === 'attesa') return p; return null; }

  #lunga(p) {
    if (p.stato !== 'attesa') return;
    this.orologio.ferma(p.timer);
    // Due dita sullo stesso pulsante sono una pressione lunga sola
    for (const q of [...this.attive.values()]) if (q !== p && q.tasto === p.tasto && q.stato === 'attesa') this.annulla(q.dito);
    p.stato = 'lunga'; this.suCambio(p); this.suAzione('lunga', p);
  }
}
