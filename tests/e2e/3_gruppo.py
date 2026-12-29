from banco import *

def nuovo(a, gioco, nomi, segreto=False):
    a.g.locator(f'.gioco.{"smash" if gioco == "turni" else "pass"}').click(); i = a.g.get_by_label('Nome di chi gioca')
    for n in nomi: i.fill(n); i.press('Enter'); a.fermo(40)
    if segreto: a.g.get_by_role('switch', name=re.compile('Voto segreto')).check(force=True)
    a.bottone('Inizia').click(); a.fermo(80)
def tocca(a): return a.g.locator('.tocca strong').inner_text()
def vota(a, v): a.fermo(700); a.premi(v, 30).fermo(60)
def righe(a): return [re.sub(r'\s+', ' ', x) for x in a.g.locator('.classifica li').all_inner_texts()]
def chi(a, n): a.g.locator('.chi .opzione', has_text=n).click(); a.fermo(40)
def menu(a, v): a.bottone('Altro').click(); a.finestra().get_by_role('button', name=v, exact=True).click(); a.fermo(80)

# ── Gioco a turni ──
@prova('preparazione: aggiungere, anche più nomi insieme, rinominare, togliere; servono in due', dove='#gruppo')
def _(a):
    a.g.locator('.gioco.smash').click(); vero(a.bottone('Servono almeno due persone').is_disabled(), 'da soli non si gioca'); i = a.g.get_by_label('Nome di chi gioca'); i.fill('Anna, Bruno,  Carla'); i.press('Enter'); a.fermo(60); n = a.g.locator('.elenco-persone input'); uguale([n.nth(k).input_value() for k in range(3)], ['Anna', 'Bruno', 'Carla']); n.nth(1).fill('Beppe'); n.nth(1).press('Enter'); a.bottone('Togli Carla').click(); a.fermo(60); a.bottone('Inizia').click(); a.fermo(80); vero('Beppe' in a.g.locator('.fila-voti').inner_text() and 'Carla' not in a.g.locator('.fila-voti').inner_text(), 'nomi giusti')
@prova('un giro intero: turno chiaro, suono giusto, risultati e percentuali giuste', dove='#gruppo')
def _(a):
    nuovo(a, 'turni', ['Anna', 'Bruno', 'Carla']); a.g.get_by_label('Su che cosa si vota in questo giro').fill('Pizza con ananas'); a.g.keyboard.press('Enter'); uguale(tocca(a), 'Anna'); vota(a, 'smash'); uguale(tocca(a), 'Bruno'); vota(a, 'pass'); uguale(tocca(a), 'Carla'); vota(a, 'smash'); uguale(a.partiti(), ['smash-lui', 'pass-lui', 'smash-lui']); t = a.g.locator('.verdetto').inner_text(); vero('SMASH' in t and '2 Smash (67%)' in t and '1 Pass (33%)' in t, t); a.bottone('Concludi').click(); a.fermo(80); t = a.g.locator('main').inner_text(); vero('67%' in t and 'su 3 risposte in 1 giro' in t and 'Pizza con ananas' in t, t)
@prova('un doppio tocco vota una volta sola e non vota per il prossimo', dove='#gruppo', telefono=True)
def _(a): nuovo(a, 'turni', ['Anna', 'Bruno', 'Carla']); a.fermo(300); d = a.dita(); x, y = a.centro(a.tasto('smash')); [(d('touchStart', [(1, x, y)]), d('touchEnd', [])) for _ in range(4)]; a.fermo(200); uguale(tocca(a), 'Bruno'); uguale(len(a.partiti()), 1); a.fermo(700); a.tasto('pass').tap(); a.fermo(80); uguale(tocca(a), 'Carla')
def raffica(a, dove, quanti=6):
    d = a.dita(); x, y = a.centro(dove)
    for _ in range(quanti): d('touchStart', [(1, x, y)]); d('touchEnd', []); a.pausa(90)
@prova('una raffica di tocchi dà un voto solo, anche se dura più della pausa', dove='#gruppo', telefono=True)
def _(a): nuovo(a, 'turni', ['Anna', 'Bruno', 'Carla']); a.fermo(300); raffica(a, a.tasto('smash'), 12); a.fermo(100); uguale(tocca(a), 'Bruno'); uguale(len(a.partiti()), 1); a.fermo(500); a.tasto('pass').tap(); a.fermo(80); uguale(tocca(a), 'Carla')
@prova('la raffica sull’ultimo voto non cambia i risultati e non passa al giro dopo', dove='#gruppo', telefono=True)
def _(a):
    for v in ('smash', 'pass'): nuovo(a, 'turni', ['Anna', 'Bruno']); vota(a, 'smash'); a.fermo(700); raffica(a, a.tasto(v), 10); a.fermo(500); t = a.g.locator('.verdetto').inner_text(); vero(('2 Smash (100%)' if v == 'smash' else 'Pareggio') in t, t); vero('Giro 1' in a.g.locator('h1').inner_text(), 'resta sul primo giro'); a.bottone('Torna ai giochi').tap(); a.fermo(100)
@prova('in segreto la raffica non conferma il prossimo e non vota per lui', dove='#gruppo', telefono=True)
def _(a): nuovo(a, 'turni', ['Anna', 'Bruno', 'Carla'], True); raffica(a, a.bottone('Sono Anna'), 5); a.fermo(500); uguale(tocca(a), 'Anna'); raffica(a, a.tasto('smash'), 10); a.fermo(500); vero(a.bottone('Sono Bruno').count() == 1, 'aspetta Bruno')
@prova('doppio tocco su Salta e su Prossimo giro: un passo solo', dove='#gruppo', telefono=True)
def _(a): nuovo(a, 'turni', ['Anna', 'Bruno', 'Carla']); a.fermo(200); raffica(a, a.bottone('Salta'), 3); a.fermo(500); uguale(tocca(a), 'Bruno'); vota(a, 'smash'); vota(a, 'pass'); a.fermo(800); raffica(a, a.bottone('Prossimo giro'), 4); a.fermo(500); uguale(tocca(a), 'Anna'); vero('Giro 2' in a.g.locator('h1').inner_text(), 'secondo giro'); uguale(a.g.locator('.fila-voti .saltato').count(), 0)
@prova('chi scrive in fretta non perde nomi: Invio subito dopo l’ultima lettera', dove='#gruppo')
def _(a):
    a.g.locator('.gioco.pass').click(); a.g.locator('.nuova-persona input').wait_for(); a.js("""() => { const i = document.querySelector('.nuova-persona input'); i.focus(); for (const n of ['Anna', 'Bruno', 'Carla', 'Dino']) { i.value = n; i.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('.nuova-persona button[type=submit]').click(); } }"""); a.fermo(80); n = a.g.locator('.elenco-persone input'); uguale([n.nth(k).input_value() for k in range(n.count())], ['Anna', 'Bruno', 'Carla', 'Dino'])
@prova('tenere premuto qui non fa partire un Mega: resta un voto', dove='#gruppo')
def _(a): nuovo(a, 'turni', ['Anna', 'Bruno']); a.fermo(300); a.premi('smash', 900).fermo(100); uguale(a.partiti(), ['smash-lui']); uguale(tocca(a), 'Bruno')
@prova('finito il giro si vede il verdetto, anche sul telefono girato', dove='#gruppo', telefono=True, contesto={'viewport': {'width': 740, 'height': 360}})
def _(a): nuovo(a, 'turni', ['Anna', 'Bruno', 'Carla']); [vota(a, v) for v in ('smash', 'smash', 'pass')]; a.fermo(300); uguale(a.js("() => document.getElementById('contenuto').scrollTop"), 0); vero(a.js("() => { const r = document.querySelector('.verdetto strong').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }"), 'il verdetto è in vista')
@prova('voto segreto: niente trapela prima della fine, nemmeno dal suono', dove='#gruppo')
def _(a):
    nuovo(a, 'turni', ['Anna', 'Bruno'], True); vero(a.tasto('smash').count() == 0, 'prima di passare il telefono non si vota'); a.bottone('Sono Anna').click(); vota(a, 'smash'); t = a.g.locator('main').inner_text(); vero('Ha votato' in t and 'Smash' not in t and 'SMASH' not in t, t); a.bottone('Sono Bruno').click(); vota(a, 'pass'); uguale(a.partiti(), ['pop', 'pop']); t = a.g.locator('main').inner_text(); vero('Hanno risposto tutti' in t and '%' not in t, t); a.bottone('Scopri i voti').click(); a.fermo(100); uguale(a.partiti()[-1], 'suspense', 'pareggio'); vero('Pareggio' in a.g.locator('.verdetto').inner_text(), 'pareggio')
@prova('ripensarci, saltare, correggere anche un giro passato', dove='#gruppo')
def _(a):
    nuovo(a, 'turni', ['Anna', 'Bruno']); vota(a, 'smash'); a.bottone('Correggi Anna').click(); a.fermo(60); uguale(tocca(a), 'Anna'); vota(a, 'pass'); uguale(tocca(a), 'Bruno'); a.bottone('Salta').click(); a.fermo(100); t = a.g.locator('.verdetto').inner_text(); vero('1 Pass (100%)' in t, t); a.g.get_by_role('radiogroup', name='Voto di Bruno').locator('.opzione.smash').click(); a.fermo(60); vero('Pareggio' in a.g.locator('.verdetto').inner_text(), 'dopo la correzione'); a.bottone('Prossimo giro').click(); vota(a, 'smash'); vota(a, 'smash'); a.bottone('Concludi').click(); a.fermo(80); a.g.locator('.giro summary').first.click(); a.g.locator('.giro').first.get_by_role('radiogroup', name='Voto di Anna').locator('.opzione.smash').click(); a.fermo(80); vero('Smash 4 (100%)' in a.g.locator('main').inner_text(), a.g.locator('main').inner_text())
@prova('entrare e uscire a partita iniziata', dove='#gruppo')
def _(a):
    nuovo(a, 'turni', ['Anna', 'Bruno']); vota(a, 'smash'); menu(a, 'Chi gioca'); i = a.finestra().get_by_label('Nome di chi gioca'); i.fill('Zoe'); i.press('Enter'); a.fermo(60); a.finestra().get_by_role('button', name='Togli Anna').click(); a.conferma('Fai uscire'); a.bottone('Chiudi').click(); vota(a, 'pass'); uguale(tocca(a), 'Zoe'); vota(a, 'pass'); a.bottone('Concludi').click(); a.fermo(80); t = a.g.locator('table').inner_text(); vero('uscito' in t and 'Zoe' in t, t)
@prova('la partita riprende da dove era, anche ricaricando', dove='#gruppo')
def _(a): nuovo(a, 'turni', ['Anna', 'Bruno', 'Carla']); vota(a, 'smash'); a.ricarica(); uguale(tocca(a), 'Bruno'); a.bottone('Torna ai giochi').click(); a.fermo(80); a.g.locator('.voce-tasto', has_text='Anna, Bruno, Carla').click(); a.fermo(80); uguale(tocca(a), 'Bruno'); vota(a, 'pass'); uguale(tocca(a), 'Carla')
@prova('i voti dei giochi non entrano nei contatori della Home', dove='#gruppo')
def _(a): nuovo(a, 'turni', ['Anna', 'Bruno']); vota(a, 'smash'); vota(a, 'pass'); a.vai('home'); uguale(a.conti(), [0, 0, 0, 0])
@prova('rigiocare con gli stessi ed eliminare una partita', dove='#gruppo')
def _(a): nuovo(a, 'turni', ['Anna', 'Bruno']); vota(a, 'smash'); vota(a, 'smash'); a.bottone('Concludi').click(); a.g.get_by_role('button', name=re.compile('Rigioca con gli stessi')).click(); a.fermo(80); uguale(a.g.locator('.elenco-persone li').count(), 2); a.bottone('Torna ai giochi').click(); a.fermo(80); uguale(a.g.locator('.voce').count(), 2); a.g.get_by_role('button', name=re.compile('^Elimina A turni')).last.click(); a.conferma('Elimina'); a.fermo(80); uguale(a.g.locator('.voce').count(), 1)

# ── Lobby ──
@prova('ogni azione va a chi tocca, Mega compresi; la classifica si aggiorna subito', dove='#gruppo')
def _(a):
    nuovo(a, 'lobby', ['Anna', 'Bruno', 'Carla']); uguale(tocca(a), 'Anna'); a.premi('smash').premi('smash').premi('pass'); chi(a, 'Bruno'); uguale(tocca(a), 'Bruno'); a.premi('smash').premi('smash', 800).premi('pass', 800).fermo(100); uguale(a.partiti(), ['smash-lui', 'smash-lui', 'pass-lui', 'smash-lui', 'mega-smash-classic', 'mega-pass-classic']); r = righe(a); vero(r[0].endswith('Anna Smash 67% su 3 voti 2') and r[1].endswith('Bruno Smash 67% su 3 voti 1') and 'Ancora niente' in r[2], r)
@prova('classifica per ogni criterio, con i pareggi a pari merito', dove='#gruppo')
def _(a):
    nuovo(a, 'lobby', ['Anna', 'Bruno', 'Carla']); [a.premi('smash', 15) for _ in range(2)]; chi(a, 'Carla'); [a.premi('smash', 15) for _ in range(2)]; chi(a, 'Bruno'); a.premi('smash', 15); [a.premi('pass', 15) for _ in range(3)]; a.fermo(100); r = righe(a); vero('pari' in r[0] and 'Anna' in r[0] and 'pari' in r[1] and 'Carla' in r[1] and r[2].startswith('3°') and 'Bruno' in r[2], r); primo = {}
    for c in ('Più Pass', 'Più Mega Smash', 'Più azioni'): a.g.locator('.classifica select').select_option(label=c); a.fermo(60); primo[c] = righe(a)[0]
    vero('Bruno' in primo['Più Pass'] and primo['Più Pass'].endswith('3'), primo); vero('Bruno' in primo['Più azioni'] and primo['Più azioni'].endswith('4'), primo); vero('pari' in primo['Più Mega Smash'] and primo['Più Mega Smash'].endswith('0'), primo)
@prova('cambiare persona a dito premuto: l’azione non finisce a quella sbagliata', dove='#gruppo', telefono=True)
def _(a):
    nuovo(a, 'lobby', ['Anna', 'Bruno']); d = a.dita(); s, b = a.centro(a.tasto('smash')), a.centro(a.g.locator('.chi .opzione', has_text='Bruno')); d('touchStart', [(1, *s)]); a.fermo(80); d('touchStart', [(1, *s), (2, *b)]); d('touchEnd', [(2, *b)]); a.fermo(60); a.js("() => document.querySelectorAll('.chi input')[1].click()"); a.fermo(60); uguale(tocca(a), 'Bruno'); d('touchEnd', []); a.fermo(700); uguale(a.partiti(), [], 'la pressione cominciata per Anna si annulla'); a.tasto('smash').tap(); a.fermo(80); vero(any('Bruno' in x and x.endswith('1') for x in righe(a)), righe(a))
@prova('annullare l’ultima, correggere tipo e persona, togliere e rimettere', dove='#gruppo')
def _(a):
    nuovo(a, 'lobby', ['Anna', 'Bruno']); a.premi('smash').premi('smash').premi('pass').fermo(60); a.bottone('Annulla').click(); a.fermo(60); vero('Anna: Smash' in a.g.locator('.ultima').inner_text(), 'l’ultima è tornata Smash'); vero(righe(a)[0].endswith('Smash 100% su 2 voti 2'), righe(a)); menu(a, 'Correggi le azioni'); f = a.finestra(); uguale(f.locator('.azioni li').count(), 3); uguale(f.locator('.azioni .annullata').count(), 1); f.locator('.azioni li').nth(1).get_by_label('Chi', exact=True).select_option(label='Bruno'); f.locator('.azioni li').nth(2).get_by_label('Azione', exact=True).select_option(label='Mega Pass'); f.locator('.azioni li').nth(0).get_by_role('button').click(); a.bottone('Chiudi').click(); a.fermo(80); r = righe(a); vero('Bruno' in r[0] and r[0].endswith('Smash 100% su 1 voto 1') and r[1].endswith('Smash 0% su 2 voti 0'), r)
@prova('pausa: i pulsanti si fermano; riprendi: ripartono', dove='#gruppo')
def _(a): nuovo(a, 'lobby', ['Anna']); a.premi('smash'); a.bottone('Pausa').click(); a.fermo(60); a.premi('smash').fermo(60); uguale(len(a.partiti()), 1); a.g.locator('.in-pausa').get_by_role('button').click(); a.fermo(60); a.premi('smash').fermo(60); uguale(len(a.partiti()), 2); vero(righe(a)[0].endswith('2'), righe(a))
@prova('azzerare uno, azzerare tutti, aggiungere e togliere a gioco iniziato', dove='#gruppo')
def _(a):
    nuovo(a, 'lobby', ['Anna', 'Bruno']); a.premi('smash'); chi(a, 'Bruno'); a.premi('pass'); menu(a, 'Azzera una persona'); a.finestra().get_by_role('button', name='Anna').click(); a.conferma('Azzera'); r = righe(a); vero(any('Anna Ancora niente' in x for x in r) and any('Bruno Smash 0% su 1 voto' in x for x in r), r); menu(a, 'Chi gioca'); i = a.finestra().get_by_label('Nome di chi gioca'); i.fill('Zoe'); i.press('Enter'); a.fermo(60); a.finestra().get_by_role('button', name='Togli Bruno').click(); a.conferma('Togli'); a.bottone('Chiudi').click(); a.fermo(60); uguale(tocca(a), 'Zoe'); uguale(len(righe(a)), 2); a.premi('smash'); menu(a, 'Azzera tutti'); a.conferma('Azzera tutti'); vero(all('Ancora niente' in x for x in righe(a)), righe(a))
@prova('la lobby si salva da sola e riprende dopo aver chiuso', dove='#gruppo')
def _(a):
    nuovo(a, 'lobby', ['Anna', 'Bruno']); [a.premi('smash', 15) for _ in range(6)]; chi(a, 'Bruno'); a.premi('pass').fermo(150); a.g.close(); a.g = None; a.apri('#gruppo'); vero('Da riprendere' in a.g.locator('main').inner_text(), 'compare tra quelle da riprendere'); a.g.locator('.voce-tasto', has_text='Anna, Bruno').click(); a.fermo(80); uguale(tocca(a), 'Bruno'); r = righe(a); vero(r[0].endswith('6') and 'Anna' in r[0], r); a.vai('home'); uguale(a.g.locator('.nav .segnale').count(), 1, 'dalla Home si vede che c’è un gioco aperto')
@prova('classifica finale, riaprire, nuova con gli stessi', dove='#gruppo')
def _(a):
    nuovo(a, 'lobby', ['Anna', 'Bruno']); a.premi('smash').premi('smash', 800); chi(a, 'Bruno'); a.premi('pass'); menu(a, 'Termina la lobby'); a.conferma('Termina'); a.fermo(100); t = re.sub(r'\s+', ' ', a.g.locator('table').inner_text()); vero('Anna 1 0 1 0 2' in t and 'Bruno 0 1 0 0 1' in t and 'Tutti 1 1 1 0 3' in t, t); vero('Smash 67%' in a.g.locator('main').inner_text(), 'percentuale'); a.bottone('Riapri').click(); a.fermo(60); a.premi('smash').fermo(60); vero(righe(a)[0].endswith('1'), righe(a)); menu(a, 'Termina la lobby'); a.conferma('Termina'); a.bottone('Nuova con gli stessi').click(); a.fermo(80); uguale(a.g.locator('.elenco-persone li').count(), 2)
@prova('da tastiera: numeri per chi tocca, S e P per premere', dove='#gruppo')
def _(a): nuovo(a, 'lobby', ['Anna', 'Bruno']); k = a.g.keyboard; k.press('2'); k.press('s'); k.press('1'); k.press('p'); a.fermo(100); r = righe(a); vero('Bruno Smash 100%' in r[0] and 'Anna Smash 0%' in r[1], r)
@prova('una partita eliminata da un’altra scheda lo dice, senza rompersi', dove='#gruppo/lobby/sparita')
def _(a): vero('non c’è più' in a.g.locator('main').inner_text(), a.g.locator('main').inner_text()); a.bottone('Torna ai giochi').last.click(); a.fermo(60); uguale(a.g.locator('.gioco').count(), 2)
