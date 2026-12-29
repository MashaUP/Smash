// La pagina «Aggiornamenti»: che versione hai, se ce n'è una nuova, che cosa porta, e il pulsante per passarci. Nell'app Android segue anche lo scaricamento.
import { dimensione, giornoPieno, quandoFu } from '../nucleo/base.js';
import { agg, cerca, confronta, installaApk, passa } from '../piattaforma/aggiornamenti.js';
import { link } from '../piattaforma/collegamenti.js';
import { android, infoAndroid } from '../piattaforma/piattaforma.js';
import { DATA, NOVITA, VERSIONE } from '../piattaforma/versione.js';
import { avviso, togliAvviso } from './avvisi.js';
import { h } from './disegna.js';
import { testataPagina } from './impostazioni.js';
import { icona } from './pezzi.js';
import { testaApp } from './scarica.js';

const HAI = `Tu hai la ${VERSIONE}.`, giorno = (d) => (d ? giornoPieno(typeof d === 'number' ? d : `${d}T12:00`) : ''), maiuscola = (t) => t.charAt(0).toUpperCase() + t.slice(1);
export const cercaOra = () => void cerca().then((si) => { if (!si) avviso('Hai appena controllato: riprova tra qualche secondo.'); });
const Cerca = (nome, spento = false) => ({ nome, icona: 'aggiorna', fai: cercaOra, spento });

/** Lo scaricamento nell'app Android, passo per passo. */
function installazione({ fase, percento = 0, perche }, versione) {
  const ancora = { nome: 'Riprova', icona: 'scarica', fai: () => installaApk(versione) };
  if (fase === 'scarico') return { testo: `La scarico: ${Math.max(0, percento)}%`, barra: Math.max(0, percento) };
  if (fase === 'controllo') return { testo: 'Controllo che il file sia integro e firmato dallo stesso autore…', barra: 100 };
  if (fase === 'pronto') return { testo: 'Il file è a posto: adesso Android ti chiede se installarlo. Se hai chiuso la sua finestra, riprova.', tasto: ancora };
  return { testo: perche, guaio: true, tasto: { ...ancora, pieno: true }, pagina: `https://github.com/MashaUP/Smash/releases/tag/v${versione}` };
}
/** Che cosa dire, e che cosa si può premere: una situazione per volta. */
function situazione() {
  const v = agg.che, trovata = ['nuova', 'manca'].includes(agg.fase) ? v : null, numero = trovata?.versione ?? agg.nuova, titolo = numero ? `È uscita la ${numero}` : `Smash! ${VERSIONE}`;
  if (agg.passo && numero) return { titolo, ...installazione(agg.passo, numero) };
  if (agg.altrove) return { titolo: 'Smash! è già aggiornata', testo: 'È successo in un’altra scheda: ricarica questa.', tasto: { nome: 'Ricarica', icona: 'aggiorna', pieno: true, fai: () => location.reload() } };
  if (agg.inAttesa) return { titolo: numero ? titolo : 'È pronta una versione nuova', testo: `${HAI} Quella nuova è già scaricata: passarci è un attimo.`, tasto: { nome: 'Aggiorna', icona: 'aggiorna', pieno: true, fai: passa } };
  if (agg.fase === 'manca') return { titolo: `Sta per uscire la ${numero}`, testo: `${HAI} Il file della nuova arriva tra qualche minuto.`, tasto: Cerca('Riprova') };
  if (agg.fase === 'nuova') {
    const di = [giorno(v.uscita ?? v.data) && `del ${giorno(v.uscita ?? v.data)}`, v.peso && dimensione(v.peso)].filter(Boolean).join(', '), testo = `${di ? `${maiuscola(di)}. ` : ''}${HAI}`;
    if (android) return infoAndroid()?.daPlay ? { titolo, testo: `${testo} Si aggiorna dal Play Store.` } : { titolo, testo, tasto: { nome: 'Scarica e installa', icona: 'scarica', pieno: true, fai: () => installaApk(v.versione) } };
    return agg.registro ? { titolo, testo: `${testo} La sto scaricando: quando è pronta qui compare «Aggiorna». Se è appena uscita, il sito può metterci qualche minuto.`, tasto: Cerca('Riprova') } : { titolo, testo, tasto: { nome: 'Ricarica la pagina', icona: 'aggiorna', pieno: true, fai: () => location.reload() } };
  }
  if (agg.fase === 'uguale') return { titolo: 'Hai l’ultima versione', testo: `La ${VERSIONE}${DATA ? `, del ${giorno(DATA)}` : ''}. Controllato ${quandoFu(agg.ultimo)}.`, tasto: Cerca('Cerca aggiornamento') };
  if (agg.fase === 'guaio') return { titolo, testo: agg.testo, guaio: true, tasto: Cerca('Riprova') };
  return { titolo, testo: 'Guardo se ce n’è una più nuova…', tasto: Cerca('Cerca aggiornamento', true) };
}

/** Aprendo la pagina si guarda subito, se non lo si è appena fatto. Il messaggio in basso non serve più: qui c'è tutto. */
const alCentro = () => { togliAvviso('versione'); togliAvviso('apk'); if (Date.now() - agg.ultimo > 10 * 60e3) void cerca(); };
export function Aggiornamenti() {
  const s = situazione(), t = s.tasto, v = agg.che, nuove = v?.novita?.length && confronta(v.versione, VERSIONE) > 0 ? v : null;
  return h('div', { class: 'schermata stretta' }, testataPagina('Aggiornamenti'), h('section', { class: 'scheda scarico', 'aria-labelledby': 'versione', rif: alCentro },
    testaApp({ id: 'versione', titolo: s.titolo, testo: s.testo, guaio: s.guaio }),
    s.barra !== undefined && h('div', { chiave: 'barra', class: 'avanzamento', role: 'progressbar', 'aria-label': 'Scaricamento', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': s.barra }, h('i', { style: { width: `${s.barra}%` } })),
    (t || s.pagina) && h('div', { chiave: 'tasti', class: 'scarico-tasto' }, t && h('button', { class: `tasto grande ${t.pieno ? 'pieno' : ''}`, type: 'button', disabled: !!t.spento, onclick: t.fai }, icona(t.icona), t.nome), s.pagina && h('a', { chiave: 'pagina', class: 'tasto', href: s.pagina, target: '_blank', rel: 'noopener noreferrer' }, icona('fuori'), 'Pagina della versione')),
    h('div', { chiave: 'novita', class: 'scarico-passi testo' }, h('h3', null, nuove ? `Che cosa porta la ${nuove.versione}` : 'Novità di questa versione'), h('ul', null, (nuove?.novita ?? NOVITA).map((n, k) => h('li', { chiave: k }, n))),
      h('p', { class: 'nota' }, android ? 'L’APK arriva dalla release di GitHub: controllo che sia integro e firmato dallo stesso autore, poi Android ti chiede conferma. La prima volta ti fa anche permettere a Smash! di installare app. I tuoi dati restano.' : 'Il sito si aggiorna da solo: la versione nuova si scarica in silenzio, e ci passi quando premi «Aggiorna», mai a metà partita. I tuoi dati restano.'),
      android && h('p', { class: 'nota' }, 'Smash! guarda da sola, al massimo ogni 12 ore. Se c’è una versione nuova compare un puntino su Impostazioni.'),
      link('changelog') && h('p', null, h('a', { href: link('changelog').url, target: '_blank', rel: 'noopener noreferrer' }, 'Tutte le versioni')))));
}
