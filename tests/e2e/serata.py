"""Più telefoni nella stessa lobby. Ogni telefono è un browser a sé, con la sua memoria e la sua identità: tra loro parlano solo attraverso il server, che qui è il Firebase finto di tests/finto/server.mjs.
Le «comparse» sono persone senza schermo: parlano al server come farebbe un telefono, e servono a riempire la lobby o a provare a barare."""
import struct, threading
from banco import *
from attrezzi import ORA, Finto, piu  # noqa: F401

ANDROID = dict(viewport={'width': 412, 'height': 915}, has_touch=True, is_mobile=True, device_scale_factor=2, user_agent='Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36')
IPHONE = dict(viewport={'width': 393, 'height': 852}, has_touch=True, is_mobile=True, device_scale_factor=2, user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1')
TABLET = dict(viewport={'width': 820, 'height': 1180}, has_touch=True, is_mobile=True, device_scale_factor=1)
_browser = {}
VERSIONE = open(os.path.join(RADICE, 'sito/js/piattaforma/versione.js'), encoding='utf8').read()


class Serata(Finto):
    def __init__(self, p, tmp, guasti=False):
        super().__init__(); self.p, self.tmp, self.guasti, self.errori, self.contesti = p, tmp, guasti, [], []
        if p not in _browser: _browser[p] = p.chromium.launch(executable_path=CHROME, args=ARGOMENTI)
        self.b = _browser[p]
    def __exit__(self, tipo, e, _):
        if tipo and os.environ.get('TRACCIA'):
            for i, c in enumerate(self.contesti):
                with contextlib.suppress(Exception): c.pages[-1].screenshot(path=f'/tmp/serata-{i}.png')
        for c in self.contesti:
            with contextlib.suppress(Exception): c.close()
        super().__exit__()
        if not tipo: rimasti = [x for x in self.errori if not (self.guasti and re.search(r'WebSocket|ERR_|net::|Failed to load resource', x))]; assert not rimasti, '; '.join(rimasti[:3])
    # ── I telefoni ──
    def telefono(self, contesto=TELEFONO, dove='', apri=True, **o):
        c = self.b.new_context(**{'locale': 'it-IT', 'timezone_id': 'Europe/Rome', 'service_workers': 'block', 'accept_downloads': True, **contesto, **o}); self.contesti.append(c); c.set_default_timeout(12000); c.add_init_script(ORECCHIO)
        c.route('https://raw.githubusercontent.com/**', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(self.links)) if 'links.json' in r.request.url else r.fulfill(status=404))
        # Il server finto prende il posto di quello vero anche tra i valori di riserva scritti dentro l'app: chi apre un link per la prima volta parte da lì
        c.route('**/js/piattaforma/versione.js', lambda r: r.fulfill(content_type='text/javascript', body=re.sub(r'export const ONLINE = [\s\S]*$', lambda _: f"export const ONLINE = {json.dumps(self.links['online'])};\n", VERSIONE))); a = App(c, self.base, self.errori); a.tmp = self.tmp
        if apri: a.apri(dove)
        return a
    def crea(self, nome='Marta', contesto=COMPUTER, sveglia=True, **o):
        """L'host crea la lobby dall'interfaccia."""
        a = self.telefono(contesto, '#gruppo', **o); a.bottone('Crea una lobby').click(); a.finestra().get_by_label('Il tuo nome').fill(nome); a.bottone('Crea').click(); a.g.wait_for_selector('.sala'); self.trova(a.js("() => location.hash.split('/').pop()")); a.nome = nome; self.host = a
        if sveglia: a.sveglia()
        return a
    def entra(self, nome, contesto=ANDROID, sveglia=True, **o):
        """Un altro telefono entra dal link."""
        a = self.telefono(contesto, f'#gruppo/online/{self.codice}', **o); mi_chiamo(a, nome); a.g.wait_for_selector('.online'); a.nome = nome
        if sveglia: a.sveglia()
        return a
    def inizia(self): self.host.bottone('Inizia').click(); [c.pages[0].wait_for_selector('.partita.online') for c in self.contesti if c.pages and c.pages[0].locator('.online').count()]


def mi_chiamo(a, nome):
    """Scrive il nome ed entra. Il campo si cerca per ciò che c'è scritto sopra, come farebbe una persona: quello del codice, che si sta chiudendo, gli somiglia."""
    a.g.get_by_label('Il tuo nome').fill(nome); a.bottone('Entra').click()
def struct_png(testa): return struct.unpack('>II', testa[16:24])
def insieme(*cose):
    """Le fa partire tutte nello stesso momento, ognuna per conto suo."""
    t = [threading.Thread(target=c) for c in cose]; [x.start() for x in t]; [x.join() for x in t]
def righe(a, dove='.classifica.viva'): return [re.sub(r'\s+', ' ', x).strip() for x in a.g.locator(f'{dove} > div > ol > li').all_inner_texts()]
def punti(a): return a.js("() => Object.fromEntries([...document.querySelectorAll('.classifica.viva li')].filter((r) => r.querySelector('.punti-classifica')).map((r) => [r.querySelector('.riga-nome').firstChild.data, Number(r.querySelector('.punti-classifica').textContent.replaceAll('.', ''))]))")
def scheda(a, nome): a.g.locator('.scheda-tasto', has_text=nome).first.click(); a.fermo(60); return a
def categoria(a, nome): a.g.locator('.categoria', has_text=re.compile(f'^{nome}$')).click(); a.fermo(60); return a
def gestisci(a): a.bottone('Gestisci la lobby').click(); return a.fermo(60).finestra()
def chiudi(a): a.finestra().get_by_role('button', name='Chiudi', exact=True).click(); a.fermo(60)
def levetta(a, nome):
    """Tocca un interruttore dove se ne vede la levetta, in fondo alla riga. Il comando vero copre la riga intera, e a metà può passarci sopra un avviso."""
    i = a.g.get_by_role('switch', name=nome); i.scroll_into_view_if_needed(); r = i.bounding_box(); i.click(force=True, position={'x': r['width'] - 30, 'y': r['height'] / 2})
