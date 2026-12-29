# Sicurezza e privacy

## Dove stanno i dati

Tutto resta sul dispositivo: nell'archivio del browser (IndexedDB) o nello spazio privato dell'app Android. Non esistono account né statistiche d'uso. Nessuno, nemmeno chi l'ha scritta, può sentire gli audio importati o leggere i nomi di chi gioca.

L'unica parte che passa da un server è la [lobby su più telefoni](#la-lobby-su-più-telefoni). Finché non se ne crea una o non ci si entra, l'app non lo contatta: una prova lo verifica.

## Che cosa esce dal dispositivo

| Che cosa | Verso chi | Quando |
| --- | --- | --- |
| Il caricamento del sito | GitHub Pages | All'apertura, e quando c'è una versione nuova. Mai nell'app Android |
| La lettura di `version.json` e `links.json` | GitHub (`raw.githubusercontent.com`) | Aprendo «Aggiornamenti», e da sola al massimo ogni 12 ore |
| La domanda «qual è l'ultima release?» | GitHub (`api.github.com`) | Sul sito aprendo «Scarica l'app»; nell'app Android aprendo «Aggiornamenti», e da sola al massimo ogni 12 ore |
| Il download di un aggiornamento | GitHub, solo app Android | Solo premendo «Scarica e installa» |
| Nome, pressioni, emoji e votazioni di una lobby su più telefoni | Firebase, di Google | Solo mentre la usi |
| Un link che tocchi tu (Ko-fi, Discord, GitHub) | Il sito che apri | Quando lo tocchi |

GitHub e Google, come ogni server, vedono l'indirizzo IP di chi si collega. Niente cookie, e nessun identificativo fuori dalla lobby su più telefoni.

La pagina ha una regola (Content Security Policy) che impedisce al codice di parlare con altri indirizzi. `npm run check` si ferma se qualcuno la cambia, o se nel codice compare un indirizzo non previsto.

## Che cosa non fa mai

- Non manda gli audio importati a nessuno. Nomi, voti e contatori escono solo in una lobby su più telefoni.
- Non registra: il microfono non è tra i permessi.
- Non installa aggiornamenti in silenzio: su Android la conferma la dà sempre chi usa il telefono.
- Non copia i dati nel cloud: nell'app Android il backup automatico di Google è spento. Il backup lo fai tu, in un file ZIP leggibile, e contiene i tuoi audio e i nomi: pensaci prima di darlo ad altri.

## La lobby su più telefoni

Il server è un Firebase Realtime Database di chi pubblica Smash!. Non c'è codice nostro sul server: che cosa si può leggere e scrivere lo decidono le regole in [`firebase/regole.mjs`](firebase/regole.mjs), le stesse per l'app e per chi provasse a saltarla.

**Che cosa ci arriva.** Il nome scritto entrando e il suo colore, un identificativo a caso, quando si è collegati, ogni pressione con la sua ora, le emoji, le votazioni, i nomi e i colori dei pulsanti dell'host. Niente email, niente password, niente audio importati.

**Chi lo legge.** Chi ha il codice vede chi c'è e a che punto è la serata: il codice va dato solo a chi si vuole. Le classifiche seguono la scelta dell'host, e il server nega davvero i numeri degli altri quando sono nascoste. Finita la serata il riepilogo lo legge chi c'era, o chi ha il link se l'host lo permette.

**Per quanto.** Una settimana dal giorno in cui è nata. Poi la cancella dal server la prima persona che crea un'altra lobby: se nessuno ne crea più, resta lì, leggibile solo a chi ha il codice. L'host può cancellarla subito dal riepilogo.

### Il voto anonimo, fin dove arriva

- Accanto a chi vota il server scrive solo **che** ha votato. Il totale di ogni risposta sta da un'altra parte, e non lo legge nessuno, host compreso, finché i risultati non si mostrano a tutti.
- Se la votazione permette di **cambiare idea**, il server deve ricordare anche la risposta. La può leggere solo chi l'ha data, e si cancella quando la votazione si chiude.
- **Non è un anonimato assoluto.** Chi amministra il progetto Firebase vede il database senza le regole: guardandolo mentre si vota potrebbe collegare una persona a una risposta. A votazione chiusa non resta scritto chi ha votato.
- In due o tre persone la risposta di ognuno si indovina dai risultati. L'app lo dice, e non lascia restringere il voto a meno di tre persone.

### Contro chi bara

Ogni persona scrive solo a nome suo. Una pressione è un'operazione unica: l'azione con il suo identificativo, il contatore più uno e un registro che li lega. Se una delle tre non torna, il server le rifiuta tutte: non si gonfia un conto, non si manda due volte la stessa azione, non si tocca quello di un altro. C'è un tetto di 15 pressioni al secondo e una reazione ogni 0,4 secondi. Solo l'host cambia le impostazioni, e solo lui apre e chiude le votazioni.

Restano possibili, e si accettano:

- un programma che preme al posto di una persona dentro quei limiti, chi rientra da un altro browser per votare due volte, chi saltando l'app si dà il nome di un altro. L'host li vede in «Chi c'è», e li può togliere;
- chi crea lobby a raffica per finire la quota gratuita. Ogni scrittura ha una misura massima e le lobby degli altri restano al sicuro, ma la funzione si ferma per tutti. Rimedio: spegnere per un po' gli ingressi anonimi nella console di Firebase.

### L'identità anonima e la chiave

- Alla prima lobby Firebase dà al dispositivo un identificativo a caso. Per rientrare come la stessa persona, l'app tiene il codice che lo rinnova nella memoria del browser; il permesso vero, che dura un'ora, resta solo nella pagina aperta. «Cancella tutto» toglie entrambi. Non finiscono nel backup né nel report.
- La chiave in `sito/js/config.js` **non è un segreto**, come quella di GameNight Show: dice a quale progetto si parla, e [non dà accesso ai dati](https://firebase.google.com/docs/projects/api-keys). `npm run check` si ferma se una chiave compare altrove.
- La libreria di Firebase è quella ufficiale, presa da npm e tenuta in `sito/js/librerie/`: la pagina non carica codice da altri siti. `npm run check` ne confronta l'impronta.

## Permessi dell'app Android

| Permesso | Perché |
| --- | --- |
| `VIBRATE` | Far sentire i pulsanti |
| `INTERNET` | I due file su GitHub, gli aggiornamenti, la lobby su più telefoni |
| `REQUEST_INSTALL_PACKAGES` | Consegnare ad Android l'aggiornamento che hai chiesto |

Per importare un audio si usa il selettore di file di Android: l'app vede solo il file scelto.

## File che arrivano da fuori

- **Audio.** Si riconosce il tipo dal contenuto e non dal nome, si controllano misura e durata, si decodifica per intero prima di salvarlo. Un file rovinato o incompleto non entra.
- **Backup.** Si controllano i codici di ogni file dello ZIP, le misure dichiarate e ogni campo dei dati. Ciò che non torna si scarta, e prima di sostituire qualcosa l'app mostra che cosa c'è dentro e chiede conferma.
- **Link.** `links.json` può cambiare solo indirizzi di `github.com`, `discord.gg`, `discord.com`, `ko-fi.com` e `mashaup.github.io`; quello dell'app Android solo in `github.com`. Il resto si ignora.
- **Dati della lobby.** Nomi, domande ed emoji degli altri si mostrano come testo, mai come pagina, e ogni campo si ricontrolla: ciò che non torna si scarta.

## Aggiornamenti dell'app Android

Prima di consegnare l'APK ad Android l'app controlla:

1. che arrivi da GitHub su una connessione cifrata, anche dopo i rimandi;
2. che l'impronta SHA-256 sia quella pubblicata nella release;
3. che il pacchetto sia Smash!, e più nuovo di quello installato;
4. che la firma sia la stessa dell'app installata.

Se una sola cosa non torna, il file si butta e viene spiegato il motivo. Android ricontrolla la firma per conto suo.

**La chiave di firma è pubblica, di proposito:** sta in `android/keystore/`, così ogni versione si installa sopra quella prima senza preparare niente. Vuol dire che la firma da sola non dice chi ha fatto un APK: chiunque può firmarne uno che Android accetta come aggiornamento. Installa solo quelli presi dalle [release](https://github.com/MashaUP/Smash/releases) di questo repository; l'aggiornamento dall'app scarica solo da lì. [Come usarne una propria](docs/ANDROID.md#firma).

## Report diagnostico

Impostazioni › Copia il report. Contiene versione, browser, misure dello schermo, stato dell'audio, se la lobby è collegata, e quantità (quante Soundboard, quanti suoni). Non contiene nomi, titoli, file, codici di lobby o indirizzi. Una prova lo verifica.

## Segnalare un problema di sicurezza

Se riguarda i dati di chi usa l'app, non aprire una segnalazione pubblica: usa **Security › Report a vulnerability** nel [repository](https://github.com/MashaUP/Smash/security). Per tutto il resto va bene una [segnalazione](https://github.com/MashaUP/Smash/issues/new?template=bug.yml).
