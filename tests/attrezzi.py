"""Pezzi comuni a tutte le prove nel browser: il server, l'orecchio sull'uscita audio, l'occhio sulle schermate. Senza librerie esterne."""
import json, math, os, secrets, string, struct, subprocess, time, urllib.error, urllib.request, wave

RADICE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))

# L'orecchio: si mette davanti al Web Audio del browser e annota ogni suono che parte, con il suo contenuto. Non chiede niente all'app
ORECCHIO = r"""
(() => {
  const w = window, S = AudioBufferSourceNode.prototype, avvia = S.start, collega = AudioNode.prototype.connect; w.__partiti = []; w.__vivi = 0; w.__contesti = [];
  const firma = (b) => { const d = b.getChannelData(0); let h = 0, picco = 0; for (let i = 0; i < d.length; i += 7) picco = Math.max(picco, Math.abs(d[i])); let k = 0; while (k < d.length && Math.abs(d[k]) < picco * 0.02) k++; for (let i = k; i < Math.min(d.length, k + 24000); i += 40) h += Math.abs(d[i]); return { forma: h / (picco || 1), durata: b.duration }; };
  w.__firma = firma;
  S.start = function (quando, da, ...r) { const x = { t: performance.now(), da: da ?? 0, giro: this.loop, giroDa: this.loopStart, giroA: this.loopEnd, buffer: this.buffer, finito: null, nodo: this }; w.__partiti.push(x); /* il nodo si tiene: Chrome butta via quelli già fermati senza sempre avvisare che sono finiti */ w.__vivi++; this.addEventListener('ended', () => { x.finito = performance.now(); w.__vivi--; }); return avvia.call(this, quando, da, ...r); };
  AudioNode.prototype.connect = function (a, ...r) { if (a === this.context.destination && !this.context.__orecchio && !(this.context instanceof OfflineAudioContext)) { const o = this.context.createAnalyser(); o.fftSize = 2048; this.context.__orecchio = o; w.__contesti.push(this.context); collega.call(this, o); } return collega.call(this, a, ...r); };
  w.__livello = () => { const c = w.__contesti.at(-1); if (!c) return 0; const d = new Float32Array(2048); c.__orecchio.getFloatTimeDomainData(d); let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); return m; };
})();
"""

# L'occhio: cerca testi tagliati o che escono, comandi troppo piccoli per un dito, finestre fuori dallo schermo
CONTROLLA = r"""(tocco) => {
  const guai = [], W = innerWidth, H = innerHeight, vis = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 0 && r.height > 0 && !e.closest('[inert], .letto, .nascosto, .scoppi, .raggi'); };
  const chi = (e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} «${(e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 40)}»`, cima = [...document.querySelectorAll('dialog[open]')].at(-1), dove = cima ?? document.body;
  if (document.documentElement.scrollWidth > W + 1 || document.body.scrollWidth > W + 1) guai.push(`la pagina è larga ${Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)} su ${W}`);
  for (const e of dove.querySelectorAll('.contenuto, .schermata, .foglio, .foglio-corpo, .scheda, .classifica')) if (vis(e) && e.scrollWidth > e.clientWidth + 1 && ['auto', 'scroll'].includes(getComputedStyle(e).overflowX)) guai.push(`${chi(e)}: scorre di lato (${e.scrollWidth} su ${e.clientWidth})`);
  for (const e of dove.querySelectorAll('*')) {
    if (!vis(e) || e.closest('svg')) continue; const testo = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()), s = getComputedStyle(e), r = e.getBoundingClientRect();
    if (testo && (s.overflowX === 'hidden' || s.overflowX === 'clip') && e.scrollWidth > e.clientWidth + 1 && s.textOverflow !== 'ellipsis' && !(s.webkitLineClamp > 0)) guai.push(`${chi(e)}: testo tagliato (${e.scrollWidth} su ${e.clientWidth})`);
    if (testo) { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(), nastro = e.closest('.linguette, .tabella-larga, .chi, .fila-voti, .presenti-nastro, .categorie, .idee, .rapide'); if (!nastro && q.width && (q.left < -1 || q.right > W + 1)) guai.push(`${chi(e)}: testo fuori dallo schermo (${Math.round(q.left)}–${Math.round(q.right)} su ${W})`); const b = e.closest('button, .tasto, .opzione, a, label.opzione'); if (b && b !== e.closest('.riga') && !nastro) { const k = b.getBoundingClientRect(); if (q.right > k.right + 2 || q.left < k.left - 2 || q.bottom > k.bottom + 3 || q.top < k.top - 3) guai.push(`${chi(b)}: il testo «${e.textContent.trim().slice(0, 20)}» esce dal pulsante`); } }
    if (tocco && e.matches('button, a[href], input:not([type=radio], [type=checkbox], [type=range]), select, label.opzione, label.interruttore') && !e.closest('.prosa, .contatori-nascosti, .colori, .icone-griglia')) { if (r.height < 39.5 || r.width < 39.5) guai.push(`${chi(e)}: troppo piccolo da toccare (${Math.round(r.width)}×${Math.round(r.height)})`); }
  }
  if (!cima) for (const t of document.querySelectorAll('.testata')) { const u = t.querySelector('h1'), g = document.createRange(); if (!u) continue; g.selectNodeContents(u); const q = g.getBoundingClientRect(); for (const b of t.querySelectorAll('.testata-tasti > *, button')) { const r = b.getBoundingClientRect(); if (!u.contains(b) && r.width && q.width && r.left < q.right - 1 && r.right > q.left + 1 && r.top < q.bottom - 1 && r.bottom > q.top + 1) guai.push(`${chi(b)} copre il titolo`); } }
  if (!cima) for (const t of document.querySelectorAll('.nav-voci a')) { const r = t.getBoundingClientRect(); if (r.bottom > H + 1 || r.right > W + 1) guai.push(`navigazione fuori dallo schermo: ${chi(t)}`); }
  if (cima) { const f = cima.querySelector('.foglio').getBoundingClientRect(); if (f.top < -1 || f.bottom > H + 1 || f.left < -1 || f.right > W + 1) guai.push(`la finestra esce dallo schermo (${Math.round(f.top)}–${Math.round(f.bottom)} su ${H})`); const x = cima.querySelector('.foglio-testa button').getBoundingClientRect(); if (x.top < 0) guai.push('non si vede come chiudere la finestra'); }
  return [...new Set(guai)];
}"""
GUARDA_HOME = r"""() => { const H = innerHeight, g = [], n = document.querySelector('.nav').getBoundingClientRect(), a = [...document.querySelectorAll('.tastone .corpo')].map((e) => e.getBoundingClientRect()); for (const r of a) { if (r.top < 0 || r.bottom > H + 1 || r.left < 0 || r.right > innerWidth + 1) g.push('un pulsante esce dallo schermo'); if (r.width < 120 || r.height < 84) g.push(`pulsante piccolo ${Math.round(r.width)}×${Math.round(r.height)}`); if (n.top > H / 2 && r.bottom > n.top + 1) g.push('un pulsante finisce sotto la navigazione'); } const [s, p] = a; if (!(s.bottom <= p.top + 1 || s.right <= p.left + 1)) g.push('i pulsanti si accavallano'); return g; }"""


class Server:
    vivi = []
    def __init__(self, cartella=None, porta=0, registro=None):
        Server.vivi.append(self); self.dati = (cartella, registro); self.p = subprocess.Popen(['node', os.path.join(RADICE, 'scripts/servi.mjs'), '--porta', str(porta), '--cartella', cartella or os.path.join(RADICE, 'sito'), *(['--registro', registro] if registro else [])], stdout=subprocess.PIPE, text=True); self.base = self.p.stdout.readline().strip()
    def riparti(self): Server.__init__(self, self.dati[0], int(self.base.split(':')[2].split('/')[0]), self.dati[1])
    def ferma(self): self.p.terminate(); self.p.wait(); Server.vivi = [s for s in Server.vivi if s is not self]


ORA = {'.sv': 'timestamp'}
def piu(n=1): return {'.sv': {'increment': n}}

class Finto:
    """Il Firebase finto di tests/finto/server.mjs: serve il sito, fa entrare le persone e tiene i dati con le regole vere. `via` è la lobby di cui si parla."""
    def __init__(self, cartella=None):
        self.srv = subprocess.Popen(['node', os.path.join(RADICE, 'tests/finto/server.mjs'), *(['--cartella', cartella] if cartella else [])], stdout=subprocess.PIPE, text=True); self.base = self.srv.stdout.readline().strip(); self.casa = self.base.replace('/Smash/', ''); self.codice = self.via = None
        self.links = json.load(open(os.path.join(RADICE, 'links.json'), encoding='utf8')); self.links['online'] = {'apiKey': 'chiave-di-prova-' + 'x' * 16, 'databaseURL': f'{self.casa}?ns=smash'}
    def __enter__(self): return self
    def __exit__(self, *_): self.srv.terminate(); self.srv.wait()
    def chiedi(self, via, corpo=None, metodo='POST'):
        r = urllib.request.Request(self.casa + via, data=None if corpo is None else json.dumps(corpo).encode(), method=metodo, headers={'content-type': 'application/json'})
        try: return json.load(urllib.request.urlopen(r, timeout=10))
        except urllib.error.HTTPError as e: return {'errore': e.code}
    def prova(self, cosa, **x): return self.chiedi('/__prova', {'cosa': cosa, **x})
    def trova(self, codice): self.codice = codice; self.via = next(f'stanze/{g}/{codice}' for g, v in self.prova('dati', via='stanze').items() if codice in v)
    def dati(self, via=''): return self.prova('dati', via='/'.join(x for x in (self.via, via) if x))
    def semina(self, via, valore): self.prova('semina', via=f'{self.via}/{via}', valore=valore)
    def conti(self): return {self.nome(u): c for u, c in (self.dati('conti') or {}).items()}
    def nome(self, uid): return self.dati('pubblico/persone')[uid]['n']
    def uid(self, nome): return next(u for u, p in self.dati('pubblico/persone').items() if p['n'] == nome)
    def comparsa(self, nome, colore=1): return Comparsa(self, nome, colore)


class Comparsa:
    """Una persona senza schermo. Restituisce True se il server ha accettato."""
    def __init__(self, s, nome, colore=1):
        self.s, self.nome = s, nome; r = s.chiedi('/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x', {'returnSecureToken': True}); self.uid, self.gettone = r['localId'], r['idToken']; self.entrata = self.manda({f'pubblico/persone/{self.uid}': {'n': nome, 'c': colore, 'e': ORA}, 'pubblico/quanti': piu(), f'pubblico/presenza/{self.uid}': True}) if colore is not None else False
        if self.entrata is False and colore is not None: self.entrata = self.manda({f'pubblico/persone/{self.uid}': {'n': nome, 'c': colore, 'e': ORA}, 'pubblico/quanti': piu()})
    def manda(self, x): r = self.s.chiedi(f'/{self.s.via}.json?auth={self.gettone}', x, 'PATCH'); return not (isinstance(r, dict) and 'errore' in r)
    def legge(self, via): r = self.s.chiedi(f'/{self.s.via}/{via}.json?auth={self.gettone}', metodo='GET'); return r if not (isinstance(r, dict) and 'errore' in r) else 'negato'
    def id(self): return f'{int(time.time() * 1000):x}'.rjust(12, '0') + ''.join(secrets.choice(string.ascii_lowercase) for _ in range(6))
    def azione(self, tipo, id=None): id = id or self.id(); return {f'azioni/{self.uid}/{id}': tipo, f'registro/{self.uid}/u': id, f'registro/{self.uid}/n': piu(), f'conti/{self.uid}/{tipo}': piu()}
    def premi(self, *tipi): return all([self.manda(self.azione(t)) for t in tipi])
    def reagisci(self, emoji): i = self.id(); return self.manda({f'reazioni/{i}': {'chi': self.uid, 'e': emoji, 'q': ORA}, f'registro/{self.uid}/r': ORA, f'registro/{self.uid}/w': i})
    def vota(self, v, o): return self.manda({f'voti/{v}/chi/{self.uid}/q': True, f'voti/{v}/n': piu(), f'voti/{v}/ultima': o, f'voti/{v}/conti/{o}': piu()})


def uguale(a, b, che=''): assert a == b, f'{che} atteso {b!r}, trovato {a!r}'
def vero(x, che): assert x, che
def finche(f, che, s=4):
    fine = time.time() + s
    while True:
        try:
            x = f()
            if x: return x
        except AssertionError: pass
        if time.time() > fine: raise AssertionError(f'non è successo: {che}')
        time.sleep(0.03)

def infine(leggi, atteso, che='', s=4):
    """Lo schermo si aggiorna un attimo dopo il tocco, e su un computer carico anche di più: si aspetta il valore giusto. Se non arriva, si dice che cosa c'era."""
    fine = time.time() + s; x = leggi()
    while x != atteso and time.time() < fine: time.sleep(0.03); x = leggi()
    uguale(x, atteso, che)

def suono_wav(percorso, secondi=0.5, hz=440, silenzio=0.0, volume=0.5):
    with wave.open(percorso, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050); n = int(22050 * silenzio); w.writeframes(b'\0\0' * n + b''.join(struct.pack('<h', int(32767 * volume * math.sin(2 * math.pi * hz * i / 22050) * min(1, i / 200))) for i in range(int(22050 * secondi))))
    return percorso
