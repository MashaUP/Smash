"""Rifà le icone PNG del sito e dell'app Android dai due disegni SVG: sito/icone/icona.svg (con gli angoli tondi) e scripts/icone/icona-piena.svg (a tutto campo).

Uso: python3 scripts/icone.py        (serve `pip install playwright` e un Chrome installato)"""
import os, re, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../tests/e2e'))
from banco import CHROME, RADICE, sync_playwright

TONDA, PIENA = open(f'{RADICE}/sito/icone/icona.svg').read(), open(f'{RADICE}/scripts/icone/icona-piena.svg').read(); SITO, RES = f'{RADICE}/sito/icone', f'{RADICE}/android/res'
# Android ritaglia l'icona come vuole: il disegno sta nel 61% centrale, e lo sfondo è un colore a parte
davanti = re.sub(r'<rect [^>]*/>', '', PIENA, count=1).replace('scale(0.78)', 'scale(0.6)'); tinta = re.sub(r'(fill|stroke)="#[0-9a-f]{3,6}"', r'\1="#fff"', davanti); assert davanti != PIENA and 'scale(0.6)' in davanti
fogli = [(TONDA, f'{SITO}/icona-192.png', 192), (TONDA, f'{SITO}/icona-512.png', 512), (PIENA, f'{SITO}/icona-piena-512.png', 512), (PIENA, f'{SITO}/apple-touch-icon.png', 180)]
for cartella, lato in (('xhdpi', 216), ('xxhdpi', 324), ('xxxhdpi', 432)):
    os.makedirs(f'{RES}/mipmap-{cartella}', exist_ok=True); fogli += [(davanti, f'{RES}/mipmap-{cartella}/icona_davanti.png', lato), (tinta, f'{RES}/mipmap-{cartella}/icona_tinta.png', lato)]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME)
    for svg, dove, l in fogli: g = b.new_page(viewport={'width': l, 'height': l}); g.set_content(f'<style>body{{margin:0;background:transparent}}svg{{display:block;width:{l}px;height:{l}px}}</style>{svg}'); g.screenshot(path=dove, omit_background=True); g.close(); print(os.path.relpath(dove, RADICE), l)
    b.close()
