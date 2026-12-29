# Architettura

Un solo codice per sito, PWA e app Android: la cartella `sito/`. Moduli JavaScript letti così come sono dal browser, niente da compilare. L'unica libreria è quella di Firebase, e si carica solo aprendo una [lobby su più telefoni](#la-lobby-su-più-telefoni).

```
sito/                     il sito, pronto da pubblicare; l'app Android contiene gli stessi file
  index.html  sw.js       una pagina e il service worker
  js/config.js            il progetto Firebase della lobby su più telefoni
  js/nucleo/              regole pure: niente schermo, niente memoria, niente orologio
  js/audio/               motore audio, suoni pronti, importazione, onda disegnata
  js/dati/                archivio (IndexedDB), stato, suoni importati
  js/piattaforma/         ciò che cambia tra sito e Android; aggiornamenti, installazione, APK da scaricare, link, report
  js/rete/                la lobby su più telefoni: identità anonima, collegamento, coda delle azioni
  js/librerie/            Firebase, preso da npm così com'è (scripts/librerie.mjs)
  js/ui/                  schermate e componenti
  css/                    base, temi, schermate, online
  suoni/ font/ icone/
firebase/                 le regole del server: regole.mjs è il testo da leggere, database.rules.json quello da pubblicare
android/                  il guscio: 5 classi Java, nessuna libreria
scripts/                  controlli, pacchetto, APK, suoni, immagini
tests/                    docs/TEST_PLAN.md
```

**Chi può usare chi.** `nucleo` non importa niente fuori da sé. `audio`, `dati` e `rete` usano `nucleo`. `ui` usa tutti. Se una regola serve a due schermate, sta in `nucleo`.

## Come passa una pressione

```
dito → pressione.js → azioni.js → motore.js → altoparlante
       breve o lunga?   che suono?   │
                         │           └─ onda, pulsanti accesi
                         └─ stato.js → conteggi o lobby → IndexedDB (dopo, senza far aspettare)
```

- **`nucleo/pressione.js`** decide una volta sola per dito. Con i Mega accesi il suono breve parte **quando si alza** il dito, quello lungo **allo scadere** della soglia: non possono partire entrambi. Con i Mega spenti il suono parte appena si tocca. Dito che scivola fuori, chiamata, cambio di schermata: non parte niente.
- **`audio/motore.js`** ha un solo contesto audio e tre sezioni separate: Home, Soundboard, anteprime. Lo Stop della Soundboard non tocca la Home. Insieme suonano al massimo 8 suoni nella Home e 16 nella Soundboard: oltre, il più vecchio sfuma.
- **`audio/deposito.js`** decodifica i suoni in anticipo: prima quelli scelti nella Home, poi la pagina aperta, poi il resto. Alla pressione il suono è già in memoria. Gli audio importati restano decodificati fino a 80 MB, poi si dimentica quello meno usato. Le misure si fanno su una copia dei campioni: Brave, e Safari in privato, ritoccano apposta l'audio che una pagina legge.
- **Autoplay.** Il browser tiene fermo l'audio fino al primo tocco. Se il tocco arriva prima del permesso, si tiene l'ultimo suono chiesto per 1,5 secondi: oltre sarebbe fuori tempo, si lascia perdere e lo si dice.

## Dati

Database IndexedDB `smash`, due archivi: `documenti` (JSON) e `audio` (i file importati, così come sono).

| Documento | Che cosa contiene |
| --- | --- |
| `impostazioni` | tema, volume, vibrazione, sovrapposizioni, Mega, soglia |
| `voci` | pacchetto, voce scelta per ogni pacchetto, suoni assegnati, voce a caso ed esclusi |
| `conteggi` | quattro contatori e le ultime 60 azioni |
| `soundboard` | configurazioni → pagine → pulsanti |
| `suoni` | schede dei file importati: nome, durata, misura, impronta |
| `turni`, `lobby` | la partita aperta e le ultime 30 chiuse |
| `online` | nome usato, emoji rapide, lobby su più telefoni in cui si è entrati e riepilogo di quelle finite (30) |

- **Ogni modifica è una funzione** `documento → documento`. Lo schermo cambia subito; la scrittura segue in una transazione unica: o entra tutto, o niente.
- **Più schede aperte.** Ogni documento ha un numero di revisione. Se un'altra scheda ha scritto nel frattempo, la modifica si rifà sui suoi dati: non si perde niente.
- **Audio e schede si scrivono insieme.** Se lo spazio finisce, resta tutto com'era e compare un avviso.
- **File uguali una volta sola**, riconosciuti dall'impronta SHA-256.
- **Tutto ciò che si legge passa da `schema.js`**: un campo rovinato prende il valore di serie e non blocca l'app.
- **Se la memoria non c'è** (navigazione privata di alcuni browser) si gioca lo stesso, e un avviso dice che chiudendo si perde tutto.

Nel browser il database appartiene al sito, nell'app Android all'app: per questo i dati non sono condivisi. Il backup è uno ZIP con `smash.json` (`format: "smash-backup"`, `schema`) e gli audio.

### Migrazioni

| Schema | Dalla versione | Che cosa cambia |
| --- | --- | --- |
| 1 | 1.0.0 | Il primo. La 1.1.0 aggiunge il documento `online`: chi non lo conosce lo ignora, quindi lo schema resta 1 |

Per cambiare la forma dei dati: aumenta `SCHEMA` in `nucleo/schema.js`, aggiungi la funzione in `MIGRAZIONI`, una riga qui, una prova in `tests/unita/dati.test.js`. I dati di prima restano da parte fino alla migrazione seguente. Dati più nuovi dell'app non si toccano: l'app lo dice e propone di aggiornarsi.

## Senza rete e aggiornamenti

`npm run prepara` scrive in `sw.js` l'elenco dei file con la loro impronta. Il service worker scarica tutto in una cache nuova e **controlla ogni file**: se ne manca uno, l'installazione fallisce e resta la versione di prima. Così non si mescolano mai file di due versioni.

La versione nuova aspetta. Si passa quando si preme «Aggiorna», oppure chiudendo e riaprendo. Se Smash! è aperta anche in un'altra scheda, quella avvisa e chiede di ricaricarla.

Su Android non c'è service worker: i file sono nell'APK. Il controllo legge `version.json` dal repository; l'aggiornamento è in [ANDROID.md](ANDROID.md#aggiornamenti).

## La lobby su più telefoni

Il server è un Firebase Realtime Database. **Non c'è codice nostro sul server:** che cosa è permesso lo dicono le regole, che ricontrollano ogni scrittura. `nucleo/stanza.js` costruisce le modifiche e legge i dati, `firebase/regole.mjs` le ricontrolla con gli stessi limiti, `rete/collegamento.js` le manda.

```
stanze/g20815/AB2C3D/        giorno di nascita / codice
  pubblico/                  chi è dentro lo legge: info, tavola (la Soundboard), persone, presenza, fuori, votazioni
  conti/‹persona›/‹tipo›     i totali delle classifiche: chi li legge lo decide l'host
  azioni/‹persona›/‹id›      ogni pressione; annullata: «-tipo»
  registro/‹persona›         ultima azione, quante, ultima reazione: servono alle regole
  reazioni/‹id›              emoji, chi, quando
  voti/‹votazione›/          conti per risposta, quanti hanno votato, chi ha votato
```

**Una pressione conta una volta sola.** Ha un identificativo suo, deciso dal telefono. In un'operazione unica si scrivono l'azione, il registro (ultimo identificativo, quante) e il conto più uno; le regole accettano solo se le tre cose tornano e se quell'identificativo non c'era. Così rimandarla dopo un guasto non fa danni, e non serve una transazione: due persone che premono insieme non si aspettano. Le pressioni in attesa stanno in `localStorage` finché il server non risponde, e ripartono anche dopo aver chiuso la pagina.

**L'ora è quella del server.** Una votazione a tempo non la chiude nessun telefono: scade. Ogni telefono sa di quanto il suo orologio è sbagliato, e le regole rifiutano i voti arrivati tardi. I risultati compaiono 2,6 secondi dopo la chiusura, il tempo perché la notizia arrivi a tutti: così si vedono insieme.

**Voto anonimo.** Che cosa resta scritto e chi lo legge: [SECURITY.md](../SECURITY.md#il-voto-anonimo-fin-dove-arriva).

**Identità.** Un identificativo anonimo di Firebase, chiesto da `rete/identita.js` con due chiamate. La libreria ufficiale per farlo aggiungerebbe 168 KB ai 304 del collegamento.

**Chi pulisce.** Le stanze stanno in cartelle per giorno. Chi ne crea una nuova cancella i giorni scaduti: è l'unica cosa che le regole lasciano cancellare a chi non è host.

**Il riepilogo** lo calcola ogni telefono dagli stessi dati, alla fine, e resta lì. I premi (`nucleo/premi.js`) guardano il **suono** dei pulsanti e non il nome: rinominare «Bruh» rinomina il premio, cambiargli suono lo toglie.

**Provarla sul proprio computer, senza Firebase:** `node tests/finto/server.mjs --porta 8090`, poi `http://localhost:8090/Smash/#gruppo`. Il server finto parla la stessa lingua di quello vero e applica le stesse regole. Un'altra persona è un'altra finestra, anonima o di un altro browser.

| Strada | Perché no, o perché sì |
| --- | --- |
| **Realtime Database** | **Scelta.** Tempo reale già fatto, regole che ricontrollano tutto, sa quando uno si scollega, piano gratuito senza carta |
| Un server nostro (Worker, Durable Object) | Più libertà, ma codice da mantenere in linea e un account in più |
| Firestore | Si paga a lettura: con dieci persone che premono, il gratuito finisce in una serata |
| Telefono contro telefono (WebRTC) | Se se ne va chi ospita cade tutto, e su certe reti non si collega |

## Differenze tra piattaforme

Stanno tutte in `js/piattaforma/` e in `android/`.

| | Sito e PWA | App Android |
| --- | --- | --- |
| Uso senza rete | Dopo la prima apertura | Da subito |
| Aggiornamenti | Service worker | APK dalla release, con conferma di Android |
| Musica di altre app | Decide il browser. Su iPhone si sceglie tra «suona anche in silenzioso» e «non fermare la musica» | Si abbassa, o si ferma con «Audio esclusivo» |
| Vibrazione | Chrome su Android; non su iPhone né Firefox | Sì |
| Salvare un backup | Download | Finestra «Salva in» di Android |
| Tasto Indietro | Cronologia del browser | Chiude la finestra, poi torna alla Home, poi esce |

**I segnali del telefono** (app da parte, ritorno, telefonata, Indietro) possono arrivare mentre la pagina si sta ancora aprendo: basta uscire subito. In `avvio.js` chi li riceve non dà per scontato che dati e audio ci siano già.

**Quale versione c'è.** Il sito guarda `version.json` su `main`, l'app Android l'ultima release con il suo APK (`js/piattaforma/scarica.js`): l'APK arriva dopo i file, e annunciarlo prima vorrebbe dire proporre qualcosa che non si può scaricare.

## Scelte, e perché

**Niente framework.** Le schermate sono poche e la cosa più importante è il tempo tra dito e suono. `ui/disegna.js` (circa 60 righe) descrive lo schermo con una funzione `h()` e cambia solo ciò che è diverso. In cambio: niente dipendenze da aggiornare, e il codice pubblicato è quello scritto. L'eccezione è Firebase: il modo in cui parla con il suo server non è documentato, e riscriverlo sarebbe fragile.

**Web Audio e non `<audio>`.** Gli elementi `<audio>` partono in ritardo, sugli iPhone non si sovrappongono bene e non ripetono senza stacchi.

**Android: un guscio attorno agli stessi file.** Confronto fatto prima di scegliere:

| Strada | Perché no, o perché sì |
| --- | --- |
| Riscrivere in Kotlin o Flutter | Due app da tenere uguali: il contrario di ciò che serve |
| TWA (il sito dentro Chrome) | Alla prima apertura vuole la rete, vuole Chrome, i dati restano quelli del browser |
| Capacitor | Funziona, ma porta Gradle, Node e plugin per fare ciò che qui sono 5 classi |
| **WebView con i file nell'APK** | **Scelta.** Stesso motore di Chrome, quindi stesso audio (Web Audio); senza rete da subito; dati nello spazio privato dell'app |

I limiti di una WebView qui non pesano: i suoni partono dalla memoria e non dalla rete, i file si scelgono con il selettore di Android, non servono notifiche. Ciò che un sito non può fare (audio delle altre app, tasto Indietro, colore delle barre, «Salva in», aggiornamento) passa da un ponte con 9 funzioni, in `Ponte.java`.

**Browser dal 2023 in poi** (Chrome 111, Firefox 115, Safari 16.4). Quelli più vecchi vedono un messaggio che dice che cosa aggiornare.

## Che cosa non c'è, di proposito

Account, sincronizzazione dei propri dati tra dispositivi, statistiche d'uso, pubblicità, notifiche, inviti a installare. Il server serve solo alla lobby su più telefoni. Una sincronizzazione futura dovrebbe essere facoltativa e partire dal formato del backup.
