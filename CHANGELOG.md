# Novità

Le versioni seguono la forma `x.y.z`: il primo numero cambia quando qualcosa smette di essere compatibile, il secondo quando arriva una funzione, il terzo per le correzioni. Per ogni versione c'è scritto se i dati salvati cambiano forma.

## 1.2.0 — 29 dicembre 2026

**1.2.0** perché arrivano due pagine nuove, e tutto ciò che c'era resta compatibile. Anche la 1.1.1 è stata solo sul sito: chi arriva dalla 1.0.0 trova qui sotto tutte le novità.

**Scarica l'app**
- Una pagina del sito con l'APK preso direttamente dall'ultima release di GitHub: che versione è, di quando, quanto pesa e come si installa. Ha un indirizzo corto da mandare in giro: [mashaup.github.io/Smash/#scarica](https://mashaup.github.io/Smash/#scarica)
- Si apre in cima alle Impostazioni e, sul computer, dal menu di lato, con un QR per passare al telefono. Su iPhone spiega come si aggiunge alla schermata Home
- Se la release è appena uscita e il file non c'è ancora lo dice, invece di portare a una pagina che non esiste. Se GitHub non dice che versione è, il pulsante funziona lo stesso

**Aggiornamenti**
- Una sezione nell'app Android, in cima alle Impostazioni: che versione hai, se ce n'è una nuova, di quando è, quanto pesa e che cosa porta. «Scarica e installa» si segue passo per passo; se qualcosa va storto la pagina dice perché e lascia riprovare. C'è anche sul sito, tra le voci dell'app
- L'app Android annuncia solo ciò che si può installare davvero: guarda la release con il suo APK. Prima guardava un file che cambia appena si caricano i sorgenti, e finché la release non usciva proponeva una versione che non si poteva scaricare

**Corretto**
- **App Android aperta e lasciata subito.** Tornandoci compariva «Qualcosa non ha funzionato», e nel frattempo l'audio restava acceso in sottofondo. *Causa:* Android avvisa la pagina che l'app non è più davanti, e la pagina voleva salvare dati e fermare un audio che non aveva ancora aperto. L'ha scoperto l'emulatore con Android 14. *Correzione:* in quel momento si ricorda solo se si è davanti, e l'audio parte quando ci si torna. Lo stesso errore compariva sul sito premendo `Esc`, o cambiando indirizzo, mentre si apriva

**Da fare per chi pubblica:** niente di nuovo. Le regole di Firebase sono quelle della 1.1.1.

**Dati e permessi Android:** come nella 1.1.1. Qual è l'ultima release adesso lo si chiede a GitHub (`api.github.com`): il sito aprendo «Scarica l'app», l'app Android cercando aggiornamenti.

## 1.1.1 — 29 dicembre 2026

**1.1.1** perché corregge, senza funzioni nuove. La 1.1.0 è stata solo sul sito, per poche ore: chi arriva dalla 1.0.0 trova qui sotto tutte le novità.

**Corretto**
- **Regole del server: tre punti accettavano un testo vuoto, o un percorso, dove serviva un nome.** Una persona poteva scrivere sulla propria scheda una risposta che non esiste (e non votare più), o segnare una falsa «ultima risposta»; l'host poteva passare il ruolo a nessuno e lasciare la lobby senza guida. I voti degli altri e i conti non erano a rischio. *Causa:* per Google cercare un nome vuoto vuol dire «questo punto», che esiste sempre; il motore delle prove lo dava per sbagliato. L'ha scoperto l'emulatore ufficiale. *Correzione:* quei valori devono avere la forma di un nome, e il motore delle prove si comporta come quello di Google

**Cambia**
- I due valori di Firebase stanno in un file solo, `sito/js/config.js`, come in GameNight Show. Prima erano in `links.json` e in una copia dentro l'app

**Da fare per chi pubblica:** le regole sono cambiate e **vanno ripubblicate su Firebase** ([punto 3](docs/RELEASE.md#accendere-la-lobby-su-più-telefoni)).

**Dati e permessi Android:** come nella 1.1.0.

## 1.1.0 — 29 dicembre 2026

Ognuno dal suo telefono. **1.1.0** perché arrivano funzioni nuove e tutto ciò che c'era resta compatibile.

**Lobby su più telefoni**
- Si crea con un nome, si entra con QR, link o codice: fino a 30 persone, anche lontane, dal browser o dall'app Android
- Una Soundboard uguale per tutti, quella dell'host. Il suono parte sul telefono di chi preme
- Se cade la rete si continua a premere: le azioni partono quando torna, e contano una volta sola. Ricaricando si rientra come la stessa persona
- L'host mette in pausa, chiude gli ingressi, toglie e riammette, cambia Soundboard, passa il ruolo. Se sparisce, dopo un minuto può prendere il suo posto un altro

**Classifiche dal vivo**
- Generale, Smash, Pass, Mega Smash, Mega Pass, Smash e Pass, Mega, Soundboard, suoni diversi, e pulsante per pulsante
- Le vedono tutti, solo l'host, o nessuno fino alla fine: si cambia anche a serata iniziata

**Votazioni anonime**
- Domanda e risposte libere, una o più scelte, a tempo o no, con pausa, annullamento, voto modificabile, scelta di chi vota
- Prima della fine si vede solo quanti hanno votato. I risultati compaiono a tutti nello stesso momento

**Reazioni**
- Qualsiasi emoji della tastiera, anche composta, vola sugli schermi con il nome di chi la manda
- Barra rapida con le proprie emoji, che si aggiungono e si tolgono

**Fine della serata**
- Premi assegnati sui numeri veri e sui pulsanti veri della serata, uno alla volta
- Classifiche finali, votazioni, emoji; un'immagine da condividere e, se l'host vuole, un link
- Il riepilogo resta sul telefono di chi c'era, anche senza rete

**Cambia**
- In Gruppo la lobby su più telefoni sta in cima; sotto ci sono A turni e Lobby, uguali a prima
- La pagina Privacy dice che cosa arriva al server, e quando

**Corretto**
- Con Firefox dal 115 al 124 un pulsante con un'emoji come icona impediva all'app di leggere i dati. L'app chiedeva al browser una funzione che lì non c'era: adesso riconosce le emoji da sola
- Su un telefono affaticato due tocchi svelti sulla stessa voce potevano fare due volte la stessa cosa, per esempio due copie di una Soundboard: la finestra restava viva per un attimo dopo essersi chiusa. E due tocchi su «Sposta avanti» potevano valere uno
- Cambiando solo `links.json` il lavoro CI diventava rosso, anche se la guida diceva che bastava quello. Il controllo pretendeva che cambiassero anche i valori di riserva dentro l'app: adesso accetta che si aggiornino con la versione dopo

**Da fare per chi pubblica:** la lobby si accende una volta sola su Firebase: pubblicare le regole e permettere gli ingressi anonimi ([punti 3 e 4](docs/RELEASE.md#accendere-la-lobby-su-più-telefoni)). Fino ad allora il resto funziona come prima.

**Dati:** schema 1, con un documento in più (`online`). Nessuna conversione: i backup passano da una versione all'altra in entrambi i sensi, e la 1.0.0 ignora ciò che non conosce.

**Permessi Android:** gli stessi. La rete serve anche alla lobby su più telefoni.

## 1.0.0 — 28 dicembre 2026

Prima versione. **1.0.0** perché è completa e usabile da tutti: non ci sono versioni precedenti da aggiornare.

**Home**
- Smash e Pass: tre pacchetti (Classic, Arcade, Meme), undici voci per ciascuno, scelte separatamente, con anteprima e ritorno alla voce di serie
- Voce a caso, tra quelle che vuoi, senza ripetere due volte la stessa
- Mega Smash e Mega Pass tenendo premuto, con durata regolabile; oppure con due tasti a parte, oppure spenti
- Contatori con percentuali, ultime azioni e azzeramento con conferma

**Soundboard**
- 28 effetti e 4 basi che si ripetono, in due Soundboard pronte da modificare
- Più Soundboard, più pagine da sfogliare con il dito, tre dimensioni dei pulsanti
- Nome, icona, emoji, colore, suono e ordine di ogni pulsante; Stop che ferma tutto, coda compresa
- Audio tuoi: MP3, WAV, OGG, M4A, FLAC e gli altri che il browser sa leggere

**In gruppo**
- A turni, anche con voto segreto, con correzioni e riepilogo
- Lobby con classifica in tempo reale, pareggi, annullamento, correzione, pausa e ripresa

**Tutto il resto**
- Quattro temi, uso senza rete, installazione dal browser, aggiornamenti senza perdere dati
- App Android con le stesse funzioni, che si aggiorna controllando impronta e firma
- Backup e ripristino in un file ZIP, pagina Privacy, report diagnostico senza dati personali

**Dati:** schema 1, il primo. Nessuna conversione.

**Permessi Android:** vibrazione, rete, installazione degli aggiornamenti ([perché](docs/ANDROID.md#permessi)).
