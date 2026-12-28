# Suoni

Sessanta suoni, tutti originali: 22 voci (11 Smash e 11 Pass), 6 Mega, 28 effetti, 4 basi. In tutto 1,5 MB. Nessun campione preso da film, meme, giochi o raccolte.

## Come sono fatti

| Che cosa | Come |
| --- | --- |
| Voci | Pronunciate da voci sintetiche ([Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), modello aperto, Apache 2.0), poi trasformate con strumenti diversi per ognuna: nota, bocca, vocoder, distorsione, eco, coro |
| 8 bit | Solo onde quadre e rumore, senza parole |
| Effetti e basi | Calcolati da zero: batteria, ottoni, campane, folla, fischietto, applausi mano per mano |

Le voci non sono la stessa registrazione con un filtro diverso: partono da persone sintetiche diverse e passano per lavorazioni diverse.

## Misure

- **Volume.** Voci ed effetti a −14 LUFS (alcuni effetti acuti o continui un po' più bassi), Mega a −11,5, basi a −17: cambiare voce non fa saltare sulla sedia.
- **Picchi** mai oltre 0,95: niente gracchia.
- **Inizio.** L'app salta da sola il silenzio che il formato MP3 mette in testa.
- **Basi.** Ogni file ha 80 ms di sé prima e dopo, e l'app ripete solo la parte centrale: il giro si chiude senza scatti, qualunque cosa aggiunga il decodificatore.
- **Si capisce la parola?** `scripts/suoni/ascolta.py` fa ascoltare i file a un riconoscitore vocale, che sceglie tra 42 parole simili (smash, mash, pass, past, gas…). Le 20 voci con parole e i 6 Mega vengono tutti riconosciuti al primo posto.

> Le misure non sono un orecchio. Se una voce non ti piace si cambia una riga in `scripts/suoni/voci.py`.

## Rifarli

Servono ffmpeg (con rubberband e libmp3lame), gcc, `pip install numpy scipy pyworld`. Per le voci anche il modello Kokoro: come averlo è scritto in cima a `scripts/suoni/kokoro.py`.

```bash
cd scripts/suoni
python3 genera.py                 # tutti
python3 genera.py boom smash-lui  # solo questi
cd ../.. && npm run prepara
```

Con gli stessi strumenti il risultato è identico byte per byte.

| File | Che cosa c'è |
| --- | --- |
| `dsp.py`, `veloce.c` | Oscillatori, filtri, riverbero, misure di volume |
| `effetti.py` | Effetti e basi |
| `voci.py` | Voci e Mega |
| `kokoro.py` | Le registrazioni di partenza |
| `ascolta.py` | La parola si capisce? |
| `genera.py` | Mette insieme tutto e scrive gli MP3 |

## Aggiungere una voce, un effetto o un pacchetto

1. Metti gli MP3 in `sito/suoni/`. Solo suoni tuoi o con una licenza che permette di distribuirli: se la licenza chiede una citazione, va in `sito/licenze.txt`.
2. In `sito/js/nucleo/catalogo.js` aggiungi una riga per suono in `SUONI`: nome e nota; per la Soundboard anche icona e colore.
3. Per una voce: aggiungi il suono all'elenco `smash`, `pass`, `megaSmash` o `megaPass` di un pacchetto. Per un pacchetto nuovo: una voce in `PACCHETTI`. Il primo suono di ogni elenco è quello di serie.
4. `npm run prepara`, poi `npm run check`: si ferma se un suono non ha il file, o un file non ha il suono.

Elenchi, anteprime, voce a caso, uso senza rete e app Android lo trovano da soli.
