from banco import *

def pad(a, nome): return a.g.locator('.pagina:not([inert]) .pad', has=a.g.locator('.pad-nome', has_text=re.compile(f'^{re.escape(nome)}$')))
def cella(a, nome): return a.g.locator('.pagina:not([inert]) .cella', has=a.g.locator('.pad-nome', has_text=re.compile(f'^{re.escape(nome)}$')))
def nomi(a): return a.g.locator('.pagina:not([inert]) .cella .pad:not(.nuovo) .pad-nome').all_inner_texts()
def modifica(a): a.bottone('Modifica la Soundboard').click(); a.fermo(60)
def fine(a): a.bottone('Fine: torna a suonare').click(); a.fermo(60)
def linguetta(a, n): a.g.get_by_role('tab', name=re.compile(f'^{n}')).click(); a.fermo(750)
def conf(a, n=None):
    a.g.get_by_role('button', name=re.compile('^Soundboard ')).click(); a.fermo(60)
    if n: a.finestra().locator('.voce-tasto', has_text=n).click(); a.fermo(150)
def scegli_file(a, clicca, percorso):
    with a.g.expect_file_chooser() as f: clicca()
    f.value.set_files(percorso); a.fermo(350)

@prova('i cinque suoni di partenza suonano i loro file', dove='#soundboard')
def _(a): [pad(a, n).click() or a.fermo(30) for n in ('Bruh', 'Wow', 'Fail', 'Applausi', 'Risate')]; a.fermo(80); uguale(a.partiti(), ['bruh', 'wow', 'fail', 'applausi', 'risate'])
@prova('ogni pulsante di ogni pagina suona il suo', dove='#soundboard', telefono=True)
def _(a):
    for p, attesi in (('Meme', ['bruh', 'wow', 'fail', 'applausi', 'risate', 'boom', 'trombetta', 'bonk', 'uuuh']), ('Reaction', ['tada', 'battuta', 'rullo', 'suspense', 'grilli', 'giusto', 'sbagliato', 'arbitro', 'campanella']), ('Funny', ['boing', 'pernacchia', 'papera', 'pop', 'coulisse', 'grattata'])):
        linguetta(a, p); a.impara(); a.silenzio(); q = a.g.locator('.pagina:not([inert]) .pad'); [q.nth(i).tap() for i in range(q.count())]; a.fermo(100); uguale(a.partiti(), attesi, p)
@prova('sfogliare con il dito cambia pagina e non suona niente', dove='#soundboard', telefono=True)
def _(a):
    x, y = a.centro(pad(a, 'Risate')); a.scorri((x + 120, y), (x - 160, y)); finche(lambda: 'Ta-dà' in nomi(a), 'seconda pagina'); a.fermo(400); uguale(a.partiti(), []); vero('2 di 3' in a.g.locator('.quale').inner_text(), 'l’indicatore segue'); uguale(a.g.locator('.linguetta[aria-selected=true]').inner_text(), 'Reaction')
    a.scorri((x - 120, y), (x + 160, y)); finche(lambda: 'Bruh' in nomi(a), 'prima pagina'); a.fermo(300); uguale(a.partiti(), []); pad(a, 'Bruh').tap(); a.fermo(60); uguale(a.partiti(), ['bruh'])
@prova('scorrere in verticale una pagina lunga non suona niente', dove='#soundboard', telefono=True, contesto={'viewport': {'width': 390, 'height': 520}})
def _(a): a.g.locator('.misure .opzione').nth(2).click(); a.fermo(100); x, y = a.centro(a.g.locator('.pagina:not([inert])')); a.scorri((x, y + 90), (x, y - 110)); a.fermo(400); uguale(a.partiti(), []); vero(a.js("() => document.querySelector('.pagina:not([inert])').scrollTop") > 40, 'la pagina è scorsa')
@prova('frecce, pallini, tastiera e numeri', dove='#soundboard')
def _(a): a.bottone('Pagina successiva').click(); a.fermo(800); vero('Ta-dà' in nomi(a), 'freccia'); a.g.keyboard.press('ArrowRight'); a.fermo(800); vero('Boing' in nomi(a), 'tasto destra'); a.g.keyboard.press('1'); a.g.keyboard.press('4'); a.fermo(80); uguale(a.partiti(), ['boing', 'pop'])
@prova('Stop: ferma sovrapposti, basi e coda; non tocca Smash; dopo si suona subito', dove='#soundboard')
def _(a):
    conf(a, 'Music'); pad(a, 'Festa').click(); pad(a, 'Relax').click(); a.fermo(100); uguale(a.suonano(), 2); a.js("() => document.querySelector('.ferma-tutto').click()"); a.fermo(120); uguale(a.suonano(), 0); pad(a, 'Quiz').click(); a.fermo(60); uguale(a.partiti()[-1], 'base-quiz'); a.g.locator('.ferma-tutto').click()
    a.vai('home'); a.premi('smash', 800); a.vai('soundboard'); pad(a, 'Festa').click(); a.fermo(60); uguale(a.suonano(), 2); a.g.locator('.ferma-tutto').click(); a.fermo(150); uguale(a.suonano(), 1, 'il Mega continua')
@prova('le basi girano senza stacchi e si fermano ripremendole', dove='#soundboard')
def _(a): conf(a, 'Music'); pad(a, '8 bit').click(); a.fermo(100); g = a.js('() => { const p = __partiti.at(-1); return [p.giro, p.giroA - p.giroDa, p.da, p.giroDa]; }'); vero(g[0] and abs(g[1] - 6.4) < 1e-6 and g[2] == g[3], f'giro {g}'); uguale(pad(a, '8 bit').get_attribute('aria-pressed'), 'true'); pad(a, '8 bit').click(); a.fermo(120); uguale(a.suonano(), 0); uguale(pad(a, '8 bit').get_attribute('aria-pressed'), 'false')
@prova('la giuntura di ogni base è continua', dove='#soundboard')
def _(a):
    a.impara(); r = a.js("""async () => { const { SUONI, BORDO_GIRO } = await import(new URL('js/nucleo/catalogo.js', document.baseURI)), c = __contesti.at(-1), o = {}; for (const [s, x] of Object.entries(SUONI)) if (x.giro) { const b = await c.decodeAudioData(await (await fetch(`suoni/${s}.mp3`)).arrayBuffer()), d = b.getChannelData(0), f = b.sampleRate, da = Math.round(BORDO_GIRO * f), a = Math.round((BORDO_GIRO + x.giro) * f), n = Math.round(0.04 * f); let e = 0, s2 = 0; for (let i = 0; i < n; i++) { e += (d[da + i] - d[a + i]) ** 2; s2 += d[da + i] ** 2; } o[s] = [Math.sqrt(e / (s2 || 1)), b.duration - BORDO_GIRO - x.giro]; } return o; }""")
    for s, (e, coda) in r.items(): vero(e < 0.25 and coda > 0.02, f'{s}: prima e dopo il giro differiscono di {e:.2f}, coda {coda:.3f} s')
@prova('più suoni insieme: sovrapposti, uno solo, in coda', dove='#soundboard')
def _(a):
    pad(a, 'Bruh').click(); pad(a, 'Wow').click(); a.fermo(60); uguale(a.suonano(), 2); a.g.locator('.ferma-tutto').click(); conf(a); a.finestra().locator('.opzione', has_text='Uno solo').click(); a.bottone('Chiudi').click(); a.fermo(150); a.silenzio(); pad(a, 'Bruh').click(); pad(a, 'Wow').click(); a.fermo(120); uguale(a.suonano(), 1); a.g.locator('.ferma-tutto').click()
    conf(a); a.finestra().locator('.opzione', has_text='In coda').click(); a.bottone('Chiudi').click(); a.fermo(150); a.silenzio(); pad(a, 'Trombetta').click(); pad(a, 'Bonk').click(); pad(a, 'Bruh').click(); a.fermo(60); uguale(a.partiti(), ['trombetta']); finche(lambda: a.partiti() == ['trombetta', 'bonk', 'bruh'], 'uno dopo l’altro, in ordine', 12)
    a.g.locator('.ferma-tutto').click(); a.fermo(120); a.silenzio(); pad(a, 'Applausi').click(); pad(a, 'Bruh').click(); a.g.locator('.ferma-tutto').click(); a.finiti(); a.fermo(400); uguale(a.partiti(), ['applausi'], 'lo Stop svuota la coda'); uguale(a.suonano(), 0)
@prova('dimensione: compatta, normale, grande; niente cambia nei dati e nessun pulsante è troppo piccolo', dove='#soundboard', telefono=True)
def _(a):
    prima = nomi(a); larghi = []
    for i in range(3): a.g.locator('.misure .opzione').nth(i).click(); a.fermo(80); r = pad(a, 'Bruh').bounding_box(); larghi.append(r['width']); uguale(nomi(a), prima); vero(r['width'] >= 60 and r['height'] >= 56, f'pulsante {r}')
    vero(larghi[0] < larghi[1] < larghi[2], larghi); a.ricarica(); vero(a.g.locator('.board.misura-grande').count() == 1, 'la misura si ricorda')
@prova('creare un pulsante con un suono dell’app, poi nome, colore, icona, emoji', dove='#soundboard')
def _(a):
    modifica(a); a.g.locator('.pagina:not([inert]) .pad.nuovo').click(); f = a.finestra(); f.get_by_label('Cerca un suono').fill('campan'); f.locator('.voce-tasto', has_text='Campanella').click(); f = a.finestra(); f.get_by_label('Nome', exact=True).fill('Din don'); f.locator('.colori label').nth(4).click(); f.locator('.icone-griglia label').nth(20).click(); f.get_by_label('Oppure un’emoji').fill('🔔'); f.get_by_role('button', name='Ascolta l’anteprima').click(); a.fermo(60); uguale(a.partiti(), ['campanella']); a.bottone('Fatto').click(); fine(a)
    p = pad(a, 'Din don'); uguale(p.locator('.emoji').inner_text(), '🔔'); uguale(p.evaluate("e => e.style.getPropertyValue('--tinta')"), 'var(--tinta-4)'); a.ricarica(); vero('Din don' in nomi(a), 'il pulsante si ricorda'); a.silenzio(); pad(a, 'Din don').click(); a.fermo(60); uguale(a.partiti(), ['campanella'])
@prova('sostituire il suono di un pulsante e rimettere l’originale', dove='#soundboard')
def _(a): modifica(a); a.bottone('Modifica Bruh').click(); a.bottone('Cambia').click(); a.finestra().locator('.voce-tasto', has_text=re.compile('^Boing$')).click(); a.bottone('Fatto').click(); fine(a); pad(a, 'Boing').click(); a.fermo(60); uguale(a.partiti(), ['boing']); modifica(a); cella(a, 'Boing').locator('.pad').click(); a.bottone('Originale').click(); a.bottone('Fatto').click(); fine(a); pad(a, 'Bruh').click(); a.fermo(60); uguale(a.partiti()[-1], 'bruh')
@prova('eliminare un pulsante, e ripensarci', dove='#soundboard')
def _(a): prima = nomi(a); modifica(a); a.bottone('Modifica Fail').click(); a.bottone('Elimina').click(); a.fermo(80); vero('Fail' not in nomi(a), 'eliminato'); a.g.locator('.avviso').get_by_role('button', name='Annulla').click(); a.fermo(80); uguale(nomi(a), prima, 'torna al suo posto')
@prova('riordinare trascinando', dove='#soundboard')
def _(a):
    modifica(a); x, y = a.centro(cella(a, 'Bruh').locator('.maniglia')); q, w = a.centro(pad(a, 'Applausi')); a.g.mouse.move(x, y); a.g.mouse.down(); a.g.mouse.move(q, w, steps=12); a.fermo(80); a.g.mouse.up(); a.fermo(80); uguale(nomi(a)[:4], ['Wow', 'Fail', 'Applausi', 'Bruh']); uguale(a.partiti(), []); a.ricarica(); uguale(nomi(a)[:4], ['Wow', 'Fail', 'Applausi', 'Bruh'])
@prova('trascinare con il dito fino al bordo porta il pulsante nella pagina dopo', dove='#soundboard', telefono=True)
def _(a):
    modifica(a); x, y = a.centro(cella(a, 'Bruh').locator('.maniglia')); d = a.dita(); d('touchStart', [(1, x, y)]); [d('touchMove', [(1, x + (384 - x) * i / 10, y + 6 * i)]) or a.fermo(15) for i in range(1, 11)]; finche(lambda: '2 di 3' in a.g.locator('.quale').inner_text(), 'cambio pagina dal bordo'); a.fermo(200); d('touchMove', [(1, 200, y + 60)]); a.fermo(200); d('touchEnd', []); a.fermo(900); vero('Bruh' in nomi(a), nomi(a)); uguale(len(nomi(a)), 10); uguale(a.partiti(), [])
@prova('spostare senza trascinare: posto e pagina dalla finestra', dove='#soundboard')
def _(a): modifica(a); a.bottone('Modifica Bruh').click(); a.bottone('Sposta avanti').click(); a.bottone('Sposta avanti').click(); finche(lambda: 'Posto 3 di 9' in a.finestra().inner_text(), 'terzo posto'); a.finestra().get_by_label('Pagina').select_option(label='Funny'); finche(lambda: 'Posto 7 di 7' in a.finestra().inner_text(), 'ultimo posto dell’altra pagina'); a.bottone('Fatto').click(); linguetta(a, 'Funny'); uguale(nomi(a)[-1], 'Bruh')
@prova('pagine: nuova, rinomina, duplica, sposta, iniziale, elimina', dove='#soundboard')
def _(a):
    l = lambda: [x.strip() for x in a.g.locator('.linguetta').all_inner_texts()]; g = lambda v: (a.g.get_by_role('button', name=re.compile('^Gestisci la pagina')).click(), a.finestra().get_by_role('button', name=v).click(), a.fermo(200))
    modifica(a); a.bottone('Aggiungi una pagina').click(); a.finestra().get_by_label('Nome').fill('Mia'); a.conferma('Crea'); a.fermo(800); uguale(l(), ['Meme', 'Reaction', 'Funny', 'Mia']); uguale(nomi(a), []); g('Rinomina'); a.finestra().get_by_label('Nome').fill('Nostra'); a.conferma('Salva'); g('Sposta a sinistra'); uguale(l(), ['Meme', 'Reaction', 'Nostra', 'Funny']); g('Apri sempre da qui'); linguetta(a, 'Meme'); g('Duplica'); uguale(l(), ['Meme', 'Meme copia', 'Reaction', 'Nostra', 'Funny']); uguale(len(nomi(a)), 9)
    a.ricarica(); uguale(a.g.locator('.linguetta[aria-selected=true]').inner_text().strip(), 'Nostra', 'si riapre dalla pagina iniziale'); modifica(a); linguetta(a, 'Meme copia'); g('Elimina la pagina'); a.conferma('Elimina'); a.fermo(200); uguale(l(), ['Meme', 'Reaction', 'Nostra', 'Funny'])
@prova('con molte pagine c’è l’elenco rapido', dove='#soundboard')
def _(a):
    modifica(a); [(a.g.get_by_role('button', name=re.compile('^Gestisci la pagina')).click(), a.finestra().get_by_role('button', name='Duplica').click(), a.fermo(120)) for _ in range(7)]; fine(a); a.bottone('Tutte le pagine').click(); finche(lambda: a.finestra().locator('.voce-menu').count() == 10, 'dieci pagine in elenco'); a.finestra().locator('.voce-menu').nth(9).click(); a.fermo(800); vero('Boing' in nomi(a), nomi(a)); vero('10 di 10' in a.g.locator('.quale').inner_text(), 'quale')
@prova('configurazioni: nuova, rinomina, duplica, elimina; ognuna con le sue pagine e misure', dove='#soundboard')
def _(a):
    titolo = lambda: a.g.locator('.gettone.titolo').inner_text().strip(); gest = lambda n, v: (conf(a), a.bottone(f'Gestisci {n}').click(), a.finestra().get_by_role('button', name=v).click(), a.fermo(100))
    conf(a); a.g.locator('dialog .premibile', has_text='Nuova Soundboard').click(); a.finestra().get_by_label('Nome').fill('Serata'); a.conferma('Crea'); a.fermo(150); uguale(titolo(), 'Serata'); vero(a.g.locator('.pad.nuovo').count() >= 1, 'si parte già in modifica'); fine(a); vero('Pagina vuota' in a.g.locator('main').inner_text(), 'vuota'); a.g.locator('.misure .opzione').nth(2).click(); conf(a, 'Meme'); vero(a.g.locator('.board.misura-normale').count() == 1, 'la misura è di ciascuna')
    gest('Serata', 'Rinomina'); a.finestra().get_by_label('Nome').fill('Capodanno'); a.conferma('Salva'); a.bottone('Chiudi').click(); gest('Meme', 'Duplica'); a.bottone('Chiudi').click(); uguale(titolo(), 'Meme copia'); uguale(len(nomi(a)), 9); gest('Capodanno', 'Elimina'); a.conferma('Elimina'); vero('Capodanno' not in a.finestra().inner_text(), 'eliminata')
@prova('ripristinare una Soundboard pronta', dove='#soundboard')
def _(a): modifica(a); a.bottone('Modifica Bruh').click(); a.bottone('Elimina').click(); conf(a); a.bottone('Gestisci Meme').click(); a.finestra().get_by_role('button', name='Ripristina com’era').click(); a.conferma('Ripristina'); a.bottone('Chiudi').click(); fine(a); uguale(nomi(a)[0], 'Bruh')

@prova('importare un audio e metterlo su un pulsante', dove='#soundboard')
def _(a):
    w = suono_wav(f'{a.tmp}/tromba_di-zio.wav', 0.6, 330, silenzio=0.4); modifica(a); a.g.locator('.pagina:not([inert]) .pad.nuovo').click(); scegli_file(a, lambda: a.bottone('Importa').click(), w); f = a.finestra(); uguale(f.get_by_label('Nome').input_value(), 'Tromba di zio'); a.bottone('Ascolta', f).click(); a.fermo(100); uguale(len(a.js('() => __partiti.map((x) => x.t)')), 1); a.bottone('Salva').click(); a.fermo(200); a.bottone('Fatto').click(); fine(a); a.silenzio(); pad(a, 'Tromba di zio').click(); a.fermo(80)
    p = a.js('() => { const p = __partiti.at(-1); return [p.buffer?.duration ?? 0, p.da]; }'); vero(0.38 < p[1] < 0.4, f'il silenzio in testa si salta: parte da {p[1]:.3f} s'); vero(a.livello(300) > 0.1, 'si sente'); a.ricarica(); a.silenzio(); pad(a, 'Tromba di zio').click(); a.fermo(150); uguale(a.js('() => __partiti.length'), 1, 'anche dopo aver riaperto')
@prova('file sbagliati: ognuno la sua spiegazione, e l’app resta in piedi', dove='#impostazioni/suoni')
def _(a):
    finti = {'foto.mp3': (b'\x89PNG\r\n\x1a\n' + b'0' * 400, 'Non sembra un file audio'), 'vuoto.wav': (b'', 'vuoto'), 'rotto.mp3': (b'ID3\x03\x00\x00\x00\x00\x00\x00' + b'\x00' * 900, 'non si apre'), 'enorme.wav': (b'RIFF' + b'\0' * (21 * 1048576), 'il massimo è 20 MB')}
    for n, (b, atteso) in finti.items(): p = f'{a.tmp}/{n}'; open(p, 'wb').write(b); scegli_file(a, lambda: a.bottone('Importa').click(), p); finche(lambda: atteso in a.finestra().inner_text(), f'{n}: {atteso}'); a.bottone('Chiudi').click(); a.fermo(60)
    m = suono_wav(f'{a.tmp}/muto.wav', 0.5, volume=0); scegli_file(a, lambda: a.bottone('Importa').click(), m); finche(lambda: 'è muto' in a.finestra().inner_text(), 'muto'); g = suono_wav(f'{a.tmp}/lungo.wav', 200, 200); scegli_file(a, lambda: a.bottone('Altro file').click(), g); finche(lambda: 'il massimo è 3:00 min' in a.finestra().inner_text(), 'troppo lungo', 8); buono = suono_wav(f'{a.tmp}/buono.wav'); scegli_file(a, lambda: a.bottone('Altro file').click(), buono); finche(lambda: a.finestra().get_by_role('button', name='Salva').count(), 'dopo un errore si può scegliere un altro file'); a.conferma('Salva')
@prova('MP3, OGG, M4A, FLAC e WAV si importano tutti', dove='#impostazioni/suoni')
def _(a):
    base = suono_wav(f'{a.tmp}/base.wav', 0.5, 500)
    for est, c in (('mp3', 'libmp3lame'), ('ogg', 'libvorbis'), ('m4a', 'aac'), ('flac', 'flac'), ('opus.ogg', 'libopus')): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', base, '-c:a', c, f'{a.tmp}/prova {est}'.replace(' ', '.')], check=True)
    for f in ('base.wav', 'prova.mp3', 'prova.ogg', 'prova.m4a', 'prova.flac', 'prova.opus.ogg'): scegli_file(a, lambda: a.bottone('Importa').click(), f'{a.tmp}/{f}'); finche(lambda: a.finestra().get_by_role('button', name='Salva').count(), f'{f} si legge'); a.conferma('Salva'); a.fermo(150); a.finestra().get_by_role('button', name='Per ora da nessuna parte').click()
    uguale(a.g.locator('.suono-mio').count(), 6)
@prova('raccolta: rinominare, usare, sostituire, eliminare un suono in uso senza lasciare buchi', dove='#impostazioni/suoni')
def _(a):
    w1, w2 = suono_wav(f'{a.tmp}/uno.wav', 0.31, 300), suono_wav(f'{a.tmp}/due.wav', 0.77, 600); gest = lambda n, v: (a.bottone(f'Gestisci {n}').click(), a.finestra().get_by_role('button', name=v).click(), a.fermo(120)); dur = lambda: round(a.js('() => __partiti.at(-1).buffer?.duration ?? 0'), 2)
    scegli_file(a, lambda: a.bottone('Importa').click(), w1); a.conferma('Salva'); a.fermo(150); a.finestra().get_by_role('button', name='Voce di Smash').click(); a.fermo(80); gest('Uno', 'Usalo in…'); a.finestra().get_by_role('button', name='Un pulsante che c’è già').click(); a.finestra().locator('.voce-tasto', has_text='Fail').click(); finche(lambda: 'In uso: Smash e 1 pulsante' in a.g.locator('.suono-mio').inner_text(), 'si legge dove è usato'); scegli_file(a, lambda: a.bottone('Importa').click(), w1); a.finestra().get_by_label('Nome').fill('Doppione'); a.conferma('Salva'); a.fermo(150); uguale(a.g.locator('.suono-mio').count(), 1, 'lo stesso file non si salva due volte')
    a.bottone('Chiudi').click(); gest('Uno', 'Rinomina'); a.finestra().get_by_label('Nome').fill('Primo'); a.conferma('Salva'); a.vai('home'); a.premi('smash').fermo(80); uguale(dur(), 0.31); a.vai('impostazioni'); a.g.get_by_role('button', name=re.compile('^I miei suoni')).click(); a.bottone('Gestisci Primo').click(); scegli_file(a, lambda: a.finestra().get_by_role('button', name='Sostituisci il file').click(), w2); a.conferma('Sostituisci'); a.fermo(200); a.vai('home'); a.premi('smash').fermo(150); uguale(dur(), 0.77, 'chi usava il vecchio suona il nuovo')
    a.vai('impostazioni'); a.g.get_by_role('button', name=re.compile('^I miei suoni')).click(); gest('Primo', 'Elimina'); finche(lambda: 'Lo usano: Smash e 1 pulsante' in a.finestra().inner_text(), 'avverte che è in uso'); a.conferma('Elimina'); a.fermo(200); a.vai('home'); a.silenzio(); a.premi('smash').fermo(80); a.vai('soundboard'); pad(a, 'Fail').click(); a.fermo(80); uguale(a.partiti(), ['smash-lui', 'fail'])
@prova('un pulsante rimasto senza suono lo dice e ne propone uno', dove='#soundboard')
def _(a):
    w = suono_wav(f'{a.tmp}/solo.wav'); modifica(a); a.g.locator('.pagina:not([inert]) .pad.nuovo').click(); scegli_file(a, lambda: a.bottone('Importa').click(), w); a.conferma('Salva'); a.fermo(150); a.finestra().get_by_label('Nome', exact=True).fill('Orfano'); a.bottone('Fatto').click(); fine(a); a.g.goto(a.base + '#impostazioni/suoni'); a.bottone('Gestisci Solo').click(); a.finestra().get_by_role('button', name='Elimina').click(); a.conferma('Elimina'); a.fermo(150); a.vai('soundboard'); pad(a, 'Orfano').click(); finche(lambda: 'non ha un suono' in a.avviso(), 'lo dice'); a.bottone('Scegline uno').click(); a.finestra().locator('.voce-tasto', has_text=re.compile('^Pop$')).click(); a.fermo(100); a.silenzio(); pad(a, 'Orfano').click(); a.fermo(60); uguale(a.partiti(), ['pop'])
@prova('duecento pulsanti su una pagina: si apre e suona senza rallentare', dove='#soundboard', telefono=True)
def _(a):
    a.js("""async () => { const { app } = await import(new URL('js/contesto.js', document.baseURI)), B = await import(new URL('js/nucleo/soundboard.js', document.baseURI)); app.stato.cambia({ soundboard: (s) => { for (let i = 0; i < 191; i++) s = B.aggiungiPulsante(s, 'meme', 'meme-p0', { ...B.pulsanteOriginale(`t${i}`, 'pop'), nome: `T${i}` }); return s; } }); }"""); a.fermo(300); uguale(len(nomi(a)), 200); t = a.js("async () => { const b = document.querySelector('[data-pad=\"meme-p0-0\"]'), q = performance.now(); b.click(); const suono = performance.now() - q; await new Promise((r) => requestAnimationFrame(() => setTimeout(r))); return [suono, performance.now() - q]; }"); vero(t[0] < 16 and t[1] < 200, f'dal tocco al suono {t[0]:.1f} ms, al disegno {t[1]:.1f} ms')
