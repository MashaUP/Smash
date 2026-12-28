// Importare un audio: scegli il file, si controlla, lo ascolti, gli dai un nome, lo salvi. Uguale da qualunque punto dell'app.
import { app } from '../contesto.js';
import { controlla, ACCETTA, Rifiutato } from '../audio/importa.js';
import { dimensione, durata } from '../nucleo/base.js';
import * as Miei from '../dati/miei-suoni.js';
import { annota } from '../piattaforma/diagnosi.js';
import { memoriaPersistente } from '../piattaforma/piattaforma.js';
import { avviso } from './avvisi.js';
import { h, ridisegna } from './disegna.js';
import { apri } from './finestre.js';
import { icona } from './pezzi.js';

/** Apre la scelta dei file del sistema. */
export function scegliFile({ accetta = ACCETTA } = {}) {
  return new Promise((ok) => {
    const i = Object.assign(document.createElement('input'), { type: 'file', accept: accetta }); i.className = 'nascosto'; i.setAttribute('aria-hidden', 'true'); i.tabIndex = -1; document.body.append(i);
    const fine = (f) => { i.remove(); ok(f ?? null); }; i.onchange = () => fine(i.files[0]); i.oncancel = () => fine(null); i.click();
  });
}

export const ondaFerma = (onda) => h('span', { class: 'onda-ferma', 'aria-hidden': 'true' }, onda.map((v, k) => h('i', { chiave: k, style: { height: `${Math.max(6, v)}%` } })));

/** Un ascolto di prova del file appena scelto, prima di salvarlo. */
function ascoltatore(f) {
  let nodo = null; const m = app.motore, ferma = () => { try { nodo?.stop(); } catch { /* già fermo */ } nodo = null; ridisegna(); };
  return { suona: () => nodo !== null, ferma, async premi() { if (nodo) { ferma(); return; } m.sblocca(); m.ferma('prova'); const b = await m.c.decodeAudioData(f.dati.slice(0)), n = m.c.createBufferSource(), g = m.c.createGain(); n.buffer = b; g.gain.value = f.guadagno; n.connect(g); g.connect(m.sezioni.prova); n.onended = () => { g.disconnect(); if (nodo === n) { nodo = null; ridisegna(); } }; nodo = n; n.start(); ridisegna(); } };
}

/**
 * @param {{ file?: File, sostituisci?: string, titolo?: string }} [o] sostituisci: id di un suono di cui cambiare il file
 * @returns {Promise<string | null>} l'id del suono salvato
 */
export async function importa({ file, sostituisci, titolo = sostituisci ? 'Sostituisci il file' : 'Importa un suono' } = {}) {
  const scelto = file ?? (await scegliFile()); if (!scelto) return null;
  let stato = 'controllo', f = null, errore = '', nome = '', ascolto = null, salvo = false;
  const leggi = async (x) => { stato = 'controllo'; ridisegna(); try { f = await controlla(x, app.motore.c); nome = sostituisci ? (Miei.trova(app.stato, sostituisci)?.nome ?? f.nome) : f.nome; ascolto = ascoltatore(f); stato = 'pronto'; } catch (e) { stato = 'errore'; errore = e instanceof Rifiutato ? e.message : 'Qualcosa è andato storto leggendo il file.'; if (!(e instanceof Rifiutato)) annota('importa', e); } ridisegna(); };
  const altro = async () => { const x = await scegliFile(); if (x) { ascolto?.ferma(); await leggi(x); } };
  const salva = async (chiudi) => {
    if (salvo) return; salvo = true; ascolto.ferma(); ridisegna();
    try {
      void memoriaPersistente();
      if (sostituisci) { await Miei.sostituisci(app.stato, sostituisci, f); app.motore.deposito.dimentica(`mio:${sostituisci}`); avviso('File sostituito.', { tipo: 'bene' }); chiudi(sostituisci); return; }
      if (app.stato.leggi('suoni').elenco.length >= Miei.MASSIMI && !Miei.uguale(app.stato, f.sha)) { salvo = false; stato = 'errore'; errore = `Hai già ${Miei.MASSIMI} suoni: eliminane qualcuno.`; ridisegna(); return; }
      const r = await Miei.salva(app.stato, f, nome); if (r.giaCera) avviso(`Questo file c’era già: è «${r.nome}».`); else if (app.stato.guasto === 'memoria') avviso('Suono pronto, ma questo browser non lo ricorderà: la memoria del sito è bloccata.', { tipo: 'guaio' }); chiudi(r.id);
    } catch (e) { salvo = false; annota('salva audio', e); stato = 'errore'; errore = e?.name === 'QuotaExceededError' ? 'Lo spazio è finito: elimina qualche suono e riprova.' : 'Non riesco a salvare il suono. Controlla lo spazio libero e riprova.'; ridisegna(); }
  };
  void leggi(scelto);
  return (await apri({
    titolo, classe: 'media', suChiusura: () => ascolto?.ferma(),
    corpo: () => (stato === 'controllo' ? h('p', { class: 'testo', role: 'status' }, 'Controllo il file…')
      : stato === 'errore' ? h('div', { class: 'guaio', role: 'alert' }, icona('attenzione'), h('p', null, errore))
        : [
          h('div', { class: 'anteprima' }, h('button', { class: 'tondo pieno', type: 'button', autofocus: true, 'aria-label': ascolto.suona() ? 'Ferma' : 'Ascolta', onclick: () => void ascolto.premi() }, icona(ascolto.suona() ? 'stop' : 'play')), ondaFerma(f.onda)),
          h('p', { class: 'nota' }, `${f.formato}, ${durata(f.durata)}, ${dimensione(f.byte)}. Resta su questo dispositivo.`),
          !sostituisci && h('label', { class: 'campo' }, h('span', null, 'Nome'), h('input', { type: 'text', value: nome, maxlength: 40, autocomplete: 'off', oninput: (e) => { nome = e.target.value; ridisegna(); } })),
        ]),
    piede: (chiudi) => [h('button', { chiave: 'altro', class: 'tasto', type: 'button', disabled: salvo, onclick: () => void altro() }, 'Altro file'), stato === 'pronto' && h('button', { chiave: 'salva', class: 'tasto pieno', type: 'button', disabled: salvo || (!sostituisci && !nome.trim()), onclick: () => void salva(chiudi) }, salvo ? 'Salvo…' : sostituisci ? 'Sostituisci' : 'Salva')],
  })) ?? null;
}
