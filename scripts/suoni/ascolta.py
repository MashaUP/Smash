"""La parola si capisce? Un riconoscitore vocale ascolta i file finiti e sceglie tra quaranta parole che si somigliano (smash, mash, pass, past, gas…).
Serve quando si aggiunge o si cambia una voce. Non sostituisce un orecchio: dice solo se la parola c'è, non se il suono piace.

Il modello (Moonshine tiny, inglese, MIT) non sta nel repository. In una cartella, indicata dalla variabile MOONSHINE, servono:
  encoder_model.onnx, decoder_model_merged.onnx   dal pacchetto npm @moonshine-ai/moonshine-js 0.1.29, cartella dist/model/tiny/quantized
  tokenizer.json                                  dal pacchetto PyPI useful-moonshine-onnx, cartella moonshine_onnx/assets
e poi `pip install onnxruntime "tokenizers<1"`. Uso: python3 ascolta.py [pezzi del nome …]"""
import os, subprocess, sys
import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

QUI = os.path.dirname(os.path.abspath(__file__)); MODELLO = os.environ.get('MOONSHINE') or sys.exit('Manca la variabile MOONSHINE: leggi in cima a scripts/suoni/ascolta.py.')
PAROLE = 'smash pass mash bash past path mass sash smooth space slash stash class glass pause boss trash crash ash splash match bus grass brass gas wow bruh pack bag bad pants paz pest perhaps mesh smack smashed snatch smart small'.split()
bocca, penna = (ort.InferenceSession(os.path.join(MODELLO, f'{f}.onnx'), providers=['CPUExecutionProvider']) for f in ('encoder_model', 'decoder_model_merged')); segni = Tokenizer.from_file(os.path.join(MODELLO, 'tokenizer.json'))
VUOTO = {x.name: np.zeros((0, 8, 1, 36), np.float32) for x in penna.get_inputs() if x.name.startswith('past')}


def ascolta(file):
    y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', file, '-f', 'f32le', '-ar', '16000', '-ac', '1', '-'], stdout=subprocess.PIPE, check=True).stdout, np.float32)
    y = np.concatenate([np.zeros(3200, np.float32), y, np.zeros(4800, np.float32)])[None]; return bocca.run(None, {'input_values': (y / (np.abs(y).max() + 1e-9) * 0.7).astype(np.float32)})[0]

def punti(sentito, testo):
    """Quanto è probabile che qualcuno abbia detto proprio questo (logaritmo: più è vicino a zero, meglio è)."""
    parole = segni.encode(testo, add_special_tokens=False).ids; z = penna.run(None, {'input_ids': np.array([[1, *parole]], np.int64), 'encoder_hidden_states': sentito, 'use_cache_branch': np.array([False]), **VUOTO})[0][0]
    z = z - z.max(-1, keepdims=True); z -= np.log(np.exp(z).sum(-1, keepdims=True)); return float(sum(z[i, p] for i, p in enumerate([*parole, 2])))

def classifica(file, prima=''):
    s = ascolta(file); return sorted(((max(punti(s, prima + x + f) for x in (p, p.capitalize()) for f in ('', '.', '!')), p) for p in PAROLE), reverse=True)


if __name__ == '__main__':
    voci = [(f'{q}-{v}', q, '') for q in ('smash', 'pass') for v in 'lui lei profonda gruppo annunciatore robot distorta esagerata scoiattolo eco'.split()] + [(f'mega-{q}-{v}', q, '' if v == 'meme' else 'Mega ') for q in ('smash', 'pass') for v in 'classic arcade meme'.split()]; male = 0
    for nome, giusta, prima in voci:
        if sys.argv[1:] and not any(x in nome for x in sys.argv[1:]): continue
        r = classifica(os.path.join(QUI, '../../sito/suoni', f'{nome}.mp3'), prima); posto = [p for _, p in r].index(giusta) + 1; male += posto > 1
        print(f"{nome:20s} {'ok' if posto == 1 else f'{posto}º posto':10s} {', '.join(p for _, p in r[:4])}", flush=True)
    sys.exit(f'{male} da rivedere.' if male else 0)
