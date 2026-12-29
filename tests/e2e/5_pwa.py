from banco import *

SW = {'service_workers': 'allow'}
def installato(a, s=30): finche(lambda: a.js("async () => { const r = await navigator.serviceWorker.getRegistration(); return !!r?.active && !!navigator.serviceWorker.controller; }"), 'il service worker è attivo', s)
def copia(tmp, nome, versione, *cambi):
    """Un sito pronto da pubblicare con un'altra versione: stessi file, più le modifiche chieste."""
    d = f'{tmp}/{nome}'; shutil.copytree(RADICE, d, ignore=shutil.ignore_patterns('node_modules', 'tests', 'android', '__pycache__', '*.zip', '*.apk', '.git')); v = json.load(open(f'{d}/version.json')); v['version'] = versione; json.dump(v, open(f'{d}/version.json', 'w'))
    for f, da, a in cambi: t = open(f'{d}/sito/{f}').read(); assert da in t, da; open(f'{d}/sito/{f}', 'w').write(t.replace(da, a) if da else t + a)
    subprocess.run(['node', f'{d}/scripts/prepara.mjs'], check=True, stdout=subprocess.DEVNULL); return f'{d}/sito'
class Sito:
    """Un server la cui cartella si cambia al volo, come quando si pubblica."""
    def __init__(self, tmp, cartella): self.via = f'{tmp}/via-{time.time()}'; self.reg = f'{self.via}.txt'; open(self.reg, 'w').close(); os.symlink(cartella, self.via); self.s = Server(self.via, registro=self.reg); self.base = self.s.base
    def pubblica(self, cartella): os.symlink(cartella, f'{self.via}.n'); os.replace(f'{self.via}.n', self.via)
    def richieste(self): r = [x[7:] for x in open(self.reg).read().split('\n') if x]; open(self.reg, 'w').close(); return r
def scheda(p, sito, errori=None, **o): b = p.chromium.launch(executable_path=CHROME, args=ARGOMENTI); c = b.new_context(locale='it-IT', **SW, **COMPUTER); c.add_init_script(ORECCHIO); c.route('https://raw.githubusercontent.com/**', o.get('github', lambda r: r.fulfill(status=404))); return b, App(c, sito.base, errori if errori is not None else [])
def che_dice(a): return a.g.locator('.scarico-testa').inner_text()
def cerca(a, dopo=16): a.js(f"async () => {{ const {{ agg }} = await import(new URL('js/piattaforma/aggiornamenti.js', document.baseURI)); agg.ultimo -= {dopo}e3; }}"); a.g.locator('.nav-piede button').click()
def v_json(v): return lambda r: r.fulfill(json={'version': v, 'date': '2027-01-10', 'notes': ['Una novità']}) if 'version.json' in r.request.url else r.fulfill(status=404)

@prova('si può installare: manifesto valido, nessun impedimento', sola=True)
def _(p, server, tmp):
    c = p.chromium.launch_persistent_context(f'{tmp}/profilo-installa', executable_path=CHROME, args=ARGOMENTI, locale='it-IT', **SW, **COMPUTER); a = App(c, server.base, []); a.apri(); installato(a); d = a.c.new_cdp_session(a.g); m = d.send('Page.getAppManifest'); uguale(m.get('errors'), []); j = json.loads(m['data']); uguale((j['short_name'], j['display'], j['start_url'], j['id']), ('Smash!', 'standalone', './', '/Smash/')); uguale(d.send('Page.getInstallabilityErrors')['installabilityErrors'], [])
    for i in [*j['icons'], *j.get('screenshots', [])]: r = a.g.request.get(a.base + i['src']); vero(r.ok, i['src'])
    c.close()
@prova('dopo la prima visita c’è tutto sul dispositivo, file per file', contesto=SW)
def _(a):
    installato(a); uguale(a.avviso(), ''); a.vai('impostazioni'); finche(lambda: 'funziona anche senza rete' in a.g.locator('main').inner_text(), 'lo dicono le Impostazioni'); r = a.js("""async () => { const n = (await caches.keys()).filter((x) => x.startsWith('smash-')), c = await caches.open(n[0]), e = await (await c.match(new URL('__elenco', document.baseURI))).json(), male = []; for (const [f, h] of Object.entries(e)) { const x = await c.match(new URL(f, document.baseURI)); const i = x && Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await x.arrayBuffer())), (y) => y.toString(16).padStart(2, '0')).join('').slice(0, 16); if (i !== h) male.push(f); } return [n.length, Object.keys(e).length, male]; }"""); uguale(r[0], 1); uguale(r[2], []); attesi = [os.path.relpath(os.path.join(d, f), f'{RADICE}/sito') for d, _, ff in os.walk(f'{RADICE}/sito') for f in ff]; uguale(r[1], len([f for f in attesi if f != 'sw.js' and 'schermata-' not in f and 'anteprima' not in f and 'LICENZE' not in f]))
@prova('senza rete funziona tutto: Smash, Soundboard, giochi, importare, temi', sola=True)
def _(p, server, tmp):
    s = Sito(tmp, f'{RADICE}/sito'); err = []; b, a = scheda(p, s, err, github=lambda r: r.abort()); a.tmp = tmp; a.apri(); installato(a); s.s.ferma(); a.c.set_offline(True); a.ricarica(); a.js("async () => { const { SUONI } = await import(new URL('js/nucleo/catalogo.js', document.baseURI)); return Object.keys(SUONI).length; }")
    a.premi('smash').premi('pass').premi('smash', 800).fermo(100); uguale(a.partiti(), ['smash-lui', 'pass-lui', 'mega-smash-classic']); uguale(a.conti(), [1, 1, 1, 0]); a.vai('soundboard'); a.g.locator('.pagina:not([inert]) .pad').nth(1).click(); a.fermo(60); uguale(a.partiti()[-1], 'wow'); a.g.goto(s.base + '#impostazioni/suoni'); w = suono_wav(f'{tmp}/fuori-rete.wav', 0.33)
    with a.g.expect_file_chooser() as f: a.bottone('Importa').click()
    f.value.set_files(w); a.fermo(250); a.conferma('Salva'); a.fermo(150); a.finestra().get_by_role('button', name='Voce di Smash').click(); a.vai('impostazioni'); a.g.locator('input[name=tema][value=arcade]').check(force=True); a.vai('gruppo'); a.g.locator('.gioco.pass').click(); i = a.g.get_by_label('Nome di chi gioca'); i.fill('Anna'); i.press('Enter'); a.bottone('Inizia').click(); a.fermo(60); a.premi('smash').fermo(80); a.ricarica(); a.vai('home'); a.silenzio(); a.premi('smash').fermo(100); uguale(round(a.js('() => __partiti.at(-1).buffer?.duration ?? 0'), 2), 0.33); uguale(a.js('() => document.documentElement.dataset.tema'), 'arcade'); cerca(a); finche(lambda: 'Sei senza rete' in che_dice(a), 'lo spiega'); a.g.goto(s.base + '#scarica'); finche(lambda: 'Sei senza rete' in che_dice(a), 'anche qui'); vero(a.js("() => document.querySelector('.scarico img').naturalWidth > 0"), 'l’icona è sul dispositivo'); vero(all('Failed to load' in e or 'fetch' in e for e in err), err); b.close()
@prova('browser chiuso e riaperto senza rete: si apre e suona', sola=True)
def _(p, server, tmp):
    s = Sito(tmp, f'{RADICE}/sito'); d = f'{tmp}/profilo-pwa'
    for giro in range(2):
        c = p.chromium.launch_persistent_context(d, executable_path=CHROME, args=ARGOMENTI, locale='it-IT', **SW, **COMPUTER); c.add_init_script(ORECCHIO); a = App(c, s.base, []); a.apri()
        if giro == 0: installato(a); a.premi('pass').fermo(150); c.close(); s.s.ferma()
        else: a.premi('pass').fermo(100); uguale(a.partiti(), ['pass-lui']); uguale(a.conti()[1], 2); c.close()
@prova('versione nuova: si scarica solo ciò che è cambiato, si propone, e i dati restano', sola=True)
def _(p, server, tmp):
    uno, due = copia(tmp, 'uno', '1.0.0'), copia(tmp, 'due', '1.1.0', ('js/nucleo/catalogo.js', "nome: 'Bruh'", "nome: 'Bruh nuovo'")); s = Sito(tmp, uno); b, a = scheda(p, s, github=v_json('1.1.0')); a.apri(); installato(a); a.premi('smash').fermo(100); s.richieste(); s.pubblica(due); cerca(a); finche(lambda: a.g.url.endswith('#impostazioni/aggiornamenti') and 'È uscita la 1.1.0' in che_dice(a), 'lo dice la pagina degli aggiornamenti'); t = a.g.locator('main').inner_text(); vero('Che cosa porta la 1.1.0' in t and 'Una novità' in t, t); finche(lambda: a.bottone('Aggiorna').is_enabled(), 'è pronta', 15); a.fermo(150); uguale(a.avviso(), '', 'un messaggio in basso direbbe la stessa cosa:'); r = s.richieste(); presi = {x.split('?')[0] for x in r} - {'sw.js'}
    uguale(presi, {'index.html', 'js/nucleo/catalogo.js', 'js/piattaforma/versione.js'} & presi | {'js/nucleo/catalogo.js', 'js/piattaforma/versione.js'}); a.bottone('Aggiorna').click(); finche(lambda: 'Versione 1.1.0' in a.g.locator('.nav-piede').inner_text(), 'nuova versione in vista', 10); a.g.wait_for_selector('html[data-suoni]', state='attached'); finche(lambda: 'Hai l’ultima versione' in che_dice(a), 'e adesso è l’ultima'); a.vai('home'); uguale(a.conti()[0], 1); uguale(a.js("async () => (await caches.keys()).filter((n) => n.startsWith('smash-')).length"), 1, 'la vecchia si toglie'); s.s.ferma(); a.ricarica(); vero('Versione 1.1.0' in a.g.locator('.nav-piede').inner_text(), 'anche senza rete'); b.close()
@prova('sito pubblicato a metà: non si installa niente e resta la versione che c’è', sola=True)
def _(p, server, tmp):
    uno, due = copia(tmp, 'a1', '1.0.0'), copia(tmp, 'a2', '1.2.0', ('css/base.css', '', '/* nuova */')); mezzo = f'{tmp}/mezzo'; shutil.copytree(due, mezzo); shutil.copy(f'{uno}/css/base.css', f'{mezzo}/css/base.css'); s = Sito(tmp, uno); b, a = scheda(p, s); a.apri(); installato(a); s.pubblica(mezzo); a.js("async () => { const r = await navigator.serviceWorker.getRegistration(); try { await r.update(); } catch {} await new Promise((o) => setTimeout(o, 1500)); }"); uguale(a.js("async () => { const r = await navigator.serviceWorker.getRegistration(); return [!!r.waiting, !!r.installing]; }"), [False, False]); uguale(a.g.locator('.avviso', has_text='versione nuova').count(), 0)
    s.s.ferma(); a.ricarica(); a.premi('smash').fermo(80); uguale(a.partiti(), ['smash-lui']); vero('Versione 1.0.0' in a.g.locator('.nav-piede').inner_text(), 'resta la 1.0.0'); s.s.riparti(); s.pubblica(due); a.js("async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); }"); finche(lambda: a.g.locator('.avviso', has_text='versione nuova').count(), 'pubblicata per intero, si propone', 15); a.g.locator('.avviso').get_by_role('button', name='Aggiorna').click(); finche(lambda: 'Versione 1.2.0' in a.g.locator('.nav-piede').inner_text(), 'aggiornata', 10); b.close()
@prova('rete caduta durante la prima visita: il sito va, e riprova la volta dopo', sola=True)
def _(p, server, tmp):
    rotto = copia(tmp, 'r1', '1.0.0'); s = Sito(tmp, rotto); os.rename(f'{rotto}/suoni/rullo.mp3', f'{rotto}/rullo'); b, a = scheda(p, s); a.apri(); a.premi('smash').fermo(1500); uguale(a.js('() => __partiti.length'), 1); vero(not a.js("async () => !!(await navigator.serviceWorker.getRegistration())?.active"), 'incompleta: non si installa'); os.rename(f'{rotto}/rullo', f'{rotto}/suoni/rullo.mp3'); s.richieste(); a.ricarica(); installato(a); b.close()
@prova('due schede: aggiornando in una, l’altra lo sa', sola=True)
def _(p, server, tmp):
    uno, due = copia(tmp, 'd1', '1.0.0'), copia(tmp, 'd2', '1.0.1'); s = Sito(tmp, uno); b, a = scheda(p, s); a.apri(); installato(a); a2 = App(a.c, s.base, []); a2.apri(); s.pubblica(due); a.js("async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); }"); finche(lambda: a.g.locator('.avviso', has_text='versione nuova').count(), 'si propone', 15); a.g.locator('.avviso').get_by_role('button', name='Aggiorna').click(); finche(lambda: 'Versione 1.0.1' in a.g.locator('.nav-piede').inner_text(), 'aggiornata', 10); finche(lambda: 'altra scheda' in a2.avviso(), 'la seconda scheda avvisa'); a2.premi('smash').fermo(80); uguale(a2.partiti()[-1:], ['smash-lui'], 'e intanto continua a funzionare'); a2.g.locator('.avviso').get_by_role('button', name='Ricarica').click(); finche(lambda: 'Versione 1.0.1' in a2.g.locator('.nav-piede').inner_text(), 'ricaricata', 10); b.close()

# ── «Scarica l'app» ──
ANDROID = {'user_agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'}; IPHONE = {'user_agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'}
FILE_APK = 'https://github.com/MashaUP/Smash/releases/latest/download/Smash.apk'; DETTO = {'chieste': 0, 'f': None}
def github(r): DETTO['chieste'] += 1; DETTO['f'](r)
def risponde(f): DETTO.update(chieste=0, f=f)
def scarica(a): return a.g.get_by_role('link', name='Scarica l’APK')
def che_versione(a): return a.g.locator('.scarico [role=status]').inner_text()
@prova('Scarica l’app, da un telefono Android: dice che versione è, e il pulsante prende il file dalla release', telefono=True, apri=False, contesto=ANDROID, uscita=github)
def _(a):
    risponde(lambda r: r.fulfill(json=USCITA)); a.c.route('https://github.com/**', lambda r: r.fulfill(body=b'PK finto', headers={'content-type': 'application/vnd.android.package-archive', 'content-disposition': 'attachment; filename=Smash.apk'})); a.apri(); uguale(DETTO['chieste'], 0, 'finché non si apre la pagina non si chiede niente:'); a.vai('impostazioni'); riga = a.g.get_by_role('button', name=re.compile('^Scarica l’app')); riga.tap()
    finche(lambda: che_versione(a) == 'Versione 1.0.0 del 28 dicembre 2026, 1,8 MB', 'che versione è'); uguale(scarica(a).get_attribute('href'), FILE_APK); uguale(a.g.locator('.qr').count(), 0, 'sul telefono il QR non serve:')
    with a.g.expect_download() as d: scarica(a).tap()
    uguale((d.value.url, d.value.suggested_filename), (FILE_APK, 'Smash.apk')); vero(a.g.url.endswith('#impostazioni/scarica'), 'la pagina resta dov’è'); a.bottone('Torna alle impostazioni').tap(); riga.tap(); a.fermo(150); uguale(DETTO['chieste'], 1, 'non si richiede ogni volta:')
@prova('Scarica l’app, dal computer: dal menu di lato, con un QR per passare al telefono; l’indirizzo corto porta lì')
def _(a):
    a.g.locator('.nav-piede').get_by_role('link', name='Scarica l’app').click(); a.g.locator('.scarico').wait_for(); uguale(a.g.locator('.scarico .qr path').get_attribute('d'), a.js("async (u) => { const { qr, tracciato } = await import(new URL('js/nucleo/qr.js', document.baseURI)); return tracciato(qr(u)); }", f'{a.base}#scarica')); uguale(scarica(a).count(), 1)
    a.g.goto('about:blank'); a.g.goto(a.base + '#scarica'); a.g.wait_for_selector('html[data-suoni]', state='attached'); uguale(a.g.locator('h1').inner_text(), 'Scarica l’app'); uguale(a.g.locator('.nav a[aria-current]').inner_text(), 'Impostazioni'); a.bottone('Torna alle impostazioni').click(); a.fermo(80); vero(a.g.url.endswith('#impostazioni'), a.g.url)
@prova('Scarica l’app, da iPhone: prima di tutto spiega che lì si fa da Safari', telefono=True, apri=False, contesto=IPHONE)
def _(a): a.apri('#scarica'); uguale(a.g.locator('main h2').all_inner_texts(), ['iPhone e iPad', 'Smash! per Android']); a.g.get_by_role('button', name=re.compile('^Come installare')).tap(); vero('Safari' in a.finestra().inner_text(), a.finestra().inner_text())
@prova('Scarica l’app, quando qualcosa non va: release senza il file, GitHub che non risponde, niente rete', uscita=github)
def _(a):
    testo = lambda: a.g.locator('.scarico').inner_text(); risponde(lambda r: r.fulfill(json={'tag_name': 'v1.2.0', 'published_at': '2026-12-29T18:00:00Z', 'assets': []})); a.g.goto(a.base + '#scarica'); finche(lambda: 'La 1.2.0 è uscita da poco' in testo(), 'lo spiega'); uguale(scarica(a).count(), 0, 'il link porterebbe a una pagina che non esiste:')
    DETTO['f'] = lambda r: r.fulfill(json={**USCITA, 'tag_name': 'v1.2.0'}); a.bottone('Riprova').click(); finche(lambda: 'Versione 1.2.0' in testo(), 'arrivato'); uguale(scarica(a).count(), 1)
    for f in (lambda r: r.fulfill(status=403, json={'message': 'API rate limit exceeded'}), lambda r: r.abort(), lambda r: r.fulfill(body='<html>', content_type='text/html'), lambda r: r.fulfill(json={'tag_name': 'nightly'})):
        risponde(f); a.ricarica(); finche(lambda: che_versione(a) == 'L’ultima versione pubblicata su GitHub', 'senza versione'); uguale(scarica(a).get_attribute('href'), FILE_APK, 'il file si scarica lo stesso:'); a.vai('impostazioni'); a.g.go_back(); a.fermo(120); uguale(DETTO['chieste'], 1, 'non si insiste:')
    risponde(lambda r: r.fulfill(json=USCITA)); a.js("() => { window.__rete = false; Object.defineProperty(navigator, 'onLine', { get: () => window.__rete }); }"); a.js("async () => { const { chiedi } = await import(new URL('js/piattaforma/scarica.js', document.baseURI)), { ridisegna } = await import(new URL('js/ui/disegna.js', document.baseURI)); await chiedi({ subito: true }); ridisegna(); }"); finche(lambda: 'Sei senza rete' in testo(), 'lo dice'); vero(a.bottone('Scarica l’APK').is_disabled(), 'non si può premere'); uguale(DETTO['chieste'], 0)
    a.js("() => { window.__rete = true; dispatchEvent(new Event('online')); }"); finche(lambda: 'Versione 1.0.0' in testo(), 'torna la rete, e si sveglia da sola'); uguale(scarica(a).count(), 1)
@prova('Scarica l’app si può spegnere da links.json, senza una versione nuova', github=lambda r: r.fulfill(json={'schemaVersion': 1, 'links': {'android': {'url': 'https://github.com/MashaUP/Smash/releases/latest', 'enabled': False, 'label': 'App Android'}}}) if 'links.json' in r.request.url else r.fulfill(status=404))
def _(a): voce = lambda: a.g.get_by_text('Scarica l’app', exact=True).count(); finche(lambda: voce() == 0, 'sparisce dal menu'); a.vai('impostazioni'); uguale(voce(), 0); a.g.goto(a.base + '#scarica'); a.fermo(100); uguale(a.g.locator('main h2').all_inner_texts(), ['Su questo computer'])

# ── «Cerca aggiornamento» e link ──
@prova('Cerca aggiornamento: ogni risposta di GitHub ha la sua spiegazione', github=lambda r: RISPOSTA['f'](r))
def _(a):
    for f, atteso in ((v_json('1.0.0'), 'Hai l’ultima versione'), (lambda r: r.fulfill(status=404), 'non trovo il file'), (lambda r: r.fulfill(status=429), 'troppe richieste'), (lambda r: r.fulfill(status=500), 'errore (500)'), (lambda r: r.fulfill(body='<html>'), 'non è leggibile'), (lambda r: r.abort(), 'non risponde')): RISPOSTA['f'] = f; cerca(a); finche(lambda: atteso in che_dice(a), atteso); a.fermo(60)
    a.g.locator('.nav-piede button').click(); finche(lambda: 'Hai appena controllato' in a.avviso(), 'non insiste')
RISPOSTA = {'f': lambda r: r.fulfill(status=404)}
@prova('i link si cambiano da links.json; uno sbagliato non passa', github=lambda r: r.fulfill(json={'schemaVersion': 1, 'revision': 9, 'links': {'kofi': {'url': 'https://ko-fi.com/altro', 'enabled': True, 'label': 'Offrimi un caffè'}, 'discord': {'url': 'https://cattivo.example/x', 'enabled': True}}}) if 'links.json' in r.request.url else r.fulfill(status=404))
def _(a): finche(lambda: a.g.locator('.nav-piede a', has_text='Offrimi un caffè').count(), 'link nuovo'); uguale(a.g.locator('.nav-piede a', has_text='Offrimi un caffè').get_attribute('href'), 'https://ko-fi.com/altro'); uguale(a.g.locator('.nav-piede a', has_text='Discord').get_attribute('href'), 'https://discord.gg/EPsbQCuAkx')
