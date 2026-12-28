# Sicurezza e privacy

## Dove stanno i dati

Tutto resta sul dispositivo: nell'archivio del browser (IndexedDB) o nello spazio privato dell'app Android. Non esistono account, statistiche d'uso o un server dell'app. Nessuno, nemmeno chi l'ha scritta, può sentire gli audio importati o leggere i nomi di chi gioca.

## Che cosa esce dal dispositivo

| Che cosa | Verso chi | Quando |
| --- | --- | --- |
| Il caricamento del sito | GitHub Pages | All'apertura, e quando c'è una versione nuova. Mai nell'app Android |
| La lettura di `version.json` e `links.json` | GitHub (`raw.githubusercontent.com`) | Premendo «Cerca aggiornamento», e da sola al massimo ogni 12 ore |
| Il download di un aggiornamento | GitHub, solo app Android | Solo premendo «Scarica e installa» |
| Un link che tocchi tu (Ko-fi, Discord, GitHub) | Il sito che apri | Quando lo tocchi |

GitHub, come ogni server, vede l'indirizzo IP di chi si collega. L'app non aggiunge altro: niente cookie, niente identificativi.

La pagina ha una regola (Content Security Policy) che impedisce al codice di parlare con altri indirizzi. `npm run check` si ferma se qualcuno la cambia, o se nel codice compare un indirizzo non previsto.

## Che cosa non fa mai

- Non manda audio, nomi, voti o contatori a nessuno.
- Non registra: il microfono non è tra i permessi.
- Non installa aggiornamenti in silenzio: su Android la conferma la dà sempre chi usa il telefono.
- Non copia i dati nel cloud: nell'app Android il backup automatico di Google è spento. Il backup lo fai tu, in un file ZIP leggibile, e contiene i tuoi audio e i nomi: pensaci prima di darlo ad altri.

## Permessi dell'app Android

| Permesso | Perché |
| --- | --- |
| `VIBRATE` | Far sentire i pulsanti |
| `INTERNET` | I due file su GitHub e gli aggiornamenti |
| `REQUEST_INSTALL_PACKAGES` | Consegnare ad Android l'aggiornamento che hai chiesto |

Per importare un audio si usa il selettore di file di Android: l'app vede solo il file scelto.

## File che arrivano da fuori

- **Audio.** Si riconosce il tipo dal contenuto e non dal nome, si controllano misura e durata, si decodifica per intero prima di salvarlo. Un file rovinato o incompleto non entra.
- **Backup.** Si controllano i codici di ogni file dello ZIP, le misure dichiarate e ogni campo dei dati. Ciò che non torna si scarta, e prima di sostituire qualcosa l'app mostra che cosa c'è dentro e chiede conferma.
- **Link.** `links.json` può cambiare solo indirizzi di `github.com`, `discord.gg`, `discord.com`, `ko-fi.com` e `mashaup.github.io`. Gli altri si ignorano.

## Aggiornamenti dell'app Android

Prima di consegnare l'APK ad Android l'app controlla:

1. che arrivi da GitHub su una connessione cifrata, anche dopo i rimandi;
2. che l'impronta SHA-256 sia quella pubblicata nella release;
3. che il pacchetto sia Smash!, e più nuovo di quello installato;
4. che la firma sia la stessa dell'app installata.

Se una sola cosa non torna, il file si butta e viene spiegato il motivo. Android ricontrolla la firma per conto suo.

**La chiave di firma è pubblica, di proposito:** sta in `android/keystore/`, così ogni versione si installa sopra quella prima senza preparare niente. Vuol dire che la firma da sola non dice chi ha fatto un APK: chiunque può firmarne uno che Android accetta come aggiornamento. Installa solo quelli presi dalle [release](https://github.com/MashaUP/Smash/releases) di questo repository; l'aggiornamento dall'app scarica solo da lì. [Come usarne una propria](docs/ANDROID.md#firma).

## Report diagnostico

Impostazioni › Copia il report. Contiene versione, browser, misure dello schermo, stato dell'audio e quantità (quante Soundboard, quanti suoni). Non contiene nomi, titoli, file o indirizzi. Una prova lo verifica.

## Segnalare un problema di sicurezza

Se riguarda i dati di chi usa l'app, non aprire una segnalazione pubblica: usa **Security › Report a vulnerability** nel [repository](https://github.com/MashaUP/Smash/security). Per tutto il resto va bene una [segnalazione](https://github.com/MashaUP/Smash/issues/new?template=bug.yml).
