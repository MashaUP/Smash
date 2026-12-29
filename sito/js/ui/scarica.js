// La pagina «Scarica l'app»: l'APK dalla release di GitHub e, per chi un file non può installarlo, come si fa dal browser. Indirizzo corto da mandare in giro: …/Smash/#scarica
import { dimensione, giornoPieno } from '../nucleo/base.js';
import * as Installa from '../piattaforma/installa.js';
import { iOS } from '../piattaforma/piattaforma.js';
import { chiedi, fonte, ultima } from '../piattaforma/scarica.js';
import { h, ridisegna } from './disegna.js';
import { RigaInstalla, testataPagina } from './impostazioni.js';
import { icona, quadroQr } from './pezzi.js';

const suAndroid = () => /Android/.test(navigator.userAgent), domanda = (o) => void chiedi(o).then(ridisegna);
const CHE = {
  chiedo: () => 'Guardo qual è l’ultima versione…', ignota: () => 'L’ultima versione pubblicata su GitHub', rete: () => 'Sei senza rete: per scaricarla serve una connessione',
  pronta: (u) => `Versione ${u.versione}${u.uscita ? ` del ${giornoPieno(u.uscita)}` : ''}, ${dimensione(u.peso)}`,
  manca: (u) => (u.versione ? `La ${u.versione} è uscita da poco: il file arriva tra qualche minuto` : 'Non è ancora uscita: torna a guardare più avanti'),
};

/** L'icona dell'app, che cosa si guarda e a che punto è. La usa anche la pagina «Aggiornamenti». */
export const testaApp = ({ id, titolo, testo, guaio }) => h('div', { class: 'scarico-testa' }, h('img', { src: 'icone/icona-192.png', alt: '', width: 64, height: 64 }), h('div', null, h('h2', { id }, titolo), h('p', { class: guaio ? 'scarico-guaio' : 'nota', role: 'status' }, testo)));

/** Quando la pagina compare si chiede a GitHub che versione c'è; se era senza rete, si richiede appena torna. */
const alCentro = () => { domanda(); addEventListener('online', domanda); return () => removeEventListener('online', domanda); };
function Android(f) {
  const u = ultima(), qr = !iOS && !suAndroid();
  return h('section', { chiave: 'android', class: `scheda scarico ${qr ? 'con-qr' : ''}`, 'aria-labelledby': 'per-android', rif: alCentro },
    testaApp({ id: 'per-android', titolo: 'Smash! per Android', testo: CHE[u.fase](u) }),
    h('div', { class: 'scarico-tasto' }, u.fase === 'manca' ? h('button', { chiave: 'riprova', class: 'tasto grande', type: 'button', onclick: () => domanda({ subito: true }) }, icona('aggiorna'), 'Riprova') : u.fase === 'rete' ? h('button', { chiave: 'spento', class: 'tasto pieno grande', type: 'button', disabled: true }, icona('scarica'), 'Scarica l’APK') : h('a', { chiave: 'scarica', class: 'tasto pieno grande', href: f.file }, icona('scarica'), 'Scarica l’APK'),
      h('p', { class: 'nota' }, 'Arriva dalla release di GitHub, la pagina ufficiale del progetto. Serve Android 8 o più recente.')),
    qr && h('div', { chiave: 'qr', class: 'scarico-qr' }, quadroQr(`${location.origin}${location.pathname}#scarica`, 'Codice QR per aprire questa pagina sul telefono'), h('p', { class: 'nota' }, 'Con il telefono inquadra il QR: si apre questa pagina.')),
    h('div', { class: 'scarico-passi testo' }, h('h3', null, 'Come si installa'), h('ol', null, h('li', null, 'Apri il file scaricato. Se il browser avvisa che può essere dannoso, lo fa con ogni app fuori dal Play Store.'), h('li', null, 'La prima volta Android chiede di permettere le installazioni da quel browser: consentilo e torna indietro.'), h('li', null, 'Premi Installa. Da lì in poi le versioni nuove le segnala l’app.')),
      h('p', { class: 'nota' }, 'L’app ha una memoria sua. Per portarci suoni e Soundboard, qui fai Impostazioni › Salva un backup e lì Ripristina un backup.'), h('p', null, h('a', { href: f.pagina, target: '_blank', rel: 'noopener noreferrer' }, 'Novità, versioni precedenti e impronta del file'))));
}
const Browser = () => h('section', { chiave: 'browser', class: 'sezione' }, h('h2', { class: 'sezione-titolo' }, iOS ? 'iPhone e iPad' : suAndroid() ? 'Oppure dal browser' : 'Su questo computer'),
  h('div', { class: 'scheda' }, h('p', { class: 'nota' }, Installa.come() === 'gia' ? 'Qui è già installata.' : iOS ? 'Qui non c’è un file da scaricare: si aggiunge alla schermata Home da Safari. È la stessa app, e funziona anche senza rete.' : 'Si installa anche senza scaricare un file: è la stessa app, con la memoria di questa pagina.'), RigaInstalla()));

export function Scarica() { const f = fonte(), a = f && Android(f); return h('div', { class: 'schermata stretta' }, testataPagina('Scarica l’app'), iOS ? [Browser(), a] : [a, Browser()]); }
