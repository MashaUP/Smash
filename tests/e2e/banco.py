"""Il banco di prova: un browser vero, il sito servito come su GitHub Pages, e un orecchio sull'uscita audio.

Le prove premono l'interfaccia come farebbe una persona. Per sapere quale suono è partito non si chiede all'app: si ascolta il browser, cioè si guarda
ogni AudioBufferSourceNode che parte e si confronta il suo contenuto con i file veri di sito/suoni."""
import contextlib, json, os, re, shutil, subprocess, sys, tempfile, time, traceback
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from attrezzi import CONTROLLA, GUARDA_HOME, ORECCHIO, RADICE, Server, finche, suono_wav, uguale, vero  # noqa: F401

CHROME = os.environ.get('CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
PROVE = []


def prova(titolo, **opzioni):
    def segna(f): PROVE.append((os.path.basename(f.__code__.co_filename)[:-3], titolo, f, opzioni)); return f
    return segna


class App:
    """Una pagina di Smash! e i gesti di chi la usa."""
    def __init__(self, contesto, base, errori): self.c, self.base, self.errori = contesto, base, errori; self.g = None
    def pagina(self):
        g = self.c.new_page(); self.g = g
        g.on('pageerror', lambda e: self.errori.append(f'errore nella pagina: {e}')); g.on('console', lambda m: self.errori.append(f'console: {m.text}') if m.type == 'error' and 'raw.githubusercontent' not in (m.location or {}).get('url', '') + m.text and 'net::ERR_INTERNET_DISCONNECTED' not in m.text else None); return g
    def apri(self, dove='', attendi=True):
        if not self.g: self.pagina()
        self.g.goto(self.base + dove)
        if attendi: self.g.wait_for_selector('html[data-suoni]', state='attached', timeout=20000)
        return self
    def sveglia(self):
        """Dà al browser il permesso di suonare senza toccare niente, e aspetta che l'audio sia sveglio: su una macchina carica ci mette un po', e la prova parlerebbe di quello."""
        c = self.c.new_cdp_session(self.g); c.send('Runtime.evaluate', {'expression': '__contesti.at(-1)?.resume()', 'userGesture': True, 'awaitPromise': True}); c.detach(); finche(lambda: self.js("() => __contesti.at(-1)?.state === 'running'"), "l'audio si sveglia", 10); return self
    def ricarica(self): self.g.reload(); self.g.wait_for_selector('html[data-suoni]', state='attached'); return self
    def vai(self, dove): self.g.locator(f'.nav a[href="#{dove}"]').click(); self.g.wait_for_timeout(80); return self
    def js(self, f, a=None): return self.g.evaluate(f, a)
    def fermo(self, ms): self.g.wait_for_timeout(ms); return self
    # ── Toccare ──
    def tasto(self, nome): return self.g.locator(f'.tastone[data-tasto="{nome}"]')
    def premi(self, nome, ms=60): self.tieni(self.tasto(nome), ms); return self
    def tieni(self, dove, ms, via=None):
        r = dove.bounding_box(); x, y = r['x'] + r['width'] / 2, r['y'] + r['height'] / 2; m = self.g.mouse; m.move(x, y); m.down()
        if via: self.fermo(min(ms, 60)); m.move(x + via[0], y + via[1], steps=6)
        self.fermo(ms); m.up(); return self
    def dita(self):
        if not hasattr(self, '_cdp') or self._cdp_g is not self.g: self._cdp, self._cdp_g = self.c.new_cdp_session(self.g), self.g
        return lambda tipo, punti: self._cdp.send('Input.dispatchTouchEvent', {'type': tipo, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in punti]})
    def centro(self, dove): r = dove.bounding_box(); return r['x'] + r['width'] / 2, r['y'] + r['height'] / 2
    def scorri(self, da, a, passi=12, ms=12):
        d = self.dita(); d('touchStart', [(1, *da)])
        for i in range(1, passi + 1): d('touchMove', [(1, da[0] + (a[0] - da[0]) * i / passi, da[1] + (a[1] - da[1]) * i / passi)]); self.fermo(ms)
        d('touchEnd', []); return self
    def bottone(self, nome, dentro=None): return (dentro or self.g).get_by_role('button', name=nome, exact=True)
    def finestra(self): return self.g.locator('dialog[open]').last
    def conferma(self, nome): self.finestra().get_by_role('button', name=nome, exact=True).click(); self.fermo(60); return self
    # ── Ascoltare ──
    def impara(self):
        """Le firme dei file veri, decodificati da questo stesso browser."""
        if not hasattr(self, 'firme'): self.firme = self.js("""async () => { const { SUONI } = await import(new URL('js/nucleo/catalogo.js', document.baseURI)), c = window.__contesti.at(-1), r = {}; for (const s of Object.keys(SUONI)) r[s] = window.__firma(await c.decodeAudioData(await (await fetch(`suoni/${s}.mp3`)).arrayBuffer())); return r; }""")
        return self.firme
    def partiti(self):
        """I nomi dei suoni partiti davvero, nell'ordine."""
        f = self.impara(); r = []
        for x in self.js("() => __partiti.map((p) => ({ ...__firma(p.buffer ?? { getChannelData: () => [0], duration: 0 }), giro: p.giro, da: p.da, t: p.t, finito: p.finito }))"):
            k = [n for n, y in f.items() if abs(y['durata'] - x['durata']) < 1e-4 and abs(y['forma'] - x['forma']) < 1e-6]; r.append(k[0] if len(k) == 1 else f"?{x['durata']:.3f}")
        return r
    def silenzio(self): self.js('() => { __partiti.length = 0; }'); return self
    def suonano(self): return self.js('() => __vivi')
    def finiti(self, s=10): finche(lambda: self.suonano() == 0, 'tutti i suoni finiscono', s); return self
    def livello(self, ms=400):
        """Il picco in uscita nei prossimi ms millesimi."""
        m, fine = 0.0, time.time() + ms / 1000
        while time.time() < fine: m = max(m, self.js('() => __livello()')); self.fermo(15)
        return m
    # ── Guardare ──
    def conti(self): return [int(x.replace('.', '')) for x in self.g.locator('.conto b').all_inner_texts()]
    def avviso(self): return ' '.join(self.g.locator('.avviso p').all_inner_texts())


TELEFONO = dict(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, device_scale_factor=2)
COMPUTER = dict(viewport={'width': 1280, 'height': 800})

def corri(filtri):
    tmp = tempfile.mkdtemp(prefix='smash-prove-'); server = Server(); ok, ko = 0, []; inizio = time.time(); gruppo = None
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=['--autoplay-policy=document-user-activation-required'])
        for file, titolo, f, o in PROVE:
            if filtri and not any(q.lower() in f'{file} {titolo}'.lower() for q in filtri): continue
            if file != gruppo: print(f'\n{file}', flush=True); gruppo = file
            errori = []; q = time.time(); c = None
            try:
                if o.get('sola'): f(p, server, tmp)
                else:
                    c = b.new_context(**{'locale': 'it-IT', 'timezone_id': 'Europe/Rome', 'service_workers': 'block', 'accept_downloads': True, **(TELEFONO if o.get('telefono') else COMPUTER), **o.get('contesto', {})}); c.add_init_script(ORECCHIO)
                    c.route('https://raw.githubusercontent.com/**', o['github'] if 'github' in o else lambda r: r.fulfill(status=404)); a = App(c, server.base, errori); a.tmp = tmp; a.apri(o.get('dove', '')) if o.get('apri', True) else None; a.sveglia() if o.get('apri', True) and not o.get('fredda') else None; f(a)
                assert not errori or o.get('errori'), '; '.join(errori[:3]); ok += 1; print(f'  ✔ {titolo} ({time.time() - q:.1f} s)', flush=True)
            except Exception as e:
                ko.append(titolo); print(f'  ✖ {titolo}\n      ' + ('\n      '.join(str(e).strip().split('\n')[:14])), flush=True)
                if not isinstance(e, AssertionError) or os.environ.get('TRACCIA'): print('      ' + '      '.join(traceback.format_exc().split('\n')[-8:]))
                if c and c.pages:
                    with contextlib.suppress(Exception): c.pages[-1].screenshot(path=f'/tmp/smash-{len(ko)}.png')
            finally:
                if c: c.close()
                for s in list(Server.vivi):
                    if s is not server: s.ferma()
        b.close()
    server.ferma(); shutil.rmtree(tmp, ignore_errors=True); print(f'\n{ok} superate, {len(ko)} fallite su {ok + len(ko)}, {time.time() - inizio:.0f} s'); [print(f'  ✖ {k}') for k in ko]; return not ko
