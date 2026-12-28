from banco import *

@prova('Smash suona Smash e conta uno', fredda=True)
def _(a): a.premi('smash').fermo(100); uguale(a.partiti(), ['smash-lui']); uguale(a.conti(), [1, 0, 0, 0])
@prova('Pass suona Pass e conta uno', fredda=True)
def _(a): a.premi('pass').fermo(100); uguale(a.partiti(), ['pass-lui']); uguale(a.conti(), [0, 1, 0, 0])
@prova('il suono esce davvero dagli altoparlanti, e non gracchia')
def _(a): a.premi('smash', 20); m = a.livello(500); vero(0.15 < m <= 1.0, f'livello in uscita {m:.2f}')
@prova('al tocco, con il dito', telefono=True, fredda=True)
def _(a): a.tasto('smash').tap(); a.tasto('pass').tap(); a.fermo(120); uguale(a.partiti(), ['smash-lui', 'pass-lui']); uguale(a.conti(), [1, 1, 0, 0])
@prova('tenere premuto: solo Mega Smash, niente Smash prima né dopo')
def _(a): a.premi('smash', 900).fermo(200); uguale(a.partiti(), ['mega-smash-classic']); uguale(a.conti(), [0, 0, 1, 0])
@prova('tenere premuto con il dito: solo Mega Pass', telefono=True)
def _(a):
    d = a.dita(); x, y = a.centro(a.tasto('pass')); d('touchStart', [(1, x, y)]); a.fermo(800); d('touchEnd', []); a.fermo(150); uguale(a.partiti(), ['mega-pass-classic']); uguale(a.conti(), [0, 0, 0, 1])
@prova('il Mega parte alla soglia, senza aspettare che si alzi il dito')
def _(a):
    a.impara(); x, y = a.centro(a.tasto('smash')); a.g.mouse.move(x, y); a.g.mouse.down(); a.fermo(350); uguale(a.partiti(), []); a.fermo(400); uguale(a.partiti(), ['mega-smash-classic']); a.g.mouse.up(); a.fermo(100); uguale(len(a.partiti()), 1)
@prova('rilascio anticipato: suono normale')
def _(a): a.premi('smash', 330).fermo(500); uguale(a.partiti(), ['smash-lui'])
@prova('piccolo movimento del dito: il tocco vale', telefono=True)
def _(a):
    d = a.dita(); x, y = a.centro(a.tasto('smash')); d('touchStart', [(1, x, y)]); [d('touchMove', [(1, x + i * 3, y + i)]) or a.fermo(12) for i in range(1, 6)]; d('touchEnd', []); a.fermo(100); uguale(a.partiti(), ['smash-lui'])
@prova('dito trascinato fuori: non parte niente e non conta')
def _(a): a.tieni(a.tasto('smash'), 700, via=(0, 420)).fermo(500); uguale(a.partiti(), []); uguale(a.conti(), [0, 0, 0, 0])
@prova('interruzione del sistema a metà pressione: niente', telefono=True)
def _(a):
    d = a.dita(); x, y = a.centro(a.tasto('smash')); d('touchStart', [(1, x, y)]); a.fermo(150); d('touchCancel', []); a.fermo(700); uguale(a.partiti(), []); uguale(a.conti(), [0, 0, 0, 0]); a.tasto('smash').tap(); a.fermo(100); uguale(a.partiti(), ['smash-lui'])
@prova('cambio di schermata a dito premuto: niente')
def _(a): x, y = a.centro(a.tasto('smash')); a.g.mouse.move(x, y); a.g.mouse.down(); a.fermo(100); a.js("() => { location.hash = 'soundboard'; }"); a.fermo(800); a.g.mouse.up(); a.fermo(100); uguale(a.partiti(), []); a.vai('home'); uguale(a.conti(), [0, 0, 0, 0])
@prova('trenta tocchi velocissimi: trenta suoni, trenta conteggi', telefono=True)
def _(a):
    d = a.dita(); x, y = a.centro(a.tasto('smash'))
    for _ in range(30): d('touchStart', [(1, x, y)]); d('touchEnd', [])
    a.fermo(250); uguale(len(a.partiti()), 30); uguale(a.conti()[0], 30); vero(a.livello(300) <= 1.0, 'volume oltre il massimo'); finche(lambda: a.suonano() == 0, 'i suoni finiscono e si liberano')
@prova('due dita su Smash e Pass insieme: due azioni', telefono=True)
def _(a):
    d = a.dita(); s, p = a.centro(a.tasto('smash')), a.centro(a.tasto('pass')); d('touchStart', [(1, *s)]); d('touchStart', [(1, *s), (2, *p)]); a.fermo(80); d('touchEnd', [(2, *p)]); d('touchEnd', []); a.fermo(150); uguale(sorted(a.partiti()), ['pass-lui', 'smash-lui']); uguale(a.conti(), [1, 1, 0, 0])
@prova('due dita tenute sullo stesso pulsante: un Mega solo', telefono=True)
def _(a):
    d = a.dita(); x, y = a.centro(a.tasto('smash')); d('touchStart', [(1, x - 30, y)]); d('touchStart', [(1, x - 30, y), (2, x + 30, y)]); a.fermo(900); d('touchEnd', []); a.fermo(150); uguale(a.partiti(), ['mega-smash-classic'])
@prova('tastiera: S e P, barra spaziatrice, tenere premuto per il Mega')
def _(a):
    k = a.g.keyboard; k.press('s'); k.press('p'); a.fermo(80); uguale(a.partiti(), ['smash-lui', 'pass-lui']); a.silenzio(); a.tasto('pass').focus(); k.press(' '); k.press('Enter'); a.fermo(80); uguale(a.partiti(), ['pass-lui', 'pass-lui']); a.silenzio(); k.down('s'); a.fermo(750); k.up('s'); a.fermo(80); uguale(a.partiti(), ['mega-smash-classic'])
@prova('screen reader: il solo «click» vale un tocco breve')
def _(a): a.js("() => document.querySelector('[data-tasto=smash]').click()"); a.fermo(80); uguale(a.partiti(), ['smash-lui']); uguale(a.conti(), [1, 0, 0, 0])
@prova('Mega spenti: il suono parte appena si preme, e tenere premuto non fa altro')
def _(a):
    a.vai('impostazioni'); a.g.get_by_role('switch', name=re.compile('Mega Smash e Mega Pass')).uncheck(force=True); a.vai('home'); x, y = a.centro(a.tasto('smash')); a.g.mouse.move(x, y); a.g.mouse.down(); a.fermo(50); uguale(a.partiti(), ['smash-lui']); a.fermo(900); a.g.mouse.up(); a.fermo(80); uguale(a.partiti(), ['smash-lui']); uguale(a.conti(), [1, 0])
@prova('la soglia del Mega si cambia e vale subito')
def _(a):
    a.vai('impostazioni'); c = a.g.get_by_role('slider', name=re.compile('Quanto tenere')); c.focus(); [a.g.keyboard.press('ArrowRight') for _ in range(10)]; finche(lambda: '1,00 s' in a.g.locator('.colonne').inner_text(), 'la soglia segna 1 s'); a.vai('home'); a.premi('smash', 700).fermo(100); uguale(a.partiti(), ['smash-lui']); a.premi('smash', 1200).fermo(100); uguale(a.partiti()[-1], 'mega-smash-classic')
@prova('pulsanti Mega separati, per chi non può tenere premuto')
def _(a): a.vai('impostazioni'); a.g.get_by_role('switch', name=re.compile('Pulsanti Mega separati')).check(force=True); a.vai('home'); a.bottone('Mega Smash').click(); a.bottone('Mega Pass').click(); a.fermo(100); uguale(a.partiti(), ['mega-smash-classic', 'mega-pass-classic']); uguale(a.conti(), [0, 0, 1, 1])
@prova('prima di toccare qualcosa il browser tiene fermo l’audio: l’app non protesta, e il primo tocco suona', apri=False, fredda=True)
def _(a):
    # Playwright, quando legge la pagina, finge un gesto di chi la usa: qui si passa dal protocollo del browser, dicendogli di non farlo
    g = a.pagina(); g.goto(a.base); time.sleep(2); c = a.c.new_cdp_session(g); leggi = lambda e: c.send('Runtime.evaluate', {'expression': e, 'returnByValue': True, 'userGesture': False})['result']['value']
    uguale(leggi('__contesti.at(-1).state'), 'suspended'); uguale(leggi("document.querySelectorAll('.avviso').length"), 0); uguale(leggi('__partiti.length'), 0); x, y = leggi("(() => { const r = document.querySelector('[data-tasto=smash]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()")
    for t in ('mousePressed', 'mouseReleased'): c.send('Input.dispatchMouseEvent', {'type': t, 'x': x, 'y': y, 'button': 'left', 'clickCount': 1}); time.sleep(0.05)
    time.sleep(0.4); uguale(leggi('__contesti.at(-1).state'), 'running'); uguale(leggi('__partiti.length'), 1); uguale(a.partiti(), ['smash-lui'])

def voci(a, tipo=None):
    a.g.get_by_role('button', name=re.compile('^Voci e pacchetti')).click(); a.fermo(80)
    if tipo: a.finestra().locator('.scelta .opzione', has_text=re.compile(f'^{tipo}$')).click(); a.fermo(60)
    return a.finestra()
@prova('cambio di pacchetto: immediato, con i suoi Smash, Pass e Mega')
def _(a):
    f = voci(a); f.get_by_role('radio', name=re.compile('^Arcade')).check(force=True); a.bottone('Chiudi').click(); a.premi('smash').premi('pass').premi('smash', 800).fermo(100); uguale(a.partiti(), ['smash-annunciatore', 'pass-annunciatore', 'mega-smash-arcade']); vero('Arcade' in a.g.locator('.testata').inner_text(), 'il pacchetto scelto si legge in alto')
@prova('Smash e Pass con voci diverse, indipendenti; tornare a quella di serie')
def _(a):
    f = voci(a); f.get_by_role('radio', name=re.compile('^Robot')).check(force=True); f.locator('.scelta .opzione', has_text=re.compile('^Pass$')).click(); a.fermo(80); f.get_by_role('radio', name=re.compile('^Eco')).check(force=True); a.bottone('Chiudi').click(); a.premi('smash').premi('pass').fermo(100); uguale(a.partiti(), ['smash-robot', 'pass-eco'])
    a.silenzio(); f = voci(a); a.bottone('Torna alla voce di serie').click(); a.bottone('Chiudi').click(); a.premi('smash').premi('pass').fermo(100); uguale(a.partiti(), ['smash-lui', 'pass-eco'])
@prova('anteprime: ogni voce suona la sua, e niente entra nei contatori')
def _(a):
    f = voci(a); nomi = {'Lui': 'smash-lui', 'Lei': 'smash-lei', 'Profonda': 'smash-profonda', 'Tutti insieme': 'smash-gruppo', 'Annunciatore': 'smash-annunciatore', 'Robot': 'smash-robot', '8 bit': 'smash-chip', 'Distorta': 'smash-distorta', 'Esagerata': 'smash-esagerata', 'Scoiattolo': 'smash-scoiattolo', 'Eco': 'smash-eco'}
    for n in nomi: a.bottone(f'Ascolta {n}', f).click(); a.fermo(40)
    uguale(a.partiti(), list(nomi.values())); a.bottone('Chiudi').click(); a.fermo(150); uguale(a.suonano(), 0, 'chiudendo la finestra l’anteprima si ferma'); uguale(a.conti(), [0, 0, 0, 0])
@prova('anteprima del pacchetto: prima Smash, poi Pass')
def _(a): voci(a); a.bottone('Ascolta il pacchetto Meme').click(); finche(lambda: a.partiti() == ['smash-distorta', 'pass-distorta'], 'Smash e poi Pass')
@prova('le ventidue varianti sono suoni davvero diversi')
def _(a): f = a.premi('smash').impara(); v = [f[k]['forma'] for k in f if re.match('(smash|pass)-', k)]; uguale(len(v), 22); uguale(len({round(x, 3) for x in v}), 22)
@prova('a caso: resta nella categoria, non ripete, rispetta le spunte')
def _(a):
    f = voci(a); f.get_by_role('switch', name=re.compile('Voce a caso')).check(force=True)
    for n in ('Lui', 'Lei', 'Profonda', 'Tutti insieme', 'Annunciatore', 'Distorta', 'Esagerata', 'Eco'): f.get_by_role('checkbox', name=re.compile(f'^{n}')).uncheck(force=True)
    a.bottone('Chiudi').click(); [a.premi('smash', 15) for _ in range(24)]; [a.premi('pass', 15) for _ in range(12)]; a.fermo(150); p = a.partiti(); s, q = p[:24], p[24:]; uguale({*s}, {'smash-robot', 'smash-chip', 'smash-scoiattolo'}); vero(all(x != y for x, y in zip(s, s[1:])), 'due uguali di fila'); vero(all(x.startswith('pass-') for x in q) and all(x != y for x, y in zip(q, q[1:])), f'Pass a caso: {q}'); vero('A caso' in a.g.locator('.testata').inner_text(), 'si legge che è a caso')
@prova('statistiche: conti, percentuali, cronologia, azzeramento con conferma')
def _(a):
    [a.premi('smash', 15) for _ in range(5)]; a.premi('pass').premi('smash', 800); a.g.locator('.conti').click(); t = a.finestra().inner_text(); vero(re.search(r'7\s*azioni in tutto', t) and 'Smash 86%' in t and 'Pass 14%' in t and '72%' in t, t); uguale(a.finestra().locator('.cronologia li').count(), 7)
    a.bottone('Azzera i contatori').click(); a.conferma('Annulla'); vero('7' in a.finestra().inner_text(), 'annullando non si azzera'); a.bottone('Azzera i contatori').click(); a.conferma('Azzera'); a.bottone('Chiudi').click(); uguale(a.conti(), [0, 0, 0, 0])
@prova('suoni spenti: si conta lo stesso, si vede, e si riaccendono dalla Home')
def _(a): a.vai('impostazioni'); a.g.get_by_role('switch', name=re.compile('^Suoni')).uncheck(force=True); a.vai('home'); a.premi('smash').fermo(80); uguale(a.partiti(), []); uguale(a.conti()[0], 1); a.bottone('I suoni sono spenti: accendili').click(); a.premi('smash').fermo(80); uguale(a.partiti(), ['smash-lui'])
@prova('il volume abbassa davvero l’uscita')
def _(a): a.premi('smash', 15); forte = a.livello(500); a.vai('impostazioni'); c = a.g.get_by_role('slider', name=re.compile('Volume')); c.focus(); [a.g.keyboard.press('ArrowLeft') for _ in range(12)]; a.vai('home'); a.fermo(900); a.premi('smash', 15); piano = a.livello(500); vero(0 < piano < forte * 0.4, f'{forte:.2f} → {piano:.2f}')
@prova('sovrapposizione: insieme di serie; «l’ultimo interrompe» ne lascia suonare uno')
def _(a): a.premi('smash', 10).premi('pass', 10); uguale(a.suonano(), 2); a.vai('impostazioni'); a.g.locator('.opzione', has_text='L’ultimo interrompe').click(); a.vai('home'); a.fermo(900); a.premi('smash', 10).premi('pass', 10).fermo(90); uguale(a.suonano(), 1)
@prova('un audio lungo nella Home si può fermare')
def _(a): a.premi('smash', 800); a.bottone('Ferma il suono').click(); a.fermo(150); uguale(a.suonano(), 0); a.premi('pass').fermo(60); uguale(a.partiti()[-1], 'pass-lui')
@prova('cinquecento pressioni: niente resta in memoria')
def _(a):
    a.premi('smash').fermo(900); c = a.c.new_cdp_session(a.g); c.send('HeapProfiler.collectGarbage'); prima = c.send('Runtime.getHeapUsage')['usedSize']
    a.js("""async () => { const t = [...document.querySelectorAll('.tastone')]; for (let i = 0; i < 500; i++) { const e = t[i % 2], r = e.getBoundingClientRect(), o = { pointerId: 50 + (i % 9), button: 0, clientX: r.x + 50, clientY: r.y + 50, bubbles: true, pointerType: 'touch' }; e.dispatchEvent(new PointerEvent('pointerdown', o)); e.dispatchEvent(new PointerEvent('pointerup', o)); if (i % 4 === 0) await new Promise((k) => setTimeout(k, 8)); } }"""); a.finiti(); uguale(a.conti()[:2], [251, 250]); a.js('() => { __partiti.length = 0; }'); c.send('HeapProfiler.collectGarbage'); dopo = c.send('Runtime.getHeapUsage')['usedSize']; vero(dopo - prima < 2.5e6, f'memoria cresciuta di {(dopo - prima) / 1e6:.1f} MB')
