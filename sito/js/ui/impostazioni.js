// Impostazioni: ogni cosa ha già un valore buono, qui si cambia solo ciò che si vuole.
import { app } from '../contesto.js';
import { creaBackup, leggiBackup, BackupNonValido } from '../nucleo/backup.js';
import { dimensione, quanti } from '../nucleo/base.js';
import { Pressioni } from '../nucleo/pressione.js';
import { daCapo, impostazioni as diSerie, SOGLIA } from '../nucleo/schema.js';
import * as Miei from '../dati/miei-suoni.js';
import * as Scelte from '../nucleo/scelte.js';
import { agg, cerca, passa } from '../piattaforma/aggiornamenti.js';
import { link } from '../piattaforma/collegamenti.js';
import { annota, report } from '../piattaforma/diagnosi.js';
import * as Installa from '../piattaforma/installa.js';
import { android, haSilenzioso, infoAndroid, iOS, salvaFile, scaricaApk, vibra, vibraDisponibile } from '../piattaforma/piattaforma.js';
import { DATA, NOVITA, VERSIONE } from '../piattaforma/versione.js';
import * as Rete from '../rete/collegamento.js';
import { dimentica } from '../rete/identita.js';
import { avviso, togliAvviso } from './avvisi.js';
import { cambiaImp, imp, nomeDi, suonaAzione } from './azioni.js';
import { h, ridisegna } from './disegna.js';
import { apri, chiudiTutte, conferma } from './finestre.js';
import { scegliFile } from './importa.js';
import { cursore, icona, interruttore, marchio, rigaTasto, scelta, sezione } from './pezzi.js';
import { vai } from './rotte.js';
import { apriVoci, Pacchetti } from './voci.js';

export const NOMI_TEMI = { neon: 'Dark Neon', arcade: 'Arcade Retro', chiaro: 'Minimal Light', festa: 'Party Color' };

const Temi = () => h('div', { class: 'temi', role: 'radiogroup', 'aria-label': 'Tema' }, Object.entries(NOMI_TEMI).map(([k, n]) => h('label', { chiave: k, class: 'tema', 'data-tema': k }, h('input', { type: 'radio', name: 'tema', value: k, checked: imp().tema === k, onchange: () => cambiaImp({ tema: k }) }), h('span', { class: 'tema-prova', 'aria-hidden': 'true' }, h('i', { class: 'smash' }), h('i', { class: 'pass' })), h('span', { class: 'tema-nome' }, imp().tema === k && icona('fatto'), n))));

// ── Prova della pressione lunga ──
let esito = ''; const provaPressione = new Pressioni({ suAzione: (a) => { esito = a; if (imp().vibrazione) vibra(a === 'lunga' ? [35, 40, 90] : 15); ridisegna(); }, suCambio: (p) => { esito = p.stato === 'attesa' ? 'giu' : p.stato === 'annullata' ? '' : esito; ridisegna(); } });
const ProvaPressione = () => h('button', { type: 'button', class: `prova-pressione ${esito}`, style: { '--soglia': `${imp().soglia}ms` }, onpointerdown: (e) => { if (e.button === 0) { e.currentTarget.setPointerCapture(e.pointerId); provaPressione.giu({ dito: e.pointerId, tasto: 'prova', ora: e.timeStamp, soglia: imp().soglia }); } }, onpointerup: (e) => provaPressione.su({ dito: e.pointerId, ora: e.timeStamp }), onpointercancel: (e) => provaPressione.annulla(e.pointerId), oncontextmenu: (e) => e.preventDefault() }, h('i', { 'aria-hidden': 'true' }), h('span', null, { '': 'Prova qui: tocca, poi tieni premuto', giu: 'Tieni premuto…', breve: 'Tocco breve: parte Smash', lunga: 'Pressione lunga: parte il Mega' }[esito]));

export function Impostazioni() {
  const i = imp(), v = app.stato.leggi('voci'), s = app.stato, miei = s.leggi('suoni').elenco, come = Installa.come(), kofi = link('kofi'), discord = link('discord'), problemi = link('bugs'), idee = link('ideas'), apk = !android && /Android/.test(navigator.userAgent) && link('android');
  return h('div', { class: 'schermata impostazioni' }, h('header', { class: 'testata' }, h('h1', null, 'Impostazioni')),
    s.guasto && h('div', { chiave: 'guasto', class: 'guaio', role: 'alert' }, icona('attenzione'), h('p', null, spiegaGuasto(s.guasto))),
    h('div', { class: 'colonne' },
      sezione('Aspetto', Temi()),
      sezione('Audio',
        interruttore({ nome: 'Suoni', nota: 'Spenti, le azioni si contano lo stesso', acceso: i.effetti, cambia: (x) => cambiaImp({ effetti: x }) }),
        cursore({ nome: 'Volume', valore: Math.round(i.volume * 100), min: 0, max: 100, passo: 5, leggi: (x) => `${x}%`, spento: !i.effetti, cambia: (x) => { cambiaImp({ volume: x / 100 }); app.motore.imposta({ volume: x / 100 }); }, finito: () => suonaAzione('smash') }),
        vibraDisponibile() ? interruttore({ nome: 'Vibrazione', acceso: i.vibrazione, cambia: (x) => { cambiaImp({ vibrazione: x }); if (x) vibra(30); } }) : h('div', { class: 'riga spenta' }, h('span', { class: 'riga-testo' }, h('span', { class: 'riga-nome' }, 'Vibrazione'), h('span', { class: 'riga-nota' }, iOS ? 'Su iPhone e iPad il browser non la permette' : 'Questo dispositivo o browser non la permette'))),
        h('div', { class: 'riga colonna' }, h('span', { class: 'riga-nome' }, 'Se premi Smash e Pass in fretta'), scelta({ nome: 'insieme-home', etichetta: 'Se premi Smash e Pass in fretta', valore: i.insieme, classe: 'larga', opzioni: [['sovrapponi', 'Si sovrappongono'], ['una', 'L’ultimo interrompe']], cambia: (x) => cambiaImp({ insieme: x }) })),
        interruttore({ nome: 'Audio esclusivo', nota: android ? 'Un suono per volta in tutta l’app, e la musica delle altre app si ferma' : 'Un suono per volta in tutta l’app: ognuno interrompe tutti gli altri', acceso: i.esclusivo, cambia: (x) => cambiaImp({ esclusivo: x }) }),
        haSilenzioso && interruttore({ nome: 'Suona anche in silenzioso', nota: 'Acceso, la musica delle altre app si ferma. Spento, la musica va avanti, ma con l’interruttore del silenzioso Smash! tace', acceso: i.silenzioso, cambia: (x) => cambiaImp({ silenzioso: x }) }),
        rigaTasto({ icona: 'ripristina', nome: 'Ripristina l’audio', nota: 'Volume, vibrazione e sovrapposizioni come all’inizio', fai: async () => { if (await conferma({ titolo: 'Ripristinare le impostazioni audio?', testo: 'Volume, suoni, vibrazione, sovrapposizione e audio esclusivo tornano come all’inizio. Voci e Soundboard non cambiano.', cosa: 'Ripristina', pericolo: false })) { const { volume, effetti, vibrazione, insieme, esclusivo, silenzioso } = diSerie(); cambiaImp({ volume, effetti, vibrazione, insieme, esclusivo, silenzioso }); avviso('Audio ripristinato.', { tipo: 'bene' }); } } })),
      sezione('Smash e Pass', Pacchetti(), rigaTasto({ icona: 'microfono', nome: 'Voci e suono a caso', valore: v.caso ? 'A caso' : `${nomeDi(Scelte.scelto(v, 'smash'))} / ${nomeDi(Scelte.scelto(v, 'pass'))}`, fai: () => void apriVoci('smash') })),
      sezione('Mega',
        interruttore({ nome: 'Mega Smash e Mega Pass', nota: 'Tieni premuto un pulsante per farli partire', acceso: i.mega, cambia: (x) => cambiaImp({ mega: x }) }),
        i.mega && [cursore({ nome: 'Quanto tenere premuto', valore: i.soglia, min: SOGLIA.minima, max: SOGLIA.massima, passo: SOGLIA.passo, leggi: (x) => `${(x / 1000).toLocaleString('it-IT', { minimumFractionDigits: 2 })} s`, cambia: (x) => cambiaImp({ soglia: x }) }), ProvaPressione(),
          interruttore({ nome: 'Pulsanti Mega separati', nota: 'Per chi non riesce o non vuole tenere premuto', acceso: i.tastiMega, cambia: (x) => cambiaImp({ tastiMega: x }) }), rigaTasto({ icona: 'note', nome: 'Suoni dei Mega', valore: nomeDi(Scelte.scelto(v, 'megaSmash')), fai: () => void apriVoci('megaSmash') })]),
      sezione('I miei suoni e i miei dati',
        rigaTasto({ icona: 'note', nome: 'I miei suoni', valore: miei.length ? `${quanti(miei.length, 'suono', 'suoni')}, ${dimensione(Miei.spazio(s))}` : 'Nessuno', fai: () => vai('impostazioni/suoni') }),
        rigaTasto({ icona: 'salva', nome: 'Salva un backup', nota: 'Un file con tutto: suoni, Soundboard, partite, impostazioni', fai: () => void salvaBackup() }), rigaTasto({ icona: 'cartella', nome: 'Ripristina un backup', fai: () => void ripristinaBackup() }),
        h('p', { class: 'nota' }, android ? 'Il sito e l’app Android sono due memorie separate: ciò che fai qui non compare nel browser, e viceversa. Per spostare tutto da una parte all’altra salva un backup e ripristinalo di là.' : 'I dati stanno in questo browser. L’app Android, un altro browser o un altro dispositivo hanno la loro memoria e non si aggiornano da soli: per spostare tutto salva un backup e ripristinalo di là. Cancellando i dati del sito dal browser si perdono anche questi.'),
        rigaTasto({ icona: 'cestino', nome: 'Cancella tutto', fai: async () => { if (await conferma({ titolo: 'Cancellare tutto?', testo: `Suoni importati, Soundboard, partite, riepiloghi, contatori e impostazioni tornano com’erano al primo avvio. Non si può annullare: se ti servono ancora, salva prima un backup.${Rete.rete.fase === 'dentro' ? ' Esci anche dalla lobby in corso.' : ''}`, cosa: 'Cancella tutto' })) { app.motore.fermaTutto(); await Rete.scorda(); dimentica(); await app.stato.sostituisci(daCapo()); app.motore.deposito.dimentica(); avviso('Smash! è come nuovo.', { tipo: 'bene' }); } } })),
      sezione('L’app',
        rigaTasto({ icona: 'aggiorna', nome: agg.inAttesa ? 'Aggiorna adesso' : 'Cerca aggiornamento', nota: agg.inAttesa ? 'La versione nuova è già scaricata' : agg.nuova ? `È uscita la ${agg.nuova}. Tu hai la ${VERSIONE}` : `Versione ${VERSIONE}`, fai: () => (agg.inAttesa ? passa() : void cercaAggiornamento()) }),
        come === 'subito' && rigaTasto({ icona: 'telefono', nome: 'Installa Smash!', nota: 'Un’icona nella schermata Home, senza passare da uno store', fai: () => void Installa.installa().then((x) => { if (x) avviso('Smash! è installata.', { tipo: 'bene' }); ridisegna(); }) }),
        (come === 'ios' || come === 'menu') && rigaTasto({ icona: 'telefono', nome: 'Come installare Smash!', fai: () => void apri({ titolo: 'Installare Smash!', classe: 'piccola', corpo: () => h('div', { class: 'testo' }, h('p', null, 'Non è obbligatorio: il sito funziona allo stesso modo.'), come === 'ios' ? h('ol', null, h('li', null, 'Apri questa pagina in Safari.'), h('li', null, 'Premi Condividi.'), h('li', null, 'Scegli «Aggiungi alla schermata Home».')) : h('ol', null, h('li', null, 'Apri il menu del browser.'), h('li', null, 'Scegli «Installa app» o «Aggiungi a schermata Home».')), come === 'menu' && h('p', null, 'Firefox su computer non installa i siti: usa Chrome o Edge, oppure un segnalibro.')) }) }),
        apk && rigaTasto({ icona: 'scarica', nome: apk.label, nota: 'Un APK da GitHub: stesse funzioni, memoria separata da questa', href: apk.url }),
        h('p', { class: 'nota' }, android ? 'Funziona senza rete dal primo avvio.' : agg.prontaSenzaRete ? 'Pronta: funziona anche senza rete.' : agg.errore ? 'Questo browser non permette l’uso senza rete.' : 'Sto preparando l’uso senza rete…'),
        rigaTasto({ icona: 'info', nome: 'Informazioni, novità e scorciatoie', fai: () => vai('impostazioni/informazioni') }), rigaTasto({ icona: 'scudo', nome: 'Privacy', fai: () => vai('impostazioni/privacy') })),
      sezione('Sostieni e partecipa', h('p', { class: 'nota' }, 'Smash! è gratis, intera, senza pubblicità. Se ti diverte puoi offrire un caffè: nessuna funzione dipende da questo.'),
        kofi && rigaTasto({ icona: 'caffe', nome: 'Offri un caffè su Ko-fi', href: kofi.url }), discord && rigaTasto({ icona: 'discord', nome: 'Entra nel Discord', href: discord.url }), problemi && rigaTasto({ icona: 'insetto', nome: problemi.label, href: problemi.url }), idee && rigaTasto({ icona: 'idea', nome: idee.label, href: idee.url }),
        rigaTasto({ icona: 'copia', nome: 'Copia il report', nota: 'Dati tecnici da allegare a una segnalazione, senza niente di personale', fai: () => void copiaReport() }))));
}

export const spiegaGuasto = (g) => ({ memoria: 'Questo browser non permette al sito di ricordare i dati (forse sei in una finestra privata). Puoi giocare, ma chiudendo si perde tutto.', pieno: 'Lo spazio è finito: le ultime modifiche non sono ancora salvate. Elimina qualche suono importato o libera spazio.', errore: 'Le ultime modifiche non sono ancora salvate: riprovo da solo tra poco.', futuro: 'Questi dati sono di una versione più nuova di Smash!. Ricarica la pagina per aggiornarla: finché non lo fai, non li tocco.' })[g];

// ── Backup ──
async function salvaBackup() {
  try {
    const s = app.stato, audio = new Map(); for (const x of s.leggi('suoni').elenco) { const b = await s.audio(x.id); if (b) audio.set(x.id, b); }
    const quando = new Date(), blob = creaBackup({ dati: Object.fromEntries(Object.keys(daCapo()).map((k) => [k, s.leggi(k)])), audio, versione: VERSIONE, quando });
    if (await salvaFile(blob, `Smash-backup-${quando.toISOString().slice(0, 10)}.zip`)) avviso(`Backup salvato (${dimensione(blob.size)}).`, { tipo: 'bene' });
  } catch (e) { annota('backup', e); avviso(e?.message || 'Non riesco a salvare il backup.', { tipo: 'guaio' }); }
}
async function ripristinaBackup() {
  const f = await scegliFile({ accetta: '.zip,application/zip,application/x-zip-compressed' }); if (!f) return; let b;
  try { b = await leggiBackup(f); } catch (e) { if (!(e instanceof BackupNonValido)) annota('ripristino', e); avviso(e instanceof BackupNonValido ? e.message : 'Non riesco a leggere il backup.', { tipo: 'guaio' }); return; }
  const d = b.dati, c = d.conteggi, righe = [[quanti(d.suoni.elenco.length, 'suono importato', 'suoni importati')], [quanti(d.soundboard.configurazioni.length, 'Soundboard', 'Soundboard')], [quanti(c.smash + c.pass + c.megaSmash + c.megaPass, 'azione nei contatori', 'azioni nei contatori')], [quanti(d.turni.partite.length + d.lobby.lobby.length + d.online.stanze.length, 'gioco di gruppo', 'giochi di gruppo')]];
  const si = await apri({
    titolo: 'Ripristinare questo backup?', classe: 'piccola', corpo: () => h('div', { class: 'testo' }, h('p', null, b.creato ? `Salvato il ${new Date(b.creato).toLocaleString('it-IT', { dateStyle: 'long', timeStyle: 'short' })} con la versione ${b.versione || 'sconosciuta'}.` : 'Data sconosciuta.'), h('ul', null, righe.map(([t], k) => h('li', { chiave: k }, t))), b.saltati.length > 0 && h('p', { class: 'guaio' }, icona('attenzione'), `${quanti(b.saltati.length, 'audio è rovinato e si salta', 'audio sono rovinati e si saltano')}: ${b.saltati.slice(0, 5).join(', ')}.`), h('p', null, 'Prende il posto di tutto ciò che c’è adesso su questo dispositivo.')),
    piede: (chiudi) => [h('button', { class: 'tasto', type: 'button', autofocus: true, onclick: () => chiudi(false) }, 'Annulla'), h('button', { class: 'tasto pieno pericolo', type: 'button', onclick: () => chiudi(true) }, 'Ripristina')],
  });
  if (!si) return; app.motore.fermaTutto();
  try { await app.stato.sostituisci(b.dati, b.audio); app.motore.deposito.dimentica(); avviso('Backup ripristinato.', { tipo: 'bene' }); } catch (e) { annota('ripristino', e); avviso(e?.name === 'QuotaExceededError' ? 'Non c’è abbastanza spazio per questo backup. I dati di prima sono intatti.' : 'Il ripristino non è riuscito. I dati di prima sono intatti.', { tipo: 'guaio' }); }
}

// ── Aggiornamenti ──
export async function cercaAggiornamento() {
  const togli = avviso('Controllo…', { chiave: 'aggiornamento', resta: true }), r = await cerca(); togli();
  if (r.esito === 'guaio' || r.esito === 'presto') { avviso(r.testo, { tipo: r.esito === 'guaio' ? 'guaio' : 'info', chiave: 'aggiornamento' }); return; }
  if (r.esito === 'uguale') { avviso(`Hai l’ultima versione, la ${VERSIONE}.`, { tipo: 'bene', chiave: 'aggiornamento' }); return; }
  const a = infoAndroid(), release = `https://github.com/MashaUP/Smash/releases/tag/v${r.versione}`; agg.inVista = true; togliAvviso('versione'); // la finestra ha già il suo «Aggiorna»
  void apri({
    titolo: `È uscita la ${r.versione}`, classe: 'media', suChiusura: () => { agg.inVista = false; }, corpo: () => h('div', { class: 'testo' }, h('p', null, `Tu hai la ${VERSIONE}.${r.data ? ` Quella nuova è del ${new Date(`${r.data}T12:00`).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}.` : ''}`), r.novita.length > 0 && h('ul', null, r.novita.map((n, k) => h('li', { chiave: k }, n))),
      android ? h('p', null, a?.daPlay ? 'Si aggiorna dal Play Store.' : 'Scarico l’APK dalla pagina del progetto, controllo che sia integro e firmato dallo stesso autore, poi Android ti chiede se installarlo. I tuoi dati restano.') : !agg.inAttesa && h('p', { chiave: 'attesa' }, 'La sto scaricando: quando è pronta compare «Aggiorna». Se è appena uscita, il sito può metterci qualche minuto.')),
    piede: (chiudi) => [h('button', { class: 'tasto', type: 'button', onclick: () => chiudi() }, 'Più tardi'), android ? (a?.daPlay ? null : [h('a', { chiave: 'pagina', class: 'tasto', href: release, target: '_blank', rel: 'noopener noreferrer' }, 'Pagina della versione'), h('button', { chiave: 'scarica', class: 'tasto pieno', type: 'button', onclick: () => { chiudi(); scaricaApk(r.versione); } }, icona('scarica'), 'Scarica e installa')]) : h('button', { class: 'tasto pieno', type: 'button', disabled: !agg.inAttesa, onclick: () => passa() }, icona('aggiorna'), 'Aggiorna')],
  });
}

export async function copiaReport() { const t = await report(); try { await navigator.clipboard.writeText(t); avviso('Report copiato: incollalo nella segnalazione.', { tipo: 'bene' }); } catch { void apri({ titolo: 'Report', classe: 'media', corpo: () => h('textarea', { class: 'report', readonly: true, rows: 14, 'aria-label': 'Report diagnostico', rif: (el) => { el.value = t; el.select(); } }) }); } }

// ── Pagine di testo ──
const Pagina = (titolo, ...dentro) => h('div', { class: 'schermata stretta' }, h('header', { class: 'testata' }, h('button', { class: 'tondo piano', type: 'button', 'aria-label': 'Torna alle impostazioni', onclick: () => vai('impostazioni') }, icona('sinistra')), h('h1', null, titolo)), h('div', { class: 'prosa' }, dentro));

export const Privacy = () => Pagina('Privacy',
  h('p', null, h('strong', null, 'Smash! non raccoglie niente.'), ' Non c’è un account, non ci sono pubblicità, statistiche d’uso o tracciamenti. Finché giochi su questo dispositivo nessuno sa che la stai usando, nemmeno chi l’ha scritta. Passa da un server solo la lobby su più telefoni, e solo se la usi.'),
  h('h2', null, 'Dove stanno i tuoi dati'), h('p', null, 'Suoni importati, Soundboard, nomi di chi gioca, voti, contatori e impostazioni restano nella memoria di questo ', android ? 'telefono, nello spazio privato dell’app' : 'browser', '. Li cancelli quando vuoi da Impostazioni, «Cancella tutto»', android ? ', oppure disinstallando l’app.' : ', oppure cancellando i dati del sito dal browser.'),
  h('p', null, 'Il backup è un file che salvi tu, dove vuoi tu. Dentro ci sono i nomi, i voti e gli audio, senza password: pensaci prima di darlo a qualcuno.'),
  h('h2', null, 'La lobby su più telefoni'), h('p', null, 'Per far vedere a tutti le stesse cose usa un server: Firebase Realtime Database, di Google. Finché non crei una lobby o non ci entri, non ci va niente. Poi ci vanno:'),
  h('ul', null, h('li', null, 'il nome che scrivi e il suo colore, quando sei collegato, che cosa premi e quando;'), h('li', null, 'le emoji che mandi, le domande e le risposte delle votazioni;'), h('li', null, 'se sei l’host, i nomi e i colori dei pulsanti della tua Soundboard. I suoni importati no: restano qui.')),
  h('p', null, 'Il server ti conosce con un codice a caso, senza email né password; questo dispositivo lo ricorda per farti rientrare come la stessa persona. Come ogni server, quello di Google vede l’indirizzo IP di chi si collega. Chi ha il codice della lobby vede chi c’è: dallo solo a chi vuoi.'),
  h('p', null, h('strong', null, 'Il voto è anonimo per chi gioca, host compreso: '), 'accanto a te il server scrive solo che hai votato. Se la votazione lascia cambiare idea deve tenere anche la risposta, ma la puoi leggere solo tu e alla chiusura si cancella. Non è un anonimato assoluto: chi gestisce il database su Firebase può vedere i dati mentre arrivano. E in due o tre persone la risposta di ognuno si indovina dai risultati.'),
  h('p', null, 'Una lobby scade dopo una settimana: la cancella dal server la prima persona che ne crea un’altra. L’host la può cancellare subito dal riepilogo. Il riepilogo resta sui dispositivi di chi c’era.'),
  h('h2', null, 'Quando usa la rete'), h('ul', null, !android && h('li', null, 'Per caricare il sito, la prima volta e quando c’è una versione nuova. Il sito è ospitato da GitHub Pages, che come ogni server vede l’indirizzo IP di chi si collega.'), h('li', null, 'Per leggere due file pubblici su GitHub: il numero dell’ultima versione e i link qui sotto. Al massimo ogni dodici ore, o quando premi «Cerca aggiornamento».'), h('li', null, 'Per la lobby su più telefoni, mentre la usi.'), android && h('li', null, 'Per scaricare l’aggiornamento, solo se lo chiedi.')), h('p', null, 'Ko-fi, Discord e GitHub sono siti di altri: si aprono solo se premi il loro link, e da lì valgono le loro regole.'),
  android && [h('h2', null, 'Permessi'), h('ul', null, h('li', null, 'Vibrazione: per farti sentire i pulsanti.'), h('li', null, 'Rete: per i due file qui sopra, per gli aggiornamenti e per la lobby su più telefoni.'), h('li', null, 'Installare app: solo per consegnare ad Android l’aggiornamento che hai chiesto. La conferma la dai sempre tu.')), h('p', null, 'Non chiede microfono, contatti, posizione, foto o accesso ai file: quando importi un audio, l’app vede solo il file che scegli.')]);

let licenze = null;
function apriLicenze() {
  void apri({ titolo: 'Licenze', corpo: () => h('pre', { class: 'licenze' }, licenze ?? 'Un momento…') });
  if (!licenze) fetch('licenze.txt').then((r) => (r.ok ? r.text() : Promise.reject(new Error(`${r.status}`)))).then((t) => { licenze = t; ridisegna(); }, () => { chiudiTutte(); avviso('Non riesco a leggere le licenze: sono anche nel repository, in sito/licenze.txt.', { tipo: 'guaio' }); });
}
export const Informazioni = () => Pagina('Informazioni',
  h('div', { class: 'targa' }, marchio('span'), h('p', null, `Versione ${VERSIONE}${DATA ? `, ${new Date(`${DATA}T12:00`).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}`), h('p', null, 'Due pulsanti. Zero pensieri.')),
  h('h2', null, 'Novità di questa versione'), h('ul', null, NOVITA.map((n, k) => h('li', { chiave: k }, n))), link('changelog') && h('p', null, h('a', { href: link('changelog').url, target: '_blank', rel: 'noopener noreferrer' }, 'Tutte le versioni')),
  h('h2', null, 'Scorciatoie da tastiera'), h('dl', { class: 'scorciatoie' }, [['S, P', 'Smash e Pass. Tieni premuto per il Mega'], ['1 – 9', 'I pulsanti della Soundboard, o chi tocca nella Lobby'], ['← →', 'Pagine della Soundboard'], ['Esc', 'Ferma i suoni']].map(([k, t]) => h('div', { chiave: k }, h('dt', null, k.split(', ').map((x) => h('kbd', { chiave: x }, x))), h('dd', null, t)))),
  h('h2', null, 'Da dove vengono i suoni'), h('p', null, 'Effetti, basi e Mega sono composti da zero per Smash!. Le voci sono sintetiche, fatte con il modello aperto Kokoro-82M (Apache 2.0) e poi trasformate: non è la voce di nessuno.'),
  h('p', null, 'Icone Phosphor (MIT). Caratteri Kanit, Rubik, Jersey 10 e Titan One (SIL Open Font License). La lobby su più telefoni usa la libreria di Firebase (Apache 2.0). ', h('button', { class: 'come-link', type: 'button', onclick: apriLicenze }, 'Licenze complete'), '.'), link('github') && h('p', null, 'Il codice è aperto, con licenza MIT: ', h('a', { href: link('github').url, target: '_blank', rel: 'noopener noreferrer' }, 'guardalo su GitHub'), '.'));
