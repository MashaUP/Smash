// Scrive ciò che si ricava da altri file: la versione e i link dentro l'app, l'elenco dei moduli nella pagina, l'elenco dei file nel service worker, le regole del server.
// Uso: npm run prepara            aggiorna i file
//      node scripts/prepara.mjs --controlla   non scrive: dice se c'è qualcosa da aggiornare
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { regole } from '../firebase/regole.mjs';

const RADICE = resolve(import.meta.dirname, '..'), SITO = join(RADICE, 'sito'), json = (f) => JSON.parse(readFileSync(join(RADICE, f), 'utf8'));
export const tutti = (d = SITO) => readdirSync(d).sort().flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? tutti(p) : [relative(SITO, p).replaceAll('\\', '/')]; });
/** Non servono per usare l'app: le immagini di presentazione le chiedono solo il browser che installa e chi condivide il link. */
const FUORI = [/^sw\.js$/, /^icone\/(schermata-|anteprima)/, /(^|\/)\./];
const tra = (testo, da, a, dentro) => { const i = testo.indexOf(da), j = testo.indexOf(a); if (i < 0 || j < i) throw new Error(`Mancano i segni «${da}»`); return testo.slice(0, i + da.length) + dentro + testo.slice(j); };

/** I link e il server scritti dentro l'app sono una riserva: di norma l'app legge links.json da GitHub. Se cambia solo links.json, ciò che è pubblicato va bene com'è: la riserva si aggiorna con la versione dopo, perché due contenuti diversi non possono avere lo stesso numero. */
const RISERVA = /export const COLLEGAMENTI = [\s\S]*$/;
/** Il contenuto giusto di ogni file generato. @param {boolean} [comE] con la riserva che c'è già, invece di quella nuova */
export function generati(comE = false) {
  const v = json('version.json'), l = json('links.json'), r = new Map(), s = (x) => JSON.stringify(x, null, 2).replace(/"(\w+)":/g, '$1:').replace(/"((?:[^"\\]|\\.)*)"/g, (_, t) => `'${JSON.parse(`"${t}"`).replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`);
  r.set('js/piattaforma/versione.js', `// Scritto da «npm run prepara» a partire da version.json e links.json: non modificarlo a mano.\nexport const VERSIONE = '${v.version}';\nexport const DATA = '${v.date}';\nexport const NOVITA = ${s(v.notes)};\nexport const COLLEGAMENTI = ${s(l.links)};\nexport const ONLINE = ${s(l.online)};\n`);
  if (comE) { const f = 'js/piattaforma/versione.js', quella = RISERVA.exec(readFileSync(join(SITO, f), 'utf8')); if (quella) r.set(f, r.get(f).replace(RISERVA, () => quella[0])); }
  r.set('../firebase/database.rules.json', `${JSON.stringify(regole(), null, 2)}\n`);
  const file = tutti(), leggi = (f) => (r.has(f) ? Buffer.from(r.get(f)) : readFileSync(join(SITO, f)));
  // La libreria di Firebase non si carica all'avvio: solo quando si apre una lobby su più telefoni
  const moduli = file.filter((f) => /^js\/.+\.js$/.test(f) && !['js/tema.js', 'js/avvio.js'].includes(f) && !f.startsWith('js/librerie/'));
  r.set('index.html', tra(readFileSync(join(SITO, 'index.html'), 'utf8'), '<!-- moduli: scritti da «npm run prepara» -->', '<!-- /moduli -->', `\n${moduli.map((f) => `  <link rel="modulepreload" href="${f}">`).join('\n')}\n  `));
  const elenco = Object.fromEntries(file.filter((f) => !FUORI.some((x) => x.test(f))).map((f) => [f, createHash('sha256').update(leggi(f)).digest('hex').slice(0, 16)])), tutto = createHash('sha256').update(JSON.stringify(elenco)).digest('hex').slice(0, 8);
  r.set('sw.js', tra(readFileSync(join(SITO, 'sw.js'), 'utf8'), '/* elenco: scritto da «npm run prepara» */', '/* /elenco */', `\nconst VERSIONE = '${v.version}', IMPRONTA = '${tutto}', FILE = {\n${Object.entries(elenco).map(([f, h]) => `  '${f}': '${h}',`).join('\n')}\n};\n`));
  return r;
}

if (process.argv[1]?.endsWith('prepara.mjs')) {
  const diversi = (g) => [...g].filter(([f, t]) => { let ora = ''; try { ora = readFileSync(join(SITO, f), 'utf8'); } catch { /* manca */ } return ora !== t; }), nomi = (d) => d.map(([f]) => f).join(', ');
  if (process.argv.includes('--controlla')) {
    const d = diversi(generati(true)); if (d.length) { console.error(`Da aggiornare con «npm run prepara»: ${nomi(d)}`); process.exit(1); }
    console.log(diversi(generati()).length ? 'links.json è più nuovo dei valori di riserva dentro l’app: va bene così, si aggiornano con la prossima versione.' : 'File generati: a posto.');
  } else { const d = diversi(generati()); for (const [f, t] of d) writeFileSync(join(SITO, f), t); console.log(d.length ? `Aggiornati: ${nomi(d)}` : 'Niente da aggiornare.'); }
}
