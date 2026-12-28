"""Le registrazioni di partenza delle voci, fatte con Kokoro-82M: un modello aperto (Apache 2.0) che pronuncia fonemi con voci sintetiche.

Il modello non sta nel repository. In una cartella, indicata dalla variabile KOKORO, servono:
  modello.onnx      https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX  (file onnx/model.onnx, SHA-256 qui sotto)
  voices/*.bin      dallo stesso posto, cartella voices/
e poi `pip install onnxruntime kokoro-onnx` (il secondo solo per l'elenco dei fonemi).
genera.py chiama da solo parla() per ogni registrazione che manca in GREZZI. A mano: python3 kokoro.py "smˈæʃ!" am_fenrir prova.wav"""
import hashlib, importlib.util, json, os, subprocess, sys
import numpy as np

CARTELLA = os.environ.get('KOKORO', ''); IMPRONTA = 'fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478'; _sessione = _fonemi = None

def _prepara():
    global _sessione, _fonemi
    if _sessione: return
    m = os.path.join(CARTELLA, 'modello.onnx')
    if not CARTELLA or not os.path.exists(m): sys.exit('Manca una registrazione di partenza, e per farla serve il modello Kokoro: leggi in cima a scripts/suoni/kokoro.py.')
    if hashlib.sha256(open(m, 'rb').read()).hexdigest() != IMPRONTA: sys.exit('modello.onnx non è quello con cui sono state fatte le voci (SHA-256 diverso): il risultato cambierebbe.')
    import onnxruntime as ort
    _fonemi = json.load(open(os.path.join(os.path.dirname(importlib.util.find_spec('kokoro_onnx').origin), 'config.json')))['vocab']; _sessione = ort.InferenceSession(m, providers=['CPUExecutionProvider'])

def parla(fonemi, voce, vel=1.0):
    """Un'onda a 24.000 campioni al secondo."""
    _prepara(); ignoti = [c for c in fonemi if c not in _fonemi]; assert not ignoti, f'fonemi sconosciuti: {ignoti}'; ids = [_fonemi[c] for c in fonemi]
    stile = np.fromfile(os.path.join(CARTELLA, 'voices', f'{voce}.bin'), dtype=np.float32).reshape(-1, 256)[min(len(ids), 509)][None]
    return _sessione.run(None, {'input_ids': np.array([[0, *ids, 0]], dtype=np.int64), 'style': stile, 'speed': np.array([vel], dtype=np.float32)})[0][0].astype(np.float64)

if __name__ == '__main__':
    y = parla(sys.argv[1], sys.argv[2]); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f64le', '-ar', '24000', '-ac', '1', '-i', '-', sys.argv[3]], input=y.tobytes(), check=True)
