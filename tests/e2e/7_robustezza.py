import random
from banco import *

DOVE = ('home', 'soundboard', 'gruppo', 'gruppo/turni', 'gruppo/lobby', 'impostazioni', 'impostazioni/suoni', 'impostazioni/privacy', 'impostazioni/informazioni', 'impostazioni/scarica', 'impostazioni/aggiornamenti')
SENZA_NOME = """() => { const v = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('[inert]'); }, nome = (e) => (e.getAttribute('aria-label') ?? '').trim() || (e.labels?.length ? [...e.labels].map((l) => l.textContent.trim()).join(' ') : '') || (document.getElementById(e.getAttribute('aria-labelledby') ?? '')?.textContent ?? '').trim() || e.textContent.trim() || e.title; return [...document.querySelectorAll('button, a[href], input, select, summary, [role=button], [role=tab]')].filter((e) => v(e) && !e.closest('[aria-hidden="true"]') && !nome(e)).map((e) => e.outerHTML.slice(0, 160)); }"""
def partite(a):
    """Una partita a turni, una lobby e un suono importato, per avere tutte le schermate piene."""
    for g in ('smash', 'pass'): a.vai('gruppo'); a.g.locator(f'.gioco.{g}').click(); i = a.g.get_by_label('Nome di chi gioca'); i.fill('Anna, Bruno, Carla'); i.press('Enter'); a.bottone('Inizia').click(); a.fermo(700); a.premi('smash', 30).fermo(80)

@prova('ogni comando ha un nome per i lettori di schermo, in tutte le schermate e finestre')
def _(a):
    partite(a); senza = []
    for d in ('home', 'soundboard', 'gruppo', 'impostazioni', 'impostazioni/suoni', 'impostazioni/informazioni', 'impostazioni/scarica', 'impostazioni/aggiornamenti'): a.g.goto(a.base + '#' + d); a.fermo(80); senza += [f'{d}: {x}' for x in a.js(SENZA_NOME)]
    a.vai('home'); a.g.get_by_role('button', name=re.compile('^Voci e pacchetti')).click(); a.fermo(80); senza += a.js(SENZA_NOME); a.bottone('Chiudi').click(); a.vai('soundboard'); a.bottone('Modifica la Soundboard').click(); a.fermo(60); senza += a.js(SENZA_NOME); a.bottone('Modifica Bruh').click(); a.fermo(60); senza += a.js(SENZA_NOME); a.bottone('Cambia').click(); a.fermo(60); senza += a.js(SENZA_NOME); uguale(senza, [])
    uguale(a.js("() => [document.documentElement.lang, document.querySelectorAll('main').length, document.querySelectorAll('h1').length <= 1]"), ['it', 1, True])
@prova('solo tastiera: si raggiunge tutto, si apre, si chiude, e si torna dov’eri')
def _(a):
    k = a.g.keyboard; visti = []
    for _ in range(14): k.press('Tab'); visti.append(a.js("() => { const e = document.activeElement; return (e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 30); }"))
    vero('Vai al contenuto' in visti[0] or 'contenuto' in visti[0], visti); vero(any(v.startswith('Smash') for v in visti) and any(v.startswith('Pass') for v in visti) and any(v.startswith('Voci e pacchetti') for v in visti), visti); vero('Impostazioni' in ' '.join(visti), visti)
    c = a.g.get_by_role('button', name=re.compile('^Voci e pacchetti')); c.focus(); k.press('Enter'); a.fermo(150); vero(a.js("() => document.activeElement.closest('dialog') !== null"), 'il fuoco entra nella finestra')
    for _ in range(40): k.press('Tab')
    vero(a.js("() => document.activeElement === document.body || document.activeElement.closest('dialog') !== null"), 'e non ne esce'); k.press('Escape'); a.fermo(200); uguale(a.g.locator('dialog[open]').count(), 0); vero(a.js("() => document.activeElement.getAttribute('aria-label')?.startsWith('Voci e pacchetti')"), 'il fuoco torna sul pulsante di prima')
@prova('con «riduci movimento» non si muove niente', contesto={'reduced_motion': 'reduce'})
def _(a): a.premi('smash').premi('pass', 800); a.fermo(40); uguale(a.js("() => document.getAnimations().filter((x) => x.playState === 'running' && (x.effect.getComputedTiming().duration > 60)).map((x) => x.animationName ?? x.transitionProperty)"), []); a.vai('soundboard'); a.g.locator('.pagina:not([inert]) .pad').first.click(); a.fermo(60); uguale(a.partiti()[-1], 'bruh')
@prova('contrasto forte del sistema: i pulsanti si distinguono', contesto={'forced_colors': 'active'})
def _(a): vero(a.js("() => [...document.querySelectorAll('.tastone .corpo')].every((e) => { const s = getComputedStyle(e); return parseFloat(s.borderTopWidth) > 0 || s.forcedColorAdjust === 'none' || s.outlineStyle !== 'none'; })"), 'hanno un bordo')
@prova('dal tocco al suono: la parte che dipende dall’app', telefono=True)
def _(a):
    a.premi('smash'); a.js("() => { window.__ritardi = []; const s = AudioBufferSourceNode.prototype.start; let t0 = 0; addEventListener('pointerup', (e) => { t0 = performance.now(); }, true); AudioBufferSourceNode.prototype.start = function (...x) { __ritardi.push(performance.now() - t0); return s.apply(this, x); }; }"); b = a.tasto('smash')
    for _ in range(40): b.tap(); a.fermo(20)
    r = sorted(a.js('() => __ritardi')); l = a.js("() => { const c = __contesti.at(-1); return [c.baseLatency * 1000, c.outputLatency * 1000]; }"); print(f'      app: mediana {r[len(r) // 2]:.2f} ms, 95% {r[int(len(r) * .95)]:.2f} ms (tocchi {len(r)}); sistema audio di questa macchina: {l[0]:.0f} + {l[1]:.0f} ms'); vero(len(r) == 40 and r[int(len(r) * .95)] < 8, r)
IPHONE = {'user_agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'}
@prova('iPhone: di serie si sente anche in silenzioso, e si può scegliere la musica delle altre app', telefono=True, apri=False, contesto=IPHONE)
def _(a): a.c.add_init_script("Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' } });"); a.apri('#impostazioni'); t = lambda: a.js('() => navigator.audioSession.type'); uguale(t(), 'playback'); s = a.g.get_by_role('switch', name=re.compile('Suona anche in silenzioso')); s.uncheck(force=True); a.fermo(60); uguale(t(), 'transient'); a.ricarica(); uguale(t(), 'transient'); a.g.get_by_role('switch', name=re.compile('Audio esclusivo')).check(force=True); a.fermo(60); uguale(t(), 'playback'); vero('Su iPhone e iPad il browser non la permette' in a.g.locator('main').inner_text(), 'vibrazione spiegata'); a.g.get_by_role('button', name=re.compile('^Come installare')).tap(); vero('Condividi' in a.finestra().inner_text(), 'istruzioni per iPhone')
DISTURBA = "(() => { const P = AudioBuffer.prototype, leggi = (window.__vero = P.getChannelData), copia = P.copyFromChannel; P.getChannelData = function (c) { const d = leggi.call(this, c); for (let i = 0; i < d.length; i++) d[i] = Math.random() / 10; return d; }; P.copyFromChannel = function (x, ...r) { copia.call(this, x, ...r); for (let i = 0; i < x.length; i++) x[i] *= 0.993; }; })();"
@prova('browser che ritocca l’audio letto dalle pagine (Brave, Safari in privato): ciò che si sente resta quello vero', apri=False)
def _(a):
    a.c.add_init_script(DISTURBA); a.apri(); a.premi('smash').premi('pass').fermo(100)
    r = a.js("""async () => { const c = __contesti.at(-1), o = []; for (const [i, s] of ['smash-lui', 'pass-lui'].entries()) { const v = __vero.call(await c.decodeAudioData(await (await fetch(`suoni/${s}.mp3`)).arrayBuffer()), 0), d = __vero.call(__partiti[i].buffer, 0); let m = 0; for (let k = 0; k < v.length; k++) m = Math.max(m, Math.abs(v[k] - d[k])); o.push([v.length === d.length, m, __partiti[i].da]); } return o; }"""); vero(all(x[0] and x[1] == 0 and 0 <= x[2] < 0.1 for x in r), r)
    a.g.goto(a.base + '#impostazioni/suoni'); a.fermo(80); w = suono_wav(f'{a.tmp}/brave.wav', 0.5, 600)
    with a.g.expect_file_chooser() as f: a.bottone('Importa').click()
    f.value.set_files(w); a.fermo(250); a.conferma('Salva'); a.fermo(150); g = a.js("async () => { const d = await new Promise((ok) => { const r = indexedDB.open('smash'); r.onsuccess = () => ok(r.result); }), x = await new Promise((ok) => { const r = d.transaction('documenti').objectStore('documenti').get('suoni'); r.onsuccess = () => ok(r.result); }); d.close(); return x.dati.elenco[0].guadagno; }"); vero(0.05 < g < 1.5, f'volume dell’importato: {g}')
@prova('un file dell’app che manca: gli altri suoni vanno, e quello lo spiega', apri=False, errori=True)
def _(a): a.c.route('**/suoni/bruh.mp3', lambda r: r.fulfill(status=404)); a.apri('#soundboard'); p = a.g.locator('.pagina:not([inert]) .pad'); p.nth(0).click(); a.fermo(300); vero('Bruh' in a.avviso() or 'suono' in a.avviso(), a.avviso()); a.silenzio(); p.nth(1).click(); a.fermo(80); uguale(len(a.js('() => __partiti')), 1)
@prova('indietro del browser: chiude le finestre, poi torna alla schermata di prima')
def _(a):
    a.vai('impostazioni'); a.g.go_back(); a.fermo(100); vero(a.g.url.split('#')[-1] in ('home', '') or a.g.url.endswith('/'), a.g.url); a.vai('soundboard'); a.vai('gruppo'); a.g.go_back(); a.fermo(100); vero(a.g.url.endswith('#soundboard'), a.g.url); a.g.go_forward(); a.fermo(100); vero(a.g.url.endswith('#gruppo'), a.g.url)
@prova('telefono affaticato: due tocchi svelti non fanno due volte la stessa cosa, e nessuno dei due si perde', dove='#soundboard')
def _(a):
    a.js("() => { window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 250); }"); f = a.finestra(); nomi = lambda: a.g.locator('.elenco-conf .riga-nome').all_inner_texts()
    def due(b): b.scroll_into_view_if_needed(); x, y = a.centro(b); a.g.mouse.click(x, y); a.g.mouse.click(x, y)
    a.g.get_by_role('button', name=re.compile('Cambia o gestisci$')).click(); a.bottone('Gestisci Meme').click(); due(a.bottone('Duplica')); infine(lambda: a.g.locator('dialog[open]').count(), 1); a.fermo(300); uguale(nomi(), ['Meme', 'Meme copia', 'Music'], 'due tocchi su «Duplica», una copia sola:')
    f.get_by_role('button', name=re.compile('^Nuova Soundboard')).click(); n = a.g.get_by_label('Nome', exact=True); n.fill('Feste'); n.press('Enter'); a.g.keyboard.press('Enter'); infine(lambda: a.g.locator('dialog[open]').count(), 0); a.fermo(300); a.g.get_by_role('button', name=re.compile('Cambia o gestisci$')).click(); f.wait_for(); uguale(nomi().count('Feste'), 1, f'due Invio, una Soundboard sola: {nomi()}'); f.locator('.voce-tasto', has_text='Meme').first.click(); a.bottone('Modifica Bruh').click(); due(a.bottone('Sposta avanti')); infine(lambda: a.g.locator('.posizione .riga-nome').inner_text(), 'Posto 3 di 9', 'due passi:')
@prova('tasti, tocchi e indirizzi mentre l’app si sta ancora aprendo: nessun errore, e si arriva dove si voleva', apri=False)
def _(a):
    a.si_apre()
    for k in ('s', 'Escape', '1', 'ArrowRight', 'Space'): a.g.keyboard.press(k)
    a.g.mouse.click(400, 300); a.js("() => { for (const [d, e] of [[window, 'blur'], [document, 'visibilitychange'], [window, 'pagehide']]) d.dispatchEvent(new Event(e)); setTimeout(() => { location.hash = '#gruppo'; }); }"); a.pausa(100); uguale(a.errori, []); a.aperta().fermo(100); uguale(a.avviso(), ''); uguale(a.g.locator('h1').inner_text(), 'In gruppo'); a.vai('home'); a.premi('smash').fermo(80); uguale(a.partiti(), ['smash-lui']); uguale(a.conti()[0], 1)
@prova('indirizzi inventati: si finisce in un posto sensato, senza errori')
def _(a):
    for d in ('#niente', '#impostazioni/niente', '#gruppo/turni/xyz', '#gruppo/boh/1', '#soundboard/zzz/%E0%A4%A', '#//'): a.g.goto('about:blank'); a.g.goto(a.base + d); a.g.wait_for_selector('html[data-suoni]', state='attached'); a.fermo(60); vero(a.g.locator('main').inner_text().strip() != '', d)

def a_caso(a, seme, secondi, tocco):
    """Un utente senza regole: preme, tiene, trascina, cambia schermata, apre e chiude, scrive, gira il telefono."""
    r = random.Random(seme); fine = time.time() + secondi; n = 0; g = a.g; g.set_default_timeout(1500); mis = [(390, 844), (844, 390), (360, 640), (1280, 720)]
    while time.time() < fine:
        n += 1; x = r.random()
        try:
            if x < .45:
                e = g.locator('dialog[open]').last.locator('button:visible, input:visible, label:visible') if g.locator('dialog[open]').count() else g.locator('.contenuto button:visible, .nav a:visible, .contenuto label:visible, .contenuto summary:visible'); q = e.count()
                if q: e.nth(r.randrange(q)).click(timeout=400, force=True, no_wait_after=True)
            elif x < .62 and g.locator('.tastone').count(): b = g.locator('.tastone').nth(r.randrange(2)); b.dispatch_event('click') if r.random() < .3 else a.premi(r.choice(('smash', 'pass')), r.choice((5, 30, 520, 700)))
            elif x < .70: g.keyboard.press(r.choice(('s', 'p', '1', '4', 'ArrowRight', 'ArrowLeft', 'Escape', 'Enter', 'Tab', ' ')))
            elif x < .76: g.evaluate(f"location.hash = '{r.choice(DOVE)}'")
            elif x < .80: g.set_viewport_size(dict(zip(('width', 'height'), r.choice(mis))))
            elif x < .86: w, h = r.randrange(300), r.randrange(300); g.mouse.move(w + 40, h + 100); g.mouse.down(); g.mouse.move(w + r.randrange(-60, 90), h + r.randrange(300), steps=4); g.mouse.up()
            elif x < .90: g.keyboard.type(r.choice(('Zoe', 'Ma, Pa', '🔔', '<b>x</b>', 'nome lunghissimo ' * 5)))
            elif x < .92: g.reload(); g.wait_for_selector('html[data-suoni]', state='attached')
            elif x < .95:
                g.go_back(timeout=500, wait_until='commit')
                if not g.url.startswith(a.base): g.goto(a.base); g.wait_for_selector('html[data-suoni]', state='attached') # indietro fino a uscire dall'app: si riapre
            else: a.fermo(r.choice((10, 60, 250)))
        except Exception as e:
            if isinstance(e, TypeError) and 'subscriptable' in str(e): continue
            if 'Timeout' not in str(e) and 'not visible' not in str(e) and 'outside of the viewport' not in str(e) and 'detached' not in str(e) and 'not attached' not in str(e): raise
    g.set_default_timeout(30000); return n
BATTITO = "(() => { if (!location.protocol.startsWith('http')) return; let u = performance.now(); setInterval(() => { const o = performance.now(); if (document.visibilityState === 'visible') sessionStorage.fermo = Math.max(sessionStorage.fermo ?? 0, o - u); u = o; }, 50); })();"
for _seme in range(1, 7):
    @prova(f'uso a caso per venti secondi, giro {_seme}: niente errori e l’app è viva', telefono=_seme % 2 == 0, contesto={'accept_downloads': True})
    def _(a, seme=_seme):
        a.g.on('filechooser', lambda f: None); a.g.on('dialog', lambda d: d.accept()); a.c.on('page', lambda q: q.close()); a.c.route(re.compile(r'^https?://(?!localhost)'), lambda r: r.abort()); a.c.add_init_script(BATTITO); a.ricarica(); n = a_caso(a, seme, 20, seme % 2 == 0); vero(n > 60, f'solo {n} azioni'); a.g.set_viewport_size({'width': 390, 'height': 844}); a.g.goto('about:blank'); a.g.goto(a.base); a.g.bring_to_front(); a.g.wait_for_selector('html[data-suoni]', state='attached'); a.fermo(100); fermo = a.js('() => Number(sessionStorage.fermo ?? 0)'); vero(fermo < 1500, f'la pagina è rimasta ferma {fermo:.0f} ms')
        if a.g.locator('dialog[open]').count(): a.g.keyboard.press('Escape'); a.fermo(100)
        c = a.conti(); a.premi('smash').fermo(150); vero(a.conti()[0] == c[0] + 1, (c, a.conti())); vero(a.js("async () => { const { app } = await import(new URL('js/contesto.js', document.baseURI)), S = await import(new URL('js/nucleo/schema.js', document.baseURI)); const m = Object.keys(S.DOCUMENTI ?? S.PULISCI); return m.every((k) => JSON.stringify(S.PULISCI[k](app.stato.leggi(k))) === JSON.stringify(app.stato.leggi(k))); }"), 'i dati sono sani')
