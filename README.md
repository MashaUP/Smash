# Smash!

Due pulsanti, **Smash** e **Pass**, e il suono parte all'istante. Attorno, per chi li vuole, una Soundboard da personalizzare e i giochi di gruppo: su un telefono solo, oppure ognuno dal suo.

**[Apri Smash!](https://mashaup.github.io/Smash/)** · **[Scarica l'app Android](https://mashaup.github.io/Smash/#scarica)** · gratis, senza account, senza pubblicità, anche senza rete.

![La Home, la Soundboard e la Lobby](docs/schermate/gioco.jpg)

## Che cosa fa

- **Smash e Pass.** Tre pacchetti (Classic, Arcade, Meme), undici voci per ciascun pulsante, scelte separatamente. Con «Voce a caso» ne parte una diversa ogni volta, tra quelle che vuoi tu.
- **Mega Smash e Mega Pass.** Tieni premuto: parte solo il Mega, mai prima il suono normale. Quanto tenere premuto lo decidi tu.
- **Contatori** di Smash, Pass e Mega, con percentuali e ultime azioni.
- **Soundboard.** 28 effetti e 4 basi che girano senza stacchi. Aggiungi pulsanti, cambia nome, colore, icona, ordine e suono; più pagine da sfogliare, più Soundboard, tre dimensioni, uno Stop che ferma tutto.
- **I tuoi suoni.** Importa MP3, WAV, OGG, M4A, FLAC e gli altri formati che il tuo browser sa leggere, fino a 20 MB o 3 minuti, e usali ovunque.
- **A turni.** Tutti votano la stessa cosa, uno alla volta. Anche in segreto: i voti si scoprono alla fine.
- **Lobby.** Tutti su un telefono: scegli chi tocca e premi, la classifica si aggiorna da sola. Si annulla, si corregge, si mette in pausa, si riprende domani.
- **Ognuno dal suo telefono.** Fino a 30 persone, anche lontane: classifiche dal vivo, votazioni anonime, qualsiasi emoji della tastiera, premi e riepilogo a fine serata. [Come si fa](#una-serata-ognuno-dal-suo-telefono).
- **Quattro temi:** Dark Neon, Arcade Retro, Minimal Light, Party Color.

![I quattro temi](docs/schermate/temi.jpg)

## Come usarla

| Dove | Come |
| --- | --- |
| **Browser** | Apri [mashaup.github.io/Smash](https://mashaup.github.io/Smash/). Non serve altro |
| **Installata dal browser** | Chrome, Edge, Android: Impostazioni › Installa Smash!. iPhone e iPad: Safari › Condividi › Aggiungi alla schermata Home |
| **App Android** | Dal telefono apri [Scarica l'app](https://mashaup.github.io/Smash/#scarica): l'APK arriva dall'[ultima release](https://github.com/MashaUP/Smash/releases/latest). Serve Android 8 o più recente ([dettagli](docs/ANDROID.md)) |

Le tre versioni sono la stessa app. **La memoria invece è separata:** ciò che fai nel sito non compare nell'app Android, e viceversa. Per spostare tutto: Impostazioni › Salva un backup, poi Ripristina un backup dall'altra parte.

Dopo la prima apertura funziona tutto senza rete, compresi importazione e giochi. L'app Android funziona senza rete da subito.

### Una serata, ognuno dal suo telefono

![Si gioca, si vota, si finisce: tre momenti della lobby su più telefoni](docs/schermate/serata.jpg)

1. **Gruppo › Crea una lobby.** Scrivi il tuo nome: la Soundboard della serata è la tua, uguale per tutti.
2. **Gli altri entrano** inquadrando il QR, aprendo il link, o scrivendo il codice di sei caratteri in Gruppo › Ho un codice. Va bene il browser, non serve installare niente.
3. **Inizia.** Ognuno preme dal suo telefono e il suono parte lì. Chi arriva tardi entra lo stesso.

Chi crea la lobby è l'host. Dall'ingranaggio decide chi vede le classifiche (tutti, solo lui, nessuno fino alla fine), lancia le votazioni, spegne le reazioni, chiude gli ingressi, toglie una persona, passa il ruolo. Quando chiude la serata compaiono su tutti i telefoni premi, classifiche e numeri, da condividere con un'immagine o con un link.

- **Serve la rete.** Se cade per un po' si continua a premere: le azioni partono quando torna, e contano una volta sola.
- **I voti sono anonimi** per tutti, host compreso. [Fin dove](SECURITY.md#la-lobby-su-più-telefoni).
- **I suoni importati** restano sul telefono dell'host: nella lobby ci sono quelli pronti.
- **Qualsiasi emoji** si scrive nel campo in basso; con il + si mette nella propria barra rapida.

### Tastiera

| Tasto | Che cosa fa |
| --- | --- |
| `S` `P` | Smash e Pass. Tieni premuto per il Mega |
| `1` – `9` | I primi nove pulsanti della pagina, o chi tocca nella Lobby |
| `←` `→` | Pagine della Soundboard |
| `Esc` | Ferma i suoni |

## Aggiornamenti

- **Sito:** la versione nuova si scarica da sola e te lo dice. Si passa a quella nuova quando premi «Aggiorna», mai a metà partita.
- **Android:** Impostazioni › Aggiornamenti dice che versione hai e che cosa porta quella nuova. L'app scarica l'APK, controlla che sia integro e con la stessa firma, poi Android ti chiede conferma.

I dati restano. Che cosa cambia in ogni versione: [CHANGELOG](CHANGELOG.md).

## Se qualcosa non va

- **Non si sente niente.** Controlla che nella Home non ci sia l'icona del muto, poi il volume del dispositivo. Il primo tocco sulla pagina serve al browser per dare il permesso di suonare.
- **Il suono arriva in ritardo.** Di solito sono le cuffie Bluetooth: aggiungono 100–300 millesimi di secondo, e nessuna app può toglierli.
- **iPhone, musica che si ferma o silenzioso.** Impostazioni › Suona anche in silenzioso: acceso si sente sempre ma la musica delle altre app si ferma, spento il contrario. Le versioni vecchie di iOS non lasciano scegliere.
- **«Questo browser è troppo vecchio».** Servono Chrome o Edge 111, Firefox 115, Safari 16.4 o più recenti (inizio 2023). Su Android aggiorna «Android System WebView» dal Play Store.
- **Un audio non si importa.** Il messaggio dice perché. Se il formato non è tra quelli del tuo browser, convertilo in MP3.
- **La lobby su più telefoni non si apre.** Il messaggio dice perché. Se parla di «chi pubblica Smash!», non dipende dal tuo telefono: [che cosa deve fare](docs/RELEASE.md#accendere-la-lobby-su-più-telefoni). «Lobby», su un telefono solo, funziona sempre.
- **Altro:** Impostazioni › Copia il report, e [segnalalo](https://github.com/MashaUP/Smash/issues/new?template=bug.yml).

## Privacy

Tutto resta sul tuo dispositivo: audio importati, nomi di chi gioca, voti, contatori. Non ci sono account né statistiche. La rete serve per aprire il sito, per leggere due file pubblici su GitHub (versione e link), per chiedergli qual è l'ultima app Android e, su Android, per scaricare un aggiornamento se lo chiedi.

**Fa eccezione la lobby su più telefoni, e solo se la usi:** nome, pressioni, emoji e votazioni passano da un server (Firebase, di Google) e dopo una settimana scadono. I dettagli sono in [SECURITY.md](SECURITY.md).

L'app Android chiede tre permessi: vibrazione, rete, e «installare app» per consegnare ad Android l'aggiornamento che hai chiesto. Niente microfono, contatti, posizione o accesso ai file.

## Dove è stata provata

| Dove | Come |
| --- | --- |
| Chrome 159 | Tutte le prove, dal telefono piccolo alla TV. La lobby su più telefoni, con telefoni simulati e un server finto |
| WebKit su Linux, il motore di Safari | Le funzioni essenziali, lobby su più telefoni compresa |
| Firefox su Linux, Edge su Windows, Safari su Mac | Le funzioni essenziali della 1.0.0 |
| L'APK con Android 14 e 15, su emulatori | Si installa, si apre, conta, si gira, si riapre, funziona senza rete. La lobby su più telefoni lì non è stata provata |
| iPhone e telefoni Android veri, il server vero di Firebase | **Non ancora.** Che cosa guardare: [piano delle prove](docs/TEST_PLAN.md#da-provare-a-mano) |

## Per chi programma

Niente da compilare: la cartella `sito/` è il sito. L'unica libreria è quella di Firebase, che si carica solo aprendo una lobby su più telefoni.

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
