# Pubblicare una versione

## La prima volta

1. **Crea il repository** pubblico `Smash` su GitHub, vuoto, e carica i file di questa cartella nel ramo `main`.
2. **Accendi il sito:** Settings › Pages › Source: **GitHub Actions**. Poi Actions › CI › Run workflow. Dopo qualche minuto il sito è su [mashaup.github.io/Smash](https://mashaup.github.io/Smash/).
3. **Firma dell'app Android:** niente da fare, la chiave è già nel repository ([perché](ANDROID.md#firma)).
4. **Discord:** segreto `DISCORD_WEBHOOK_URL` in Settings › Secrets and variables › Actions. Senza, la release riesce lo stesso e compare un avviso.
5. **Prove su altri sistemi:** Actions › Altri browser › Run workflow (Firefox, Edge su Windows, Safari su Mac). App Android parte da sola a ogni push: guarda che sia verde. Poi prova l'APK su un telefono.
6. Pubblica la release.

## Accendere la lobby su più telefoni

Funziona come in GameNight Show: un progetto Firebase, e i suoi valori in un file di configurazione del sito. Il progetto c'è, con il database in Belgio, ed è scritto in `sito/js/config.js`. **Perché le lobby si aprano servono ancora i punti 3 e 4**, una volta sola. Se ne manca uno, premendo «Crea» l'app dice quale. Tutto il resto di Smash! funziona comunque.

Gli altri punti servono a chi vuole un server suo: una decina di minuti, un account Google. Il piano gratuito basta e non chiede carte di credito.

1. **Progetto.** Su [console.firebase.google.com](https://console.firebase.google.com/) crea un progetto, per esempio `smash`. Google Analytics: **no**, non serve e raccoglierebbe dati.
2. **Database.** Databases & Storage › Realtime Database › Create database. Posizione: **Belgium (europe-west1)**, e scegli bene: dopo non si cambia. Modalità: **Locked mode**.
3. **Regole.** Nella stessa pagina, scheda **Rules**: cancella tutto, incolla il contenuto di [`firebase/database.rules.json`](../firebase/database.rules.json), Publish.
4. **Ingressi anonimi.** Security › Authentication › Get started › Sign-in method › **Anonymous** › Enable › Save.
5. **I due valori.** Ingranaggio › Project settings › General › Your apps › icona `</>` (Web): dai un nome, senza Hosting. In «Config» trovi `apiKey` e `databaseURL`.
6. **Nel repository.** Scrivili in `sito/js/config.js`. È un file del sito, quindi è una versione nuova: [Ogni volta](#ogni-volta). Se uno dei due valori non va, `npm run check` si ferma e dice perché; vuoti tutti e due, la lobby resta spenta.
7. **Prova** con due telefoni: ricarica la pagina, Gruppo › Crea una lobby, l'altro inquadra il QR.

La chiave non è un segreto e può stare in un repository pubblico ([perché](../SECURITY.md#lidentità-anonima-e-la-chiave)). Se GitHub avvisa di aver trovato una «Google API Key», è lei ed è normale: scheda Security and quality › Secret scanning › apri l'avviso › **Close as** › Won't fix › Close alert. Per sicurezza in più, su [Google Cloud](https://console.cloud.google.com/apis/credentials) apri «Browser key» › Application restrictions › Websites, e aggiungi `https://mashaup.github.io/*` e `https://localhost/*`: il secondo serve all'app Android.

**Quando cambiano le regole** (lo dice il CHANGELOG) vanno ripubblicate: punto 3, da capo. Prima guarda che in Actions il lavoro **Regole** sia verde: le prova sull'emulatore ufficiale di Google.

### I limiti del piano gratuito

100 persone collegate insieme, contando tutte le lobby; 10 GB al mese scaricati; 1 GB conservato. Una serata in dieci con mille pressioni a testa sta attorno ai 30 MB (calcolo, non misura). Oltre i 100 Firebase rifiuta gli altri; finiti i 10 GB [ferma il database fino al mese dopo](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans), e l'app dice che il server non risponde. Nessun addebito, finché il progetto resta sul piano **Spark**. Quanto si usa: Realtime Database › Usage.

Le lobby scadute le cancella la prima persona che ne crea una nuova. Per svuotare tutto a mano: Realtime Database › Data, elimina `stanze`.

## Ogni volta

1. Decidi il numero: correzione → terzo, funzione nuova → secondo, dati o compatibilità che cambiano → primo.
2. Scrivilo in **`version.json`**: comanda lui. Aggiorna anche la data, le novità (le legge l'app) e `minAndroid` se cambia. Poi `package.json` e `package-lock.json`: `npm version x.y.z --no-git-tag-version`.
3. Aggiungi la sezione in [CHANGELOG.md](../CHANGELOG.md), con lo schema dei dati e i permessi Android se cambiano.
4. Prepara e prova:

   ```bash
   npm run prepara
   npm test
   npm run test:android
   npm run test:e2e
   npm run package      # dist/Smash_GitHub.zip, con dentro tutto il repository
   ```

5. Carica i file su `main`. Il lavoro CI ripete le prove e pubblica il sito: **la versione nuova del sito è già in linea qui**, senza aspettare la release. Il lavoro App Android costruisce l'APK, da provare prima di pubblicarlo.
6. Su GitHub: Releases › Draft a new release, tag `vx.y.z`, titolo e testo brevi, Publish. Il lavoro Release controlla che il tag sia la versione, rifà le prove, costruisce l'APK, lo allega con la sua impronta e lo annuncia su Discord.

Carica prima i file e pubblica la release subito dopo. Dalla 1.2.0 l'app Android e la pagina «Scarica l'app» guardano l'ultima release: finché non pubblichi quella nuova danno la versione di prima. Le app fino alla 1.1 guardano invece i file su `main`: annunciano subito la versione nuova, e finché la release non c'è rispondono di riprovare tra qualche minuto.

## Che cosa si cambia senza una versione nuova

`links.json`: indirizzi di Ko-fi, Discord, GitHub e delle segnalazioni. Alza `revision` e carica solo quel file. Le app lo rileggono al massimo ogni 12 ore. `"enabled": false` nasconde un link; su `android` spegne la pagina «Scarica l'app», che dall'indirizzo `…/releases/latest` ricava quello dell'APK. Dentro l'app ci sono valori di riserva, per quando GitHub non risponde: si aggiornano con la versione seguente, lanciando `npm run prepara`.

Tutto il resto dentro `sito/` è una versione nuova: mai due contenuti diversi con lo stesso numero.

## Se qualcosa va storto

| Che cosa succede | Che cosa fare |
| --- | --- |
| CI: «Il sito non è stato pubblicato» | Settings › Pages › Source: GitHub Actions, poi rilancia |
| CI: il lavoro `browser` è rosso | Quale prova, dove e perché sta scritto sotto Annotations. Il sito si pubblica lo stesso, se `controlli` è verde |
| Release: «Il tag è … ma version.json dice …» | Cancella release e tag, correggi, pubblica di nuovo |
| La release c'è ma manca l'APK | Aspetta tre minuti. Poi Actions › Release › Run workflow con lo stesso tag: sostituisce i file |
| App Android è rosso | L'APK c'è lo stesso, se il lavoro `apk` è verde. Che cosa non va sull'emulatore è scritto sotto Annotations |
| L'annuncio non è partito | Actions › Release › Run workflow, spunta «Manda solo l'annuncio» |
| «Il server rifiuta le lobby» | Le regole mancano o sono di una versione prima: punto 3 di [Accendere la lobby](#accendere-la-lobby-su-più-telefoni) |
| «Il server non accetta ingressi anonimi» | Ingressi anonimi spenti: punto 4 della stessa sezione |
| «Il server non riconosce Smash!» | `apiKey` sbagliata, oppure le restrizioni della chiave non comprendono il sito o `https://localhost/*` |
| Una versione del sito ha un difetto | Pubblica la correzione con un numero più alto. Tornare ai file di prima con lo stesso numero lascia chi ha già aggiornato con quelli sbagliati |
| L'APK pubblicato ha un difetto | Come sopra. Android non installa una versione con un numero più basso |

## Il sito altrove

`sito/` è una cartella di file fermi: funziona su qualsiasi server **HTTPS**, anche in una sottocartella. Se cambia indirizzo, aggiorna `og:image` in `sito/index.html`, `site` in `links.json` (è il link degli inviti che partono dall'app Android), le restrizioni della chiave di Firebase e i link in `README.md`. Il servizio deve mandare `sw.js` senza tenerlo in cache a lungo: GitHub Pages lo fa già.
