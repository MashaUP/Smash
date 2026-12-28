// Prepara dist/Smash_GitHub.zip: la cartella Smash_GitHub/ con tutti i file del repository, pronta da caricare su GitHub.
// Uso: npm run package
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { PUBBLICA } from './apk.mjs';
import { apriZip, creaZip } from '../sito/js/nucleo/zip.js';

const RADICE = resolve(import.meta.dirname, '..'), NOME = 'Smash_GitHub', FUORI = join(RADICE, 'dist', `${NOME}.zip`);
execFileSync(process.execPath, [join(RADICE, 'scripts/check.mjs')], { stdio: 'inherit' });
/** Ciò che si ricrea da solo, o che non deve uscire dal computer. */
const SALTA = new Set(['node_modules', 'dist', '.git', '.idea', '.vscode', '__pycache__', '.DS_Store', 'Thumbs.db']), VIA = [/\.(jks|keystore|p12|pfx|apk|aab|log|pyc)$/, /(^|\/)\.env/];
const tutti = (d = RADICE) => readdirSync(d).sort().flatMap((n) => { const p = join(d, n), r = relative(RADICE, p).replaceAll('\\', '/'); if (SALTA.has(n) || (r !== PUBBLICA.file && VIA.some((x) => x.test(r)))) return []; return statSync(p).isDirectory() ? tutti(p) : [r]; }), file = tutti();
for (const f of ['README.md', 'LICENSE', 'package.json', 'package-lock.json', 'version.json', 'links.json', 'sito/index.html', 'sito/sw.js', 'sito/js/avvio.js', 'sito/suoni/smash-lui.mp3', 'android/AndroidManifest.xml', PUBBLICA.file, 'android/java/io/github/mashaup/smash/Smash.java', '.github/workflows/ci.yml', '.github/workflows/apk.yml', '.github/workflows/release.yml', '.gitignore', '.gitattributes']) if (!file.includes(f)) throw new Error(`Nel pacchetto manca ${f}`);

mkdirSync(join(RADICE, 'dist'), { recursive: true }); rmSync(FUORI, { force: true });
writeFileSync(FUORI, Buffer.concat(creaZip(file.map((f) => ({ nome: `${NOME}/${f}`, dati: new Uint8Array(readFileSync(join(RADICE, f))) })))));
// Si rilegge da capo: stessi file, stesso contenuto
const b = readFileSync(FUORI), dentro = await apriZip(new Blob([b])); if (dentro.nomi.length !== file.length) throw new Error(`Nello zip ci sono ${dentro.nomi.length} file invece di ${file.length}`);
for (const f of file) if (Buffer.compare(Buffer.from(await dentro.leggi(`${NOME}/${f}`)), readFileSync(join(RADICE, f)))) throw new Error(`${f}: nello zip è diverso`);
console.log(`dist/${NOME}.zip: ${file.length} file, ${(b.length / 1048576).toFixed(1)} MB, SHA-256 ${createHash('sha256').update(b).digest('hex')}`);
