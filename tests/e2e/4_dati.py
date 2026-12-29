import base64, zipfile
from banco import *

@prova('tutto si ritrova riaprendo: tema, voci, contatori, soglia, volume')
def _(a):
    a.premi('smash').premi('pass', 800); a.vai('impostazioni'); a.g.locator('input[name=tema][value=arcade]').check(force=True); a.g.locator('input[name=pacchetto][value=meme]').check(force=True); c = a.g.get_by_role('slider', name=re.compile('Quanto tenere')); c.focus(); a.g.keyboard.press('End'); v = a.g.get_by_role('slider', name=re.compile('Volume')); v.focus(); a.g.keyboard.press('Home'); a.fermo(200); a.g.close(); a.g = None; a.apri(); uguale(a.js('() => document.documentElement.dataset.tema'), 'arcade'); uguale(a.conti(), [1, 0, 0, 1]); vero('Meme' in a.g.locator('.testata').inner_text(), 'pacchetto'); a.vai('impostazioni'); uguale(a.g.get_by_role('slider', name=re.compile('Quanto tenere')).input_value(), '1200'); uguale(a.g.get_by_role('slider', name=re.compile('Volume')).input_value(), '0')
@prova('il tema giusto c’è dal primo istante, senza lampi', contesto={'java_script_enabled': True})
def _(a): a.vai('impostazioni'); a.g.locator('input[name=tema][value=festa]').check(force=True); a.fermo(200); g = a.c.new_page(); g.route('**/js/avvio.js', lambda r: r.abort()); g.goto(a.base); uguale(g.evaluate('() => document.documentElement.dataset.tema'), 'festa')
@prova('browser ucciso subito dopo aver premuto: le azioni ci sono ancora', sola=True)
def _(p, server, tmp):
    d = f'{tmp}/profilo'; n = 25
    for giro in range(2):
        c = p.chromium.launch_persistent_context(d, executable_path=CHROME, args=ARGOMENTI, service_workers='block', **COMPUTER); a = App(c, server.base, []); a.g = c.pages[0] if c.pages else c.new_page(); a.apri()
        if giro == 0:
            a.js("async (n) => { for (let i = 0; i < n; i++) { document.querySelector('[data-tasto=smash]').click(); await new Promise((r) => setTimeout(r, 12)); } }", n); a.fermo(60); pid = int(subprocess.run(['pgrep', '-f', '--', f'--user-data-dir={d}'], capture_output=True, text=True).stdout.split()[0]); os.kill(pid, 9); time.sleep(0.6)
            with contextlib.suppress(Exception): c.close()
        else: uguale(a.conti()[0], n); c.close()
@prova('due schede aperte: ogni azione conta, e si vedono a vicenda')
def _(a):
    g2 = a.c.new_page(); g2.goto(a.base); g2.wait_for_selector('html[data-suoni]', state='attached'); f = "async (t) => { for (let i = 0; i < 30; i++) { document.querySelector(`[data-tasto=${t}]`).click(); await new Promise((r) => setTimeout(r, 5)); } }"
    a.g.evaluate_handle(f"() => {{ ({f})('smash'); }}"); g2.evaluate_handle(f"() => {{ ({f})('pass'); }}"); finche(lambda: a.conti()[:2] == [30, 30], 'trenta e trenta nella prima', 6); infine(lambda: [int(x) for x in g2.locator('.conto b').all_inner_texts()][:2], [30, 30], 'e nella seconda:'); a.ricarica(); uguale(a.conti()[:2], [30, 30])
@prova('backup: salva, cancella tutto, ripristina; torna ogni cosa, audio compresi')
def _(a):
    w = suono_wav(f'{a.tmp}/mio.wav', 0.42, 700); a.premi('smash').premi('smash'); a.g.goto(a.base + '#impostazioni/suoni'); a.fermo(80)
    with a.g.expect_file_chooser() as f: a.bottone('Importa').click()
    f.value.set_files(w); a.fermo(250); a.conferma('Salva'); a.fermo(150); a.finestra().get_by_role('button', name='Voce di Pass').click(); a.vai('gruppo'); a.g.locator('.gioco.pass').click(); i = a.g.get_by_label('Nome di chi gioca'); i.fill('Anna'); i.press('Enter'); a.bottone('Inizia').click(); a.fermo(80); a.premi('smash').fermo(100); a.vai('impostazioni')
    with a.g.expect_download() as d: a.g.get_by_role('button', name=re.compile('^Salva un backup')).click()
    z = f'{a.tmp}/copia.zip'; d.value.save_as(z); vero(re.match(r'Smash-backup-\d{4}-\d\d-\d\d\.zip$', d.value.suggested_filename), d.value.suggested_filename); n = zipfile.ZipFile(z); uguale(n.testzip(), None); j = json.loads(n.read('smash.json')); uguale((j['format'], j['schema']), ('smash-backup', 1)); uguale(len([x for x in n.namelist() if x.startswith('audio/')]), 1)
    a.g.get_by_role('button', name=re.compile('^Cancella tutto')).click(); a.conferma('Cancella tutto'); a.fermo(300); a.vai('home'); uguale(a.conti(), [0, 0, 0, 0]); a.vai('impostazioni')
    with a.g.expect_file_chooser() as f: a.g.get_by_role('button', name=re.compile('^Ripristina un backup')).click()
    f.value.set_files(z); finche(lambda: a.g.locator('dialog[open]').count(), 'anteprima'); t = a.finestra().inner_text(); vero('1 suono importato' in t and '2 azioni nei contatori' in t and '1 gioco di gruppo' in t, t); a.conferma('Ripristina'); a.fermo(300); a.vai('home'); uguale(a.conti()[0], 2); a.silenzio(); a.premi('pass').fermo(200); uguale(round(a.js('() => __partiti.at(-1).buffer?.duration ?? 0'), 2), 0.42); a.vai('gruppo'); vero('Anna' in a.g.locator('main').inner_text(), 'la lobby è tornata')
@prova('un file che non è un backup si rifiuta e non tocca niente', dove='#impostazioni')
def _(a):
    p = f'{a.tmp}/falso.zip'; open(p, 'wb').write(b'PK' + b'x' * 300)
    with a.g.expect_file_chooser() as f: a.g.get_by_role('button', name=re.compile('^Ripristina un backup')).click()
    f.value.set_files(p); finche(lambda: 'ZIP' in a.avviso(), 'lo dice'); uguale(a.g.locator('dialog[open]').count(), 0)
@prova('memoria del browser bloccata: si gioca lo stesso e un avviso lo spiega', apri=False)
def _(a): a.c.add_init_script('Object.defineProperty(window, "indexedDB", { value: undefined });'); a.apri(); a.premi('smash').fermo(100); uguale(a.partiti(), ['smash-lui']); uguale(a.conti()[0], 1); vero('chiudendo si perde tutto' in a.avviso(), a.avviso())
@prova('dati di una versione più nuova: non si toccano e lo si dice')
def _(a):
    a.premi('smash').fermo(150); a.js("""() => new Promise((ok) => { const r = indexedDB.open('smash'); r.onsuccess = () => { const t = r.result.transaction('documenti', 'readwrite'); t.objectStore('documenti').put({ schema: 99 }, '_meta'); t.oncomplete = () => { r.result.close(); ok(); }; }; })"""); a.ricarica(); vero('versione più nuova' in a.avviso(), a.avviso()); a.premi('smash').fermo(150); uguale(a.js("""() => new Promise((ok) => { const r = indexedDB.open('smash'); r.onsuccess = () => { const q = r.result.transaction('documenti').objectStore('documenti').get('conteggi'); q.onsuccess = () => ok(q.result.dati.smash); }; })"""), 1, 'sul dispositivo resta quello di prima')
@prova('report: utile e senza niente di personale', contesto={'permissions': ['clipboard-read', 'clipboard-write']})
def _(a):
    w = suono_wav(f'{a.tmp}/segretissimo.wav'); a.g.goto(a.base + '#impostazioni/suoni'); a.fermo(60)
    with a.g.expect_file_chooser() as f: a.bottone('Importa').click()
    f.value.set_files(w); a.fermo(250); a.conferma('Salva'); a.fermo(100); a.bottone('Chiudi').click(); a.vai('gruppo'); a.g.locator('.gioco.pass').click(); i = a.g.get_by_label('Nome di chi gioca'); i.fill('Pierfrancesco'); i.press('Enter'); a.vai('home'); a.premi('smash'); a.vai('impostazioni'); a.g.get_by_role('button', name=re.compile('^Copia il report')).click(); a.fermo(300); t = a.js('() => navigator.clipboard.readText()'); vero(all(x in t for x in ('Smash! 1.', 'Browser:', 'dal tocco al suono', '1 audio importati', 'Errori tecnici: nessuno')), t); vero('egretissimo' not in t and 'Pierfrancesco' not in t and 'localhost' not in t, t)
