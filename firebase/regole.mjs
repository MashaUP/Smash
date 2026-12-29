// Le regole del server della lobby su più telefoni. Si leggono e si cambiano qui; Firebase vuole un solo JSON, che scrive «npm run prepara»: firebase/database.rules.json.
//
// Sul server non gira nessun programma nostro: sono queste regole, valutate da Firebase a ogni lettura e a ogni scrittura, a decidere che cosa è valido.
// Regola d'oro: cancellare un dato non passa da «.validate», quindi tutto ciò che conta per la sicurezza sta in «.read» e «.write».
//
//   data, root    com'è adesso          newData    come sarà se la scrittura passa (tutte le modifiche dello stesso invio insieme)
//   now           l'ora del server      auth.uid   chi scrive, un identificativo anonimo
import { GIORNO, HOST_SPARITO, LIMITI as L } from '../sito/js/nucleo/stanza.js';

/** È già tutta tra parentesi? */
const chiusa = (x) => { let d = 0; for (let i = 0; i < x.length; i++) if (x[i] === '(') d++; else if (x[i] === ')' && --d === 0) return x[0] === '(' && i === x.length - 1; return false; };
const e = (...x) => x.map((y) => (/ \|\| | \? /.test(y) && !chiusa(y) ? `(${y})` : y)).join(' && '), o = (...x) => `(${x.join(' || ')})`;
/** Un punto della stanza com'è adesso. */
const prima = (via) => `root.child('stanze/' + $g + '/' + $c + '/${via}')`;
/** Un punto della stanza come sarà: si risale di tanti passi quanti servono per arrivare alla stanza. */
const dopo = (passi, via) => `newData${'.parent()'.repeat(passi)}.child('${via}')`;
const conto = (x) => `(${x}.exists() ? ${x}.val() : 0)`;

// ── Chi è che scrive ──
const ACCESSO = 'auth != null', PERSONA = `${prima('pubblico/persone')}.hasChild(auth.uid)`, CACCIATO = `${prima('pubblico/fuori')}.hasChild(auth.uid)`;
const DENTRO = e(ACCESSO, PERSONA, `!${CACCIATO}`), HOST = e(ACCESSO, `${prima('pubblico/info/host')}.val() == auth.uid`), IO = 'auth != null && auth.uid == $uid';
const info = (campo, valore) => `${prima(`pubblico/info/${campo}`)}.val() ${valore}`;
/** Finita la serata, il riepilogo lo legge chi c'era; anche gli altri, se l'host ha acceso il link. */
const DOPO_LA_FINE = e(ACCESSO, info('stato', "== 'finita'"), o(PERSONA, info('link', '== true')), `!${CACCIATO}`), LEGGE = `((${DENTRO}) || (${DOPO_LA_FINE}))`;

// ── Pezzi per «.validate» ──
const testo = (max) => `newData.isString() && newData.val().length > 0 && newData.val().length <= ${max}`, siNo = 'newData.isBoolean()', adesso = 'newData.val() == now', una = (...x) => `newData.isString() && newData.val().matches(/^(${x.join('|')})$/)`;
/** Un valore che le regole usano poi come nome di un punto («esiste?») deve avere la forma di un nome: per Google un testo vuoto è il punto stesso, e «a/b» un punto più sotto. Esisterebbero sempre. */
const nome = (forma) => `newData.isString() && newData.val().matches(/^${forma}$/)`, RISPOSTA = nome('o[0-9]{1,2}');
const intero = (min, max) => `newData.isNumber() && newData.val() >= ${min} && newData.val() <= ${max} && newData.val() % 1 == 0`, niente = { '.validate': false }, valida = (x) => ({ '.validate': x });
/** Un ramo, mai un testo o un numero al suo posto: le regole dei rami sotto non lo vedrebbero, e potrebbe essere lungo quanto si vuole. */
const ramo = { '.validate': 'newData.hasChildren()' };

// ── Azioni ──
// Ogni pressione scrive quattro cose insieme: l'azione, chi è l'ultima, quante sono, il conto del suo tipo. Le regole si guardano l'una con l'altra: se ne manca una, o non torna, non passa niente.
const REGISTRO = `${dopo(3, 'registro')}.child($uid)`, ULTIMA = `${REGISTRO}.child('u').val()`, TOLTA = `${REGISTRO}.child('a').val()`;
const azPrima = (id) => `${prima('azioni')}.child($uid).child(${id})`, azDopo = (id) => `${dopo(3, 'azioni')}.child($uid).child(${id})`, contoPrima = (t) => `${prima('conti')}.child($uid).child(${t})`, contoDopo = (t) => `${dopo(3, 'conti')}.child($uid).child(${t}).val()`;
const TIPO_VALIDO = o('newData.val().matches(/^(smash|pass|megaSmash|megaPass)$/)', e('newData.val().matches(/^b[0-9]{1,3}$/)', `${prima('pubblico/tavola/tasti')}.child(newData.val()).hasChild('s')`, `!${prima('pubblico/tavola/tasti')}.child(newData.val()).hasChild('x')`));
/** Cento azioni di scorta (chi torna dopo un vuoto di rete ne manda tante insieme), poi una media che nessuna mano supera. */
const NON_TROPPE = `newData.val() <= ${L.subito} + (now - ${prima('pubblico/persone')}.child($uid).child('e').val()) / 1000 * ${L.alSecondo}`;

const azioni = {
  '.read': DOPO_LA_FINE,
  $uid: {
    '.read': IO,
    $id: {
      '.write': `${e(DENTRO, IO, 'newData.isString()', '$id.length <= 24')} && ((${
        e(info('stato', "== 'attiva'"), '!data.exists()', TIPO_VALIDO, `${ULTIMA} == $id`, `${REGISTRO}.child('n').val() == ${conto(`${prima('registro')}.child($uid).child('n')`)} + 1`, `${contoDopo('newData.val()')} == ${conto(contoPrima('newData.val()'))} + 1`)}) || (${
        e(info('stato', "!= 'finita'"), 'data.isString()', "!data.val().beginsWith('-')", "newData.val() == '-' + data.val()", `${TOLTA} == $id`, `${contoDopo('data.val()')} == ${contoPrima('data.val()')}.val() - 1`)}))`,
    },
  },
};
const conti = {
  '.read': `((${DENTRO} && (${info('visibile', "== 'tutti'")} || (${info('visibile', "== 'host'")} && ${info('host', '== auth.uid')}))) || (${DOPO_LA_FINE}))`,
  $uid: {
    '.read': IO,
    $t: {
      '.write': `${e(DENTRO, IO, 'newData.isNumber()', 'newData.val() >= 0')} && ((${
        e(`newData.val() == ${conto('data')} + 1`, `!${azPrima(ULTIMA)}.exists()`, `${azDopo(ULTIMA)}.val() == $t`)}) || (${
        e(`newData.val() == ${conto('data')} - 1`, `${azPrima(TOLTA)}.val() == $t`, `${azDopo(TOLTA)}.val() == '-' + $t`)}))`,
    },
  },
};
const registro = {
  $uid: {
    '.read': IO,
    u: { '.write': e(DENTRO, IO, 'newData.isString()', `!${azPrima('newData.val()')}.exists()`, `${azDopo('newData.val()')}.exists()`) },
    n: { '.write': e(DENTRO, IO, 'newData.isNumber()', `newData.val() == ${conto('data')} + 1`, `!${azPrima("newData.parent().child('u').val()")}.exists()`, `${azDopo("newData.parent().child('u').val()")}.exists()`, NON_TROPPE) },
    a: { '.write': e(DENTRO, IO, 'newData.isString()', `${azPrima('newData.val()')}.isString()`, `${azDopo('newData.val()')}.val() == '-' + ${azPrima('newData.val()')}.val()`) },
    r: { '.write': `${e(DENTRO, IO, adesso)} && (!data.exists() || now - data.val() >= ${L.ogniReazione})` },
    w: { '.write': e(DENTRO, IO, 'newData.isString()', `!${prima('reazioni')}.hasChild(newData.val())`, `${dopo(3, 'reazioni')}.hasChild(newData.val())`) },
    $altro: niente,
  },
};

// ── Reazioni ──
// Che sia davvero un'emoji lo ricontrolla ogni telefono prima di mostrarla (nucleo/emoji.js): le regole non conoscono Unicode, ma lettere e segni li fermano già qui.
const reazioni = {
  '.read': LEGGE,
  $id: {
    '.write': e(DENTRO, '!data.exists()', "newData.child('chi').val() == auth.uid", info('reazioni', '== true'), info('stato', "!= 'finita'"), '$id.length <= 24', `${dopo(2, 'registro')}.child(auth.uid).child('w').val() == $id`, `${dopo(2, 'registro')}.child(auth.uid).child('r').val() == now`),
    '.validate': "newData.hasChildren(['chi', 'e', 'q'])",
    chi: valida('newData.isString()'), e: valida(`${testo(L.reazione)} && !newData.val().matches(/[A-Za-z<>&"' ]/)`), q: valida(adesso), $altro: niente,
  },
};

// ── Votazioni ──
const VOTO = `${prima('pubblico/votazioni')}.child($v)`, v = (campo) => `${VOTO}.child('${campo}')`;
const TEMPO_FINITO = `(${v('resta')}.exists() && ${v('da')}.exists() && now >= ${v('da')}.val() + ${v('resta')}.val())`, SI_VOTA = `(${v('s')}.val() == 'aperta' && !${TEMPO_FINITO})`;
/** Si può ancora cambiare: in corso o in pausa. Scaduto il tempo non si allunga più, altrimenti l'host potrebbe guardare i risultati e riaprire. */
const VIVA = `(${v('s')}.val() == 'pausa' || ${SI_VOTA})`, CHIUSA = `(${v('s')}.val() == 'chiusa' || ${v('s')}.val() == 'annullata' || (${v('s')}.val() == 'aperta' && ${TEMPO_FINITO}))`;
const RIVELATA = `(${v('x')}.exists() || (${v('r')}.val() == 'auto' && (${v('s')}.val() == 'aperta' || ${v('s')}.val() == 'chiusa') && ${TEMPO_FINITO}))`;
const votazioni = {
  $v: {
    // Si crea una volta sola; dopo, domanda e risposte non cambiano più. Si muovono solo i campi qui sotto, uno per uno
    '.write': e(HOST, '!data.exists()', "newData.hasChildren(['d', 'o', 'm', 'k', 'h', 'r', 'a', 's', 'da'])", "newData.child('s').val() == 'aperta'", `!${prima('voti')}.hasChild($v)`, info('stato', "!= 'finita'")),
    '.validate': '$v.matches(/^v[0-9]{1,3}$/)',
    d: valida(testo(L.domanda)), o: { '.validate': "newData.hasChildren(['o0', 'o1'])", $o: valida(`$o.matches(/^o([0-9]|[12][0-9])$/) && ${testo(L.opzione)}`) },
    m: valida(siNo), k: valida(siNo), h: valida(siNo), r: valida(una('auto', 'mano')), a: valida(adesso), t: valida(`newData.isNumber() && newData.val() > 0 && newData.val() <= ${L.durata}`), chi: { ...ramo, $uid: valida(`newData.val() == true && ${dopo(4, 'persone')}.hasChild($uid)`) },
    s: {
      '.write': `${HOST} && data.exists() && newData.exists() && (${VIVA} || (data.val() == 'aperta' && newData.val() == 'chiusa') || (newData.val() == 'annullata' && data.val() != 'annullata' && !${RIVELATA}))`,
      '.validate': una('aperta', 'pausa', 'chiusa', 'annullata'),
    },
    da: { '.write': e(HOST, VIVA), '.validate': adesso }, resta: { '.write': e(HOST, VIVA, 'newData.exists()'), '.validate': `newData.isNumber() && newData.val() > 0 && newData.val() <= ${L.durata}` },
    f: { '.write': e(HOST, '!data.exists()', 'newData.exists()'), '.validate': adesso }, x: { '.write': e(HOST, '!data.exists()', 'newData.exists()', "newData.parent().child('s').val() == 'chiusa'"), '.validate': adesso },
    $altro: niente,
  },
};
// L'anonimato sta qui. Se il voto non si può cambiare, di chi vota resta scritto solo «ha votato» (q): la risposta va nel mucchio e non è legata a nessuno.
// «ultima» dice qual è la risposta che si sta aggiungendo, senza dire di chi: serve a non farne passare due nelle votazioni a scelta singola.
// Se si può cambiare, restano anche le risposte (o1, o4…), perché servono a toglierle dal mucchio: le legge solo chi le ha date, e a votazione chiusa si cancellano.
const CAMBIA = `${v('k')}.val() == true`, FISSO = `${v('k')}.val() == false`, MULTIPLA = `${v('m')}.val() == true`, UNA_SOLA = `${v('m')}.val() == false`;
const SCHEDA = `${prima('voti')}.child($v).child('chi').child(auth.uid)`, NUOVA = (passi) => `newData${'.parent()'.repeat(passi)}.child('chi').child(auth.uid)`, PRIMO_VOTO = (passi) => `!${SCHEDA}.hasChild('q') && ${NUOVA(passi)}.hasChild('q')`;
const mucchio = (x) => `data${'.parent()'.repeat(3)}.child('conti').child(${x})`, nuovoMucchio = (x) => `newData${'.parent()'.repeat(3)}.child('conti').child(${x}).val()`, ULTIMA_RISPOSTA = "newData.parent().parent().parent().child('ultima').val()";
const PUO_VOTARE = `${e(IO, DENTRO, info('stato', "!= 'finita'"), SI_VOTA)} && (!${v('chi')}.exists() || ${v('chi')}.hasChild(auth.uid)) && (${v('h')}.val() == true || ${info('host', '!= auth.uid')})`;
const voti = {
  $v: {
    n: { '.read': LEGGE, '.write': e(DENTRO, 'newData.isNumber()', `newData.val() == ${conto('data')} + 1`, PRIMO_VOTO(1)) },
    ultima: { '.write': `${DENTRO} && ((${RISPOSTA} && ${v('o')}.hasChild(newData.val()) && ${FISSO} && ${PRIMO_VOTO(1)}) || (!newData.exists() && ${CHIUSA}))` },
    conti: {
      '.read': `${LEGGE} && ${RIVELATA}`,
      $o: {
        '.write': `${e(DENTRO, 'newData.isNumber()', 'newData.val() >= 0', `${v('o')}.hasChild($o)`)} && ((${
          e(FISSO, PRIMO_VOTO(2), `newData.val() == ${conto('data')} + 1`, o(MULTIPLA, "newData.parent().parent().child('ultima').val() == $o"))}) || (${
          e(CAMBIA, `${NUOVA(2)}.hasChild($o) != ${SCHEDA}.hasChild($o)`, `newData.val() == ${conto('data')} + (${NUOVA(2)}.hasChild($o) ? 1 : -1)`)}))`,
      },
    },
    chi: {
      '.write': e(DENTRO, '!newData.exists()', CHIUSA),
      $uid: {
        '.read': IO,
        q: { '.write': `${PUO_VOTARE} && !data.exists() && newData.val() == true && newData.parent().parent().parent().child('n').val() == ${conto('data.parent().parent().parent().child(\'n\')')} + 1 && (${CAMBIA} || ${MULTIPLA} || ${nuovoMucchio(ULTIMA_RISPOSTA)} == ${conto(mucchio(ULTIMA_RISPOSTA))} + 1)` },
        s: { '.write': `${PUO_VOTARE} && ${CAMBIA} && ${UNA_SOLA} && ${RISPOSTA} && newData.parent().hasChild(newData.val()) && (!data.exists() || data.val() == newData.val() || !newData.parent().hasChild(data.val()))` },
        $o: {
          '.write': `${PUO_VOTARE} && ${CAMBIA} && ${v('o')}.hasChild($o) && newData.parent().hasChild('q') && ((newData.val() == true && !data.exists() && ${nuovoMucchio('$o')} == ${conto(mucchio('$o'))} + 1 && (${MULTIPLA} || newData.parent().child('s').val() == $o)) || (!newData.exists() && data.exists() && ${nuovoMucchio('$o')} == ${mucchio('$o')}.val() - 1))`,
        },
      },
    },
    $altro: niente,
  },
};

// ── La parte che vedono tutti quelli che hanno il codice ──
const presente = (x) => `${prima('pubblico/presenza')}.child(${x})`, campo = (regola, vuoto = false) => ({ '.write': vuoto ? HOST : e(HOST, 'newData.exists()'), '.validate': regola });
const pubblico = {
  '.read': `auth != null && !data.child('fuori').hasChild(auth.uid) && (data.child('info/stato').val() != 'finita' || data.child('info/link').val() == true || data.child('persone').hasChild(auth.uid))`,
  // Creare una stanza: solo per sé, da solo, e nella cartella di oggi
  '.write': e(ACCESSO, '!data.exists()', '$c.matches(/^[2-9A-HJKMNP-Z]{6}$/)', "newData.child('info/host').val() == auth.uid", "newData.child('persone').hasChild(auth.uid)", "newData.child('quanti').val() == 1", "!newData.hasChild('votazioni')", "!newData.hasChild('fuori')", "!newData.hasChild('presenza')", `root.child('stanze/' + $g + '/fine').val() > now + ${4 * GIORNO}`),
  '.validate': "newData.hasChildren(['info', 'persone', 'quanti'])",
  info: {
    '.validate': "newData.hasChildren(['v', 'nome', 'host', 'stato', 'creata', 'visibile', 'reazioni', 'porte', 'link'])",
    v: valida('newData.val() == 1'), nome: valida(testo(L.nome)), creata: valida('newData.val() == (data.exists() ? data.val() : now)'),
    // Il ruolo lo passa chi ce l'ha; se è sparito da un minuto lo può prendere chiunque sia dentro, altrimenti la serata resterebbe bloccata
    host: { '.write': `newData.exists() && ((${HOST}) || (${e(DENTRO, 'newData.val() == auth.uid', `${presente('data.val()')}.isNumber()`, `${presente('data.val()')}.val() < now - ${HOST_SPARITO}`)}))`, '.validate': `${nome('[0-9A-Za-z_-]+')} && ${dopo(2, 'persone')}.hasChild(newData.val()) && !${dopo(2, 'fuori')}.hasChild(newData.val())` },
    stato: campo(`${una('attesa', 'attiva', 'pausa', 'finita')} && (newData.val() != 'attesa' || !data.exists())`),
    iniziata: { '.write': e(HOST, '!data.exists()', 'newData.exists()'), '.validate': adesso }, finita: campo(adesso, true),
    visibile: campo(una('tutti', 'host', 'nessuno')), reazioni: campo(siNo), porte: campo(siNo), link: campo(siNo), $altro: niente,
  },
  persone: {
    $uid: {
      '.write': `${e(IO, `!${CACCIATO}`, "newData.hasChildren(['n', 'c', 'e'])")} && (data.exists() || (${e(info('porte', '== true'), info('stato', "!= 'finita'"), `${dopo(2, 'quanti')}.val() == ${conto(prima('pubblico/quanti'))} + 1`)}))`,
      '.validate': `newData.hasChildren(['n', 'c', 'e']) && ${IO}`,
      n: valida(testo(L.nome)), c: valida(intero(0, 9)), e: valida('newData.val() == (data.exists() ? data.val() : now)'), v: valida(adesso), $altro: niente,
    },
  },
  quanti: { '.write': e(ACCESSO, 'newData.isNumber()', `!${PERSONA}`, `${dopo(1, 'persone')}.hasChild(auth.uid)`), '.validate': `newData.val() == ${conto('data')} + 1 && newData.val() <= ${L.persone}` },
  presenza: { $uid: { '.write': e(DENTRO, IO, 'newData.exists()'), '.validate': 'newData.val() == true || newData.val() == now' } },
  fuori: { $uid: { '.write': e(HOST, '$uid != auth.uid'), '.validate': e('newData.val() == true', `${prima('pubblico/persone')}.hasChild($uid)`) } },
  tavola: {
    '.write': HOST, ...ramo, nome: valida(testo(L.nomeTasto)), insieme: valida(una('sovrapponi', 'una', 'coda')),
    pagine: { ...ramo, $p: { '.validate': "$p.matches(/^p[0-9]{1,2}$/) && newData.hasChildren(['n', 'o'])", n: valida(testo(L.nomeTasto)), o: valida(intero(0, 99)), $altro: niente } },
    tasti: {
      ...ramo,
      $b: {
        '.validate': "$b.matches(/^b[0-9]{1,3}$/) && newData.hasChildren(['n', 's', 'p', 'o'])",
        n: valida(testo(L.nomeTasto)), i: valida(testo(60)), c: valida(intero(0, 9)), s: valida(`${testo(40)} && newData.val().matches(/^[a-z0-9-]+$/)`), r: valida(siNo), p: valida('newData.isString() && newData.val().matches(/^p[0-9]{1,2}$/)'), o: valida(intero(0, 999)), k: valida(testo(80)), x: valida('newData.val() == true'), $altro: niente,
      },
    },
    $altro: niente,
  },
  votazioni,
  $altro: niente,
};

export const regole = () => ({
  rules: {
    stanze: {
      $g: {
        // I giorni passati li cancella interi chi crea una stanza nuova, tutti in un invio solo: per questo passa anche un giorno che non c'è. «fine» si scrive una volta sola, con la prima stanza del giorno
        '.write': "auth != null && !newData.exists() && (!data.exists() || data.child('fine').val() < now)",
        fine: { '.write': e(ACCESSO, '!data.exists()', 'newData.isNumber()', '$g.matches(/^g[0-9]{5}$/)', `newData.val() > now + ${6 * GIORNO}`, `newData.val() < now + ${9 * GIORNO}`) },
        $c: { '.write': "auth != null && !newData.exists() && data.child('pubblico/info/host').val() == auth.uid", pubblico, conti, azioni, registro, reazioni, voti, $altro: niente },
      },
    },
  },
});
