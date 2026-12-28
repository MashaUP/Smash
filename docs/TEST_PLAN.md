# Prove

## I comandi

| Comando | Che cosa prova | Che cosa serve |
| --- | --- | --- |
| `npm test` | Controlli del repository, lint, prove di unità | Node 22 e `npm ci` |
| `npm run test:e2e` | L'app intera in Chrome, da telefono e da computer | Python 3, `pip install playwright`, Chrome, ffmpeg |
| `npm run test:android` | Il codice Java, con un Android finto | JDK 17 |
| `npm run apk` | Costruisce l'APK e lo rilegge | [ANDROID.md](ANDROID.md#costruirlo-sul-proprio-computer) |
| `python3 tests/altri-browser/prove.py firefox` | Le funzioni essenziali altrove: `firefox`, `edge`, `safari`, `webkit` | `pip install selenium` e il browser |
| `npm run test:telefono -- file.apk` | L'APK su un telefono o un emulatore. Su GitHub parte a ogni push | adb |

Le prove nel browser si possono restringere: `python3 tests/e2e/prove.py 2` lancia il gruppo 2, `… "voto segreto"` quelle con quelle parole nel titolo.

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
| `7_robustezza` | Uso a caso, tastiera, contrasto elevato, meno animazioni, ritardo tra tocco e suono, iPhone simulato, file mancanti |
| `8_android` | La pagina con il ponte Android simulato: Indietro, audio, pausa, salvataggio, versione nuova, aggiornamento |
| `unita` | Regole di voci, pressione, Soundboard, turni, lobby, conteggi, dati, migrazioni, contrasto dei colori; i lavori di GitHub; la prova sul telefono, con un telefono finto |
| `android` | File serviti dall'APK, ponte, scaricamento, impronta, firma, versione, installazione |

## Ultimo giro completo: 1.0.0, 28 dicembre 2026

| Prova | Dove | Esito |
| --- | --- | --- |
| Unità | Node 22 | 144 su 144 |
| App intera (`1` – `8`) | Chrome 159 senza finestra, su Linux; telefono e tablet simulati | 144 su 144 |
| Funzioni essenziali | Firefox 162, su Linux | 10 su 10 |
| Funzioni essenziali | WebKitGTK 2.52, il motore di Safari su Linux | 10 su 10 |
| App intera, senza i gruppi `6` e `7` | Chromium 113, il motore atteso sull'emulatore con Android 14 | 117 su 117 |
| Motore troppo vecchio | Chromium 83, quello di Android 11 | Compare il messaggio che dice che cosa aggiornare |
| Codice Android | Java 21 con un Android finto | 26 su 26 |
| APK | Costruito e riletto: firma, permessi, file identici al sito | Riuscito |
| Resistenza | 6000 pressioni di fila, poi sei minuti di uso a caso | Conti esatti, memoria ferma tra 3 e 4 MB, nessun errore |
| Voci | Riconoscitore vocale, 42 parole simili | 26 su 26 |

**Non provato:** telefoni veri, iPhone, Brave, Samsung Internet, il lavoro Release di GitHub, i suoni ascoltati da una persona.

## Sui server di GitHub

28 dicembre 2026, sui file della 1.0.0.

| Lavoro | Dove | Esito |
| --- | --- | --- |
| CI | Ubuntu 24.04 con Chrome | Riuscito, comprese le prove dell'app intera |
| Altri browser | Firefox su Ubuntu, Edge su Windows, **Safari su macOS 15** | Riusciti tutti e tre |
| App Android | Costruzione dell'APK | Riuscita |
| App Android | Emulatore con Android 15 | Riuscito |
| App Android | Emulatori con Android 11 e 14 | Falliti |

**Android 11.** Ha un motore del 2020: l'app deve solo dire che va aggiornato, e con lo stesso motore qui lo dice. Ma quel motore scrive per forza un errore di sintassi nel registro, e la prova lo scambiava per un guasto. Adesso lo riconosce.

**Android 14.** La causa non si è vista: il registro si legge solo con l'accesso. Ipotesi: dopo Indietro la prova aspettava un secondo fisso, poco per un emulatore lento. Adesso aspetta che la schermata cambi davvero, chiude le finestre con cui Android segnala il blocco di un'altra app, e conta solo gli errori di Smash!. Se fallisce ancora, il motivo è scritto sotto Annotations.

Le prove corrette devono ancora girare su GitHub: partono al prossimo push.

## Da provare a mano

Niente di quanto segue si può provare senza un dispositivo vero. In ordine di importanza.

**1. I suoni, con le orecchie.** Su un telefono, volume a metà: tutte le voci, i Mega, gli effetti. Uno Smash si riconosce subito? Qualche voce dà fastidio? Il volume è uguale passando da una all'altra?

**2. L'APK su un telefono Android**
- [ ] Si installa e si apre, anche in modalità aereo
- [ ] Smash e Pass suonano senza ritardo, anche premendo in fretta con due pollici
- [ ] La musica di un'altra app si abbassa e poi torna; con «Audio esclusivo» si ferma
- [ ] Una telefonata ferma i suoni; dopo, tutto riparte
- [ ] Indietro chiude una finestra, poi torna alla Home, poi esce
- [ ] Importa un audio dai file, da WhatsApp salvato, da Drive
- [ ] Salva un backup, disinstalla, reinstalla, ripristina
- [ ] Barre di sistema, tacca della fotocamera, telefono girato, testo ingrandito
- [ ] Aggiornamento: installa la versione firmata, pubblica quella dopo, «Cerca aggiornamento»

**3. iPhone e iPad con Safari**
- [ ] Suona al primo tocco; con l'interruttore del silenzioso; con la musica accesa, nelle due posizioni di «Suona anche in silenzioso»
- [ ] Aggiungi alla schermata Home, poi modalità aereo
- [ ] Tenere premuto non fa comparire menu, lente o selezione del testo
- [ ] Importa un M4A da File

**4. Firefox su Android, Samsung Internet, Brave**
- [ ] Home, Soundboard, importazione, installazione, uso senza rete

**5. Una serata vera:** lobby e turni con persone vere, telefono che passa di mano, schermo che si spegne.
