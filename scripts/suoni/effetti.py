"""Gli effetti senza voce: colpi, trombe, campanelli, folla che applaude, basi. Tutto calcolato qui, nessun campione di altri."""
import numpy as np
from scipy import signal
from dsp import *


# ── Batteria ──
def cassa(s=0.5, da=150, a=48, tau=0.16, forza=1.6):
    f = a + (da - a) * np.exp(-t(s) / 0.028); y = seno(f, s) * decadimento(s, tau, 0.0008)
    return satura(y + 0.25 * alto(rumore(s, 5), 2500) * decadimento(s, 0.004), forza)

def rullante(s=0.3, seme=11, tau=0.09, tono=1.0):
    corpo = (seno(186 * tono, s) + 0.7 * seno(331 * tono, s)) * decadimento(s, 0.05); fili = banda(rumore(s, seme), 1400, 11000) * decadimento(s, tau) * 1.9
    return satura(corpo * 0.6 + fili, 1.5)

def tom(f=130, s=0.5): return satura(seno(f * (1 + 0.55 * np.exp(-t(s) / 0.03)), s) * decadimento(s, 0.15) + 0.2 * alto(rumore(s, 3), 1500) * decadimento(s, 0.008), 1.5)

def piatto(s=1.6, tau=0.45, seme=21, chiaro=5200):
    r = caso(seme); y = sum(quadra(f, s, fase=r.random()) for f in (263, 400, 421, 474, 587, 845, 1031, 1322)) / 8
    y = alto(y * 0.8 + rumore(s, seme) * 1.1, chiaro, 3); return y * (decadimento(s, tau) * 0.75 + decadimento(s, 0.05) * 0.5)

def charleston(s=0.09, tau=0.022, seme=31): return alto(piatto(s, tau, seme, 7000), 7000)

def clap(s=0.3, seme=41):
    r = banda(rumore(s, seme), 900, 5200); e = np.zeros(n(s))
    for q in (0, 0.010, 0.021): e[n(q):] = np.maximum(e[n(q):], np.exp(-t(s)[: len(e) - n(q)] / 0.006))
    e[n(0.03):] = np.maximum(e[n(0.03):], 0.8 * np.exp(-t(s)[: len(e) - n(0.03)] / 0.06)); return r * e * 2


# ── Fiati, archi, campane ──
def ottone(m, s, attacco=0.03, rilascio=0.12, luce=3200, seme=1, vibrato=0.0):
    r = caso(seme + int(m)); k = n(s); f0 = nota(m) * (1 + vibrato * np.sin(2 * np.pi * 5.6 * t(s) + r.uniform(0, 6)) * np.clip((t(s) - 0.25) / 0.3, 0, 1)); f0 = f0 * (1 - 0.03 * np.exp(-t(s) / 0.025))
    y = sum(sega(f0 * (1 + d), s, r.random()) for d in (-0.0035, 0.0, 0.0042)) / 3
    e = np.clip(t(s) / attacco, 0, 1) ** 0.7 * (0.75 + 0.25 * np.exp(-t(s) / 0.15)); q = n(rilascio); e[-q:] *= np.linspace(1, 0, q) ** 1.5
    return satura(svf(y, 300 + (luce - 300) * e ** 1.6 + nota(m), 0.9) * e, 1.4)

def accordo(note, s, **k): return sum(ottone(m, s, **k) for m in note) / np.sqrt(len(note))

def campana(f, s, tau=0.5, armoniche=((1, 1, 1), (2.76, 0.45, 0.45), (5.4, 0.22, 0.2), (8.9, 0.1, 0.1)), attacco=0.0006):
    return sum(v * seno(f * a, s) * np.exp(-t(s) / (tau * d)) for a, v, d in armoniche) * np.clip(t(s) / attacco, 0, 1)

def piano_elettrico(m, s, tau=0.9):
    f = nota(m); mod = np.sin(2 * np.pi * f * t(s)) * 1.1 * np.exp(-t(s) / 0.35) + 0.35 * np.sin(2 * np.pi * f * 14 * t(s)) * np.exp(-t(s) / 0.04)
    return np.sin(2 * np.pi * f * t(s) + mod) * decadimento(s, tau, 0.003) * (1 + 0.18 * np.sin(2 * np.pi * 4.6 * t(s)))


# ── Folla ──
def mani(s=3.6, persone=75, seme=2):
    r = caso(seme); y = np.zeros(n(s) + n(0.2))
    for _ in range(persone):
        ritmo, forte, centro = r.normal(4.4, 0.55), r.uniform(0.12, 1) ** 1.6, r.uniform(850, 2500); q = r.uniform(0, 0.35); fine = s - 0.1 - r.exponential(0.55)
        colpo_n = n(0.03); base = svf(r.normal(0, 1, colpo_n), centro, 1.6, 'banda') + 0.35 * svf(r.normal(0, 1, colpo_n), centro * 2.6, 1.2, 'banda')
        while q < fine:
            e = np.exp(-np.arange(colpo_n) / SR / r.uniform(0.0028, 0.006)); e[n(0.0045):] += 0.5 * np.exp(-np.arange(colpo_n - n(0.0045)) / SR / 0.003)
            a = n(q); y[a:a + colpo_n] += base * e * forte * r.uniform(0.7, 1.1) * min(1, 0.35 + q / 0.4); q += max(0.1, r.normal(1 / ritmo, 0.018))
    return y

def bocca(f0, s, formanti, seme=1, soffio=0.08):
    """Voce semplice: corde vocali (dente di sega addolcito) e tre risonanze. formanti: [(hz, larghezza, volume), …], hz anche variabile nel tempo."""
    g = basso(sega(f0, s, caso(seme).random()), 2200, 1) + soffio * rumore(s, seme)
    return sum(v * svf(g, f, max(1.0, np.mean(f) / b), 'banda') for f, b, v in formanti)

def folla_uuu(s=1.9, persone=26, seme=9, su=1.12, giu=0.78, vocale='u'):
    r = caso(seme); pezzi = []
    F = {'u': ((360, 70, 1.0), (820, 90, 0.5), (2350, 160, 0.10)), 'o': ((480, 80, 1.0), (880, 100, 0.7), (2500, 170, 0.14)), 'e': ((560, 80, 1.0), (1850, 130, 0.5), (2600, 170, 0.25)), 'a': ((760, 90, 1.0), (1250, 110, 0.75), (2700, 180, 0.25))}[vocale]
    for i in range(persone):
        base = r.uniform(105, 175) if r.random() < 0.55 else r.uniform(195, 310); d = s * r.uniform(0.75, 1); x = np.linspace(0, 1, n(d))
        f0 = base * np.interp(x, [0, 0.28, 1], [0.92, su * r.uniform(0.96, 1.05), giu * r.uniform(0.94, 1.08)]) * (1 + 0.006 * np.sin(2 * np.pi * r.uniform(4.5, 6.5) * t(d) + r.uniform(0, 6)))
        lung = r.uniform(0.92, 1.12); y = bocca(f0, d, [(f * lung, b, v) for f, b, v in F], seme * 100 + i, 0.12) * np.interp(x, [0, 0.12, 0.45, 1], [0, 1, 0.8, 0]); pezzi.append((r.uniform(0, 0.16), y, r.uniform(0.4, 1)))
    return riverbero(somma(*pezzi), 0.3, 1.3, 0.7)


# ── Gli effetti della Soundboard ──
def fail():
    """Trombone triste: quattro note che scendono, con la sordina che apre e chiude."""
    pezzi, q = [], 0.0
    for m, d in ((58, 0.32), (57, 0.32), (56, 0.32), (55, 1.15)):
        s = d + 0.05; x = np.linspace(0, 1, n(s)); lunga = d > 1; f0 = nota(m) * (1 + (0.022 * np.sin(2 * np.pi * 5.2 * t(s)) * np.clip((t(s) - 0.2) / 0.3, 0, 1) if lunga else 0)) * (1 - 0.05 * np.exp(-t(s) / 0.03)) * (1 - (0.06 * np.clip((x - 0.7) / 0.3, 0, 1) if lunga else 0))
        y = (sega(f0, s) + sega(f0 * 1.004, s, 0.3)) / 2; apre = np.sin(np.pi * np.clip(x, 0, 1)) ** 0.6 if not lunga else np.abs(np.sin(2 * np.pi * 2.6 * t(s) * np.clip(t(s), 0.55, 1))) ** 0.7 * 0.75 + 0.25
        y = svf(y, 420 + 1500 * apre, 3.2) * 0.7 + 0.5 * svf(y, 700 + 900 * apre, 4, 'banda'); e = np.interp(t(s), [0, 0.03, s - 0.09, s], [0, 1, 0.85, 0]); pezzi.append((q, y * e, 1)); q += d + 0.03
    return riverbero(satura(picco(somma(*pezzi)), 1.8), 0.16, 0.7, 0.4)

def applausi(): return riverbero(mani(), 0.22, 1.1, 0.5) * 1.0 + lungo(banda(rumore_rosa(3.6, 4), 900, 7000) * curva([(0, 0), (0.3, 1), (2.4, 0.9), (3.6, 0)]) * 0.05, 4.3)

def impatto(s=2.4, da=165, a=43, scuro=0.3, seme=8):
    """Colpo profondo che si sente anche dal telefono: sotto c'è il grave, sopra un tuono che si chiude."""
    f = a + (da - a) * np.exp(-t(s) / 0.05); sub = seno(f, s) * decadimento(s, 0.4) + 0.5 * seno(f * 2.02, s) * decadimento(s, 0.22) + 0.35 * seno(f * 3.9, s) * decadimento(s, 0.13)
    tuono = svf(rumore(s, seme), 170 + 4200 * np.exp(-t(s) / 0.11), 0.9) * decadimento(s, scuro) * 1.7 + banda(rumore(s, seme + 1), 250, 900) * decadimento(s, scuro * 0.6) * 1.2
    return satura(sub * 0.9 + tuono + alto(rumore(s, seme + 2), 2500) * decadimento(s, 0.005) * 0.9, 2.6)

def boom(): return riverbero(impatto(), 0.4, 2.0, 0.3, smorza=1500) * curva([(0, 1), (1.7, 0.9), (2.7, 0)])

def trombetta():
    def colpo(d, seme):
        s = d + 0.04; f = 1 - 0.09 * np.exp(-t(s) / 0.018) - 0.03 * np.clip((t(s) - d) / 0.04, 0, 1); y = sum(v * sega(h * f, s, caso(seme + i).random()) for i, (h, v) in enumerate(((371, 1), (374.5, 0.8), (469, 0.9), (561, 0.7), (742, 0.4)))) / 3
        y = eq(satura(y, 3), ('picco', 900, 6, 0.9), ('picco', 2300, 7, 1.0), ('gravi', 250, -9, 0.7)); return y * np.interp(t(s), [0, 0.008, d, s], [0, 1, 0.95, 0])
    y = somma((0, colpo(0.11, 1), 1), (0.16, colpo(0.11, 2), 1), (0.32, colpo(0.11, 3), 1), (0.48, colpo(0.85, 4), 1)); return riverbero(y, 0.2, 0.9, 0.5)

def bonk():
    s = 0.45; y = 1.0 * seno(505 * (1 + 0.25 * np.exp(-t(s) / 0.008)), s) * decadimento(s, 0.045, 0.0005) + 0.55 * seno(1230, s) * decadimento(s, 0.02, 0.0005) + 0.8 * seno(230 - 60 * np.clip(t(s) / 0.15, 0, 1), s) * decadimento(s, 0.08) + 0.5 * banda(rumore(s, 3), 1500, 6000) * decadimento(s, 0.005)
    return riverbero(satura(y, 1.8), 0.14, 0.5, 0.25)

def tada():
    a = accordo((60, 64, 67, 72), 0.16, attacco=0.012, rilascio=0.05, luce=4200); b = accordo((60, 64, 67, 72, 76), 1.35, attacco=0.02, rilascio=0.7, luce=4800, vibrato=0.006); bassi = accordo((36, 48), 1.35, attacco=0.02, rilascio=0.7, luce=1600)
    return riverbero(somma((0, a, 0.8), (0.2, b, 1), (0.2, bassi, 0.8), (0.2, piatto(1.5, 0.5), 0.45), (0.2, tom(65, 0.8), 0.6)), 0.26, 1.5, 0.6)

def battuta(): return riverbero(somma((0, rullante(0.25), 0.8), (0.15, tom(118, 0.45), 1.0), (0.52, cassa(0.4), 0.8), (0.52, piatto(1.5, 0.42), 0.85), (0.52, rullante(0.2, 15), 0.35)), 0.12, 0.7, 0.25)

def grilli():
    def uno(f, passo, seme, vol):
        r = caso(seme); y = np.zeros(n(3.2)); q = r.uniform(0.05, 0.25)
        while q < 2.75:
            for i in range(4): d = 0.017; y[n(q + i * 0.033):][:n(d)] += np.sin(2 * np.pi * f * (1 + r.normal(0, 0.002)) * t(d)) * np.sin(np.pi * np.linspace(0, 1, n(d))) * (0.7 + 0.1 * i)
            q += passo * r.uniform(0.95, 1.06)
        return y * vol
    y = uno(4320, 0.62, 1, 1) + uno(4710, 0.71, 2, 0.45) + uno(3980, 0.83, 3, 0.25); return riverbero(y, 0.18, 0.9, 0.2) + lungo(banda(rumore_rosa(3.2, 6), 300, 3000) * curva([(0, 0), (0.3, 1), (2.6, 1), (3.2, 0)]) * 0.012, 3.4)

def suspense():
    def colpo(note, s, trema=False):
        y = accordo(note, s, attacco=0.012, rilascio=min(0.9, s * 0.5), luce=2300, seme=4); y = y * (1 + 0.35 * np.sin(2 * np.pi * 11 * t(s))) if trema else y; return somma((0, y, 1), (0, tom(58, min(s, 0.9)), 0.9), (0, basso(rumore(min(s, 0.3), 2), 700) * decadimento(min(s, 0.3), 0.05), 0.8))
    return riverbero(somma((0, colpo((36, 48, 55, 60), 0.24), 0.8), (0.36, colpo((36, 48, 55, 60), 0.24), 0.85), (0.78, colpo((30, 42, 54, 57, 60, 63), 1.7, True), 1)), 0.34, 2.1, 0.6, smorza=3500)

def sbagliato():
    s = 0.72; y = quadra(116.5, s, 0.42) * 0.7 + quadra(155.6, s, 0.42) * 0.6 + sega(58.3, s) * 0.5; return basso(satura(y, 1.6), 3000) * np.interp(t(s), [0, 0.004, s - 0.03, s], [0, 1, 0.95, 0])

def giusto(): return riverbero(somma((0, campana(1318.5, 0.6, 0.28), 0.8), (0.11, campana(1760, 1.1, 0.42), 1), (0.11, campana(880, 0.9, 0.35), 0.25)), 0.2, 1.0, 0.4)

def rullo():
    r = caso(6); y = np.zeros(n(3.6)); q, i = 0.0, 0
    while q < 2.15:
        v = (0.16 + 0.84 * (q / 2.15) ** 1.7) * r.uniform(0.82, 1.08) * (1 if i % 2 else 0.86); c = rullante(0.13, 100 + i % 7, 0.035, r.uniform(0.97, 1.03)); y[n(q):n(q) + len(c)] += c * v * 0.62; q += 1 / 27 + r.normal(0, 0.0016); i += 1
    f = somma((0, cassa(0.5), 1.0), (0, rullante(0.3), 0.8), (0, piatto(1.3, 0.5), 0.8)); y[n(2.2):n(2.2) + len(f)] += f * 1.05; return riverbero(y[:n(3.5)], 0.16, 0.9, 0.2)

def arbitro():
    def fischio(d, seme):
        s = d; lf = np.sin(2 * np.pi * 41 * t(s) + 0.6 * np.sin(2 * np.pi * 7 * t(s))); e = np.interp(t(s), [0, 0.02, s - 0.035, s], [0, 1, 0.95, 0]); y = seno(2840 + 85 * lf, s) + 0.75 * seno(3085 + 70 * lf, s, 0.2) + 0.22 * seno(5690 + 170 * lf, s)
        return (y * (0.72 + 0.28 * lf) + 0.5 * banda(rumore(s, seme), 2300, 4200)) * e
    return riverbero(somma((0, fischio(0.17, 1), 0.9), (0.25, fischio(0.72, 2), 1)), 0.17, 0.9, 0.35)

def campanella():
    A = ((0.56, 0.35, 1.2), (0.92, 0.6, 1.0), (1.19, 0.75, 0.9), (1.71, 0.5, 0.7), (2.0, 0.55, 0.6), (2.74, 0.4, 0.45), (3.76, 0.3, 0.3), (5.1, 0.2, 0.2)); d = lambda v, s: campana(905, s, 0.55, A) * v + lungo(alto(rumore(0.02, 3), 3000) * decadimento(0.02, 0.003) * 0.7 * v, s)
    return riverbero(somma((0, d(0.8, 0.5), 1), (0.19, d(0.85, 0.5), 1), (0.38, d(1, 1.7), 1)), 0.12, 0.9, 0.2)

def boing():
    s = 1.25; y = sega(92 * (1 + 0.05 * np.exp(-t(s) / 0.1)), s); giro = np.cumsum(5.2 + 5 * t(s)) / SR; fc = 520 * (3.6 ** (0.5 + 0.5 * np.cos(2 * np.pi * giro) * np.exp(-t(s) / 0.7)))
    z = svf(y, fc, 11, 'banda') * 1.7 + 0.25 * svf(y, 420, 4, 'banda'); e = decadimento(s, 0.38, 0.002); return riverbero(satura(z * e, 1.7), 0.1, 0.5, 0.2)

def pernacchia():
    s = 0.95; r = caso(14); y = np.zeros(n(s) + n(0.1)); q = 0.0
    while q < s - 0.02:
        x = q / s; f = np.interp(x, [0, 0.15, 0.6, 1], [70, 118, 88, 48]) * r.uniform(0.86, 1.15); d = n(min(1 / f * 1.4, 0.03)); b = r.normal(0, 1, d) * np.exp(-np.arange(d) / SR / 0.0035) * 0.5; b += np.exp(-np.arange(d) / SR / 0.006) * np.sin(2 * np.pi * 210 * np.arange(d) / SR); y[n(q):n(q) + d] += b * r.uniform(0.6, 1) * np.interp(x, [0, 0.06, 0.8, 1], [0.3, 1, 0.8, 0.35]); q += 1 / f
    y = svf(y, 2600, 0.8) + 0.5 * svf(y, 430, 3, 'banda') + 1.1 * svf(y, 1150, 3, 'banda') + 0.5 * svf(y, 2300, 3, 'banda'); return riverbero(satura(picco(y), 2.2), 0.08, 0.4, 0.15)

def papera():
    def sq(d, a, b, c, seme):
        x = np.linspace(0, 1, n(d)); f = np.interp(x, [0, 0.35, 1], [a, b, c]); y = quadra(f, d, 0.3); y = svf(y, 1900, 5, 'banda') * 1.2 + svf(y, 3300, 5, 'banda') * 0.8 + 0.25 * y; return (y + 0.25 * banda(rumore(d, seme), 1500, 6000)) * np.interp(x, [0, 0.08, 0.8, 1], [0, 1, 0.8, 0])
    y = somma((0, sq(0.15, 620, 1050, 930, 1), 1), (0.2, sq(0.11, 880, 700, 520, 2), 0.65), (0.42, sq(0.17, 640, 1130, 980, 3), 1), (0.64, sq(0.12, 900, 700, 500, 4), 0.6)); return riverbero(y, 0.09, 0.4, 0.15)

def pop():
    s = 0.13; f = 320 * (1650 / 320) ** np.clip(t(s) / 0.05, 0, 1); y = seno(f, s) * np.interp(t(s), [0, 0.004, 0.035, 0.06, s], [0, 1, 0.9, 0.12, 0]) + 0.35 * banda(rumore(s, 2), 1000, 5000) * decadimento(s, 0.004); return riverbero(y, 0.1, 0.35, 0.12)

def coulisse():
    s = 1.55; f = np.interp(t(s), [0, 0.06, 0.62, 0.8, 1.45, s], np.log([560, 580, 1650, 1700, 520, 480])); f = np.exp(f) * (1 + 0.012 * np.sin(2 * np.pi * 6.5 * t(s)) * np.clip(1 - np.abs(t(s) - 0.72) / 0.2, 0, 1)); e = np.interp(t(s), [0, 0.03, 0.7, 1.35, s], [0, 0.9, 1, 0.7, 0])
    return riverbero((seno(f, s) + 0.14 * seno(2 * f, s) + 0.07 * seno(3 * f, s) + 0.35 * svf(rumore(s, 3), f, 7, 'banda')) * e, 0.18, 0.8, 0.3)

def fruscio(s=0.62): return svf(rumore(s, 12), np.interp(t(s), [0, 0.6 * s, s], [280, 3600, 700]), 1.5, 'banda') * np.sin(np.pi * np.linspace(0, 1, n(s)) ** 1.25) ** 1.6 * 2 + 0.5 * svf(rumore(s, 13), np.interp(t(s), [0, 0.6 * s, s], [900, 8000, 1500]), 1, 'banda') * np.sin(np.pi * np.linspace(0, 1, n(s)) ** 1.25) ** 2

def conto():
    b = lambda f, d: (seno(f, d) + 0.25 * seno(3 * f, d)) * np.interp(t(d), [0, 0.004, d - 0.03, d], [0, 1, 0.9, 0]); return riverbero(somma((0, b(784, 0.13), 0.8), (0.55, b(784, 0.13), 0.8), (1.1, b(784, 0.13), 0.8), (1.65, b(1568, 0.55), 0.9)), 0.12, 0.6, 0.25)

def vittoria():
    y = somma((0, accordo((53, 60, 65, 69), 0.17, attacco=0.012, rilascio=0.05, luce=4200), 0.85), (0.2, accordo((55, 62, 67, 71), 0.17, attacco=0.012, rilascio=0.05, luce=4200), 0.9), (0.4, accordo((56, 63, 68, 72), 0.17, attacco=0.012, rilascio=0.05, luce=4400), 0.95), (0.6, accordo((48, 60, 67, 72, 76, 79), 1.5, attacco=0.018, rilascio=0.75, luce=5000, vibrato=0.006), 1.05), (0.6, piatto(1.5, 0.5), 0.45), (0.6, tom(65, 0.8), 0.7))
    luccichio = somma(*[(0.7 + i * 0.055, campana(nota(m), 0.5, 0.16), 0.13) for i, m in enumerate((84, 88, 91, 96, 100, 103))]); return riverbero(somma((0, y, 1), (0, luccichio, 1)), 0.24, 1.4, 0.6)

def game_over():
    q, pezzi = 0.0, []
    for m, d in ((76, 0.16), (72, 0.16), (69, 0.16), (65, 0.22), (64, 0.75)):
        s = d + 0.02; lunga = d > 0.5; f = nota(m) * (1 + (0.012 * np.sin(2 * np.pi * 7 * t(s)) if lunga else 0)) * (1 - (0.12 * np.clip((t(s) - 0.35) / 0.4, 0, 1) if lunga else 0)); e = np.interp(t(s), [0, 0.003, d * 0.7, s], [0, 1, 0.65, 0]); pezzi += [(q, quadra(f, s, 0.25) * e, 0.6), (q, triangolo(f / 2, s) * e, 0.7)]; q += d + 0.03
    return somma(*pezzi)


# ── Basi che girano senza stacchi: ogni coda che esce dalla fine rientra dall'inizio ──
class Giro:
    def __init__(self, bpm, battiti): self.s = 60 / bpm; self.k = int(round(self.s * battiti * SR)); self.y = np.zeros(self.k); self.battiti = battiti
    def metti(self, battito, x, v=1.0, dove=None):
        y = self.y if dove is None else dove; a = int(round(battito * self.s * SR)) % self.k; i = (a + np.arange(len(x))) % self.k; np.add.at(y, i, x * v); return self
    def stanza(self, x, quanto, s=0.8, **k):
        h = stanza(s, **k); h = h[:self.k]; H = np.fft.rfft(np.pad(h, (0, self.k - len(h)))); return x + quanto * np.fft.irfft(np.fft.rfft(x) * H, self.k)
    def filtra(self, x, f):  # tre giri, si tiene quello in mezzo: così il filtro è già a regime
        return f(np.tile(x, 3))[self.k:2 * self.k]

def base_festa():
    g = Giro(124, 16); musica = np.zeros(g.k)
    for b in range(16): g.metti(b, cassa(0.42, 160, 50, 0.13), 1.0)
    for b in range(1, 16, 2): g.metti(b, clap(), 0.5)
    for b in range(16): g.metti(b + 0.5, piatto(0.2, 0.055, 33, 7500), 0.42); [g.metti(b + q, charleston(), 0.16) for q in (0.25, 0.75)]
    giri = ((57, 60, 64), (53, 57, 60), (55, 59, 62), (52, 55, 60)); fond = (33, 29, 31, 28)
    for c in range(4):
        for q in (0.5, 1.5, 2.5, 3.5, 3.75): s = 0.2; y = svf(sega(nota(fond[c]), s) + sega(nota(fond[c]) * 1.006, s, 0.4), 260 + 900 * np.exp(-t(s) / 0.05), 2.2) * np.interp(t(s), [0, 0.004, 0.15, s], [0, 1, 0.8, 0]); g.metti(c * 4 + q, y, 0.6, musica)
        for q in (0, 0.75, 1.5, 2.5, 3.25): s = 0.3; y = sum(sega(nota(m + 12) * d, s, 0.1 * i) for i, m in enumerate(giri[c]) for d in (0.996, 1.004)) / 6; y = svf(y, 700 + 3800 * np.exp(-t(s) / 0.07), 1.4) * np.interp(t(s), [0, 0.003, 0.12, s], [0, 1, 0.5, 0]); g.metti(c * 4 + q, y, 0.75, musica)
    x = (np.arange(g.k) / SR / g.s) % 1; musica = g.stanza(musica, 0.25, 0.9) * np.clip(0.25 + x * 1.7, 0, 1); return satura((g.y * 0.8 + musica) * 0.8, 1.3), 124, 16

def base_relax():
    g = Giro(84, 8); r = caso(5)
    for q, v in ((0, 1), (2.5, 0.8), (4, 1), (5.75, 0.6), (6.5, 0.8)): g.metti(q, basso(cassa(0.5, 110, 46, 0.18, 1.2), 1800), 0.85 * v)
    for q in (1, 3, 5, 7): g.metti(q + 0.02, basso(rullante(0.3, 19, 0.07), 4500), 0.55)
    for b in range(8): g.metti(b, basso(charleston(0.07, 0.018), 9000), 0.24); g.metti(b + 0.58, basso(charleston(0.07, 0.02, 35), 9000), 0.17)
    tasti = np.zeros(g.k)
    for q, note in ((0, (50, 60, 64, 65, 69)), (1.58, (60, 64, 69)), (4, (43, 59, 64, 65, 69)), (5.58, (59, 65, 69)), (7, (55, 62, 67))):
        for i, m in enumerate(note): g.metti(q + i * 0.015, piano_elettrico(m, 1.9 if q in (0, 4) else 0.7, 0.8), 0.22 * r.uniform(0.85, 1), tasti)
    for q, m in ((0, 38), (1.5, 38), (2.58, 45), (4, 31), (5.5, 31), (6.58, 35)): s = 0.5; g.metti(q, basso(triangolo(nota(m), s), 500) * np.interp(t(s), [0, 0.01, 0.35, s], [0, 1, 0.7, 0]), 0.75)
    tasti = g.filtra(g.stanza(tasti, 0.3, 1.0), lambda x: basso(x, 3200)); polvere = np.zeros(g.k); [polvere.__setitem__(int(q), r.uniform(-1, 1)) for q in r.uniform(0, g.k, 60)]
    return satura(g.y * 0.75 + tasti + g.filtra(polvere, lambda x: banda(x, 800, 6000)) * 0.12, 1.2), 84, 8

def base_quiz():
    g = Giro(112, 16); note = (60, 67, 63, 67, 60, 67, 63, 67, 60, 68, 63, 68, 59, 67, 62, 67) * 2; piz = np.zeros(g.k)
    for i, m in enumerate(note): s = 0.32; y = (triangolo(nota(m), s) + 0.35 * sega(nota(m), s)) * decadimento(s, 0.075, 0.001); g.metti(i * 0.5, svf(y, 900 + 2600 * np.exp(-t(s) / 0.04), 1.2), 0.5 if i % 2 else 0.68, piz)
    for i in range(16): f = 2100 if i % 2 == 0 else 1650; g.metti(i, campana(f, 0.05, 0.007) + 0.5 * alto(rumore(0.05, 3), 3000) * decadimento(0.05, 0.002), 0.4)
    for q, m in ((0, 36), (4, 36), (8, 32), (12, 31), (15, 35)): s = 1.3 if q < 15 else 0.5; g.metti(q, svf(sega(nota(m), s) + sega(nota(m) * 1.005, s, 0.3), 420, 1.1) * np.interp(t(s), [0, 0.02, s * 0.5, s], [0, 1, 0.6, 0]), 0.45)
    for q in (0, 8): g.metti(q, tom(62, 0.6), 0.5)
    return satura(g.stanza(piz, 0.35, 1.2) + g.y, 1.2), 112, 16

def base_otto_bit():
    g = Giro(150, 16); mel = ((0, 76, .5), (.5, 79, .5), (1, 81, .75), (2, 79, .5), (2.5, 76, .5), (3, 74, .75), (4, 72, .5), (4.5, 74, .5), (5, 76, 1.2), (6.5, 72, .5), (7, 69, .8), (8, 77, .5), (8.5, 81, .5), (9, 84, .75), (10, 83, .5), (10.5, 81, .5), (11, 79, .75), (12, 79, .5), (12.5, 77, .5), (13, 74, .5), (13.5, 71, .5), (14, 72, 1.4))
    for q, m, d in mel: s = d * g.s * 0.92; g.metti(q, quadra(nota(m) * (1 + 0.006 * np.sin(2 * np.pi * 6 * t(s)) * (d > 1)), s, 0.25) * np.interp(t(s), [0, 0.003, s * 0.6, s], [0, 1, 0.6, 0]), 0.3)
    for c, (b, tr) in enumerate(((45, (57, 60, 64)), (41, (53, 57, 60)), (43, (53, 57, 62)), (48, (55, 60, 64)))):
        for i in range(8): s = g.s * 0.46; g.metti(c * 4 + i * 0.5, triangolo(nota(b - (0 if i % 2 else 12)), s) * np.interp(t(s), [0, 0.003, s * 0.8, s], [0, 1, 0.9, 0]), 0.55)
        for i in range(16): s = g.s * 0.22; g.metti(c * 4 + i * 0.25, quadra(nota(tr[i % 3] + 12), s, 0.125) * np.interp(t(s), [0, 0.002, s], [0, 1, 0.2]), 0.1)
    for b in range(16): g.metti(b, sbriciola(cassa(0.16, 180, 60, 0.05), 5, 6), 0.5) if b % 2 == 0 else g.metti(b, sbriciola(alto(rumore(0.14, 7), 1200) * decadimento(0.14, 0.04), 4, 5), 0.42); g.metti(b + 0.5, sbriciola(rumore(0.04, 8) * decadimento(0.04, 0.01), 4, 3), 0.2)
    return g.y, 150, 16
