"""Rifà le immagini del manifesto, l'anteprima per i link condivisi e quelle del README, dall'app vera.

Uso: python3 scripts/schermate.py        (serve `pip install playwright pillow` e un Chrome installato)
Le immagini non entrano nella memoria offline: servono solo a negozi, anteprime e documenti."""
import os, re, sys, tempfile
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../tests/e2e'))
from banco import App, CHROME, RADICE, Server, sync_playwright
from serata import Serata, insieme, scheda
from PIL import Image

ICONE, DOC = f'{RADICE}/sito/icone', f'{RADICE}/docs/schermate'; os.makedirs(DOC, exist_ok=True)
def riduci(p, colori=256): Image.open(p).convert('RGB').quantize(colori, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(p, optimize=True)

def conti(a, s, p, ms, mp):
    """Contatori verosimili, scritti passando dalla stessa funzione che usa l'app."""
    a.js("async (n) => { const { app } = await import(new URL('js/contesto.js', document.baseURI)), { conta } = await import(new URL('js/nucleo/conteggi.js', document.baseURI)); app.stato.cambia({ conteggi: (c) => { const o = Date.now(); for (const [t, q] of Object.entries(n)) for (let i = 0; i < q; i++) c = conta(c, t, o); return c; } }); }", {'smash': s, 'pass': p, 'megaSmash': ms, 'megaPass': mp})
def tema(a, t): a.vai('impostazioni'); a.g.locator(f'input[name=tema][value={t}]').check(force=True); a.vai('home')
def lobby(a):
    a.vai('gruppo'); a.g.locator('.gioco.pass').click(); i = a.g.get_by_label('Nome di chi gioca'); i.fill('Anna, Bruno, Carla, Dino'); i.press('Enter'); a.bottone('Inizia').click()
    for k, (s, p) in enumerate(((5, 2), (3, 3), (4, 1), (1, 4))): a.g.locator('.chi .opzione').nth(k).click(); [a.premi('smash', 8) for _ in range(s)]; [a.premi('pass', 8) for _ in range(p)]
    a.g.locator('.chi .opzione').nth(0).click(); a.g.mouse.move(2, 2); a.fermo(900)
def serata(p):
    """La lobby su più telefoni, con il server finto delle prove: si gioca, si è votato, si è finito."""
    T = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True); f = [f'/tmp/s-serata-{i}.png' for i in range(3)]
    with Serata(p, tempfile.mkdtemp()) as s:
        h = s.crea('Marta', T); a = s.entra('Andrea', T); b = [s.comparsa(n, c) for n, c in (('Giulia', 4), ('Luca', 6), ('Sofia', 8))]; [s.semina(f'pubblico/presenza/{x.uid}', True) for x in b]; s.inizia(); t = {x['n']: k for k, x in s.dati('pubblico/tavola/tasti').items()}
        b[0].premi(*['smash'] * 14, *['pass'] * 3, *[t['Bruh']] * 6); b[1].premi(*['pass'] * 11, 'megaPass', *[t['Applausi']] * 5, t['Wow']); b[2].premi(*['smash'] * 7, *['pass'] * 6, 'megaSmash', *[t['Risate']] * 4); [a.tasto('smash').tap() for _ in range(9)]; [h.tasto('pass').tap() for _ in range(5)]; a.fermo(400)
        a.tasto('smash').tap(); insieme(*[lambda x=x, e=e: x.reagisci(e) for x, e in zip(b, ('😂', '🔥🔥', '👑'))]); a.fermo(750); a.g.screenshot(path=f[0])
        scheda(h, 'Voti'); h.bottone('Nuova votazione').click(); g = h.finestra(); g.get_by_label('Domanda').fill('Chi è il più caotico della serata?'); [g.get_by_label(f'Risposta {i + 1}', exact=True).fill(n) for i, n in enumerate(('Giulia', 'Luca', 'Sofia'))]; g.locator('.durate .opzione', has_text='Senza tempo').click(); h.bottone('Avvia la votazione').click(); a.g.wait_for_selector('.foglio-voto .scheda-voto'); a.fermo(600)
        for x, r in ((a, 'Luca'), (h, 'Luca')): x.g.locator('.foglio-voto .risposta', has_text=r).click(); x.g.locator('.foglio-voto button[type=submit]').click(); x.g.wait_for_selector('.foglio-voto .votato')
        [x.vota('v1', o) for x, o in zip(b, ('o1', 'o0', 'o2'))]; h.g.locator('.foglio-voto').get_by_role('button', name='Hanno votato tutti: mostra').click(); a.g.wait_for_selector('.foglio-voto .risultati'); a.fermo(1500); a.g.screenshot(path=f[1]); [x.bottone('Fatto').click() for x in (a, h)]
        h.bottone('Gestisci la lobby').click(); h.bottone('Chiudi la serata').click(); h.g.wait_for_selector('dialog >> text=Chiudere la serata?'); h.conferma('Chiudi la serata'); a.g.wait_for_selector('.palcoscenico, .numeri'); a.bottone('Salta').click(); a.g.wait_for_selector('.numeri'); a.fermo(900); a.g.screenshot(path=f[2])
    return f

server = Server()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--autoplay-policy=document-user-activation-required'])
    def app(w, h, dpr, tocco): c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dpr, has_touch=tocco, is_mobile=tocco, locale='it-IT', service_workers='block'); c.route('https://raw.githubusercontent.com/**', lambda r: r.fulfill(status=404)); return App(c, server.base, []).apri()
    a = app(390, 844, 2, True); conti(a, 27, 14, 3, 1); a.premi('smash', 20).fermo(230); a.g.screenshot(path=f'{ICONE}/schermata-telefono.png'); riduci(f'{ICONE}/schermata-telefono.png')
    f = []
    for t in ('neon', 'arcade', 'chiaro', 'festa'): tema(a, t); a.premi('smash', 20).fermo(200); a.g.screenshot(path=f'/tmp/s-{t}.png'); f.append(f'/tmp/s-{t}.png')
    tema(a, 'neon'); a.vai('soundboard'); a.fermo(200); a.g.screenshot(path='/tmp/s-board.png'); lobby(a); a.g.screenshot(path='/tmp/s-lobby.png')
    for nome, elenco in (('temi', f), ('gioco', ['/tmp/s-neon.png', '/tmp/s-board.png', '/tmp/s-lobby.png']), ('serata', serata(p))):
        im = [Image.open(x).convert('RGB').resize((390, 844), Image.LANCZOS) for x in elenco]; t = Image.new('RGB', (len(im) * 410 - 20, 844), '#ffffff'); [t.paste(x, (k * 410, 0)) for k, x in enumerate(im)]; t.save(f'{DOC}/{nome}.jpg', quality=90)
    a = app(1440, 900, 1, False); conti(a, 27, 14, 3, 1); a.premi('smash', 20).fermo(230); a.g.screenshot(path=f'{ICONE}/schermata-computer.png'); riduci(f'{ICONE}/schermata-computer.png')
    # Anteprima dei link: solo il marchio e i due pulsanti
    a = app(1200, 630, 1, False); a.js("() => { const s = (q, x) => { for (const e of document.querySelectorAll(q)) Object.assign(e.style, x); }; s('.nav, .testata-tasti, .sotto', { display: 'none' }); s('#app', { gridTemplate: '\"main\" 1fr / 1fr' }); s('.home .testata', { justifyContent: 'center', paddingTop: '26px' }); s('.home .testata .marchio', { visibility: 'visible', flex: 'none', fontSize: '104px' }); s('.home', { paddingBottom: '46px' }); }"); a.fermo(300); a.g.screenshot(path=f'{ICONE}/anteprima.png'); riduci(f'{ICONE}/anteprima.png'); b.close()
server.ferma(); [print(f'{os.path.relpath(x, RADICE)}: {Image.open(x).size}, {os.path.getsize(x) // 1024} KB') for x in (f'{ICONE}/schermata-telefono.png', f'{ICONE}/schermata-computer.png', f'{ICONE}/anteprima.png', f'{DOC}/temi.jpg', f'{DOC}/gioco.jpg', f'{DOC}/serata.jpg')]
