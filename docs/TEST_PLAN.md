# Prove

## I comandi

| Comando | Che cosa prova | Che cosa serve |
| --- | --- | --- |
| `npm test` | Controlli del repository, lint, prove di unità | Node 22 e `npm ci` |
| `npm run test:e2e` | L'app intera in Chrome, da telefono e da computer | Python 3, `pip install playwright`, Chrome, ffmpeg |
| `npm run test:android` | Il codice Java, con un Android finto | JDK 17 |
| `npm run apk` | Costruisce l'APK e lo rilegge | [ANDROID.md](ANDROID.md#costruirlo-sul-proprio-computer) |
| `python3 tests/altri-browser/prove.py firefox` | Le funzioni essenziali altrove, con una serata intera nella lobby su più telefoni: `firefox`, `edge`, `safari`, `webkit` | `pip install selenium` e il browser |
| Actions › **Regole** | Le regole del server sull'emulatore ufficiale di Firebase | Parte da solo quando cambiano |
| `npm run test:telefono -- file.apk` | L'APK su un telefono o un emulatore. Su GitHub parte a ogni push | adb |

Le prove nel browser si possono restringere: `python3 tests/e2e/prove.py 2` lancia il gruppo 2, `… "voto segreto"` quelle con quelle parole nel titolo.

**Il server delle prove.** Il server vero non viene mai toccato: nelle prove Chrome non può uscire dal computer. La lobby su più telefoni si prova con un Firebase finto (`tests/finto/`): parla il protocollo della libreria ufficiale e applica le regole vere, quelle da incollare in Firebase. Ogni telefono è un browser a sé. Serve a far cadere la rete, perdere risposte, sbagliare gli orologi, barare. Non dice come si comporta Google: quello lo dicono l'emulatore ufficiale e una serata vera.

**Come ascolta chi non ha orecchie.** Le prove registrano ogni suono che parte davvero dal motore audio: quale file, quando, con che volume, se si ripete, quando si ferma. «Suona quello giusto» vuol dire che dal contesto audio del browser è partito quel file, una volta sola.

## Che cosa copre ogni gruppo

| Gruppo | Contenuto |
| --- | --- |
| `1_home` | Smash e Pass giusti, pacchetti, voci indipendenti, anteprime, voce a caso, Mega, tocco breve e lungo, dito che scivola, due dita, cambio di schermata, nessun doppione, contatori, tastiera |
| `2_soundboard` | Creare, modificare, eliminare, spostare pulsanti; pagine; più Soundboard; tre dimensioni; swipe senza suoni; Stop con sovrapposizioni, basi e coda; importazione di WAV, MP3, OGG, M4A, FLAC; file rovinati, muti, troppo lunghi, doppi |
| `3_gruppo` | Turni, voto segreto, correzioni, risultati, percentuali; lobby, attribuzione durante la pressione, classifica, pareggi, annullo, correzione, pausa, ripresa dopo la chiusura |
| `4_dati` | Tutto resta dopo la chiusura; due schede insieme; spazio finito; backup e ripristino; backup rovinato; memoria assente |
| `5_pwa` | Prima apertura, uso senza rete, importazione senza rete, riavvio, aggiornamento senza perdere dati, download incompleto, installazione |
| `6_aspetto` | Ogni schermata, nei quattro temi, in dieci formati dal telefono da 320 pixel alla TV, e con il testo al 200%: niente di tagliato, sovrapposto o troppo piccolo da toccare |
| `7_robustezza` | Uso a caso, tastiera, contrasto elevato, meno animazioni, ritardo tra tocco e suono, telefono affaticato, iPhone simulato, file mancanti |
| `8_android` | La pagina con il ponte Android simulato: Indietro, audio, pausa, salvataggio, versione nuova, aggiornamento |
| `9_online` | Più telefoni insieme: entrare con QR, link e codice; classifiche dal vivo, per pulsante, nascoste; pressioni simultanee, rete che cade, risposte perse, annullamenti; votazioni libere, a tempo, a più scelte, in pausa, rivelate insieme; qualsiasi emoji, limiti, barra rapida; poteri dell'host e tentativi di barare; premi, riepilogo, immagine e link; ogni schermata in otto formati |
| `unita` | Regole di voci, pressione, Soundboard, turni, lobby, conteggi, dati, migrazioni, contrasto dei colori; classifiche, premi, votazioni, emoji, QR, accesso anonimo; **le regole del server, con un attacco per ogni condizione che da sola ferma qualcosa**; i lavori di GitHub; la prova sul telefono, con un telefono finto |
| `android` | File serviti dall'APK, ponte, scaricamento, impronta, firma, versione, installazione |

## Ultimo giro completo: 1.1.1, 29 dicembre 2026

| Prova | Dove | Esito |
| --- | --- | --- |
| Unità | Node 22 | 225 su 225 |
| App intera (`1` – `9`) | Chrome 159 senza finestra, su Linux; telefoni e tablet simulati, server finto | 193 su 193, in due metà insieme |
| Schermo lento (1.1.0) | Le stesse, con ogni ridisegno in ritardo: 80 millesimi per i gruppi `1` – `8`, 200 per la lobby (senza i formati dello schermo e la serata lunga) | 145 su 145 e 39 su 39 |
| Aggiornamento dal sito in linea | Dai file della 1.1.0 su `main` a questi, in Chrome | Si propone, si applica, i conti restano, va anche senza rete |
| Funzioni essenziali, con una serata nella lobby | WebKitGTK 2.52, il motore di Safari su Linux | 11 su 11 |
| Regole del server (1.1.0) | Motore delle prove: tolta una condizione alla volta, contate quelle la cui mancanza cambia qualcosa per un milione di scritture d'attacco | Una prova se ne accorge 347 volte su 347 |
| Regole del server (1.1.1) | Lo stesso per le tre condizioni nuove; poi 1,7 milioni di scritture d'attacco, con testi vuoti e percorsi al posto dei nomi | 3 su 3; non passa più nessun nome falso |
| Regole del server (1.1.1) | Le stesse 41 prove, giudicate da un motore scritto da altri (targaryen) | 41 su 41. Non sostituisce Google: il difetto della 1.1.0 non l'avrebbe visto |
| Lobby piena (1.1.0) | 30 persone, 56 azioni al secondo, un telefono con il processore rallentato 4 volte | Tutte contate; dal tocco al suono 14 ms di solito, 46 nel caso peggiore; la trentunesima resta fuori |
| Emoji (1.1.0) | Le 5225 dell'elenco ufficiale Unicode 17 | Tutte riconosciute, e accettate dalle regole |
| Codice Android | Java 21 con un Android finto | 26 su 26 |

**Fatte con la 1.0.0 e non ripetute:** Firefox 162 (10 su 10), Chromium 113, Chromium 83, l'APK costruito e riletto, 6000 pressioni di fila, il riconoscitore vocale sulle voci.

**Il server vero di Firebase:** la chiave è riconosciuta da Google e l'app lo chiama all'indirizzo giusto. Una lobby lì sopra non è mai stata aperta.

**Non provato:** le regole della 1.1.1 sul motore di Google (con la 1.1.0: 40 prove su 41), telefoni veri, tastiere emoji vere, iPhone; la lobby su più telefoni con Firefox, Edge e Safari, e dall'app Android; Brave, Samsung Internet; i suoni ascoltati da una persona.

## Sui server di GitHub

**29 dicembre 2026, secondo giro della 1.1.0.** App Android e CI riusciti, con tutte le prove nel browser (21 minuti e mezzo): il sito è in linea.

**Regole: 40 su 41**, la prima volta che le ha lette il motore di Google. La prova caduta aveva ragione: nelle votazioni dove si può cambiare idea passava una risposta vuota. Per Google cercare un nome vuoto vuol dire «questo punto», che esiste sempre; il motore delle prove lo dava per sbagliato. Nella 1.1.1 si comporta come quello vero, e rifacendo gli attacchi sono usciti altri due punti con lo stesso difetto (il ruolo di host e l'ultima risposta), corretti anche loro.

**29 dicembre 2026, primo giro della 1.1.0.**

| Lavoro | Esito |
| --- | --- |
| App Android | Riuscito: APK costruito e provato su emulatori con Android 11, 14 e 15 |
| CI, `controlli` | Rosso: una prova delle regole |
| CI, `browser` | 190 su 191 |
| Regole | Non partito |

- **`controlli`:** la prova riscriveva l'ora di ingresso con quella del server. Su un computer veloce tutto cade nello stesso millesimo, il valore è identico e non c'è niente da rifiutare. Adesso parte da un'ora passata, e una prova in più rilancia quelle delle regole con l'orologio fermo e con uno che salta avanti.
- **`browser`:** scritto il codice della lobby, la prova riempiva il nome prima che la finestrella del codice sparisse, e il nome finiva lì. Il registro diceva solo quale prova, non perché: rallentando altrove il ridisegno cade nello stesso punto, quindi la causa è molto probabile ma non letta. Adesso le prove aspettano che lo schermo abbia seguito l'ultimo tocco invece di contare i millesimi, e il motivo di ogni caduta compare sotto Annotations.
- **Regole:** `firebase-tools` 16 vuole Java 25, nel lavoro c'era il 21. Corretto; lo stesso comando, eseguito altrove con un sostituto al posto dell'emulatore di Google, arriva in fondo.

Cercando altre prove troppo svelte sono usciti due difetti veri dell'app, corretti: due tocchi ravvicinati che facevano due volte la stessa cosa, o di cui uno si perdeva.

Altri browser si lancia a mano.

**28 dicembre 2026, sui file della 1.0.0.**

| Lavoro | Dove | Esito |
| --- | --- | --- |
| CI | Ubuntu 24.04 con Chrome | Riuscito, comprese le prove dell'app intera |
| Altri browser | Firefox su Ubuntu, Edge su Windows, **Safari su macOS 15** | Riusciti tutti e tre |
| App Android | L'APK, a ogni push | Riuscito, in 24 secondi |
| App Android | Emulatore con Android 11 | Riuscito: l'app dice che cosa aggiornare |
| App Android | Emulatore con Android 14 | 10 prove su 11 |
| App Android | Emulatore con Android 15 | 11 su 11 la prima volta, 10 su 11 la seconda |
| Release | La release v1.0.0 | Riuscito in 1 minuto e 15 secondi: APK e impronta allegati |

Le due mancate erano difetti della prova, non dell'app. Si leggono nel registro:

- **Android 14:** la prova riapriva Smash! nello stesso istante in cui la chiudeva, e la schermata iniziale del telefono le tornava davanti. Adesso aspetta di rivederla, come farebbe una persona.
- **Android 15:** si era bloccata la schermata iniziale dell'emulatore, e la finestra «non risponde» di Android si prendeva i tocchi. Adesso la prova chiude l'app bloccata e ricomincia da capo, dicendolo sotto Annotations. Se a bloccarsi è Smash!, resta un errore.

La prova corretta è passata il 29 dicembre, con la 1.1.0, su tutti e tre gli emulatori.

## Da provare a mano

Niente di quanto segue si può provare senza un dispositivo vero. In ordine di importanza.

**1. La lobby su più telefoni**, dopo aver [acceso il server](RELEASE.md#accendere-la-lobby-su-più-telefoni)
- [ ] Due telefoni: si entra con il QR, con il link, con il codice scritto a mano. Ciò che si preme su uno compare nella classifica dell'altro
- [ ] Modalità aereo per un minuto, continuando a premere: al ritorno i conti tornano
- [ ] Una votazione da 30 secondi si chiude da sola, e i risultati compaiono insieme
- [ ] Emoji dalla tastiera di Android e di iPhone: una, più di una, con il colore della pelle, bandiere, famiglie
- [ ] Lo schermo si spegne, arriva una telefonata, si cambia app: tornando si è ancora dentro
- [ ] Dall'app Android: creare, entrare con il codice, mandare l'invito, condividere l'immagine
- [ ] Una serata intera. Alla fine guarda quanto si è usato: Realtime Database › Usage

**2. I suoni, con le orecchie.** Su un telefono, volume a metà: tutte le voci, i Mega, gli effetti. Uno Smash si riconosce subito? Qualche voce dà fastidio? Il volume è uguale passando da una all'altra?

**3. L'APK su un telefono Android**
- [ ] Si installa e si apre, anche in modalità aereo
- [ ] Smash e Pass suonano senza ritardo, anche premendo in fretta con due pollici
- [ ] La musica di un'altra app si abbassa e poi torna; con «Audio esclusivo» si ferma
- [ ] Una telefonata ferma i suoni; dopo, tutto riparte
- [ ] Indietro chiude una finestra, poi torna alla Home, poi esce
- [ ] Importa un audio dai file, da WhatsApp salvato, da Drive
- [ ] Salva un backup, disinstalla, reinstalla, ripristina
- [ ] Barre di sistema, tacca della fotocamera, telefono girato, testo ingrandito
- [ ] Aggiornamento: installa una release, pubblica quella dopo, «Cerca aggiornamento»

**4. iPhone e iPad con Safari**
- [ ] Suona al primo tocco; con l'interruttore del silenzioso; con la musica accesa, nelle due posizioni di «Suona anche in silenzioso»
- [ ] Aggiungi alla schermata Home, poi modalità aereo
- [ ] Tenere premuto non fa comparire menu, lente o selezione del testo
- [ ] Importa un M4A da File

**5. Firefox su Android, Samsung Internet, Brave**
- [ ] Home, Soundboard, importazione, installazione, uso senza rete

**6. I giochi su un telefono solo:** lobby e turni con persone vere, telefono che passa di mano, schermo che si spegne.
