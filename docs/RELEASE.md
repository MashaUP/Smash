# Pubblicare una versione

## La prima volta

1. **Crea il repository** pubblico `Smash` su GitHub, vuoto, e carica i file di questa cartella nel ramo `main`.
2. **Accendi il sito:** Settings › Pages › Source: **GitHub Actions**. Poi Actions › CI › Run workflow. Dopo qualche minuto il sito è su [mashaup.github.io/Smash](https://mashaup.github.io/Smash/).
3. **Firma dell'app Android:** crea la chiave e i quattro segreti come scritto in [ANDROID.md](ANDROID.md#firma). Fallo prima della prima release: chi installa una versione di prova non può aggiornarla.
4. **Discord:** segreto `DISCORD_WEBHOOK_URL` in Settings › Secrets and variables › Actions. Senza, la release riesce lo stesso e compare un avviso.
5. **Prove su altri sistemi:** Actions › Altri browser › Run workflow (Firefox, Edge su Windows, Safari su Mac). App Android parte da sola a ogni push: guarda che sia verde. Poi prova l'APK su un telefono.
6. Pubblica la release `v1.0.0`.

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

Carica prima i file e pubblica la release subito dopo: tra i due momenti l'app Android vede la versione nuova ma non trova ancora l'APK, e risponde di riprovare tra qualche minuto.

## Che cosa si cambia senza una versione nuova

`links.json`: indirizzi di Ko-fi, Discord, GitHub e delle segnalazioni. Le app li rileggono al massimo ogni 12 ore. `"enabled": false` nasconde un link. Alza `revision`, e lancia `npm run prepara` alla versione seguente per aggiornare anche i valori di riserva dentro l'app.

Tutto il resto dentro `sito/` è una versione nuova: mai due contenuti diversi con lo stesso numero.

## Se qualcosa va storto

| Che cosa succede | Che cosa fare |
| --- | --- |
| CI: «Il sito non è stato pubblicato» | Settings › Pages › Source: GitHub Actions, poi rilancia |
| Release: «Il tag è … ma version.json dice …» | Cancella release e tag, correggi, pubblica di nuovo |
| La release c'è ma manca l'APK | Aspetta tre minuti. Poi Actions › Release › Run workflow con lo stesso tag: sostituisce i file |
| Nella release c'è `Smash-prova.apk` | Manca la chiave: crea i segreti ([ANDROID.md](ANDROID.md#firma)) e rilancia come sopra. Arriva `Smash.apk`, e quello di prova viene tolto |
| App Android è rosso | L'APK c'è lo stesso, se il lavoro `apk` è verde. Che cosa non va sull'emulatore è scritto sotto Annotations |
| L'annuncio non è partito | Actions › Release › Run workflow, spunta «Manda solo l'annuncio» |
| Una versione del sito ha un difetto | Pubblica la correzione con un numero più alto. Tornare ai file di prima con lo stesso numero lascia chi ha già aggiornato con quelli sbagliati |
| L'APK pubblicato ha un difetto | Come sopra. Android non installa una versione con un numero più basso |

## Il sito altrove

`sito/` è una cartella di file fermi: funziona su qualsiasi server **HTTPS**, anche in una sottocartella. Se cambia indirizzo, aggiorna `og:image` in `sito/index.html` e i link in `README.md`. Il servizio deve mandare `sw.js` senza tenerlo in cache a lungo: GitHub Pages lo fa già.
