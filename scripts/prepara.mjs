// Scrive ciò che si ricava da altri file: la versione e i link dentro l'app, l'elenco dei moduli nella pagina, l'elenco dei file nel service worker.
// Uso: npm run prepara            aggiorna i file
//      node scripts/prepara.mjs --controlla   non scrive: dice se c'è qualcosa da aggiornare
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const RADICE = resolve(import.meta.dirname, '..'), SITO = join(RADICE, 'sito'), json = (f) => JSON.parse(readFileSync(join(RADICE, f), 'utf8'));
export const tutti = (d = SITO) => readdirSync(d).sort().flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? tutti(p) : [relative(SITO, p).replaceAll('\\', '/')]; });
/** Non servono per usare l'app: le immagini di presentazione le chiedono solo il browser che installa e chi condivide il link. */
const FUORI = [/^sw\.js$/, /^icone\/(schermata-|anteprima)/, /(^|\/)\./];
const tra = (testo, da, a, dentro) => { const i = testo.indexOf(da), j = testo.indexOf(a); if (i < 0 || j < i) throw new Error(`Mancano i segni «${da}»`); return testo.slice(0, i + da.length) + dentro + testo.slice(j); };

/** Il contenuto giusto di ogni file generato. */
export function generati() {
  const v = json('version.json'), l = json('links.json'), r = new Map(), s = (x) => JSON.stringify(x, null, 2).replace(/"(\w+)":/g, '$1:').replace(/"((?:[^"\\]|\\.)*)"/g, (_, t) => `'${JSON.parse(`"${t}"`).replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`);
  r.set('js/piattaforma/versione.js', `// Scritto da «npm run prepara» a partire da version.json e links.json: non modificarlo a mano.\nexport const VERSIONE = '${v.version}';\nexport const DATA = '${v.date}';\nexport const NOVITA = ${s(v.notes)};\nexport const COLLEGAMENTI = ${s(l.links)};\n`);
  const file = tutti(), leggi = (f) => (r.has(f) ? Buffer.from(r.get(f)) : readFileSync(join(SITO, f)));
  const moduli = file.filter((f) => /^js\/.+\.js$/.test(f) && !['js/tema.js', 'js/avvio.js'].includes(f));
  r.set('index.html', tra(readFileSync(join(SITO, 'index.html'), 'utf8'), '<!-- moduli: scritti da «npm run prepara» -->', '<!-- /moduli -->', `\n${moduli.map((f) => `  <link rel="modulepreload" href="${f}">`).join('\n')}\n  `));
  const elenco = Object.fromEntries(file.filter((f) => !FUORI.some((x) => x.test(f))).map((f) => [f, createHash('sha256').update(leggi(f)).digest('hex').slice(0, 16)])), tutto = createHash('sha256').update(JSON.stringify(elenco)).digest('hex').slice(0, 8);
  r.set('sw.js', tra(readFileSync(join(SITO, 'sw.js'), 'utf8'), '/* elenco: scritto da «npm run prepara» */', '/* /elenco */', `\nconst VERSIONE = '${v.version}', IMPRONTA = '${tutto}', FILE = {\n${Object.entries(elenco).map(([f, h]) => `  '${f}': '${h}',`).join('\n')}\n};\n`));
  return r;
}

if (process.argv[1]?.endsWith('prepara.mjs')) {
  const g = generati(), diversi = [...g].filter(([f, t]) => { let ora = ''; try { ora = readFileSync(join(SITO, f), 'utf8'); } catch { /* manca */ } return ora !== t; });
  if (process.argv.includes('--controlla')) { if (diversi.length) { console.error(`Da aggiornare con «npm run prepara»: ${diversi.map(([f]) => f).join(', ')}`); process.exit(1); } console.log('File generati: a posto.'); } else { for (const [f, t] of diversi) writeFileSync(join(SITO, f), t); console.log(diversi.length ? `Aggiornati: ${diversi.map(([f]) => f).join(', ')}` : 'Niente da aggiornare.'); }
}
