"""La parte dell'app Android che sta nella pagina, con un telefono finto al posto di Ponte.java: stessi nomi, stessi messaggi. Il codice Java ha le sue prove in tests/android."""
import base64, io, zipfile
from banco import *

# La versione di adesso e una che verrà: scritte a mano, a ogni rilascio diventerebbero vecchie
QUI = json.load(open(os.path.join(RADICE, 'version.json'), encoding='utf8'))['version']; DOPO = '{}.{}.0'.format(QUI.split('.')[0], int(QUI.split('.')[1]) + 1)
PONTE = """(o) => { const c = window.__chiamate = [], pezzi = window.__pezzi = []; window.SmashAndroid = { info: () => JSON.stringify({ versione: 'QUI', sdk: 34, daPlay: false, firma: 'ab12', carattere: 1, ...o }), chiediFuoco: (e) => { c.push(['chiediFuoco', e]); }, lasciaFuoco: () => { c.push(['lasciaFuoco']); }, salvaInizio: () => { pezzi.length = 0; return o.spazio !== false; }, salvaPezzo: (b) => { pezzi.push(b); return true; }, salvaFine: (n, t) => { c.push(['salvaFine', n, t]); setTimeout(() => smashDaAndroid('salvato', { esito: o.esito ?? 'fatto' }), 30); }, barre: (x, y) => { c.push(['barre', x, y]); }, esci: () => { c.push(['esci']); }, aggiorna: (v) => { c.push(['aggiorna', v]); } }; }""".replace("'QUI'", f"'{QUI}'")
def telefono(a, dove='', **o): a.c.add_init_script(f'({PONTE})({json.dumps(o)})'); a.apri(dove); return a
def chiamate(a, nome=None): return [x for x in a.js('() => __chiamate') if nome in (None, x[0])]
def manda(a, nome, **d): a.js('([n, d]) => smashDaAndroid(n, d)', [nome, d]); a.fermo(80)
def segnale(a, nome, **d): a.js('([n, d]) => { setTimeout(() => smashDaAndroid(n, d)); }', [nome, d]); a.pausa(60)  # come fa Android: se la pagina sbaglia, l'errore finisce nel registro e non a chi ha chiamato
def v(x): return lambda r: r.fulfill(json={'version': x, 'date': '2027-01-10', 'notes': ['Una novità']}) if 'version.json' in r.request.url else r.fulfill(status=404)

@prova('si riconosce come app: niente service worker, niente «installa», parole giuste', telefono=True, apri=False, contesto={'service_workers': 'allow'})
def _(a): telefono(a, '#impostazioni'); a.fermo(400); t = a.g.locator('main').inner_text(); vero('Funziona senza rete dal primo avvio' in t and 'Come installare' not in t and 'due memorie separate' in t, t); vero('Scarica l’app' not in t, 'chi ce l’ha non la scarica'); a.g.goto(a.base + '#scarica'); a.fermo(80); uguale(a.g.locator('h1').inner_text(), 'Impostazioni'); uguale(a.js("async () => (await navigator.serviceWorker.getRegistrations()).length"), 0); a.g.goto(a.base + '#impostazioni/privacy'); a.fermo(80); t = a.g.locator('main').inner_text(); vero('Installare app' in t and 'microfono' in t, t)
@prova('il tasto Indietro: chiude la finestra, esce dalla modifica, risale, poi esce', telefono=True, apri=False)
def _(a):
    telefono(a, '#soundboard'); a.bottone('Modifica la Soundboard').tap(); a.bottone('Modifica Bruh').tap(); a.fermo(150); manda(a, 'indietro'); a.fermo(150); uguale(a.g.locator('dialog[open]').count(), 0); uguale(a.bottone('Fine: torna a suonare').count(), 1); manda(a, 'indietro'); uguale(a.bottone('Modifica la Soundboard').count(), 1); manda(a, 'indietro'); vero(a.g.url.endswith('#home'), a.g.url); uguale(chiamate(a, 'esci'), []); manda(a, 'indietro'); uguale(chiamate(a, 'esci'), [['esci']])
    a.vai('impostazioni'); a.g.get_by_role('button', name=re.compile('^I miei suoni')).tap(); a.fermo(100); manda(a, 'indietro'); vero(a.g.url.endswith('#impostazioni'), a.g.url)
@prova('audio degli altri: si chiede quando si suona, si lascia quando finisce', telefono=True, apri=False)
def _(a): telefono(a); a.tasto('smash').tap(); a.fermo(60); uguale(chiamate(a, 'chiediFuoco'), [['chiediFuoco', False]]); a.tasto('pass').tap(); a.fermo(60); uguale(len(chiamate(a, 'chiediFuoco')), 1, 'una volta sola finché si suona'); finche(lambda: chiamate(a, 'lasciaFuoco'), 'finito il suono lo restituisce', 6); a.vai('impostazioni'); a.g.get_by_role('switch', name=re.compile('Audio esclusivo')).check(force=True); a.vai('home'); a.tasto('smash').tap(); a.fermo(60); uguale(chiamate(a, 'chiediFuoco')[-1], ['chiediFuoco', True])
@prova('telefonata: tutto tace; se l’audio è occupato lo si dice', telefono=True, apri=False)
def _(a): telefono(a, '#soundboard'); p = a.g.locator('.pagina:not([inert]) .pad'); p.nth(4).tap(); p.nth(3).tap(); a.fermo(80); uguale(a.suonano(), 2); manda(a, 'fuoco', tipo='perso'); a.fermo(100); uguale(a.suonano(), 0); uguale(a.avviso(), ''); p.nth(0).tap(); manda(a, 'fuoco', tipo='negato'); vero('chiamata' in a.avviso(), a.avviso()); a.fermo(100); uguale(a.suonano(), 0)
@prova('app in secondo piano e ritorno: l’audio si ferma, poi si suona al primo tocco', telefono=True, apri=False)
def _(a): telefono(a); a.tasto('smash').tap(); a.fermo(60); manda(a, 'pausa'); a.fermo(150); uguale(a.js('() => __contesti.at(-1).state'), 'suspended'); manda(a, 'ripresa'); a.fermo(150); uguale(a.js('() => __contesti.at(-1).state'), 'running'); a.silenzio(); a.tasto('pass').tap(); a.fermo(80); uguale(a.partiti(), ['pass-lui'])
@prova('aperta e lasciata subito, prima che ci siano dati e audio: nessun errore, e l’audio parte solo quando ci si torna', telefono=True, apri=False)
def _(a):
    a.c.add_init_script(f'({PONTE})({{}})'); a.si_apre(); stato = lambda: a.js('() => __contesti.at(-1).state'); segnale(a, 'pausa'); a.aperta().fermo(300); uguale(stato(), 'suspended', 'da parte, l’audio è spento:'); uguale(a.avviso(), '', 'nessun messaggio di errore:')
    segnale(a, 'ripresa'); finche(lambda: stato() == 'running', 'tornando si riaccende'); a.tasto('pass').tap(); a.fermo(80); uguale(a.partiti(), ['pass-lui'])
@prova('lasciata ancora prima, quando la pagina non ascolta: lo capisce da sola', telefono=True, apri=False)
def _(a):
    a.c.add_init_script(f"({PONTE})({{}}); window.__sotto = true; Object.defineProperty(Document.prototype, 'visibilityState', {{ get: () => (window.__sotto ? 'hidden' : 'visible') }});"); a.apri().fermo(300); stato = lambda: a.js('() => __contesti.at(-1).state'); uguale(stato(), 'suspended')
    a.js("() => { window.__sotto = false; document.dispatchEvent(new Event('visibilitychange')); }"); finche(lambda: stato() == 'running', 'tornando si riaccende')
@prova('ogni segnale del telefono, mentre l’app si sta ancora aprendo', telefono=True, apri=False)
def _(a):
    a.c.add_init_script(f'({PONTE})({{}})'); a.si_apre()
    for nome, d in (('carattere', {'scala': 1.3}), ('fuoco', {'tipo': 'perso'}), ('ripresa', {}), ('pausa', {}), ('indietro', {}), ('salvato', {'esito': 'fatto'}), ('ripresa', {})): segnale(a, nome, **d); uguale(a.errori, [], f'{nome}:')
    uguale(chiamate(a, 'esci'), [['esci']]); a.aperta().fermo(200); uguale(a.avviso(), ''); uguale(a.js('() => [__contesti.at(-1).state, getComputedStyle(document.documentElement).fontSize]'), ['running', '20.8px'])
@prova('il backup arriva al telefono intero, a pezzi; annullare non è un errore', telefono=True, apri=False)
def _(a):
    telefono(a, '#impostazioni/suoni'); w = suono_wav(f'{a.tmp}/grande.wav', 25, 300)
    with a.g.expect_file_chooser() as f: a.bottone('Importa').tap()
    f.value.set_files(w); finche(lambda: a.finestra().get_by_role('button', name='Salva').count(), 'letto', 8); a.conferma('Salva'); a.fermo(200); a.bottone('Chiudi').tap(); a.vai('impostazioni'); a.g.get_by_role('button', name=re.compile('^Salva un backup')).tap(); finche(lambda: chiamate(a, 'salvaFine'), 'consegnato', 8); n, t = chiamate(a, 'salvaFine')[0][1:]; vero(re.match(r'Smash-backup-.*\.zip$', n) and t == 'application/zip', (n, t)); b = b''.join(base64.b64decode(x) for x in a.js('() => __pezzi')); z = zipfile.ZipFile(io.BytesIO(b)); uguale(z.testzip(), None); vero(len(a.js('() => __pezzi')) > 1, 'più pezzi'); uguale([len(z.read(x)) for x in z.namelist() if x.startswith('audio/')], [os.path.getsize(w)]); finche(lambda: a.avviso(), 'conferma')
@prova('spazio finito: il backup dice che cosa fare', telefono=True, apri=False)
def _(a): telefono(a, '#impostazioni', spazio=False); a.g.get_by_role('button', name=re.compile('^Salva un backup')).tap(); finche(lambda: 'spazio' in a.avviso(), 'lo spiega')
def uscita(v, apk=True): return lambda r: r.fulfill(json={**USCITA, 'tag_name': f'v{v}', 'published_at': '2027-01-10T18:00:00Z', 'assets': USCITA['assets'] if apk else []})
def riga(a): return a.g.locator('.sezione', has=a.g.get_by_role('heading', name='Aggiornamenti')).get_by_role('button')
def puntino(a): return a.g.locator('.nav a[href="#impostazioni"] .segnale').count()
@prova('Aggiornamenti: che versione hai, che cosa porta la nuova, e si scarica solo se lo chiedi; poi si seguono i passi', telefono=True, apri=False, github=v(DOPO), uscita=uscita(DOPO))
def _(a):
    letti = []; a.c.on('request', lambda r: letti.append(r.url) if 'version.json' in r.url else None); telefono(a, '#impostazioni'); finche(lambda: riga(a).inner_text().split('\n') == [f'È uscita la {DOPO}', f'Tu hai la {QUI}'], 'in cima alle Impostazioni'); riga(a).tap(); testa = lambda: a.g.locator('.scarico-testa').inner_text(); finche(lambda: testa() == f'È uscita la {DOPO}\n\nDel 10 gennaio 2027, 1,8 MB. Tu hai la {QUI}.', 'che versione, di quando, quanto pesa')
    t = a.g.locator('main').inner_text(); vero(f'Che cosa porta la {DOPO}' in t and 'Una novità' in t and 'Android ti chiede conferma' in t, t); vero(letti and all(f'/v{DOPO}/' in x for x in letti), f'le novità sono quelle di quella versione: {letti}'); uguale(chiamate(a, 'aggiorna'), []); a.bottone('Scarica e installa').tap(); uguale(chiamate(a, 'aggiorna'), [['aggiorna', DOPO]])
    manda(a, 'aggiornamento', fase='scarico', percento=42); vero('42%' in testa(), testa()); uguale(a.g.get_by_role('progressbar').get_attribute('aria-valuenow'), '42'); uguale(a.bottone('Scarica e installa').count(), 0, 'non si può far partire due volte:'); manda(a, 'aggiornamento', fase='controllo'); vero('Controllo che il file' in testa(), testa()); manda(a, 'aggiornamento', fase='pronto'); vero('Android ti chiede se installarlo' in testa(), testa())
    manda(a, 'aggiornamento', fase='guaio', perche='Il file scaricato è rovinato.'); vero('rovinato' in testa(), testa()); uguale(a.g.get_by_role('link', name='Pagina della versione').get_attribute('href'), f'https://github.com/MashaUP/Smash/releases/tag/v{DOPO}'); a.bottone('Riprova').tap(); uguale(len(chiamate(a, 'aggiorna')), 2); uguale(a.avviso(), '', 'la pagina basta, i messaggi in basso la ripeterebbero:')
@prova('Aggiornamenti: se intanto si va altrove, i passi li dicono i messaggi in basso', telefono=True, apri=False, github=v(DOPO), uscita=uscita(DOPO))
def _(a):
    telefono(a, '#impostazioni/aggiornamenti'); a.bottone('Scarica e installa').tap(); a.vai('home'); manda(a, 'aggiornamento', fase='scarico', percento=42); vero('42%' in a.avviso(), a.avviso()); manda(a, 'aggiornamento', fase='controllo'); vero('Controllo il file' in a.avviso(), a.avviso()); manda(a, 'aggiornamento', fase='pronto'); uguale(a.avviso(), ''); manda(a, 'aggiornamento', fase='guaio', perche='Il file scaricato è rovinato.'); vero('rovinato' in a.avviso(), a.avviso())
@prova('Aggiornamenti: release senza ancora l’APK, e GitHub che non dice qual è', telefono=True, apri=False, github=v(DOPO), uscita=lambda r: DICE['f'](r))
def _(a):
    DICE['f'] = uscita(DOPO, apk=False); telefono(a); a.fermo(500); uguale(puntino(a), 0, 'non si annuncia ciò che non si può installare:'); a.vai('impostazioni'); riga(a).tap(); testa = lambda: a.g.locator('.scarico-testa').inner_text(); finche(lambda: f'Sta per uscire la {DOPO}' in testa(), 'lo dice'); uguale(a.bottone('Scarica e installa').count(), 0)
    ancora = lambda: a.js("async () => { const { agg } = await import(new URL('js/piattaforma/aggiornamenti.js', document.baseURI)); agg.ultimo -= 16e3; }"); DICE['f'] = uscita(DOPO); ancora(); a.bottone('Riprova').tap(); finche(lambda: a.bottone('Scarica e installa').count(), 'arrivato'); uguale(puntino(a), 1)
    DICE['f'] = lambda r: r.fulfill(status=403, json={'message': 'API rate limit exceeded'}); a.ricarica(); finche(lambda: testa() == f'È uscita la {DOPO}\n\nDel 10 gennaio 2027. Tu hai la {QUI}.', 'ci si accontenta di version.json'); uguale(a.bottone('Scarica e installa').count(), 1)
DICE = {'f': None}
@prova('versione nuova: lo dice un puntino, senza coprire niente, e si guarda al massimo ogni dodici ore', telefono=True, apri=False, github=v(DOPO), uscita=uscita(DOPO))
def _(a):
    letti = []; a.c.on('request', lambda r: letti.append(r.url) if 'api.github.com' in r.url or 'version.json' in r.url else None); telefono(a); finche(lambda: puntino(a), 'il puntino'); uguale(len(letti), 2, 'la release, e le sue novità:'); uguale(a.g.locator('dialog[open]').count(), 0); uguale(a.avviso(), ''); uguale(chiamate(a, 'aggiorna'), []); vero(f'è uscita la {DOPO}' in a.g.locator('.nav a[href="#impostazioni"]').inner_text(), 'lo sente anche chi non vede')
    a.ricarica(); uguale(puntino(a), 1); a.fermo(300); uguale(len(letti), 2, 'non si richiede ogni volta'); a.vai('impostazioni'); vero(f'È uscita la {DOPO}' in riga(a).inner_text(), 'nelle Impostazioni')
@prova('nessuna versione nuova: nessun puntino, e la pagina dice che è l’ultima', telefono=True, apri=False, github=v(QUI), uscita=uscita(QUI))
def _(a): telefono(a); a.fermo(600); uguale(puntino(a), 0); a.vai('impostazioni'); vero(f'Versione {QUI}' in riga(a).inner_text(), riga(a).inner_text()); riga(a).tap(); finche(lambda: 'Hai l’ultima versione' in a.g.locator('main').inner_text(), 'lo dice'); vero('Novità di questa versione' in a.g.locator('main').inner_text(), 'e che cosa ha portato')
@prova('installata dal Play Store: niente APK da scaricare', telefono=True, apri=False, github=v(DOPO))
def _(a): telefono(a, '#impostazioni/aggiornamenti', daPlay=True); finche(lambda: 'Play Store' in a.g.locator('.scarico-testa').inner_text(), 'lo dice'); uguale(a.bottone('Scarica e installa').count(), 0)
@prova('barre del sistema del colore del tema, caratteri grandi come nel telefono', telefono=True, apri=False)
def _(a): telefono(a, '#impostazioni', carattere=1.3); uguale(a.js('() => getComputedStyle(document.documentElement).fontSize'), '20.8px'); manda(a, 'carattere', scala=1); uguale(a.js('() => getComputedStyle(document.documentElement).fontSize'), '16px'); a.g.locator('input[name=tema][value=chiaro]').check(force=True); a.fermo(100); b = chiamate(a, 'barre')[-1]; vero(b[2] is True and b[1].startswith('#'), b); a.g.locator('input[name=tema][value=neon]').check(force=True); a.fermo(100); uguale(chiamate(a, 'barre')[-1][2], False)
@prova('motore del telefono troppo vecchio: lo dice, invece di restare fermo', apri=False)
def _(a): a.c.add_init_script(f'({PONTE})({{}}); delete Array.prototype.toSorted;'); a.apri(attendi=False); a.fermo(300); uguale(a.g.locator('.tastone').count(), 0); vero('Android System WebView' in a.g.locator('.sipario').inner_text(), 'spiegato')
