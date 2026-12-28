// Un piccolo server per provare il sito com'è su GitHub Pages: sotto /Smash/, con la stessa cache di dieci minuti.
// Uso: npm run servi            → http://localhost:8080/Smash/
//      node scripts/servi.mjs --porta 9000 --cartella altra/ --registro richieste.txt
import { appendFileSync, createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';

const opzione = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const TIPI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8' };

export function servi({ cartella = resolve(import.meta.dirname, '../sito'), porta = 0, base = '/Smash/', registro } = {}) {
  const s = createServer((q, r) => {
    const p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (s.registro) appendFileSync(s.registro, `${p}\n`); if (p === '/' || `${p}/` === base) { r.writeHead(302, { location: base }).end(); return; }
    const f = p.startsWith(base) ? resolve(join(s.cartella, p.slice(base.length) || 'index.html')) : ''; if (!f.startsWith(resolve(s.cartella)) || !existsSync(f) || !statSync(f).isFile()) { r.writeHead(404, { 'content-type': 'text/plain' }).end('404'); return; }
    r.writeHead(200, { 'content-type': TIPI[extname(f)] ?? 'application/octet-stream', 'cache-control': 'max-age=600', 'content-length': statSync(f).size }); createReadStream(f).pipe(r);
  });
  s.cartella = cartella; s.registro = registro; return new Promise((ok) => s.listen(porta, () => ok(s)));
}

if (process.argv[1]?.endsWith('servi.mjs')) { const s = await servi({ cartella: resolve(opzione('cartella', resolve(import.meta.dirname, '../sito'))), porta: Number(opzione('porta', 8080)), registro: opzione('registro') }); console.log(`http://localhost:${s.address().port}/Smash/`); }
