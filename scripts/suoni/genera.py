"""Compone tutti i suoni di Smash! e li salva in sito/suoni.
Servono: ffmpeg con rubberband e libmp3lame, gcc, e «pip install numpy scipy pyworld».
Per le voci servono anche le registrazioni di partenza (cartella GREZZI): quelle che mancano le fa kokoro.py. Uso: python3 genera.py [nome …]"""
import os, subprocess, sys
import numpy as np
from dsp import *
import effetti as E
import voci as V

FUORI = os.environ.get('SUONI', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../sito/suoni'))
BORDO = 0.08  # le basi hanno un pezzo di sé prima e dopo: così il giro non si sente, qualunque cosa aggiunga il formato MP3

VOCI = 'lui lei profonda gruppo annunciatore robot chip distorta esagerata scoiattolo eco'.split()
MEGA = 'classic arcade meme'.split()
EFFETTI = {
    'fail': E.fail, 'applausi': E.applausi, 'boom': E.boom, 'trombetta': E.trombetta, 'bonk': E.bonk, 'uuuh': E.folla_uuu, 'tada': E.tada, 'battuta': E.battuta, 'grilli': (E.grilli, -21), 'suspense': E.suspense, 'sbagliato': (E.sbagliato, -15), 'giusto': (E.giusto, -16),
    'rullo': E.rullo, 'arbitro': (E.arbitro, -15), 'campanella': (E.campanella, -15), 'boing': E.boing, 'pernacchia': E.pernacchia, 'papera': E.papera, 'pop': E.pop, 'coulisse': (E.coulisse, -16), 'fruscio': (E.fruscio, -16), 'conto': (E.conto, -16), 'vittoria': E.vittoria, 'game-over': (E.game_over, -16),
    'bruh': V.bruh, 'wow': V.wow, 'risate': V.risate, 'grattata': V.grattata,
}
BASI = {'base-festa': E.base_festa, 'base-relax': E.base_relax, 'base-quiz': E.base_quiz, 'base-8bit': E.base_otto_bit}


def salva(nome, y):
    os.makedirs(FUORI, exist_ok=True); f = os.path.join(FUORI, f'{nome}.mp3'); dati = (np.clip(y, -1, 1) * 32767 + caso(1).uniform(-0.5, 0.5, len(y))).astype(np.int16).tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-q:a', '3', '-map_metadata', '-1', '-id3v2_version', '0', '-fflags', '+bitexact', f], input=dati, check=True)
    print(f'{nome:26s} {len(y) / SR:5.2f} s  {sonorita(y):6.1f} LUFS  picco {np.abs(y).max():.2f}  telefono {dal_telefono(y):5.1f}  {os.path.getsize(f) / 1024:5.1f} KB', flush=True)


def tutti():
    for q in ('smash', 'pass'):
        for v in VOCI: yield f'{q}-{v}', lambda q=q, v=v: finisci(getattr(V, v)(q), -14)
        for m in MEGA: yield f'mega-{q}-{m}', lambda q=q, m=m: finisci(getattr(V, f'mega_{m}')(q), -11.5, 0.95)
    for k, f in EFFETTI.items(): f, vol = f if isinstance(f, tuple) else (f, -14); yield k, lambda f=f, vol=vol: finisci(f(), vol)
    for k, f in BASI.items():
        def base(f=f): y = f()[0]; y = limita(y * db(-17 - sonorita(y)), 0.9); b = n(BORDO); return np.concatenate([y[-b:], y, y[:b]])
        yield k, base


if __name__ == '__main__':
    voluti = set(sys.argv[1:])
    for nome, f in tutti():
        if not voluti or nome in voluti: salva(nome, f())
