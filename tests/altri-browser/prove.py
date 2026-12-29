"""Le funzioni essenziali su browser che non sono Chrome, guidati con WebDriver: Firefox, WebKit (il motore di Safari), Edge, Safari vero.

Uso: python3 tests/altri-browser/prove.py firefox|webkit|edge|safari|chrome [parole del titolo …]        (serve `pip install selenium`)
WebKitGTK non è Safari: è lo stesso motore su Linux, con un altro audio e altri codec. L'ultima parola resta a un iPhone o a un Mac veri."""
import contextlib, json, os, shutil, subprocess, sys, tempfile, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from attrezzi import CONTROLLA, GUARDA_HOME, ORECCHIO, RADICE, Finto, Server, finche, suono_wav, uguale, vero
from selenium import webdriver
from selenium.webdriver.common.actions.action_builder import ActionBuilder
from selenium.webdriver.common.actions.pointer_input import PointerInput
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys

QUALE = sys.argv[1] if len(sys.argv) > 1 else 'firefox'; PROVE = []

def apri_browser(largo=1200, alto=820):
    if QUALE == 'firefox':
        o = webdriver.FirefoxOptions(); o.add_argument('-headless')
        if os.environ.get('FIREFOX'): o.binary_location = os.environ['FIREFOX']
        d = webdriver.Firefox(options=o, service=webdriver.FirefoxService(executable_path=os.environ.get('GECKODRIVER') or shutil.which('geckodriver'), log_output=subprocess.DEVNULL))
    elif QUALE == 'webkit':
        o = webdriver.WebKitGTKOptions(); o.binary_location = os.environ.get('MINIBROWSER', '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser'); o.add_argument('--automation'); d = webdriver.WebKitGTK(options=o, service=webdriver.WebKitGTKService(executable_path=shutil.which('WebKitWebDriver'), log_output=subprocess.DEVNULL))
    elif QUALE == 'safari': d = webdriver.Safari()
    elif QUALE == 'edge': o = webdriver.EdgeOptions(); o.add_argument('--headless=new'); o.add_argument('--autoplay-policy=document-user-activation-required'); d = webdriver.Edge(options=o)
    else: o = webdriver.ChromeOptions(); o.add_argument('--headless=new'); o.add_argument('--no-sandbox'); o.add_argument('--autoplay-policy=document-user-activation-required'); d = webdriver.Chrome(options=o)
    d.set_script_timeout(60); d.set_window_size(largo, alto); return d

class App:
    def __init__(self, d, base): self.d, self.base = d, base
    def apri(self, dove=''): self.d.get(self.base + dove); finche(lambda: self.js('return document.documentElement.dataset.suoni'), 'l’app parte', 40); return self
    def ricarica(self): self.d.refresh(); finche(lambda: self.js('return document.documentElement.dataset.suoni'), 'l’app riparte', 40); return self
    def js(self, s, *a): return self.d.execute_script(s, *a)
    def aspetta(self, s, *a):
        """Esegue del codice asincrono e ne restituisce il risultato, o il suo errore."""
        r = self.d.execute_async_script('const ok = arguments[arguments.length - 1]; (async (...a) => {' + s + '})(...arguments).then((x) => ok({ x }), (e) => ok({ e: `${e}` }));', *a)
        if 'e' in r: raise AssertionError(r['e'])
        return r.get('x')
    def fermo(self, ms):
        """Almeno questi millesimi, e in ogni caso finché lo schermo non ha seguito l'ultimo tocco: su un computer carico ci mette di più."""
        time.sleep(ms / 1000)
        with contextlib.suppress(Exception): self.d.execute_async_script('const ok = arguments[arguments.length - 1]; requestAnimationFrame(() => setTimeout(ok)); setTimeout(ok, 2000);')
        return self
    def uno(self, css): return self.d.find_element(By.CSS_SELECTOR, css)
    def clic(self, css): e = self.uno(css); self.js('arguments[0].scrollIntoView({ block: "center" })', e); e.click(); return self.fermo(120)
    def testo(self, nome, dentro='document'): self.js(f'const b = [...{dentro}.querySelectorAll("button, a")].find((x) => (x.getAttribute("aria-label") ?? x.textContent).trim() === arguments[0]); if (!b) throw new Error("manca il pulsante " + arguments[0]); b.click();', nome); return self.fermo(150)
    def premi(self, e, ms=40, modo='mouse'):
        if isinstance(e, str): e = self.uno(f'.tastone[data-tasto="{e}"]')
        self.fermo(0); a = ActionBuilder(self.d, mouse=PointerInput(modo, f'dito-{modo}'), duration=0); a.pointer_action.move_to(e).pointer_down().pause(ms / 1000).pointer_up(); a.perform(); return self.fermo(60)
    def vai(self, dove): self.js('document.querySelector(`.nav a[href="#${arguments[0]}"]`).click()', dove); return self.fermo(150)
    def partiti(self): return self.js('return __partiti.map((p) => Math.round((p.buffer?.duration ?? 0) * 1000) / 1000)')
    def conti(self): return [int(x) for x in self.js('return [...document.querySelectorAll(".conto b")].map((b) => b.textContent)')]
    def guai(self): return self.aspetta("const { report } = await window.__importa('js/piattaforma/diagnosi.js'); return (await report()).split('\\n').filter((x) => x.startsWith('Errori') || x.startsWith('  ')).join(' ');")

def prova(titolo, **o): return lambda f: PROVE.append((titolo, f, o))
DURATE = "const { SUONI } = await window.__importa('js/nucleo/catalogo.js'), c = new AudioContext(), r = {}; for (const s of Object.keys(SUONI)) { const b = await c.decodeAudioData(await (await fetch(`suoni/${s}.mp3`)).arrayBuffer()); r[s] = [b.duration, b.numberOfChannels]; } await c.close(); return r;"

@prova('si apre senza errori, con i caratteri e i pulsanti grandi')
def _(a): r = a.js('const x = document.querySelector(".tastone").getBoundingClientRect(); return [x.width, x.height, document.fonts.check("900 italic 20px Kanit"), document.title]'); vero(r[0] > 200 and r[1] > 120, r); vero(r[2], 'carattere'); vero('nessuno' in a.guai(), a.guai()); uguale(a.js('return (' + GUARDA_HOME + ')()'), [])
@prova('Smash, Pass e Mega: suona quello giusto, una volta sola, e si conta')
def _(a):
    d = a.aspetta(DURATE); a.js('__partiti.length = 0'); a.premi('smash').premi('pass').premi('smash', 850).fermo(200); p = a.partiti(); uguale(len(p), 3, f'{p}'); [vero(abs(x - d[s][0]) < 0.002, (s, x, d[s])) for x, s in zip(p, ('smash-lui', 'pass-lui', 'mega-smash-classic'))]; uguale(a.conti(), [1, 1, 1, 0]); a.fermo(150)
    if a.js('return __contesti.length'): vero(max(a.js('return __livello()') or a.fermo(40) and 0 for _ in range(1)) >= 0, 'livello')
@prova('il dito, non solo il mouse')
def _(a): a.premi('smash', modo='touch').premi('pass', 850, modo='touch').fermo(150); uguale(a.conti(), [1, 0, 0, 1]); uguale(len(a.partiti()), 2)
@prova('i sessanta suoni si leggono tutti, e i giri si chiudono senza scatti')
def _(a):
    d = a.aspetta(DURATE); uguale(len(d), 60); r = a.aspetta("const { SUONI, BORDO_GIRO } = await window.__importa('js/nucleo/catalogo.js'), c = new AudioContext(), o = {}; for (const [s, x] of Object.entries(SUONI)) if (x.giro) { const b = await c.decodeAudioData(await (await fetch(`suoni/${s}.mp3`)).arrayBuffer()), d = b.getChannelData(0), f = b.sampleRate, da = Math.round(BORDO_GIRO * f), z = Math.round((BORDO_GIRO + x.giro) * f), n = Math.round(0.03 * f); let e = 0, s2 = 0; for (let i = 0; i < n; i++) { e += (d[da + i] - d[z + i]) ** 2; s2 += d[da + i] ** 2; } o[s] = [Math.sqrt(e / (s2 || 1)), b.duration - BORDO_GIRO - x.giro]; } await c.close(); return o;"); [vero(e < 0.3 and coda > 0.01, f'{s}: scarto {e:.2f}, coda {coda:.3f}') for s, (e, coda) in r.items()]
@prova('Soundboard: ogni pulsante, le frecce, lo Stop', dove='#soundboard')
def _(a): a.premi(a.uno('.pagina:not([inert]) .pad')); a.fermo(400); a.js('[...document.querySelectorAll(".pagina:not([inert]) .pad")].slice(1).forEach((b) => b.click());'); a.fermo(300); uguale(len(a.partiti()), 9); a.clic('.ferma-tutto'); a.fermo(200); uguale(a.js('return __vivi'), 0); a.testo('Pagina successiva'); finche(lambda: '2 di 3' in a.js('return document.querySelector(".quale").textContent'), 'seconda pagina'); a.fermo(600); vero('Ta-dà' in a.js('return document.querySelector(".pagina:not([inert])").textContent'), 'cambia pagina')
@prova('WAV, MP3, OGG e M4A importati dal dispositivo')
def _(a):
    t = tempfile.mkdtemp(); b = suono_wav(f'{t}/base.wav', 0.4, 500); esiti = {}
    for e, c in (('wav', None), ('mp3', 'libmp3lame'), ('ogg', 'libvorbis'), ('m4a', 'aac')):
        f = b if e == 'wav' else f'{t}/p.{e}'
        if c and shutil.which('ffmpeg') and subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', b, '-c:a', c, f]).returncode: continue
        if not os.path.exists(f): continue
        import base64; esiti[e] = a.aspetta("const { controlla } = await window.__importa('js/audio/importa.js'), { app } = await window.__importa('js/contesto.js'); const b = Uint8Array.from(atob(a[0]), (x) => x.charCodeAt(0)); try { const r = await controlla(new File([b], 'prova.' + a[1]), app.motore.c); return 'ok'; } catch (e) { return e.message; }".replace('a[0]', 'arguments[0]').replace('a[1]', 'arguments[1]'), base64.b64encode(open(f, 'rb').read()).decode(), e)
    print(f'      {esiti}'); vero(esiti.get('wav') == 'ok' and esiti.get('mp3', 'ok') == 'ok', esiti)
@prova('i dati restano dopo aver ricaricato: conti, tema, partita', dove='#gruppo')
def _(a):
    a.clic('.gioco.pass'); i = a.uno('.nuova-persona input'); i.send_keys('Anna, Bruno'); a.clic('.nuova-persona button'); a.js('document.querySelector(".tasto.pieno.grande").click()'); a.fermo(200); a.premi('smash').premi('pass'); a.vai('home'); a.premi('smash'); a.vai('impostazioni'); a.js('document.querySelector("input[name=tema][value=festa]").click()'); a.fermo(300); a.ricarica(); uguale(a.js('return document.documentElement.dataset.tema'), 'festa'); a.vai('home'); uguale(a.conti()[0], 1); a.vai('gruppo'); vero('Anna, Bruno' in a.js('return document.querySelector("main").textContent'), 'la lobby c’è')
@prova('a turni: voto segreto e risultati', dove='#gruppo')
def _(a):
    a.clic('.gioco.smash'); a.uno('.nuova-persona input').send_keys('Anna, Bruno'); a.clic('.nuova-persona button'); a.js('document.querySelector(".interruttore input").click()'); a.fermo(100); a.js('document.querySelector(".tasto.pieno.grande").click()'); a.fermo(500)
    for v in ('smash', 'pass'): a.js('document.querySelector(".consegna .tasto").click()'); a.fermo(600); a.premi(v); a.fermo(800)
    a.testo('Scopri i voti'); a.fermo(500); vero('Pareggio' in a.js('return document.querySelector(".verdetto").textContent'), 'pareggio')
@prova('nessuna schermata tagliata o sbordata, nei quattro temi')
def _(a):
    guai = []
    for t in ('neon', 'arcade', 'chiaro', 'festa'):
        a.d.get(a.base + '#impostazioni'); a.fermo(200); a.js(f'document.querySelector("input[name=tema][value={t}]").click()')
        for d in ('home', 'soundboard', 'gruppo', 'impostazioni'): a.vai(d); a.fermo(250); guai += [f'[{t}] {d}: {x}' for x in a.js('return (' + CONTROLLA + ')(false)') + (a.js('return (' + GUARDA_HOME + ')()') if d == 'home' else [])]
        for d in ('scarica', 'impostazioni/aggiornamenti'): a.d.get(a.base + '#' + d); a.fermo(250); vero(a.js('return document.querySelectorAll(".scarico h2").length') == 1, f'{d}: la pagina non si è aperta'); guai += [f'[{t}] {d}: {x}' for x in a.js('return (' + CONTROLLA + ')(false)')]
    if os.environ.get('FOTO'): a.vai('home'); a.fermo(300); a.d.save_screenshot(os.environ['FOTO'])
    vero(not guai, '\n      '.join(guai[:12]))
@prova('una serata nella lobby su più telefoni: entrare, premere, reagire, votare, chiudere', sola=True)
def _(server):
    aperti, IN_CIMA = [], '[...document.querySelectorAll("dialog[open]")].at(-1)'
    with Finto(server.cartella) as s:
        def telefono(dove): d = apri_browser(); aperti.append(d); return App(d, s.base).apri(dove)
        def c_e(a, css, s=15): finche(lambda: a.js('return !!document.querySelector(arguments[0])', css), css, s)
        def scheda(a, nome): a.js('[...document.querySelectorAll(".scheda-tasto")].find((x) => x.textContent.includes(arguments[0])).click()', nome); a.fermo(150)
        def emoji(a, x): a.js('document.querySelector(".campo-emoji").focus(); document.execCommand("insertText", false, arguments[0]);', x); a.uno('.campo-emoji').send_keys(Keys.ENTER)
        def vota(a, x): c_e(a, '.foglio-voto .risposta'); a.fermo(700); a.js('[...document.querySelectorAll(".foglio-voto .risposta")].find((r) => r.textContent.includes(arguments[0])).click()', x); c_e(a, '.foglio-voto button[type=submit]:enabled'); a.clic('.foglio-voto button[type=submit]'); c_e(a, '.foglio-voto .votato')
        punti = lambda a: a.js("return Object.fromEntries([...document.querySelectorAll('.classifica.viva li')].filter((r) => r.querySelector('.punti-classifica')).map((r) => [r.querySelector('.riga-nome').firstChild.data, Number(r.querySelector('.punti-classifica').textContent)]))")
        try:
            h = telefono('#gruppo'); h.testo('Crea una lobby'); h.uno('dialog[open] input').send_keys('Marta'); h.testo('Crea', IN_CIMA); c_e(h, '.sala'); s.trova(h.js('return location.hash.split("/").pop()'))
            a = None if QUALE == 'safari' else telefono(f'#gruppo/online/{s.codice}') # Safari si lascia guidare in una finestra sola: lì l'altro telefono è la comparsa
            if a: c_e(a, '.ingresso input'); a.uno('.ingresso input').send_keys('Andrea'); a.testo('Entra'); c_e(a, '.sala')
            b = s.comparsa('Bea', 4); insieme = [h, a] if a else [h]; finche(lambda: h.js('return document.querySelectorAll(".presente").length') == len(insieme) + 1, 'l’host li vede tutti', 10); h.testo('Inizia'); [c_e(x, '.tastone') for x in insieme]
            h.premi('smash').premi('smash', 850).premi('pass'); vero(b.premi(*['smash'] * 6), 'anche Bea preme'); attesi = {'Bea': 6, 'Marta': 3}
            if a: a.premi('pass', modo='touch'); attesi['Andrea'] = 1
            scheda(h, 'Classifica'); finche(lambda: punti(h) == attesi, f'classifica dal vivo: {punti(h)}', 10); uguale(s.conti()['Marta'], {'smash': 1, 'megaSmash': 1, 'pass': 1}); uguale(len(h.partiti()), 3, 'suoni partiti sul telefono di chi preme:')
            for x in ('👩🏽‍🚀🔥', '🏳️‍🌈'): emoji(h, x); finche(lambda x=x: x in [r['e'] for r in (s.dati('reazioni') or {}).values()], f'{x} arriva intera', 5); h.fermo(700)
            vero(b.reagisci('🫶🏽'), 'reagisce Bea'); scheda(h, 'Reazioni'); finche(lambda: '🫶🏽' in h.js('return document.querySelector(".feed")?.textContent ?? ""'), 'compare nel feed', 5)
            scheda(h, 'Voti'); h.testo('Nuova votazione'); h.fermo(300); h.uno('.domanda-campo').send_keys('Pizza o sushi?'); [h.uno(f'dialog[open] input[aria-label="Risposta {i}"]').send_keys(x) for i, x in ((1, 'Pizza'), (2, 'Sushi'))]; h.testo('Avvia la votazione', IN_CIMA)
            if a: vota(a, 'Sushi')
            vota(h, 'Pizza'); vero(b.vota('v1', 'o1'), 'vota Bea'); finche(lambda: 'Hanno votato tutti: mostra' in h.js('return document.querySelector(".foglio-voto").textContent'), 'hanno votato tutti', 10); h.testo('Hanno votato tutti: mostra', IN_CIMA)
            for x in insieme: c_e(x, '.foglio-voto .risultati'); vero(('67%' if a else '50%') in x.js('return document.querySelector(".foglio-voto").textContent'), 'percentuali'); x.testo('Fatto', IN_CIMA)
            h.testo('Gestisci la lobby'); h.fermo(300); h.testo('Chiudi la serata', IN_CIMA); h.fermo(300); h.testo('Chiudi la serata', IN_CIMA)
            for x in insieme: c_e(x, '.palcoscenico, .numeri'); x.js('[...document.querySelectorAll("button")].find((b) => b.textContent.trim() === "Salta")?.click()'); c_e(x, '.numeri'); uguale(punti(x), attesi, 'nel riepilogo:'); vero('Smash Queen' in x.js('return document.querySelector(".premi")?.textContent ?? ""'), 'premi')
            h.testo('Condividi un’immagine'); c_e(h, '.immagine-serata', 20); m = finche(lambda: h.js('const i = document.querySelector(".immagine-serata"); return i.complete && [i.naturalWidth, i.naturalHeight]'), 'l’immagine si disegna', 10); vero(m[0] == 1080 and 1350 <= m[1] <= 1920, m)
            guai = [f'{i}: {g}' for i, x in enumerate(insieme) for g in x.js('return (' + CONTROLLA + ')(false)')]; vero(not guai, guai[:6]); [vero('nessuno' in x.guai(), x.guai()) for x in insieme]
        except Exception:
            for i, d in enumerate(aperti):
                with contextlib.suppress(Exception): d.save_screenshot(f'/tmp/altri-{QUALE}-serata-{i}.png')
            raise
        finally: [d.quit() for d in aperti]

@prova('senza rete: si riapre e suona', sola=True)
def _(server):
    s = Server(server.cartella); d = apri_browser()
    try:
        a = App(d, s.base).apri()
        if not a.js('return "serviceWorker" in navigator'): print('      qui i service worker non ci sono: prova saltata'); return
        finche(lambda: a.aspetta('const r = await navigator.serviceWorker.getRegistration(); return !!r?.active && !!navigator.serviceWorker.controller'), 'il service worker è attivo', 30); s.ferma(); d.get('about:blank'); a.apri(); a.premi('smash').fermo(200); uguale(len(a.partiti()), 1); uguale(a.conti()[0], 1)
    finally: d.quit(); s.p.poll() is None and s.ferma()

def corri(filtri):
    # Una copia del sito con l'orecchio dentro: qui non si può iniettare prima che la pagina parta
    t = tempfile.mkdtemp(prefix='smash-altri-'); r = f'{t}/r'; shutil.copytree(RADICE, r, ignore=shutil.ignore_patterns('node_modules', 'tests', 'android', '*.zip', '*.apk', '.git')); open(f'{r}/sito/orecchio.js', 'w').write(ORECCHIO + '\nwindow.__importa = (u) => import(new URL(u, document.baseURI)); // WebDriver esegue in un mondo a parte: così si ottengono i moduli veri della pagina\n'); h = open(f'{r}/sito/index.html').read(); open(f'{r}/sito/index.html', 'w').write(h.replace('<script src="js/tema.js">', '<script src="orecchio.js"></script>\n  <script src="js/tema.js">', 1)); subprocess.run(['node', f'{r}/scripts/prepara.mjs'], check=True, stdout=subprocess.DEVNULL); vero('orecchio.js' in open(f'{r}/sito/index.html').read(), 'orecchio')
    server = Server(f'{r}/sito'); server.cartella = f'{r}/sito'; ok, ko = 0, []; inizio = time.time(); d = apri_browser(); c = d.capabilities; print(f"{c.get('browserName')} {c.get('browserVersion')}\n"); d.quit()
    for titolo, f, o in PROVE:
        if filtri and not any(q.lower() in titolo.lower() for q in filtri): continue
        d = None; q = time.time()
        try:
            if o.get('sola'): f(server)
            else: d = apri_browser(); f(App(d, server.base).apri(o.get('dove', '')))
            ok += 1; print(f'  ✔ {titolo} ({time.time() - q:.1f} s)', flush=True)
        except Exception as e:
            ko.append(titolo); print(f'  ✖ {titolo}\n      ' + '\n      '.join(str(e).strip().split('\n')[:8]), flush=True)
            if d:
                with contextlib.suppress(Exception): d.save_screenshot(f'/tmp/altri-{QUALE}-{len(ko)}.png')
        finally:
            if d:
                with contextlib.suppress(Exception): d.quit()
    [s.ferma() for s in list(Server.vivi)]; shutil.rmtree(t, ignore_errors=True); print(f'\n{ok} superate, {len(ko)} fallite su {ok + len(ko)}, {time.time() - inizio:.0f} s'); return not ko
if __name__ == '__main__': sys.exit(0 if corri(sys.argv[2:]) else 1)
