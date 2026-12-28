"""Le voci di Smash!: parole pronunciate da Kokoro-82M (voci sintetiche, Apache 2.0) e poi trasformate qui.
Le registrazioni di partenza si rifanno con kokoro.py; stanno in GREZZI e non nel repository."""
import hashlib, json, os
import numpy as np
import pyworld
from scipy import signal
from dsp import *
import effetti as E

GREZZI = os.environ.get('GREZZI', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'grezzi'))


def grezzo(fonemi, voce, vel=1.0):
    k = hashlib.md5(json.dumps([fonemi, voce, vel, None]).encode()).hexdigest()[:12]
    if not os.path.exists(f'{GREZZI}/{k}.npy'): from kokoro import parla; os.makedirs(GREZZI, exist_ok=True); np.save(f'{GREZZI}/{k}.npy', parla(fonemi, voce, vel))
    return signal.resample_poly(np.load(f'{GREZZI}/{k}.npy'), 147, 80)  # da 24.000 a 44.100 campioni al secondo

def _attiva(y, soglia=0.012):
    e = np.maximum(basso(np.abs(y), 45), 0); q = np.where(e > soglia * e.max())[0]; return e, q[0], q[-1]

def _vocali(y, minimo=0.07):
    """I tratti in cui le corde vocali suonano forte: in «Smash! Smash!» sono due."""
    f0, tt = pyworld.harvest(np.ascontiguousarray(y), SR, 60, 450); e = np.interp(tt, np.arange(len(y)) / SR, np.maximum(basso(np.abs(y), 30), 0)); si = (f0 > 0) & (e > 0.12 * e.max()); r, i = [], 0
    while i < len(si):
        if not si[i]: i += 1; continue
        j = i
        while j < len(si) and (si[j] or si[j:j + 6].any()): j += 1
        if tt[j - 1] - tt[i] > minimo: r.append((n(tt[i]), n(tt[j - 1])))
        i = j
    return r

def parola(quale, voce, vel=1.0, volta=0):
    """Una parola presa da «Smash! Smash!» o «Pass! Pass!»: detta due volte viene più decisa che da sola.
    Pass si taglia dove le labbra si chiudono. Smash prende la SH finale della seconda, perché la prima si fonde con la S che segue."""
    y = grezzo({'smash': 'smˈæʃ! smˈæʃ!', 'pass': 'pˈæs! pˈæs!'}[quale], voce, vel); e, a, b = _attiva(y)
    if quale == 'pass':
        d = b - a; m = a + int(d * 0.33) + int(np.argmin(e[a + int(d * 0.33):a + int(d * 0.67)])); y = y[max(0, a - n(0.012)):m] if volta == 0 else y[m:b + n(0.04)]
        _, a, b = _attiva(y); return esplosiva(sfuma(y[max(0, a - n(0.012)):b + n(0.035)], 0.002, 0.025))
    (a1, b1), (a2, b2) = sorted(sorted(_vocali(y), key=lambda q: q[0] - q[1])[:2]); x = n(0.012); r = lambda q: np.sqrt(np.mean(q ** 2)); k = x + n(0.006)
    testa, fine = y[max(0, a - x):b1 + x].copy(), y[b2 - n(0.006):b + n(0.045)] * (r(y[a1:b1]) / r(y[a2:b2])) ** 0.8
    testa[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)); fine[:k] *= np.sin(np.linspace(0, np.pi / 2, k)); return sfuma(somma((0, testa, 1), ((len(testa) - k) / SR, fine, 1)), 0.002, 0.03)

def sola(fonemi, voce, vel): y = grezzo(fonemi, voce, vel); e, a, b = _attiva(y); return sfuma(y[max(0, a - n(0.012)):b + n(0.05)], 0.002, 0.04)

def esplosiva(y, forza=0.5):
    """Rinforza la P: uno scoppio di labbra e un filo d'aria prima della vocale."""
    p = np.max(np.abs(y)); s = 0.055; aria = banda(rumore(s, 77), 700, 5200) * curva([(0, 0.9), (0.006, 0.35), (0.04, 0.3), (0.055, 0)]); botto = basso(rumore(s, 78), 1300) * decadimento(s, 0.0045, 0.0004) * 2.2
    k = lungo(picco(aria + botto) * forza * p, len(y) / SR); return y + k


# ── Cambiare la voce: nota, bocca, tempo e fiato si muovono separatamente (WORLD) ──
def rifai(y, nota_=lambda x: 0 * x, bocca=1.0, tempo=None, fiato=0.0, fissa=None):
    """nota_: semitoni lungo la parola (x da 0 a 1). bocca > 1: più piccola. tempo: [(uscita, entrata), …] in secondi. fissa: una nota sola, in Hz."""
    y = np.ascontiguousarray(y, dtype=float); f0, tt = pyworld.harvest(y, SR, 60, 650); f0 = pyworld.stonemask(y, f0, tt, SR); sp = pyworld.cheaptrick(y, f0, tt, SR); ap = pyworld.d4c(y, f0, tt, SR)
    if tempo:
        out, ent = zip(*tempo); q = np.interp(np.arange(0, out[-1], 0.005), out, ent) / 0.005; i = np.clip(q, 0, len(f0) - 1.001); a = i.astype(int); w = (i - a)[:, None]
        sp = np.exp(np.log(sp[a]) * (1 - w) + np.log(sp[a + 1]) * w); ap = ap[a] * (1 - w) + ap[a + 1] * w; f0 = np.where((f0[a] > 0) & (f0[a + 1] > 0), f0[a] * (1 - w[:, 0]) + f0[a + 1] * w[:, 0], np.where(w[:, 0] < 0.5, f0[a], f0[a + 1]))
    x = np.linspace(0, 1, len(f0)); f0 = np.where(f0 > 0, fissa if fissa else f0 * 2 ** (np.asarray(nota_(x)) / 12), 0)
    if abs(bocca - 1) > 1e-3: b = np.arange(sp.shape[1]) / bocca; sp = np.array([np.interp(b, np.arange(sp.shape[1]), r) for r in sp]); ap = np.array([np.interp(b, np.arange(ap.shape[1]), r) for r in ap])
    if fiato: ap = np.clip(ap + fiato, 0, 1)
    return pyworld.synthesize(np.ascontiguousarray(f0), np.ascontiguousarray(sp), np.ascontiguousarray(ap), SR, 5.0)

def allunga_vocale(y, volte):
    """Punti di tempo che tengono ferme le consonanti e allungano la vocale."""
    f0, tt = pyworld.harvest(y, SR, 60, 650); v = np.where(f0 > 0)[0]; a, b = tt[v[0]], tt[v[-1]]; a, b = a + (b - a) * 0.3, b - (b - a) * 0.22; d = len(y) / SR
    return [(0, 0), (a, a), (a + (b - a) * volte, b), (d + (b - a) * (volte - 1), d)]

def grida(y, forza=1.0, stretta=0.06):
    """Dal parlato al grido: meno pancia, più denti, tutto compresso."""
    y = eq(alto(picco(y), 95), ('gravi', 220, -2.5 * forza, 0.8), ('picco', 2700, 5 * forza, 0.8), ('acuti', 7000, 3 * forza, 0.7)); y = comprimi(picco(y), -24, 4.5, 0.002, 0.07); return riverbero(satura(picco(y), 1 + 0.9 * forza), stretta, 0.45, 0.15)

# Per ogni parola, le registrazioni che si capiscono meglio (misurate con un riconoscitore vocale: docs/SUONI.md)
CHI = {('smash', 'lui'): ('am_fenrir', 0.8), ('pass', 'lui'): ('am_michael', 0.8, 1), ('smash', 'lei'): ('af_heart', 1.0), ('pass', 'lei'): ('af_bella', 0.8, 0), ('smash', 'giu'): ('am_onyx', 0.8), ('pass', 'giu'): ('am_onyx', 0.8, 1),
       ('smash', 'arena'): ('am_michael', 0.8), ('pass', 'arena'): ('am_michael', 0.8, 1), ('smash', 'robot'): ('am_adam', 0.8), ('pass', 'robot'): ('am_adam', 0.8, 0), ('smash', 'rotta'): ('am_fenrir', 0.8), ('pass', 'rotta'): ('am_fenrir', 1.0, 1),
       ('smash', 'lunga'): ('am_fenrir', 0.8), ('pass', 'lunga'): ('af_nova', 1.0, 1), ('smash', 'piccola'): ('af_bella', 0.8), ('pass', 'piccola'): ('af_heart', 0.8, 0), ('smash', 'eco'): ('af_nova', 0.8), ('pass', 'eco'): ('af_sarah', 1.0, 1)}
def di(q, chi): return parola(q, *CHI[q, chi])


# ── Classic ──
def lui(q): return grida(rubber(di(q, 'lui'), 1.5 if q == 'smash' else 2.5, 0.9, True), 0.9)
def lei(q): return grida(rubber(di(q, 'lei'), 1.0, 0.95, True), 0.75)
def profonda(q):
    y = di(q, 'giu'); d = len(y) / SR; y = rifai(y, lambda x: -4.5 - 2.5 * x, 0.84, [(0, 0), (d * (1.0 if q == 'smash' else 1.3), d)]); y = eq(alto(y, 55), ('gravi', 130, 4, 0.8), ('picco', 2400, 7, 0.7), ('acuti', 5500, 8, 0.7)); return riverbero(satura(comprimi(picco(y), -24, 4.5), 1.8), 0.14, 0.9, 0.4, smorza=3500)
def gruppo(q):
    if q == 'smash': voci = [parola(q, v, 0.8) for v in 'am_fenrir am_puck am_michael am_adam am_echo bm_george af_heart af_kore af_nova af_sarah af_bella af_sky bf_emma'.split()] + [parola(q, v, 1.0) for v in ('am_fenrir', 'af_heart', 'am_michael', 'af_sarah')]
    else: voci = [parola(q, *a) for a in (('am_michael', 0.8, 1), ('af_heart', 0.8, 0), ('am_adam', 0.8, 0), ('af_bella', 0.8, 0), ('am_fenrir', 1.0, 1), ('af_nova', 1.0, 1), ('af_sarah', 0.8, 1), ('bf_emma', 0.8, 1), ('am_liam', 0.8, 0), ('am_onyx', 0.8, 1), ('am_puck', 1.0, 0), ('af_heart', 0.8, 1), ('af_bella', 0.8, 1), ('am_michael', 1.0, 0), ('af_sarah', 1.0, 1))]
    m = np.median([len(v) for v in voci]) / SR * 0.92; r = caso(4); pezzi = [rubber(picco(v), r.uniform(0.5, 3), m / (len(v) / SR), True) for v in voci]
    if q == 'smash': return riverbero(grida(somma(*[(max(0, r.normal(0.012, 0.009)), p, r.uniform(0.6, 1)) for p in pezzi]), 0.9, 0.0), 0.2, 1.0, 0.5)
    return riverbero(esplosiva(grida(somma(*[(max(0, r.normal(0.012, 0.009) * 0.6), p, r.uniform(0.6, 1)) for p in pezzi]), 0.9, 0.0), 0.8), 0.15, 1.0, 0.5) # la P è cortissima: in tanti si perde, se non si parte più insieme

# ── Arcade ──
def arena_voce(y):
    y = eq(alto(y, 70), ('gravi', 160, 4, 0.8), ('picco', 2500, 7, 0.8), ('acuti', 5500, 7, 0.7)); y = satura(comprimi(picco(y), -26, 6, 0.002, 0.06), 3.0); return picco(y + 0.3 * lungo(rubber(y, -12, 1.0, False), len(y) / SR))
def annunciatore(q):
    y = di(q, 'arena'); y = arena_voce(rifai(y, lambda x: -4 + 1.5 * np.sin(np.pi * x) - 2.5 * x, 0.88, allunga_vocale(y, 1.7))); colpo = E.impatto(1.2, 150, 46, 0.16) if q == 'smash' else E.tom(72, 0.7)
    return riverbero(somma((0, y, 1), (0.02, picco(colpo), 0.42)), 0.24, 1.5, 0.6, prima=0.03)
def robot(q):
    y = eq(rubber(di(q, 'robot'), 0, 1.1, True), ('acuti', 3000, 8, 0.7)); s = len(y) / SR; f = 98 if q == 'smash' else 82.4; ff = f * np.where(t(s) < s * 0.45, 1.0, 1.189 if q == 'smash' else 0.841)
    port = sega(ff, s) + 0.8 * sega(ff * 1.498, s, 0.3) + 0.6 * sega(ff * 2.003, s, 0.6) + 0.6 * rumore(s, 5); z = vocoder(y, port, 24, 110, 10500, 0.005); z = picco(z * (0.82 + 0.18 * np.sign(np.sin(2 * np.pi * 43 * t(s)[:len(z)]))))
    if q == 'smash': z = z + 1.6 * alto(picco(y), 2800, 3)[:len(z)] # S e SH vere: il vocoder le mangia
    return riverbero(satura(sbriciola(picco(z), 8, 2), 1.5), 0.1, 0.35, 0.15)
def chip(q):
    if q == 'smash':
        sale = somma(*[(i * 0.045, quadra(nota(m), 0.05, 0.25) * curva([(0, 1), (0.05, 0.5)]), 0.8) for i, m in enumerate((60, 67, 72, 76, 79, 84))]); s = 0.55; botto = sbriciola(svf(rumore(s, 3), 400 + 7000 * np.exp(-t(s) / 0.09), 0.8) * decadimento(s, 0.13) * 1.8, 4, 7); giu = quadra(90 + 700 * np.exp(-t(0.3) / 0.05), 0.3, 0.5) * decadimento(0.3, 0.08)
        return somma((0, sale, 0.8), (0.27, botto, 1), (0.27, giu, 0.6))
    def bip(f, d): f = f * (1 - 0.18 * np.clip(t(d) / d, 0, 1) ** 2); return (quadra(f, d, 0.25) + 0.6 * triangolo(f / 2, d)) * np.interp(t(d), [0, 0.004, d * 0.75, d], [0, 1, 0.7, 0])
    return somma((0, bip(nota(63), 0.17), 0.9), (0.2, bip(nota(57), 0.42), 1))

# ── Meme ──
def distorta(q):
    y = rubber(di(q, 'rotta'), -3, 1.05, False); y = eq(picco(y), ('gravi', 150, 11, 0.8), ('picco', 1900, 9, 0.8), ('acuti', 5000, 8, 0.7)); y = sbriciola(satura(comprimi(y, -28, 8, 0.001, 0.04), 7), 5, 3); s = len(y) / SR; sub = seno(55 + 40 * np.exp(-t(s) / 0.05), s) * decadimento(s, 0.22)
    return basso(y + 0.35 * satura(sub * 2, 3)[:len(y)], 9000)
def esagerata(q):
    y = di(q, 'lunga'); tempo = allunga_vocale(y, 5.0 if q == 'smash' else 4.6); s = tempo[-1][0]
    if q == 'smash': onda = lambda x: 1 + 6.5 * np.sin(np.pi * np.clip(x / 0.85, 0, 1)) ** 0.8 + 0.75 * np.sin(2 * np.pi * 6.2 * x * s) * np.clip((x - 0.3) * 4, 0, 1)
    else: onda = lambda x: 4 - 10 * np.clip(x, 0, 1) ** 0.9 + 0.6 * np.sin(2 * np.pi * 5 * x * s) * np.clip((x - 0.35) * 3, 0, 1)
    return riverbero(grida(rifai(y, onda, 1.0, tempo), 0.95, 0), 0.16, 1.1, 0.5)
def scoiattolo(q): return grida(rifai(di(q, 'piccola'), lambda x: 9.5 + 2.5 * x, 1.25), 0.6, 0.05)
def eco(q):
    y = grida(rubber(di(q, 'eco'), -1, 1.0, True), 0.7, 0); return riverbero(somma(*[(i * 0.27, basso(y, 7000 * 0.62 ** i + 600, 1), 0.6 ** i) for i in range(6)]), 0.22, 1.6, 0.6)


# ── Mega ──
def _mega(q, voce, vel=0.85): return esplosiva_seconda(sola('mˈɛɡə smˈæʃ!' if q == 'smash' else 'mˈɛɡə pˈæs!', voce, vel), q)
def esplosiva_seconda(y, q):
    if q != 'pass': return y
    e, a, b = _attiva(y); d = b - a; m = a + int(d * 0.35) + int(np.argmin(e[a + int(d * 0.35):a + int(d * 0.62)])); z = y.copy(); z[m:] = esplosiva(y[m:], 0.45); return z

def mega_classic(q):
    voci = [(_mega(q, v), s) for v, s in (('am_fenrir', 0), ('am_michael', 1.5), ('am_puck', 2.5), ('af_heart', 0), ('af_sarah', 0), ('af_nova', 1), ('am_onyx', 3))]; m = max(len(v) for v, _ in voci) / SR; pezzi = [rubber(picco(v), s, m / (len(v) / SR) * 1.05, True) for v, s in voci]
    y = grida(somma(*[(abs(caso(i).normal(0, 0.012)), p, 1) for i, p in enumerate(pezzi)]), 1, 0); stacco = _stacco(y); fondo = E.impatto(2.2, 170, 42, 0.32) if q == 'smash' else E.impatto(1.6, 120, 40, 0.14)
    y = somma((0, picco(y), 1), (stacco, picco(fondo), 0.95), (stacco, E.piatto(1.8, 0.55), 0.5), *([(stacco + 0.42, lungo(picco(E.mani(1.5, 60, 5)), 1.7), 0.4)] if q == 'smash' else [(stacco + 0.35, picco(E.folla_uuu(1.5, 22, 5, 1.03, 0.6, 'o')), 0.55)])); return riverbero(y, 0.3, 1.9, 0.6)
def _stacco(y):
    """Quando comincia la seconda parola di «Mega Smash»: lì arriva il colpo."""
    e, a, b = _attiva(y); d = b - a; return (a + int(d * 0.33) + int(np.argmin(e[a + int(d * 0.33):a + int(d * 0.6)]))) / SR
def mega_arcade(q):
    y = _mega(q, 'am_michael', 0.85); y = rifai(y, lambda x: -4 - 2 * x, 0.88, [(0, 0), (len(y) / SR * 1.3, len(y) / SR)]); y = arena_voce(y); st = _stacco(y); s = 0.34
    salita = quadra(esponenziale(nota(48), nota(84), s), s, 0.25) * curva([(0, 0.2), (s, 1)]) * 0.5 + svf(rumore(s, 4), esponenziale(400, 9000, s), 2, 'banda') * curva([(0, 0), (s, 1)]); q0 = max(0, st - s)
    if q == 'smash': dopo = [(st, picco(E.impatto(2.0, 200, 45, 0.3)), 1), (st, sbriciola(svf(rumore(0.9, 3), 300 + 7000 * np.exp(-t(0.9) / 0.16), 0.8) * decadimento(0.9, 0.24) * 1.6, 5, 5), 0.6), *[(st + 0.12 + i * 0.05, quadra(nota(m), 0.09, 0.125) * decadimento(0.09, 0.05), 0.22) for i, m in enumerate((72, 76, 79, 84, 88, 91, 96, 100, 103, 108))]]
    else: dopo = [(st, picco(E.impatto(1.4, 110, 40, 0.12)), 0.8), *[(st + 0.12 + i * 0.075, quadra(nota(m), 0.11, 0.25) * decadimento(0.11, 0.07), 0.3) for i, m in enumerate((84, 79, 75, 70, 67, 63, 58, 55, 51))]]
    return riverbero(somma((0, y, 1), (0, sotto(y, somma((q0, salita, 0.45), *dopo)), 1)), 0.2, 1.7, 0.6)
def mega_meme(q):
    y = di(q, 'lunga'); tempo = allunga_vocale(y, 6.5 if q == 'smash' else 5.5); s = tempo[-1][0]; tr = lambda x, a: 0.8 * np.sin(2 * np.pi * a * x * s) * np.clip((x - 0.25) * 4, 0, 1)
    if q == 'smash':
        v = rifai(y, lambda x: 3 + 7 * np.clip(x / 0.6, 0, 1) + tr(x, 7), 1.0, tempo); v = satura(comprimi(eq(picco(v), ('gravi', 150, 6, 0.8), ('picco', 2600, 7, 0.8)), -26, 8, 0.001, 0.05), 5); voce = somma((0.62, picco(v), 1), (0.62, picco(rubber(v, -7, 1.0, False)), 0.27))
        h = picco(E.trombetta()); h = h * np.interp(np.arange(len(h)) / SR, [0, 0.56, 0.63], [1, 1, 0.1]); botti = somma((0.74, picco(E.impatto(2.4, 190, 38, 0.36)), 1.05), (0.62 + s * 0.8, picco(E.impatto(1.6, 150, 40, 0.25, 3)), 0.8)) # la trombetta tace per la S, il colpo arriva sulla A
        return riverbero(somma((0, voce, 1), (0, h, 0.55), (0, sotto(voce, botti), 1)), 0.15, 1.6, 0.6)
    v = rifai(y, lambda x: 3 - 11 * np.clip(x, 0, 1) + tr(x, 5), 0.97, tempo); voce = grida(v, 0.9, 0); return riverbero(somma((0, voce, 1), (0, sotto(voce, somma((s * 0.55, picco(E.fail()), 0.8), (s * 0.55 + 2.05, picco(E.impatto(1.0, 90, 40, 0.1)), 0.5))), 1)), 0.15, 1.2, 0.5)


# ── Soundboard con voce ──
def bruh(): y = sola('bɹˈʌː.', 'am_onyx', 0.7); d = len(y) / SR; y = rifai(y, lambda x: -1.5 - 3.5 * x, 0.9, [(0, 0), (d * 1.3, d)]); return riverbero(satura(comprimi(picco(eq(y, ('gravi', 150, 5, 0.8), ('picco', 1500, 4, 0.8), ('acuti', 3500, 3, 0.7))), -22, 4), 1.7), 0.14, 0.8, 0.35)
def wow():
    a = []
    for i, (v, q) in enumerate((('am_puck', 0.035), ('af_bella', 0), ('af_nova', 0.05), ('am_fenrir', 0.02), ('am_michael', 0.07), ('af_heart', 0.03), ('am_echo', 0.05), ('af_sarah', 0.0))): y = sola('wˈW!', v, 0.7); d = len(y) / SR; a.append((q, picco(rifai(y, lambda x: 4.5 * np.sin(np.pi * np.clip(x * 1.15, 0, 1)) ** 1.2 - 2.5 * x + 0.5, 1.0, [(0, 0), (d * (1.35 + 0.05 * i), d)])), 1.0 if i < 2 else 0.55))
    return riverbero(grida(somma(*a), 0.6, 0), 0.24, 1.2, 0.5)
def _ha(voce):
    """Le sillabe «ha» di una risata detta, separate."""
    y = grezzo('hˈɑ hˈɑ hˈɑ hˈɑ hˈɑ!', voce, 1.0); e, a, b = _attiva(y); e = basso(np.abs(y), 14); m = signal.find_peaks(e[a:b], distance=n(0.11), height=0.25 * e.max())[0] + a; tagli = [a - n(0.02)] + [int(m[i] + np.argmin(e[m[i]:m[i + 1]])) for i in range(len(m) - 1)] + [b + n(0.02)]
    return [sfuma(y[max(0, p):q], 0.012, 0.02) for p, q in zip(tagli, tagli[1:]) if q - p > n(0.07)]
def risata(voce, seme, su, volte):
    r = caso(seme); s = _ha(voce); pezzi, q = [], 0.0
    for i in range(volte):
        y = s[int(r.integers(0, max(1, len(s) - 1)))]; x = i / volte; d = len(y) / SR; k = r.uniform(0.62, 0.78) if i else 1.15; z = rifai(y, lambda u: su + 2.2 * (1 - x) - 3.2 * x + r.normal(0, 0.7) - 2.0 * u, 1.03, [(0, 0), (d * k, d)], 0.12)
        soffio = banda(rumore(0.055, int(r.integers(1, 999))), 700, 4500) * np.sin(np.pi * np.linspace(0, 1, n(0.055))) * 0.16; pezzi += [(q, picco(z), (1 - 0.62 * x) * r.uniform(0.85, 1)), (max(0, q - 0.03), soffio, 1 - 0.5 * x)]; q += r.uniform(0.165, 0.2) * (1.25 if i == 0 else 1)
    return somma(*pezzi)
def risate():
    g = (('am_puck', 7.5, 10, 0.0), ('af_bella', 6.0, 11, 0.12), ('am_fenrir', 6.5, 8, 0.35), ('af_sarah', 5.0, 10, 0.5), ('am_michael', 8.0, 9, 0.2), ('af_heart', 6.5, 9, 0.75), ('am_echo', 6.0, 7, 0.95), ('af_nova', 7.0, 8, 0.4), ('af_nicole', 9.0, 7, 0.85))
    return riverbero(grida(somma(*[(q, risata(v, i + 1, su, k), 1.0 if i < 3 else 0.6) for i, (v, su, k, q) in enumerate(g)]), 0.5, 0), 0.2, 1.0, 0.4)
def grattata():
    """Il disco che va avanti e indietro: la voce dell'app sotto la puntina."""
    y = picco(np.concatenate([parola('smash', 'am_fenrir', 1.0), vuoto(0.1)])); s = 0.95; pos = np.interp(t(s), [0, 0.09, 0.2, 0.27, 0.36, 0.42, 0.5, 0.56, 0.64, 0.95], [0.03, 0.2, 0.05, 0.19, 0.06, 0.16, 0.05, 0.17, 0.07, 0.44]); pos = basso(np.pad(pos, n(0.05), 'edge'), 60, 2)[n(0.05):-n(0.05)]
    vel = np.abs(np.gradient(pos)) * SR; z = np.interp(pos * SR, np.arange(len(y)), y) * np.clip(vel * 1.6, 0, 1); return riverbero(satura(eq(z, ('picco', 2200, 6, 0.8)), 2) + 0.25 * svf(rumore(s, 6), 600 + 2600 * np.clip(vel, 0, 2), 1.5, 'banda') * np.clip(vel, 0, 1.2), 0.1, 0.5, 0.25)
