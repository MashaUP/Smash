# App Android

La stessa app del sito, con gli stessi file, dentro un guscio di cinque classi Java. Funziona senza rete dal primo avvio. Perché è fatta così: [ARCHITECTURE.md](ARCHITECTURE.md#scelte-e-perché).

**Stato, 28 dicembre 2026.** GitHub costruisce l'APK, che supera i controlli sul file e, su un emulatore con Android 15, tutte le prove. Con Android 11 e 14 una prova è fallita: [perché, e che cosa è cambiato](TEST_PLAN.md#sui-server-di-github). **Non è mai stato aperto su un telefono vero:** la prima cosa da fare è [provarlo](#provarlo-su-un-telefono).

Serve Android 8.0 o più recente, con «Android System WebView» 111 o più recente (marzo 2023): si aggiorna da solo dal Play Store. Con una versione più vecchia l'app dice che cosa aggiornare.

## Avere l'APK senza installare niente

**A ogni push** su `main` GitHub costruisce l'APK da solo, in mezzo minuto:

1. Nel repository apri **Actions › App Android** e scegli il lavoro più in alto.
2. Sotto **Artifacts** tocca `Smash-prova.apk` (`Smash.apk`, se c'è la tua chiave). È il file così com'è, senza zip: dal telefono si scarica e si apre. Serve aver fatto l'accesso a GitHub; dopo 30 giorni il file sparisce.

Intanto tre emulatori, con Android 11, 14 e 15, provano l'app e lasciano le schermate da guardare. Se qualcosa non va, il motivo è scritto nella stessa pagina, sotto **Annotations**. `app-android` è lo stesso APK con la sua impronta: serve agli altri lavori.

**Con una release** l'APK e la sua impronta SHA-256 finiscono da soli tra i file della release, due o tre minuti dopo averla pubblicata.

Senza la tua chiave esce `Smash-prova.apk`: si installa, ma ogni costruzione ha una firma diversa. **Per passare alla seguente bisogna disinstallarla**, e i dati si perdono se prima non salvi un backup. Prima di distribuire l'app crea la chiave.

## Firma

Android accetta un aggiornamento solo se ha la stessa firma della versione installata. La chiave si crea una volta e si conserva per sempre: se la perdi, chi ha l'app deve disinstallarla per avere la versione nuova.

**1. Crea la chiave** sul tuo computer. `keytool` è dentro qualsiasi Java, anche quello di Android Studio (cartella `jbr/bin`).

```bash
keytool -genkeypair -v -keystore smash.jks -alias smash -keyalg RSA -keysize 4096 -validity 10000
```

Chiede una password e un nome. Conserva file e password in un posto sicuro, fuori dal repository.

**2. Trasformala in testo.** Su Windows, in PowerShell (finisce negli appunti):

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\smash.jks")) | Set-Clipboard
```

Su Mac o Linux: `base64 < smash.jks | tr -d '\n'`

**3. Mettila nei segreti** del repository: Settings › Secrets and variables › Actions › New repository secret.

| Segreto | Valore |
| --- | --- |
| `ANDROID_KEYSTORE_B64` | Il testo del passo 2 |
| `ANDROID_KEYSTORE_PASSWORD` | La password |
| `ANDROID_KEY_ALIAS` | `smash` |
| `ANDROID_KEY_PASSWORD` | Solo se la chiave ha una password sua. Con il comando qui sopra non serve |

Da qui in poi esce `Smash.apk`. I file `.jks` sono esclusi da git, e `npm run check` si ferma se ne trova uno.

Chi ha installato una versione di prova: Impostazioni › Salva un backup, disinstalla, installa quella firmata, ripristina.

## Installarla

1. Sul telefono scarica `Smash.apk` e aprilo.
2. La prima volta Android chiede di permettere le installazioni da quel browser: è normale per un'app fuori dal Play Store. Dopo puoi togliere il permesso.
3. Play Protect può avvisare che non conosce chi l'ha fatta.

## Aggiornamenti

L'app guarda da sola se è uscita una versione nuova, al massimo ogni 12 ore: compare un puntino su Impostazioni, mai un avviso sopra ciò che stai facendo.

Impostazioni › Cerca aggiornamento mostra versione installata, versione nuova e novità; premendo «Scarica e installa» prende l'APK dalla release e controlla, in quest'ordine:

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
| `INTERNET` | Versione, link, aggiornamenti | Funziona tutto il resto |
| `REQUEST_INSTALL_PACKAGES` | Consegnare ad Android l'aggiornamento che hai chiesto | Si aggiorna a mano |

Nessuno di questi mostra una richiesta all'avvio. Per importare un audio si usa il selettore di Android: niente accesso ai file.

## Provarlo su un telefono

Con il debug USB acceso e il telefono collegato:

```bash
npm run test:telefono -- dist/Smash-prova.apk --foto schermate
```

Installa, apre, tocca, tiene premuto, gira lo schermo, chiude, riapre, spegne la rete, e guarda che non ci siano errori. Se Smash! è già installata si ferma: la prova cancella i dati, e va avanti solo con `--cancella`.

A mano, perché nessuna prova automatica lo sente: l'elenco è in [TEST_PLAN.md](TEST_PLAN.md#da-provare-a-mano).

## Costruirlo sul proprio computer

Servono Node 22, un JDK 17 o più recente, e l'Android SDK con una piattaforma e i build-tools ([Android Studio](https://developer.android.com/studio) li installa). Il comando dice che cosa manca.

```bash
npm run apk                # dist/Smash.apk con la tua chiave, altrimenti dist/Smash-prova.apk
npm run apk -- --prova     # sempre con la chiave di prova
npm run test:android       # il codice Java, senza telefono
```

Per firmare in locale: `ANDROID_KEYSTORE_FILE` (percorso del `.jks`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` come variabili d'ambiente.

Niente Gradle: `scripts/apk.mjs` chiama in fila aapt2, javac, d8, zipalign e apksigner, poi rilegge l'APK finito e si ferma se nome, versione, permessi, firma o un solo file delle pagine non tornano.

## Google Play

Non è pronto per il Play Store, che vuole un formato diverso (AAB), un account da sviluppatore a pagamento e nessun aggiornamento fuori dallo store. L'app riconosce già se arriva dal Play Store e in quel caso non scarica APK, ma il pacchetto AAB va ancora preparato, e il permesso `REQUEST_INSTALL_PACKAGES` tolto da quella versione.

## Scelte tecniche

- **`https://localhost/`** è l'indirizzo delle pagine dentro l'app: nessuna richiesta esce, i file arrivano dall'APK. I link esterni si aprono nel browser.
- **`targetSdk` 35.** Con 36 Android smette di avvisare l'app del tasto Indietro nel modo usato qui: per alzarlo va cambiato `onBackPressed`.
- **`allowBackup` spento**: nomi e audio non finiscono nel cloud di Google.
- **Statistiche della WebView spente**, controllo degli indirizzi spento: dentro l'app non si naviga.
- **Se Android chiude il motore della pagina** per mancanza di memoria, l'app lo riapre con i dati salvati. Se succede due volte di fila si ferma e lo dice.
