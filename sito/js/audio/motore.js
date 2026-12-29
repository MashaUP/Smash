// Il motore audio. Un solo contesto, tre sezioni separate (Home, Soundboard, anteprime): fermarne una non tocca le altre.
//
//   suono → volume del suono → sezione → volume generale → limitatore → uscita
//                                                             └→ analizzatore (onda sullo schermo)
import { Deposito, Assente } from './deposito.js';

export const SEZIONI = ['home', 'board', 'prova'];
/** Quanti suoni insieme, al massimo, per sezione. Oltre, il più vecchio sfuma: il telefono non si affatica e non si sente un pasticcio. */
export const VOCI = { home: 8, board: 16, prova: 1 };
/** Quanto si aspetta un audio non ancora pronto (o un browser che non ha ancora dato il permesso): dopo, il suono sarebbe fuori tempo e si lascia perdere. */
const PAZIENZA = 1500;
const SFUMA = 0.008;
let numero = 0;

export class Motore {
  /**
   * @param {object} o
   * @param {(id: string) => Promise<any>} o.leggiMio
   * @param {(suona: boolean, esclusivo: boolean) => void} [o.suFuoco] qualcosa ha cominciato a suonare, o ha finito
   * @param {(perche: 'bloccato'|'assente'|'rovinato', suono: string) => void} [o.suGuaio]
   */
  constructor({ leggiMio, suFuoco = () => {}, suGuaio = () => {} }) {
    Object.assign(this, { leggiMio, suFuoco, suGuaio, attive: new Set(), code: { home: [], board: [], prova: [] }, ascoltatori: new Set(), volume: 1, acceso: true, esclusivo: false, ritardi: [], sospeso: null, fuoco: false });
  }

  /** Prepara il contesto senza farlo partire: così i suoni si decodificano prima del primo tocco. */
  apri() {
    if (this.c) return this;
    const C = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!C) { this.muto = true; return this; }
    const c = (this.c = new C({ latencyHint: 'interactive' }));
    this.generale = c.createGain(); this.limite = c.createDynamicsCompressor(); this.analisi = c.createAnalyser();
    this.limite.threshold.value = -4; this.limite.knee.value = 3; this.limite.ratio.value = 20; this.limite.attack.value = 0.002; this.limite.release.value = 0.12; this.analisi.fftSize = 1024; this.analisi.smoothingTimeConstant = 0.5;
    this.generale.connect(this.limite); this.limite.connect(c.destination); this.limite.connect(this.analisi);
    this.sezioni = Object.fromEntries(SEZIONI.map((s) => { const g = c.createGain(); g.connect(this.generale); return [s, g]; }));
    this.deposito = new Deposito({ contesto: c, leggiMio: this.leggiMio }); this.#volume(0);
    c.addEventListener('statechange', () => { if (c.state === 'running') this.#riparti(); this.#avvisa(); });
    return this;
  }

  get pronto() { return this.c?.state === 'running'; }

  /** Da chiamare a ogni gesto: finché chi usa l'app non tocca qualcosa, il browser tiene l'audio fermo. */
  sblocca() { if (this.c && this.c.state !== 'running' && this.c.state !== 'closed') this.c.resume().catch(() => {}); }

  imposta({ volume, acceso, esclusivo }) {
    if (volume !== undefined && volume !== this.volume) { this.volume = volume; this.#volume(0.015); }
    if (esclusivo !== undefined) this.esclusivo = esclusivo;
    if (acceso !== undefined && acceso !== this.acceso) { this.acceso = acceso; if (!acceso) this.fermaTutto(); }
  }
  // L'orecchio non sente in modo lineare: al quadrato, metà cursore sembra metà volume
  #volume(t) { if (this.generale) { const g = this.generale.gain, v = this.volume ** 2; if (t) g.setTargetAtTime(v, this.c.currentTime, t); else g.value = v; } }

  /**
   * Fa partire un suono. Se è pronto, parte in questo stesso istante.
   * @param {{ suono: string, sezione: 'home'|'board'|'prova', insieme?: 'sovrapponi'|'una'|'coda', ripeti?: boolean, chiave?: string, gesto?: number }} r gesto: event.timeStamp, per misurare il ritardo
   */
  suona(r) {
    if (!this.acceso || !this.c) return null;
    const v = { ...r, n: ++numero, stato: 'attesa', chiesto: performance.now(), insieme: r.sezione === 'prova' ? 'una' : (r.insieme ?? 'sovrapponi') };
    if (this.esclusivo) for (const s of SEZIONI) if (s !== v.sezione || v.insieme !== 'coda') this.ferma(s);
    if (v.insieme === 'una') this.ferma(v.sezione);
    if (v.insieme === 'coda' && this.occupata(v.sezione)) {
      this.code[v.sezione].push(v); v.stato = 'coda';
      for (const a of this.attive) if (a.sezione === v.sezione && a.nodo) a.nodo.loop = false; // una base che gira finisce il giro e lascia il posto
      this.#avvisa(); return v;
    }
    this.#avvia(v); return v;
  }

  #avvia(v) {
    this.attive.add(v); v.stato = 'attesa'; v.chiesto = performance.now();
    if (!this.pronto) { // il browser non ha ancora dato il via: si tiene solo l'ultimo suono chiesto, così non partono tutti insieme
      if (this.sospeso) this.#togli(this.sospeso, 'fermata');
      this.sospeso = v; this.sblocca(); this.#avvisa();
      setTimeout(() => { if (this.sospeso === v) { this.sospeso = null; this.#togli(v, 'fermata'); this.suGuaio('bloccato', v.suono); } }, PAZIENZA);
      return;
    }
    const s = this.deposito.subito(v.suono);
    if (s) { this.#parti(v, s); return; }
    this.deposito.prepara(v.suono).then(
      (x) => { if (v.stato !== 'attesa' || this.sospeso === v) return; if (performance.now() - v.chiesto > PAZIENZA || !this.pronto) this.#togli(v, 'fermata'); else this.#parti(v, x); },
      (e) => { if (v.stato !== 'attesa') return; this.#togli(v, 'fermata'); this.suGuaio(e instanceof Assente ? 'assente' : 'rovinato', v.suono); },
    );
    this.#avvisa();
  }

  #riparti() { const v = this.sospeso; if (!v) return; this.sospeso = null; this.attive.delete(v); this.#avvia(v); }

  #parti(v, s) {
    const c = this.c, nodo = c.createBufferSource(), vol = c.createGain(); nodo.buffer = s.buffer; vol.gain.value = s.guadagno; nodo.connect(vol); vol.connect(this.sezioni[v.sezione]);
    if (v.ripeti) { nodo.loop = !this.code[v.sezione].length; // se c'è già chi aspetta, un giro solo
      nodo.loopStart = s.giro?.da ?? s.inizio; nodo.loopEnd = s.giro?.a ?? s.buffer.duration; }
    nodo.onended = () => this.#togli(v, v.stato === 'suona' ? 'finita' : v.stato);
    nodo.start(0, s.inizio); if (s.giro && !v.ripeti) nodo.stop(c.currentTime + s.giro.a - s.giro.da);
    Object.assign(v, { nodo, vol, stato: 'suona', durata: s.giro ? s.giro.a - s.giro.da : s.buffer.duration - s.inizio, da: performance.now() });
    if (v.gesto) { this.ritardi.push(v.da - v.gesto); if (this.ritardi.length > 50) this.ritardi.shift(); }
    const altre = [...this.attive].filter((a) => a !== v && a.sezione === v.sezione && a.stato === 'suona'); for (const a of altre.slice(0, Math.max(0, altre.length + 1 - VOCI[v.sezione]))) this.#spegni(a);
    this.#avvisa();
  }

  #spegni(v) {
    if (v.stato !== 'suona') { this.#togli(v, 'fermata'); return; }
    v.stato = 'fermata'; const q = this.c.currentTime; v.vol.gain.cancelScheduledValues(q); v.vol.gain.setTargetAtTime(0, q, SFUMA);
    try { v.nodo.stop(q + SFUMA * 5); } catch { /* era già finito */ }
    this.#togli(v, 'fermata', false);
  }

  /** Toglie una riproduzione e libera i nodi: niente resta appeso in memoria. */
  #togli(v, stato, libera = true) {
    const cera = this.attive.delete(v); v.stato = stato; if (this.sospeso === v) this.sospeso = null;
    if (libera && v.nodo) { v.nodo.onended = null; v.nodo.disconnect(); v.vol.disconnect(); v.nodo.buffer = null; v.nodo = v.vol = null; }
    if (!cera) return;
    if (stato === 'finita' || (stato === 'fermata' && !v.fermato)) { const p = !this.occupata(v.sezione) && this.code[v.sezione].shift(); if (p) { this.#avvia(p); return; } }
    this.#avvisa();
  }

  occupata(sezione) { for (const a of this.attive) if (a.sezione === sezione) return true; return false; }

  /** Ferma tutto ciò che suona in una sezione, comprese le basi e la coda. */
  ferma(sezione) { for (const v of this.code[sezione].splice(0)) v.stato = 'fermata'; for (const v of [...this.attive]) if (v.sezione === sezione) { v.fermato = true; this.#spegni(v); } this.#avvisa(); }
  /** Ferma le riproduzioni di un solo pulsante. */
  fermaChiave(sezione, chiave) { this.code[sezione] = this.code[sezione].filter((v) => v.chiave !== chiave); for (const v of [...this.attive]) if (v.sezione === sezione && v.chiave === chiave) this.#spegni(v); this.#avvisa(); }
  fermaTutto() { for (const s of SEZIONI) this.ferma(s); }

  inCorso(sezione, chiave) { const r = []; for (const v of this.attive) if (v.sezione === sezione && (chiave === undefined || v.chiave === chiave)) r.push(v); return r; }
  inCoda(sezione) { return this.code[sezione]; }

  /** L'app va in secondo piano o torna: l'audio si ferma e riparte pulito. Si ferma anche un contesto appena creato, che di suo partirebbe un attimo dopo. */
  async pausa() { this.fermaTutto(); if (this.c && this.c.state !== 'closed') await this.c.suspend().catch(() => {}); }
  async ripresa() { if (this.c && this.c.state !== 'closed') await this.c.resume().catch(() => {}); }

  ascolta(f) { this.ascoltatori.add(f); return () => this.ascoltatori.delete(f); }
  #avvisa() {
    const suona = this.attive.size > 0;
    if (suona !== this.fuoco) { clearTimeout(this.rilascio); if (suona) { this.fuoco = true; this.suFuoco(true, this.esclusivo); } else this.rilascio = setTimeout(() => { if (!this.attive.size) { this.fuoco = false; this.suFuoco(false, this.esclusivo); } }, 700); } else clearTimeout(this.rilascio);
    for (const f of this.ascoltatori) f();
  }

  diagnosi() {
    const m = this.ritardi.length ? this.ritardi.reduce((a, b) => a + b, 0) / this.ritardi.length : null, c = this.c;
    return { stato: c?.state ?? 'assente', frequenza: c?.sampleRate ?? null, uscitaMs: c ? Math.round(((c.baseLatency ?? 0) + (c.outputLatency ?? 0)) * 1000) : null, ritardoMs: m === null ? null : Math.round(m * 10) / 10, suoniPronti: this.deposito?.pronti.size ?? 0, memoriaMB: Math.round(((this.deposito?.byte ?? 0) / 1048576) * 10) / 10 };
  }
}
