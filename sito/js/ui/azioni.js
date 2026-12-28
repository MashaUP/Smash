// Ciò che succede quando si preme davvero: prima il suono, poi tutto il resto.
import { app } from '../contesto.js';
import * as Scelte from '../nucleo/scelte.js';
import { mio } from '../nucleo/scelte.js';
import { vibra } from '../piattaforma/piattaforma.js';
import { avviso, togliAvviso } from './avvisi.js';

const ultimi = {}, VIBRA = { smash: 18, pass: 12, megaSmash: [35, 40, 90], megaPass: [25, 40, 60] };
export const imp = () => app.stato.leggi('impostazioni');
export const cambiaImp = (m) => app.stato.cambia({ impostazioni: (i) => ({ ...i, ...m }) });

/** Smash, Pass o un Mega: sceglie la voce, la suona e fa vibrare il telefono. Non conta niente: contare tocca a chi chiama. */
export function suonaAzione(tipo, { gesto, muto = false } = {}) {
  const i = imp(), suono = Scelte.suonoPer(app.stato.leggi('voci'), tipo, ultimi[tipo]); ultimi[tipo] = suono;
  if (!muto) app.motore.suona({ suono, sezione: 'home', insieme: i.insieme, gesto, chiave: tipo });
  if (i.vibrazione) vibra(VIBRA[tipo]);
}

/** Anteprima: non entra in nessun conteggio. Premendo di nuovo si ferma. */
export function prova(suono, chiave = suono) {
  const m = app.motore; if (m.inCorso('prova', chiave).length) { m.ferma('prova'); return; }
  if (!imp().effetti) { avviso('I suoni sono spenti.', { chiave: 'muto', azione: { nome: 'Accendi', fai: () => { cambiaImp({ effetti: true }); m.imposta({ acceso: true }); prova(suono, chiave); } } }); return; }
  m.suona({ suono, sezione: 'prova', chiave });
}
export const inProva = (chiave) => app.motore.inCorso('prova', chiave).length > 0;

/** Il suono di Smash e poi quello di Pass. */
export function provaPacchetto(p) {
  const m = app.motore, k = `pacchetto-${p.id}`; if (m.inCorso('prova', k).length) { m.ferma('prova'); return; }
  prova(p.smash[0], k); const prima = m.inCorso('prova', k)[0]; if (!prima) return;
  const smetti = m.ascolta(() => { if (prima.stato === 'finita') { smetti(); m.suona({ suono: p.pass[0], sezione: 'prova', chiave: k }); } else if (prima.stato === 'fermata') smetti(); });
}

/** Guai dell'audio, spiegati. */
export function guaioAudio(perche) {
  if (perche === 'bloccato') avviso('Il browser ha tenuto fermo l’audio. Tocca di nuovo un pulsante.', { tipo: 'guaio', chiave: 'audio' });
  else if (perche === 'assente') avviso('Questo suono non c’è più. Scegline un altro dalle impostazioni del pulsante.', { tipo: 'guaio', chiave: 'audio' });
  else avviso(navigator.onLine === false ? 'Il suono non è ancora sul dispositivo: serve la rete una volta sola.' : 'Non riesco a leggere questo suono. Ricarica la pagina e riprova.', { tipo: 'guaio', chiave: 'audio' });
}
export const audioTorna = () => togliAvviso('audio');

/** Prepara in anticipo ciò che servirà: prima Smash e Pass, poi la pagina aperta della Soundboard, poi con calma il resto. */
export async function preparaSuoni(altri = []) {
  const v = app.stato.leggi('voci'), d = app.motore.deposito; if (!d) return;
  await d.preparaTutti([...['smash', 'pass', 'megaSmash', 'megaPass'].map((t) => Scelte.scelto(v, t)), ...(v.caso ? [...Scelte.nelCaso(v, 'smash'), ...Scelte.nelCaso(v, 'pass')] : []), ...altri]);
}
export const nomeDi = (suono) => Scelte.nomeSuono(suono, app.stato.leggi('suoni').elenco);
export { mio };
