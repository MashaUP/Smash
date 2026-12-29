# App Android

La stessa app del sito, con gli stessi file, dentro un guscio di cinque classi Java. Funziona senza rete dal primo avvio. Perché è fatta così: [ARCHITECTURE.md](ARCHITECTURE.md#scelte-e-perché).

**Stato, 28 dicembre 2026.** GitHub costruisce l'APK a ogni push e lo prova su emulatori con Android 11, 14 e 15: [com'è andata](TEST_PLAN.md#sui-server-di-github). **Non è mai stato aperto su un telefono vero:** la prima cosa da fare è [provarlo](#provarlo-su-un-telefono).

Serve Android 8.0 o più recente, con «Android System WebView» 111 o più recente (marzo 2023): si aggiorna da solo dal Play Store. Con una versione più vecchia l'app dice che cosa aggiornare.

## Avere l'APK senza installare niente

**A ogni push** su `main` GitHub costruisce l'APK da solo, in mezzo minuto:

1. Nel repository apri **Actions › App Android** e scegli il lavoro più in alto.
2. Sotto **Artifacts** tocca `Smash.apk`. È il file così com'è, senza zip: dal telefono si scarica e si apre, e si installa sopra quello di prima. Serve aver fatto l'accesso a GitHub; dopo 30 giorni il file sparisce.

Intanto tre emulatori, con Android 11, 14 e 15, provano l'app e lasciano le schermate da guardare. Se qualcosa non va, il motivo è scritto nella stessa pagina, sotto **Annotations**. `app-android` è lo stesso APK con la sua impronta: serve agli altri lavori.

**Con una release** l'APK e la sua impronta SHA-256 finiscono da soli tra i file della release, due o tre minuti dopo averla pubblicata. Da lì lo prende la pagina [Scarica l'app](https://mashaup.github.io/Smash/#scarica) del sito, sempre all'indirizzo `https://github.com/MashaUP/Smash/releases/latest/download/Smash.apk`.

## Firma

Android accetta un aggiornamento solo se ha la stessa firma della versione installata.

**Non c'è niente da preparare.** Ogni APK è firmato con la chiave in `android/keystore/smash-pubblica.jks`, sempre la stessa, come in GameNight Show: una versione nuova si installa sopra quella vecchia e i dati restano. La chiave non va cambiata: `npm run apk` si ferma se la firma non è quella.

**È pubblica, di proposito.** Chiunque può usarla per firmare un APK che Android scambia per un aggiornamento di Smash!. Per questo l'app va presa solo dalle [release](https://github.com/MashaUP/Smash/releases) di questo repository. La pagina «Aggiornamenti» fa già così, e controlla anche l'impronta.

**Se un giorno vuoi una chiave solo tua:**

```bash
keytool -genkeypair -v -keystore smash.jks -alias smash -keyalg RSA -keysize 4096 -validity 10000
```

Poi mettila nei segreti del repository (Settings › Secrets and variables › Actions). GitHub la usa al posto di quella pubblica.

| Segreto | Valore |
| --- | --- |
| `ANDROID_KEYSTORE_B64` | Il file in base64: `base64 < smash.jks`, oppure in PowerShell `[Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\smash.jks"))` |
| `ANDROID_KEYSTORE_PASSWORD` | La password |
| `ANDROID_KEY_ALIAS` | `smash` |

Chi ha già l'app deve disinstallarla una volta: prima Impostazioni › Salva un backup, poi Ripristina. Conserva file e password: se li perdi si ricomincia da capo. `npm run check` si ferma se nel repository compare una chiave diversa da quella pubblica.

## Installarla

1. Sul telefono apri [mashaup.github.io/Smash/#scarica](https://mashaup.github.io/Smash/#scarica), premi «Scarica l'APK» e apri il file. Il browser può avvisare che è dannoso: lo fa con ogni app fuori dal Play Store.
2. La prima volta Android chiede di permettere le installazioni da quel browser: è normale per un'app fuori dal Play Store. Dopo puoi togliere il permesso.
3. Play Protect può avvisare che non conosce chi l'ha fatta.

## Aggiornamenti

L'app guarda da sola se è uscita una versione nuova, al massimo ogni 12 ore: compare un puntino su Impostazioni, mai un avviso sopra ciò che stai facendo. Conta l'ultima release di GitHub con il suo APK, non i file su `main`: finché la release non c'è, l'app non annuncia niente.

Impostazioni › Aggiornamenti mostra versione installata, versione nuova, data, peso e novità. Premendo «Scarica e installa» prende l'APK dalla release, dice a che punto è, e controlla, in quest'ordine:

1. che arrivi da GitHub su una connessione cifrata;
2. che l'impronta SHA-256 sia quella pubblicata;
3. che sia Smash!, e più nuova di quella installata;
4. che la firma sia la stessa.

Poi lo consegna ad Android, che chiede conferma. Mai in silenzio. Se qualcosa non torna il file si butta e l'app dice perché. I dati restano.

`versionCode` si ricava dalla versione: 1.4.2 → 10402. Secondo e terzo numero arrivano a 99.

## Permessi

| Permesso | Perché | Senza |
| --- | --- | --- |
| `VIBRATE` | Vibrazione dei pulsanti | Non vibra |
| `INTERNET` | Versione, link, aggiornamenti, lobby su più telefoni | Funziona tutto il resto |
| `REQUEST_INSTALL_PACKAGES` | Consegnare ad Android l'aggiornamento che hai chiesto | Si aggiorna a mano |

Nessuno di questi mostra una richiesta all'avvio. Per importare un audio si usa il selettore di Android: niente accesso ai file.

## Provarlo su un telefono

Con il debug USB acceso e il telefono collegato:

```bash
npm run test:telefono -- dist/Smash.apk --foto schermate
```

Installa, apre, tocca, tiene premuto, gira lo schermo, chiude, riapre, spegne la rete, e guarda che non ci siano errori. Se Smash! è già installata si ferma: la prova cancella i dati, e va avanti solo con `--cancella`.

A mano, perché nessuna prova automatica lo sente: l'elenco è in [TEST_PLAN.md](TEST_PLAN.md#da-provare-a-mano).

## Costruirlo sul proprio computer

Servono Node 22, un JDK 17 o più recente, e l'Android SDK con una piattaforma e i build-tools ([Android Studio](https://developer.android.com/studio) li installa). Il comando dice che cosa manca.

```bash
npm run apk                # dist/Smash.apk
npm run test:android       # il codice Java, senza telefono
```

Per firmare con una chiave tua: `ANDROID_KEYSTORE_FILE` (percorso del `.jks`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` come variabili d'ambiente.

Niente Gradle: `scripts/apk.mjs` chiama in fila aapt2, javac, d8, zipalign e apksigner, poi rilegge l'APK finito e si ferma se nome, versione, permessi, firma o un solo file delle pagine non tornano.

## Google Play

Non è pronto per il Play Store, che vuole un formato diverso (AAB), un account da sviluppatore a pagamento e nessun aggiornamento fuori dallo store. L'app riconosce già se arriva dal Play Store e in quel caso non scarica APK, ma il pacchetto AAB va ancora preparato, e il permesso `REQUEST_INSTALL_PACKAGES` tolto da quella versione.

## Scelte tecniche

- **`https://localhost/`** è l'indirizzo delle pagine dentro l'app: nessuna richiesta esce, i file arrivano dall'APK. I link esterni si aprono nel browser.
- **`targetSdk` 35.** Con 36 Android smette di avvisare l'app del tasto Indietro nel modo usato qui: per alzarlo va cambiato `onBackPressed`.
- **`allowBackup` spento**: nomi e audio non finiscono nel cloud di Google.
- **Statistiche della WebView spente**, controllo degli indirizzi spento: dentro l'app non si naviga.
- **Se Android chiude il motore della pagina** per mancanza di memoria, l'app lo riapre con i dati salvati. Se succede due volte di fila si ferma e lo dice.
