"""Attrezzi per comporre i suoni di Smash!: oscillatori, rumori, filtri, inviluppi, spazi, voci.
Tutto a 44,1 kHz, mono, in virgola mobile. Le parti lente stanno in veloce.c."""
import ctypes, os, subprocess, tempfile
import numpy as np
from scipy import signal

SR = 44100
_QUI = os.path.dirname(os.path.abspath(__file__))
_SO = os.environ.get('VELOCE_SO', os.path.join(tempfile.gettempdir(), 'smash-veloce.so'))
if not os.path.exists(_SO):
    subprocess.run(['gcc', '-O3', '-march=native', '-shared', '-fPIC', '-o', _SO, os.path.join(_QUI, 'veloce.c'), '-lm'], check=True)
_L = ctypes.CDLL(_SO)
_D = ctypes.POINTER(ctypes.c_double)
_p = lambda a: a.ctypes.data_as(_D)
_c = ctypes.c_double


def n(s): return int(round(s * SR))
def t(s): return np.arange(n(s)) / SR
def vuoto(s): return np.zeros(n(s))
def db(x): return 10 ** (x / 20)
def nota(m): return 440 * 2 ** ((m - 69) / 12)
def caso(seme): return np.random.default_rng(seme)
def _arr(x, k): return np.ascontiguousarray(np.broadcast_to(np.asarray(x, dtype=float), (k,)).copy())


# ── Sorgenti ──
def seno(f, s, fase=0.0):
    k = n(s); return np.sin(2 * np.pi * (np.cumsum(_arr(f, k)) / SR + fase))

def _osc(f, s, tipo, pw=0.5, fase=0.0):
    k = n(s); f = _arr(f, k); y = np.empty(k); _L.osc(_p(f), _p(y), k, _c(SR), tipo, _c(pw), _c(fase)); return y

def sega(f, s, fase=0.0): return _osc(f, s, 0, fase=fase)
def quadra(f, s, pw=0.5, fase=0.0): return _osc(f, s, 1, pw, fase)
def triangolo(f, s): return (2 / np.pi) * np.arcsin(seno(f, s))
def rumore(s, seme=1): return caso(seme).normal(0, 0.33, n(s))

def rumore_rosa(s, seme=1):
    k = n(s); X = np.fft.rfft(caso(seme).normal(0, 1, k)); f = np.maximum(np.fft.rfftfreq(k, 1 / SR), 20)
    y = np.fft.irfft(X / np.sqrt(f), k); return y / np.max(np.abs(y))


# ── Inviluppi ──
def curva(punti, s=None):
    """Spezzata: [(secondi, valore), …]"""
    x, y = zip(*punti); return np.interp(t(s if s is not None else x[-1]), x, y)

def esponenziale(da, a, s): return da * (a / da) ** np.linspace(0, 1, n(s))
def decadimento(s, tau, attacco=0.001):
    e = np.exp(-t(s) / tau); k = max(1, n(attacco)); e[:k] *= np.linspace(0, 1, k); return e

def sfuma(x, entra=0.002, esce=0.01):
    y = x.copy(); a, b = min(n(entra), len(y)), min(n(esce), len(y))
    if a: y[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    if b: y[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return y


# ── Filtri ──
def basso(x, f, ordine=2): return signal.sosfilt(signal.butter(ordine, min(f, SR * 0.49), 'low', fs=SR, output='sos'), x)
def alto(x, f, ordine=2): return signal.sosfilt(signal.butter(ordine, f, 'high', fs=SR, output='sos'), x)
def banda(x, a, b, ordine=2): return signal.sosfilt(signal.butter(ordine, [a, min(b, SR * 0.49)], 'band', fs=SR, output='sos'), x)

def _rbj(tipo, f, g, q):
    A, w = 10 ** (g / 40), 2 * np.pi * f / SR; al, c = np.sin(w) / (2 * q), np.cos(w); r = 2 * np.sqrt(A) * al
    if tipo == 'picco': b, a = [1 + al * A, -2 * c, 1 - al * A], [1 + al / A, -2 * c, 1 - al / A]
    elif tipo == 'gravi': b, a = [A * (A + 1 - (A - 1) * c + r), 2 * A * (A - 1 - (A + 1) * c), A * (A + 1 - (A - 1) * c - r)], [A + 1 + (A - 1) * c + r, -2 * (A - 1 + (A + 1) * c), A + 1 + (A - 1) * c - r]
    else: b, a = [A * (A + 1 + (A - 1) * c + r), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - r)], [A + 1 - (A - 1) * c + r, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - r]
    return np.array(b) / a[0], np.array(a) / a[0]

def eq(x, *bande):
    """eq(x, ('picco', 3000, +4, 1), ('gravi', 120, +3, .7), ('acuti', 8000, -2, .7))"""
    for tipo, f, g, q in bande: x = signal.lfilter(*_rbj(tipo, f, g, q), x)
    return x

def svf(x, fc, q=0.7, modo='basso'):
    k = len(x); x = np.ascontiguousarray(x, dtype=float); fc, q, y = _arr(fc, k), _arr(q, k), np.empty(k)
    _L.svf(_p(x), _p(y), _p(fc), _p(q), k, _c(SR), {'basso': 0, 'banda': 1, 'alto': 2}[modo]); return y


# ── Dinamica e colore ──
def comprimi(x, soglia=-18, rapporto=4, attacco=0.003, rilascio=0.08, guadagno=0.0):
    x = np.ascontiguousarray(x, dtype=float); y = np.empty(len(x)); _L.compressore(_p(x), _p(y), len(x), _c(SR), _c(soglia), _c(rapporto), _c(attacco), _c(rilascio), _c(guadagno)); return y

def limita(x, tetto=0.89, avanti=0.003, rilascio=0.06):
    x = np.ascontiguousarray(x, dtype=float); y = np.empty(len(x)); _L.limita(_p(x), _p(y), len(x), _c(SR), _c(tetto), n(avanti), _c(rilascio)); return y

def satura(x, forza=2.0): return np.tanh(x * forza) / np.tanh(forza)
def sbriciola(x, bit=6, passo=4):
    y = np.repeat(x[::passo], passo)[:len(x)]; g = 2 ** (bit - 1); return np.round(y * g) / g


# ── Montaggio ──
def somma(*pezzi):
    """somma((secondi, onda, volume), …): mette ogni pezzo al suo posto."""
    k = max(n(q) + len(x) for q, x, _ in pezzi); y = np.zeros(k)
    for q, x, v in pezzi: a = n(q); y[a:a + len(x)] += x * v
    return y

def sotto(voce, altro, quanto=0.8):
    """Abbassa «altro» mentre «voce» parla: così la parola si capisce anche sopra un'esplosione."""
    e = basso(np.abs(picco(voce)), 25); e = np.clip(e / (0.3 * e.max()), 0, 1); k = max(len(voce), len(altro)); return np.pad(altro, (0, k - len(altro))) * (1 - quanto * np.pad(e, (0, k - len(e))))
def lungo(x, s): k = n(s); return np.pad(x, (0, k - len(x))) if len(x) < k else x[:k]
def picco(x, v=1.0): return x / (np.max(np.abs(x)) + 1e-12) * v


# ── Spazio ──
def stanza(s=1.0, smorza=5000, seme=7, prima=0.012, denso=0.02):
    """Risposta di una stanza: prime riflessioni e una coda di rumore che si scurisce."""
    r = caso(seme); k = n(s); y = r.normal(0, 1, k) * np.exp(-6.9 * t(s)[:k] / s); scuro = basso(y, smorza, 1); m = np.linspace(0, 1, k); y = y * (1 - m) * 0.6 + scuro * (0.4 + m)
    e = np.clip(t(s)[:k] / max(denso, 1e-4), 0, 1); y *= e
    for i in range(9): q = n(prima + r.uniform(0, 0.055)); y[min(q, k - 1)] += r.choice([-1, 1]) * r.uniform(1.5, 4) * np.exp(-i / 5)
    y = alto(y, 150, 1); return y / np.sqrt(np.sum(y ** 2))

def riverbero(x, quanto=0.25, s=1.0, coda=None, **k):
    h = stanza(s, **k); w = signal.fftconvolve(x, h)[:len(x) + n(coda if coda is not None else s)]
    return lungo(x, len(w) / SR) * (1 - quanto * 0.4) + w * quanto * 1.6


# ── Voci ──
def togli_silenzio(x, soglia=0.02, prima=0.004, dopo=0.03):
    e = signal.fftconvolve(np.abs(x), np.ones(n(0.004)) / n(0.004), 'same'); q = np.where(e > soglia * e.max())[0]
    return sfuma(x[max(0, q[0] - n(prima)):q[-1] + n(dopo)], 0.002, 0.015)

def rubber(x, semitoni=0.0, durata=1.0, formanti=False, crisp=True):
    """Intonazione e durata separate, con Rubber Band attraverso ffmpeg. formanti=True: cambia la nota ma non la bocca."""
    if abs(semitoni) < 1e-6 and abs(durata - 1) < 1e-6: return x.copy()
    f = f"rubberband=pitch={2 ** (semitoni / 12):.6f}:tempo={1 / durata:.6f}:pitchq=quality:formant={'preserved' if formanti else 'shifted'}:transients={'crisp' if crisp else 'smooth'}"
    p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'apad=pad_dur=0.2,{f}', '-f', 'f32le', '-'], input=np.asarray(x, np.float32).tobytes(), capture_output=True, check=True)
    y = np.frombuffer(p.stdout, np.float32).astype(float); return y[:n(len(x) / SR * durata + 0.05)]

def ricampiona(x, fattore):
    """Come un nastro più veloce: nota e bocca salgono insieme."""
    k = int(len(x) / fattore); return np.interp(np.arange(k) * fattore, np.arange(len(x)), x)

def vocoder(voce, portante, bande=20, da=90, a=9000, rapido=0.008):
    """La bocca di «voce» sopra il suono di «portante»."""
    k = min(len(voce), len(portante)); v, c = voce[:k], portante[:k]; b = np.geomspace(da, a, bande + 1); y = np.zeros(k)
    for i in range(bande):
        s = signal.butter(2, [b[i], b[i + 1]], 'band', fs=SR, output='sos'); e = np.abs(signal.sosfilt(s, v)); e = basso(e, 1 / (2 * np.pi * rapido), 1); cc = signal.sosfilt(s, c); y += cc / (np.sqrt(np.mean(cc ** 2)) + 1e-6) * e
    return y

def coro(voci, seme=3, larghezza=0.05, stona=0.6, durata=0.06):
    """Tante persone insieme: ognuna un po' in anticipo o in ritardo, con la sua nota."""
    r = caso(seme); return somma(*[(max(0, r.normal(larghezza, larghezza / 2)), rubber(v, r.normal(0, stona), 1 + r.normal(0, durata), True), r.uniform(0.6, 1)) for v in voci])


# ── Misure ──
def _k(x):
    x = eq(x, ('acuti', 1500, 4, 0.7)); return alto(x, 38)

def sonorita(x, finestra=0.4):
    """Sonorità massima su una finestra di 0,4 s, in LUFS (pesata come nella raccomandazione BS.1770)."""
    y = _k(np.pad(x, (0, n(finestra)))) ** 2; m = np.convolve(y, np.ones(n(finestra)) / n(finestra), 'valid') if len(y) < 60000 else signal.fftconvolve(y, np.ones(n(finestra)) / n(finestra), 'valid')
    return -0.691 + 10 * np.log10(np.max(m) + 1e-12)

def dal_telefono(x):
    """Quanto si perde ascoltandolo da un altoparlante piccolo, che sotto i 400 Hz non suona: più è vicino a zero, meglio è."""
    return sonorita(alto(x, 400, 3)) - sonorita(x)

def finisci(x, lufs=-14.0, tetto=0.92, entra=0.0015, esce=0.02):
    """Volume uguale per tutti: porta il suono alla sonorità voluta senza che i picchi si taglino."""
    x = alto(x, 28, 2); x = sfuma(x, entra, esce)
    for _ in range(4): x = limita(x * db(lufs - sonorita(x)), tetto)
    return x
