from banco import *

MISURE = {'telefono piccolo': (320, 568, True), 'telefono': (390, 844, True), 'telefono grande': (430, 932, True), 'telefono sdraiato': (844, 390, True), 'telefono piccolo sdraiato': (568, 320, True), 'tablet': (820, 1180, True), 'tablet sdraiato': (1180, 820, True), 'portatile': (1280, 720, False), 'schermo grande': (1920, 1080, False), 'tv': (2560, 1440, False)}
TEMI = ('neon', 'arcade', 'chiaro', 'festa')


def giro(a, tocco, larga):
    """Tutte le schermate e le finestre principali, una dopo l'altra: restituisce i guai trovati."""
    trovati = []; g = a.g
    def guarda(nome): a.fermo(230); trovati.extend(f'{nome}: {x}' for x in a.js(CONTROLLA, tocco))
    a.vai('home'); a.js("() => { for (let i = 0; i < 3; i++) document.querySelector('[data-tasto=smash]').click(); }"); trovati.extend(f'Home: {x}' for x in a.js(GUARDA_HOME)); guarda('Home'); a.g.keyboard.press('Escape'); a.js("async () => { const { cambiaImp } = await import(new URL('js/ui/azioni.js', document.baseURI)); cambiaImp({ effetti: false }); }"); guarda('Home, suoni spenti'); a.js("async () => { const { cambiaImp } = await import(new URL('js/ui/azioni.js', document.baseURI)); cambiaImp({ effetti: true }); }"); g.locator('.conti').click(); guarda('Statistiche'); a.bottone('Chiudi').click(); g.get_by_role('button', name=re.compile('^Voci e pacchetti')).click(); guarda('Voci'); a.finestra().get_by_role('switch', name=re.compile('Voce a caso')).check(force=True); guarda('Voce a caso'); a.finestra().get_by_role('switch', name=re.compile('Voce a caso')).uncheck(force=True); a.bottone('Chiudi').click()
    a.vai('soundboard')
    for i in range(3): g.locator('.misure .opzione').nth(i).click(); guarda(f'Soundboard, misura {i + 1}')
    g.locator('.misure .opzione').nth(1).click(); g.get_by_role('button', name=re.compile('^Soundboard ')).click(); guarda('Le tue Soundboard'); a.bottone('Chiudi').click(); a.bottone('Modifica la Soundboard').click(); guarda('Soundboard, modifica'); a.bottone('Modifica Bruh').click(); guarda('Modifica pulsante'); a.bottone('Fatto').click(); g.locator('.pagina:not([inert]) .pad.nuovo').click(); guarda('Scegli il suono'); a.bottone('Chiudi').click(); a.bottone('Fine: torna a suonare').click()
    a.vai('gruppo'); guarda('Gruppo'); g.locator('.gioco.smash').click(); i = g.get_by_label('Nome di chi gioca'); i.fill('Massimiliano, Anna, Pierfrancesco, Zoe, Giò'); i.press('Enter'); guarda('A turni, chi gioca'); a.bottone('Inizia').click(); guarda('A turni, voto'); a.premi('smash', 30); a.fermo(700)
    for _ in range(4): a.premi('pass', 30); a.fermo(700)
    guarda('A turni, giro finito'); a.bottone('Concludi').click(); guarda('A turni, riepilogo'); a.bottone('Torna ai giochi').click(); g.locator('.gioco.pass').click(); i = g.get_by_label('Nome di chi gioca'); i.fill('Massimiliano, Anna, Pierfrancesco, Zoe, Giò, Bea, Tommaso, Lia'); i.press('Enter'); a.bottone('Inizia').click(); a.premi('smash', 30).premi('pass', 30); guarda('Lobby'); a.bottone('Altro').click(); guarda('Lobby, menu'); a.finestra().get_by_role('button', name='Correggi le azioni').click(); guarda('Correggi le azioni'); a.bottone('Chiudi').click(); a.bottone('Altro').click(); a.finestra().get_by_role('button', name='Termina la lobby').click(); guarda('Conferma'); a.conferma('Termina'); guarda('Classifica finale')
    for d in ('impostazioni', 'impostazioni/suoni', 'impostazioni/privacy', 'impostazioni/informazioni', 'impostazioni/scarica', 'impostazioni/aggiornamenti'): g.goto(a.base + '#' + d); guarda(d)
    return trovati

for _nome, (_w, _h, _t) in MISURE.items():
    @prova(f'{_nome} {_w}×{_h}: niente di tagliato, sbordato o troppo piccolo, nei quattro temi', contesto=dict(viewport={'width': _w, 'height': _h}, has_touch=_t, is_mobile=_t))
    def _(a, w=_w, tocco=_t):
        guai = []
        for tema in TEMI:
            a.g.goto(a.base + '#impostazioni'); a.fermo(60); a.g.locator(f'input[name=tema][value={tema}]').check(force=True); a.fermo(60)
            if tema in ('neon', 'arcade') or w in (320, 844, 1280): guai += [f'[{tema}] {x}' for x in giro(a, tocco, w > 900)]
            else: a.vai('home'); a.fermo(150); guai += [f'[{tema}] Home: {x}' for x in a.js(GUARDA_HOME) + a.js(CONTROLLA, tocco)]
        vero(not guai, f'{len(guai)} guai:\n' + '\n'.join(guai[:40]))
@prova('testo ingrandito al 200%: si legge tutto e non si perde niente', contesto=dict(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True))
def _(a):
    a.g.add_style_tag(content='html { font-size: 200% !important; }') if False else a.js("() => { document.documentElement.style.fontSize = '200%'; }"); guai = []
    for d in ('home', 'soundboard', 'gruppo', 'impostazioni'): a.vai(d); a.fermo(150); guai += [f'{d}: {x}' for x in a.js(CONTROLLA, False)]
    vero(not guai, '\n'.join(guai[:20])); a.vai('home'); a.premi('smash').fermo(60); uguale(a.partiti(), ['smash-lui'])
