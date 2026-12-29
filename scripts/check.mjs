// Controlli del repository: versioni, formati, file generati, segreti, privacy, licenze, suoni, progetto Android. Se qualcosa non va, la release si ferma.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { codice, PERMESSI, PUBBLICA } from './apk.mjs';
import { firebaseConfig } from '../sito/js/config.js';
import { MODELLI, PACCHETTI, SUONI } from '../sito/js/nucleo/catalogo.js';
import { fonte } from '../sito/js/piattaforma/scarica.js';

const RADICE = resolve(import.meta.dirname, '..'), guai = [], legge = (f) => readFileSync(join(RADICE, f), 'utf8'), guaio = (t) => guai.push(t), SALTA = new Set(['node_modules', 'dist', '.git', '__pycache__']);
const tutti = (d = RADICE) => readdirSync(d).flatMap((n) => { const p = join(d, n); return SALTA.has(n) ? [] : statSync(p).isDirectory() ? tutti(p) : [relative(RADICE, p).replaceAll('\\', '/')]; });
const file = tutti(), json = (f) => { try { return JSON.parse(legge(f)); } catch (e) { guaio(`${f}: JSON non valido (${e.message})`); return {}; } };

// ── Versione: comanda version.json ──
const versione = json('version.json'), v = versione.version ?? '', pkg = json('package.json'), lock = json('package-lock.json');
if (!/^\d+\.\d+\.\d+$/.test(v)) guaio(`version.json: «${v}» non è nella forma x.y.z`); else try { codice(v); } catch (e) { guaio(`version.json: ${e.message} (per Android il secondo e il terzo numero arrivano a 99)`); }
for (const [f, x] of [['package.json', pkg.version], ['package-lock.json', lock.version], ['package-lock.json, pacchetto principale', lock.packages?.['']?.version]]) if (x !== v) guaio(`${f}: la versione è ${x}, in version.json è ${v}`);
if (!/^\d{4}-\d{2}-\d{2}$/.test(versione.date ?? '')) guaio('version.json: manca la data nella forma aaaa-mm-gg');
if (!Array.isArray(versione.notes) || !versione.notes.length || versione.notes.length > 12) guaio('version.json: «notes» deve avere da 1 a 12 voci'); else for (const n of versione.notes) if (typeof n !== 'string' || !n.trim() || n.length > 300) guaio(`version.json: nota vuota o più lunga di 300 caratteri: «${String(n).slice(0, 40)}…»`);
if (existsSync(join(RADICE, 'CHANGELOG.md')) && !new RegExp(`^## ${v.replaceAll('.', '\\.')}(?:\\s|$)`, 'm').test(legge('CHANGELOG.md'))) guaio(`CHANGELOG.md: manca la sezione «## ${v}»`);

// ── File generati: devono corrispondere ai sorgenti ──
let generati = ''; try { generati = String(execFileSync(process.execPath, [join(RADICE, 'scripts/prepara.mjs'), '--controlla'], { stdio: 'pipe' })); } catch (e) { guaio(`${String(e.stderr || e.stdout).trim()} Lancia «npm run prepara».`); }

// ── Collegamenti ──
const HOST = { github: ['github.com'], android: ['github.com'], discord: ['discord.gg', 'discord.com'], kofi: ['ko-fi.com'] }, OVUNQUE = ['github.com', 'discord.gg', 'discord.com', 'ko-fi.com', 'mashaup.github.io'], links = json('links.json');
if (links.schemaVersion !== 1 || !Number.isInteger(links.revision)) guaio('links.json: mancano schemaVersion 1 e revision');
for (const k of ['github', 'site', 'discord', 'kofi', 'documentation', 'changelog', 'bugs', 'ideas', 'android']) if (!links.links?.[k]) guaio(`links.json: manca «${k}»`);
if (links.links?.android?.enabled && !fonte(links.links.android)) guaio('links.json: «android» deve essere la pagina dell’ultima release (https://github.com/…/releases/latest): da lì il sito ricava l’indirizzo dell’APK');
for (const [k, x] of Object.entries(links.links ?? {})) { let u; try { u = new URL(x.url); } catch { guaio(`links.json: indirizzo non valido in «${k}»`); continue; } if (u.protocol !== 'https:' || !(HOST[k] ?? OVUNQUE).includes(u.hostname)) guaio(`links.json: «${k}» punta a ${u.origin}, che non è tra gli indirizzi ammessi`); if (typeof x.enabled !== 'boolean' || typeof x.label !== 'string') guaio(`links.json: «${k}» senza enabled o label`); }

// ── Il server della lobby su più telefoni: o tutte e due le voci, o nessuna ──
const CONFIG = 'sito/js/config.js', { apiKey = '', databaseURL = '' } = firebaseConfig;
if (apiKey || databaseURL) {
  if (!/^AIza[\w-]{35}$/.test(apiKey)) guaio(`${CONFIG}: apiKey non è una chiave web di Firebase. Comincia con AIza e ha 39 caratteri: Impostazioni progetto › Generali.`);
  if (/firebaseio\.com/.test(databaseURL)) guaio(`${CONFIG}: databaseURL è un database negli Stati Uniti. Va creato in Belgio (europe-west1): la regione dopo non si cambia, serve un database nuovo.`); else if (!/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.firebasedatabase\.app$/.test(databaseURL)) guaio(`${CONFIG}: databaseURL deve essere come https://….europe-west1.firebasedatabase.app, senza altro in fondo`);
}

// ── Librerie di altri: esattamente quelle prese da npm (scripts/librerie.mjs) ──
const LIBRERIE = 'sito/js/librerie/', { file: impronte = {}, pacchetto = '' } = json('firebase/libreria.json'), nostre = file.filter((f) => !f.startsWith(LIBRERIE));
for (const f of file.filter((x) => x.startsWith(LIBRERIE))) if (!impronte[basename(f)]) guaio(`${f}: non è tra le librerie previste`); else if (createHash('sha256').update(readFileSync(join(RADICE, f))).digest('hex') !== impronte[basename(f)]) guaio(`${f}: è cambiata rispetto a ${pacchetto}. Rimettila con «npm run librerie».`);
for (const f of Object.keys(impronte)) if (!existsSync(join(RADICE, LIBRERIE, f))) guaio(`Manca ${LIBRERIE}${f}: lancia «npm run librerie»`);

// ── File che devono esserci ──
for (const f of ['README.md', 'CHANGELOG.md', 'LICENSE', 'SECURITY.md', 'docs/ARCHITECTURE.md', 'docs/TEST_PLAN.md', 'docs/RELEASE.md', 'docs/ANDROID.md', 'docs/SUONI.md', '.gitignore', '.gitattributes', '.github/ISSUE_TEMPLATE/bug.yml', '.github/ISSUE_TEMPLATE/idea.yml', '.github/workflows/ci.yml', '.github/workflows/release.yml', '.github/workflows/apk.yml', '.github/workflows/altri-browser.yml', '.github/workflows/regole.yml', 'firebase/regole.mjs', 'firebase/database.rules.json', 'firebase/firebase.json', 'sito/licenze.txt', 'sito/manifest.webmanifest', 'sito/icone/anteprima.png', PUBBLICA.file]) if (!existsSync(join(RADICE, f))) guaio(`Manca ${f}`);
const manifesto = json('sito/manifest.webmanifest'); for (const i of [...(manifesto.icons ?? []), ...(manifesto.screenshots ?? [])]) if (!existsSync(join(RADICE, 'sito', i.src))) guaio(`manifest.webmanifest: manca ${i.src}`);
if (existsSync(join(RADICE, 'README.md'))) { const n = legge('README.md').split('\n').length; if (n > 220) guaio(`README.md: ${n} righe, il massimo è circa 200`); }
for (const f of file) if (f.endsWith('.md')) for (const m of legge(f).matchAll(/\]\((?!https?:|#|mailto:)([^)\s#]+)(?:#[^)]*)?\)/g)) if (!existsSync(join(RADICE, f, '..', decodeURIComponent(m[1])))) guaio(`${f}: il collegamento a «${m[1]}» non porta da nessuna parte`);

// ── Suoni: ogni voce del catalogo ha il suo file, ogni file ha la sua voce ──
const mp3 = new Set(file.filter((f) => /^sito\/suoni\/.+\.mp3$/.test(f)).map((f) => basename(f, '.mp3')));
for (const s of Object.keys(SUONI)) if (!mp3.has(s)) guaio(`Suono «${s}»: nel catalogo c'è, il file no`); for (const s of mp3) if (!SUONI[s]) guaio(`sito/suoni/${s}.mp3: il file c'è, nel catalogo no`);
for (const p of PACCHETTI) for (const s of [p.smash, p.pass, p.megaSmash, p.megaPass].flat()) if (!SUONI[s]) guaio(`Pacchetto ${p.nome}: suono sconosciuto «${s}»`);
for (const m of Object.values(MODELLI)) for (const p of m.pagine) for (const [s] of p.pulsanti) if (!SUONI[s]) guaio(`Soundboard «${m.nome}»: suono sconosciuto «${s}»`);

// ── Segreti ──
const SEGRETI = [[/-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/, 'chiave privata'], [/\bgh[pousr]_[A-Za-z0-9]{30,}/, 'token di GitHub'], [/\bgithub_pat_[A-Za-z0-9_]{30,}/, 'token di GitHub'], [/\bAIza[0-9A-Za-z_-]{30,}/, 'chiave di Google'], [/discord(?:app)?\.com\/api\/webhooks\/\d{10,}\/[\w-]{20,}/, 'webhook di Discord'], [/\bAKIA[0-9A-Z]{16}\b/, 'chiave AWS'], [/\bxox[abprs]-[\w-]{10,}/, 'token di Slack'], [/\bnpm_[A-Za-z0-9]{30,}/, 'token di npm']];
for (const f of file) {
  if (f === PUBBLICA.file) continue; // l'unica chiave che può stare qui: è pubblica di proposito (docs/ANDROID.md)
  if (/\.(jks|keystore|p12|pfx|pem|apk|aab)$|(^|\/)(keystore\.properties|\.env(\..+)?)$/i.test(f)) guaio(`${f}: chiavi, password e pacchetti Android non stanno nel repository`);
  if (/\.(png|jpe?g|webp|woff2|mp3|ico)$/.test(f)) continue; let t = legge(f); if (f === CONFIG && apiKey) t = t.replace(apiKey, ''); // la chiave web di Firebase dice solo a quale progetto si parla: chi può fare che cosa lo decidono le regole (SECURITY.md)
  for (const [r, nome] of SEGRETI) if (r.test(t)) guaio(`${f}: sembra esserci un segreto (${nome})`);
}

// ── Privacy: l'app parla solo con sé stessa, con i due file pubblici su GitHub, con GitHub per sapere qual è l'ultima app Android e, per la lobby su più telefoni, con Firebase ──
const regole = /content="(default-src [^"]+)"/.exec(legge('sito/index.html'))?.[1] ?? '';
if (regole !== "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' blob: https://raw.githubusercontent.com https://api.github.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://*.firebasedatabase.app wss://*.firebasedatabase.app; object-src 'none'; base-uri 'none'; form-action 'none'") guaio('sito/index.html: la Content Security Policy è cambiata. Se l’app deve parlare con un altro sito va scritto in SECURITY.md e deciso insieme.');
const NOTI = /^https?:\/\/(?:raw\.githubusercontent\.com|api\.github\.com|github\.com|ko-fi\.com|discord\.gg|discord\.com|www\.w3\.org|mashaup\.github\.io|identitytoolkit\.googleapis\.com|securetoken\.googleapis\.com|[*\w$-]*(?:\.[\w-]+)?\.firebasedatabase\.app|localhost)(?:[/:;"'`$]|$)/;
for (const f of nostre) if (/^sito\/.*\.(js|html|css|svg|webmanifest)$/.test(f)) { const t = legge(f); for (const m of t.matchAll(/https?:\/\/[^\s"'`<>)\\]+/g)) if (!NOTI.test(m[0]) && !/^\s*(\/\/|\*|\/\*)/.test(t.slice(t.lastIndexOf('\n', m.index) + 1, m.index + 1))) guaio(`${f}: indirizzo esterno non previsto ${m[0]}`); if (/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML|document\.write|\beval\(|new Function\(/.test(t)) guaio(`${f}: HTML o codice costruito da testo`); if (/google-analytics|gtag\(|sendBeacon|facebook\.net|sentry/i.test(t)) guaio(`${f}: qualcosa che somiglia a un tracciamento`); }

// ── Licenze ──
const licenze = legge('sito/licenze.txt'); for (const f of file) if (/^sito\/font\/.+\.woff2$/.test(f) && !licenze.includes(`font/${basename(f)}`)) guaio(`${f}: manca in sito/licenze.txt`);
for (const f of Object.keys(impronte)) if (!licenze.includes(f)) guaio(`${LIBRERIE}${f}: manca in sito/licenze.txt`); if (!licenze.includes(pacchetto.replace('@', ' '))) guaio(`sito/licenze.txt: la versione della libreria non è ${pacchetto}`);
if (Object.keys(pkg.dependencies ?? {}).length) guaio('package.json: l’app non ha dipendenze. Quelle per le prove vanno in devDependencies.');

// ── Android ──
const android = legge('android/AndroidManifest.xml'), chiesti = [...android.matchAll(/uses-permission android:name="([^"]+)"/g)].map((m) => m[1]).sort();
if (chiesti.join() !== PERMESSI.join()) guaio(`AndroidManifest.xml: i permessi sono cambiati (${chiesti.join(', ')}). Vanno spiegati nel CHANGELOG, in docs/ANDROID.md e nella pagina Privacy, poi aggiornati in scripts/apk.mjs.`);
if (!android.includes('android:allowBackup="false"')) guaio('AndroidManifest.xml: allowBackup deve restare false, altrimenti Android copia nomi e audio nel cloud');
if (!/<receiver[^>]+android:exported="false"/.test(android)) guaio('AndroidManifest.xml: il ricevitore dell’aggiornamento non deve essere esportato');
if (legge('android/java/io/github/mashaup/smash/Aggiornamento.java').match(/USER_ACTION_NOT_REQUIRED|setRequireUserAction/)) guaio('Aggiornamento.java: gli aggiornamenti non si installano mai in silenzio');

if (guai.length) { console.error(`${guai.length} ${guai.length === 1 ? 'problema' : 'problemi'}:\n- ${guai.join('\n- ')}`); process.exit(1); }
console.log(`Controlli superati: versione ${v}, ${file.length} file, ${mp3.size} suoni.${generati.startsWith('links.json') ? `\n${generati.trim()}` : ''}`);
