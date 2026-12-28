# Smash!

Due pulsanti, **Smash** e **Pass**, e il suono parte all'istante. Attorno, per chi li vuole, una Soundboard da personalizzare e due giochi di gruppo.

**[Apri Smash!](https://mashaup.github.io/Smash/)** · gratis, senza account, senza pubblicità, anche senza rete.

![La Home, la Soundboard e la Lobby](docs/schermate/gioco.jpg)

## Che cosa fa

- **Smash e Pass.** Tre pacchetti (Classic, Arcade, Meme), undici voci per ciascun pulsante, scelte separatamente. Con «Voce a caso» ne parte una diversa ogni volta, tra quelle che vuoi tu.
- **Mega Smash e Mega Pass.** Tieni premuto: parte solo il Mega, mai prima il suono normale. Quanto tenere premuto lo decidi tu.
- **Contatori** di Smash, Pass e Mega, con percentuali e ultime azioni.
- **Soundboard.** 28 effetti e 4 basi che girano senza stacchi. Aggiungi pulsanti, cambia nome, colore, icona, ordine e suono; più pagine da sfogliare, più Soundboard, tre dimensioni, uno Stop che ferma tutto.
- **I tuoi suoni.** Importa MP3, WAV, OGG, M4A, FLAC e gli altri formati che il tuo browser sa leggere, fino a 20 MB o 3 minuti, e usali ovunque.
- **A turni.** Tutti votano la stessa cosa, uno alla volta. Anche in segreto: i voti si scoprono alla fine.
- **Lobby.** Scegli chi tocca e premi: la classifica si aggiorna da sola. Si annulla, si corregge, si mette in pausa, si riprende domani.
- **Quattro temi:** Dark Neon, Arcade Retro, Minimal Light, Party Color.

![I quattro temi](docs/schermate/temi.jpg)

## Come usarla

| Dove | Come |
| --- | --- |
| **Browser** | Apri [mashaup.github.io/Smash](https://mashaup.github.io/Smash/). Non serve altro |
| **Installata dal browser** | Chrome, Edge, Android: Impostazioni › Installa Smash!. iPhone e iPad: Safari › Condividi › Aggiungi alla schermata Home |
| **App Android** | Scarica `Smash.apk` dall'[ultima versione](https://github.com/MashaUP/Smash/releases/latest) e aprilo. Serve Android 8 o più recente ([dettagli](docs/ANDROID.md)) |

Le tre versioni sono la stessa app. **La memoria invece è separata:** ciò che fai nel sito non compare nell'app Android, e viceversa. Per spostare tutto: Impostazioni › Salva un backup, poi Ripristina un backup dall'altra parte.

Dopo la prima apertura funziona tutto senza rete, compresi importazione e giochi. L'app Android funziona senza rete da subito.

### Tastiera

| Tasto | Che cosa fa |
| --- | --- |
| `S` `P` | Smash e Pass. Tieni premuto per il Mega |
| `1` – `9` | I primi nove pulsanti della pagina, o chi tocca nella Lobby |
| `←` `→` | Pagine della Soundboard |
| `Esc` | Ferma i suoni |

## Aggiornamenti

- **Sito:** la versione nuova si scarica da sola e te lo dice. Si passa a quella nuova quando premi «Aggiorna», mai a metà partita.
- **Android:** Impostazioni › Cerca aggiornamento. L'app scarica l'APK, controlla che sia integro e firmato dallo stesso autore, poi Android ti chiede conferma.

I dati restano. Che cosa cambia in ogni versione: [CHANGELOG](CHANGELOG.md).

## Se qualcosa non va

- **Non si sente niente.** Controlla che nella Home non ci sia l'icona del muto, poi il volume del dispositivo. Il primo tocco sulla pagina serve al browser per dare il permesso di suonare.
- **Il suono arriva in ritardo.** Di solito sono le cuffie Bluetooth: aggiungono 100–300 millesimi di secondo, e nessuna app può toglierli.
- **iPhone, musica che si ferma o silenzioso.** Impostazioni › Suona anche in silenzioso: acceso si sente sempre ma la musica delle altre app si ferma, spento il contrario. Le versioni vecchie di iOS non lasciano scegliere.
- **«Questo browser è troppo vecchio».** Servono Chrome o Edge 111, Firefox 115, Safari 16.4 o più recenti (inizio 2023). Su Android aggiorna «Android System WebView» dal Play Store.
- **Un audio non si importa.** Il messaggio dice perché. Se il formato non è tra quelli del tuo browser, convertilo in MP3.
- **Altro:** Impostazioni › Copia il report, e [segnalalo](https://github.com/MashaUP/Smash/issues/new?template=bug.yml).

## Privacy

Tutto resta sul tuo dispositivo: audio importati, nomi di chi gioca, voti, contatori. Non ci sono account, statistiche o server. La rete serve per aprire il sito, per leggere due file pubblici su GitHub (versione e link) e, su Android, per scaricare un aggiornamento se lo chiedi. I dettagli sono in [SECURITY.md](SECURITY.md).

L'app Android chiede tre permessi: vibrazione, rete, e «installare app» per consegnare ad Android l'aggiornamento che hai chiesto. Niente microfono, contatti, posizione o accesso ai file.

## Dove è stata provata

| Dove | Come |
| --- | --- |
| Chrome 159 | Tutte le prove, dal telefono piccolo alla TV |
| Firefox su Linux, Edge su Windows, Safari su Mac | Le funzioni essenziali |
| L'APK con Android 15, su un emulatore | Si installa, si apre, conta, si gira, si riapre, funziona senza rete |
| iPhone e telefoni Android veri | **Non ancora.** Che cosa guardare: [piano delle prove](docs/TEST_PLAN.md#da-provare-a-mano) |

## Per chi programma

Niente da compilare e nessuna libreria: la cartella `sito/` è il sito.

```bash
npm run servi        # http://localhost:8080/Smash/
npm ci && npm test   # controlli, lint, prove di unità
npm run test:e2e     # prove nel browser (Python, Playwright, Chrome)
npm run apk          # l'app Android in dist/ (Android SDK e JDK)
```

Dopo aver toccato un file in `sito/` lancia `npm run prepara`: aggiorna l'elenco dei file per l'uso senza rete.

- [Architettura](docs/ARCHITECTURE.md): moduli, dati, audio, scelte fatte e perché
- [Suoni](docs/SUONI.md): come sono fatti e come aggiungerne
- [Android](docs/ANDROID.md) · [Prove](docs/TEST_PLAN.md) · [Pubblicare una versione](docs/RELEASE.md)

## Sostieni il progetto

Smash! è gratis e intera per tutti. Se ti diverte, puoi [offrire un caffè](https://ko-fi.com/mashaup) o passare dal [Discord](https://discord.gg/EPsbQCuAkx).

## Licenza

Codice, voci, effetti e disegni: [MIT](LICENSE). Caratteri e icone di altri: [licenze](sito/licenze.txt).
