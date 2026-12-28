// Costruisce l'APK senza Gradle e senza librerie: risorse, Java, dex, firma, e alla fine controlla il file prodotto.
// Uso: npm run apk → dist/Smash.apk
// Firma: la chiave pubblica del progetto, sempre la stessa. Chi ne vuole una sua la passa solo da variabili d'ambiente (docs/ANDROID.md): non finisce in nessun file.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';

const RADICE = resolve(import.meta.dirname, '..'), ANDROID = join(RADICE, 'android'), DIST = join(RADICE, 'dist'), WIN = process.platform === 'win32', AMB = { ...process.env };
export const APP = 'io.github.mashaup.smash', MINIMO = 26, MIRATO = 35, PERMESSI = ['android.permission.INTERNET', 'android.permission.REQUEST_INSTALL_PACKAGES', 'android.permission.VIBRATE'];
/** La chiave che firma ogni APK. Sta nel repository con la sua password, di proposito, come in GameNight Show: niente segreti da preparare, e ogni versione si installa sopra quella prima.
 *  Il prezzo è in docs/ANDROID.md. Non va rifatta: `firma` è l'impronta del certificato, e se non torna ci si ferma, perché chi ha già l'app non potrebbe più aggiornarla. */
export const PUBBLICA = { file: 'android/keystore/smash-pubblica.jks', nome: 'smash', password: 'smash-pubblica', firma: '68b24b3261983b404cd7d7301f47512126b06fa4e0a45e976018a23483a108c6' };
/** 1.4.2 → 10402. Android confronta questo numero per sapere quale versione è più nuova. */
export const codice = (v) => { const [a, b, c] = v.split('.').map(Number); if ([a, b, c].some((n) => !Number.isInteger(n) || n < 0) || b > 99 || c > 99) throw new Error(`versione non valida: ${v}`); return a * 10000 + b * 100 + c; };
/** Quale scegliere tra le piattaforme (o gli strumenti) installati: quella chiesta, così l'APK esce uguale ovunque; se manca, la più nuova. Mai una beta o un'estensione: GitHub le installa insieme alle altre. */
export function scegli(nomi, chiesta) {
  const numero = (n) => n.replace(/^android-/, '').split('.').map(Number), stabili = nomi.filter((n) => /^(android-)?\d+(\.\d+)*$/.test(n)); if (stabili.includes(chiesta)) return chiesta;
  return stabili.sort((x, y) => { const a = numero(x), b = numero(y); for (let i = 0; i < 4; i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) - (b[i] ?? 0); return 0; }).at(-1);
}
const fuori = (f) => /^(sw\.js|manifest\.webmanifest|icone\/(schermata-|anteprima|apple-))/.test(f); // nell'APK non servono: niente service worker, niente installazione, niente anteprime
const elenca = (d, base = d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? elenca(join(d, e.name), base) : [relative(base, join(d, e.name)).replaceAll('\\', '/')])).sort();
const impronta = (b) => createHash('sha256').update(b).digest('hex');

function trovaStrumenti() {
  const manca = [], esiste = (c) => !spawnSync(WIN ? 'where' : 'which', [c], { stdio: 'ignore' }).status;
  const sdk = [AMB.ANDROID_HOME, AMB.ANDROID_SDK_ROOT, WIN ? join(AMB.LOCALAPPDATA ?? homedir(), 'Android/Sdk') : join(homedir(), 'Library/Android/sdk'), join(homedir(), 'Android/Sdk'), '/usr/lib/android-sdk'].find((d) => d && existsSync(join(d, 'platforms')));
  const presente = (d, buono, chiesta) => (existsSync(d) ? scegli(readdirSync(d).filter((n) => existsSync(join(d, n, buono))), chiesta) : undefined);
  const piattaforma = sdk && presente(join(sdk, 'platforms'), 'android.jar', `android-${MIRATO}`), costruzione = sdk && presente(join(sdk, 'build-tools'), WIN ? 'aapt2.exe' : 'aapt2');
  if (!piattaforma) manca.push('l’Android SDK con almeno una piattaforma (Android Studio › Settings › Android SDK), oppure imposta ANDROID_HOME');
  const strumento = (nome, est = '') => { const p = costruzione && join(sdk, 'build-tools', costruzione, `${nome}${WIN ? est : ''}`); return p && existsSync(p) ? p : esiste(nome) ? nome : (manca.push(nome), nome); };
  const t = { jar: piattaforma && join(sdk, 'platforms', piattaforma, 'android.jar'), piattaforma, aapt2: strumento('aapt2', '.exe'), zipalign: strumento('zipalign', '.exe'), apksigner: strumento('apksigner', '.bat') };
  if (esiste('dalvik-exchange') && !costruzione) t.dx = 'dalvik-exchange'; else t.d8 = strumento('d8', '.bat'); // dx: il vecchio strumento dei pacchetti Ubuntu, basta per questo codice
  for (const c of ['javac', 'zip']) if (!esiste(c)) manca.push(c === 'zip' ? 'zip' : `${c} (un JDK 17 o più recente)`);
  if (manca.length) { console.error(`Per costruire l'APK qui manca:\n- ${manca.join('\n- ')}\n\nSenza installare niente puoi farlo fare a GitHub: Actions › App Android › Run workflow (docs/ANDROID.md).`); process.exit(1); }
  return t;
}
function lancia(comando, argomenti, { dove = RADICE, zitto = false } = {}) {
  const r = spawnSync(comando, argomenti, { cwd: dove, encoding: 'utf8', env: AMB, shell: WIN && comando.endsWith('.bat'), maxBuffer: 64 << 20 });
  if (r.status !== 0) { console.error(`${r.stdout ?? ''}${r.stderr ?? ''}\nSi è fermato qui: ${comando.split(/[\\/]/).pop()} ${argomenti.slice(0, 4).join(' ')} …${r.error ? ` (${r.error.message})` : ''}`); process.exit(r.status || 1); }
  const e = (r.stderr ?? '').split('\n').filter((x) => x.trim() && !/JAVA_(TOOL_)?OPTIONS|bootstrap class path|obsolete|suppress warnings|^\d+ warnings?|deprecat/i.test(x)).join('\n'); if (e && !zitto) console.error(e);
  return r.stdout ?? '';
}

function costruisci() {
  const { version } = JSON.parse(readFileSync(join(RADICE, 'version.json'), 'utf8')), t = trovaStrumenti(), l = mkdtempSync(join(tmpdir(), 'smash-apk-')), via = (...p) => join(l, ...p);
  try {
    // 1. Le pagine: gli stessi file del sito
    const sito = join(RADICE, 'sito'), pagine = elenca(sito).filter((f) => !fuori(f)); for (const f of pagine) { mkdirSync(via('assets/sito', f, '..'), { recursive: true }); cpSync(join(sito, f), via('assets/sito', f)); }
    // 2. Risorse e manifesto
    lancia(t.aapt2, ['compile', '--dir', join(ANDROID, 'res'), '-o', via('res.zip')]); mkdirSync(via('gen'));
    lancia(t.aapt2, ['link', '-o', via('base.apk'), '-I', t.jar, '--manifest', join(ANDROID, 'AndroidManifest.xml'), '-A', via('assets'), '--java', via('gen'), '--min-sdk-version', String(MINIMO), '--target-sdk-version', String(MIRATO), '--version-code', String(codice(version)), '--version-name', version, '--auto-add-overlay', via('res.zip')]);
    // 3. Java → dex
    const java = (d) => elenca(d).filter((f) => f.endsWith('.java')).map((f) => join(d, f)), javac = (esce, classi, ...file) => { mkdirSync(esce, { recursive: true }); lancia('javac', ['-source', '8', '-target', '8', '-encoding', 'UTF-8', '-g:source,lines', '-proc:none', '-bootclasspath', t.jar, ...(classi ? ['-classpath', classi] : []), '-d', esce, ...file]); };
    const vecchia = Number(/\d+/.exec(t.piattaforma)[0]) < MINIMO; if (vecchia) javac(via('finti'), null, ...java(join(ANDROID, 'finti'))); // una classe che le piattaforme prima della 26 non hanno: serve solo a compilare
    javac(via('classi'), vecchia ? via('finti') : null, ...java(join(ANDROID, 'java')), ...java(via('gen'))); mkdirSync(via('dex'));
    if (t.dx) lancia(t.dx, ['--dex', `--min-sdk-version=${MINIMO}`, `--output=${via('dex/classes.dex')}`, via('classi')]); else lancia(t.d8, ['--release', '--min-api', String(MINIMO), '--lib', t.jar, ...(vecchia ? ['--classpath', via('finti')] : []), '--output', via('dex'), ...elenca(via('classi')).map((f) => via('classi', f))]);
    lancia('zip', ['-q', '-X', '-j', via('base.apk'), via('dex/classes.dex')]); lancia(t.zipalign, ['-f', '-p', '4', via('base.apk'), via('allineato.apk')]);
    // 4. Firma: la chiave personale, se c'è, altrimenti quella pubblica del progetto
    let chiave = AMB.ANDROID_KEYSTORE_FILE ? resolve(AMB.ANDROID_KEYSTORE_FILE) : ''; if (!chiave && AMB.ANDROID_KEYSTORE_B64?.trim()) { chiave = via('chiave.jks'); writeFileSync(chiave, Buffer.from(AMB.ANDROID_KEYSTORE_B64.replace(/\s/g, ''), 'base64'), { mode: 0o600 }); }
    const mia = !!chiave; mkdirSync(DIST, { recursive: true });
    if (mia) { if (!AMB.ANDROID_KEYSTORE_PASSWORD) { console.error('C’è la chiave ma manca ANDROID_KEYSTORE_PASSWORD.'); process.exit(1); } AMB.ANDROID_KEY_PASSWORD ||= AMB.ANDROID_KEYSTORE_PASSWORD; }
    else { chiave = join(RADICE, PUBBLICA.file); AMB.ANDROID_KEYSTORE_PASSWORD = AMB.ANDROID_KEY_PASSWORD = PUBBLICA.password; AMB.ANDROID_KEY_ALIAS = PUBBLICA.nome; }
    const nome = 'Smash.apk', apk = join(DIST, nome);
    lancia(t.apksigner, ['sign', '--ks', chiave, ...(AMB.ANDROID_KEY_ALIAS ? ['--ks-key-alias', AMB.ANDROID_KEY_ALIAS] : []), '--ks-pass', 'env:ANDROID_KEYSTORE_PASSWORD', '--key-pass', 'env:ANDROID_KEY_PASSWORD', '--v1-signing-enabled', 'true', '--v2-signing-enabled', 'true', '--v4-signing-enabled', 'false', '--out', apk, via('allineato.apk')]);
    writeFileSync(`${apk}.sha256`, `${impronta(readFileSync(apk))}  ${nome}\n`); controlla(apk, version, pagine, sito, t, l, mia ? null : PUBBLICA.firma);
    console.log(`\ndist/${nome}: ${(statSync(apk).size / 1048576).toFixed(1)} MB, versione ${version} (${codice(version)}), Android ${MINIMO === 26 ? '8.0' : MINIMO} o più recente, costruito con ${t.piattaforma} e ${t.dx ? 'dx' : 'd8'}\nFirmato con ${mia ? 'la chiave personale' : 'la chiave pubblica del progetto: si installa sopra le versioni precedenti'}`);
  } finally { rmSync(l, { recursive: true, force: true }); }
}

/** Rilegge l'APK finito, come farebbe Android, e si ferma se qualcosa non torna. */
function controlla(apk, version, pagine, sito, t, l, attesa) {
  const errori = [], dati = lancia(t.aapt2, ['dump', 'badging', apk], { zitto: true }), firma = lancia(t.apksigner, ['verify', '--verbose', '--print-certs', apk], { zitto: true }), dice = (r) => r.exec(dati)?.[1];
  if (dice(/package: name='([^']+)'/) !== APP) errori.push(`nome del pacchetto ${dice(/package: name='([^']+)'/)}`);
  if (dice(/versionName='([^']+)'/) !== version || dice(/versionCode='([^']+)'/) !== String(codice(version))) errori.push('la versione nel file non è quella di version.json');
  if (dice(/(?:minSdkVersion|sdkVersion):'(\d+)'/) !== String(MINIMO) || dice(/targetSdkVersion:'(\d+)'/) !== String(MIRATO)) errori.push('livelli di Android diversi dal previsto');
  const permessi = [...dati.matchAll(/uses-permission: name='([^']+)'/g)].map((m) => m[1]).sort(); if (permessi.join() !== PERMESSI.join()) errori.push(`permessi: ${permessi.join(', ')}`);
  if (!/Verified using v2 scheme[^\n]*: true/.test(firma)) errori.push('la firma v2 manca');
  const certificato = /certificate SHA-256 digest: ([0-9a-f]{64})/.exec(firma)?.[1] ?? '?'; if (attesa && certificato !== attesa) errori.push(`la firma è ${certificato}, quella del progetto è ${attesa}: chi ha già l'app non potrebbe aggiornarla`);
  mkdirSync(join(l, 'letto')); lancia('unzip', ['-q', apk, '-d', join(l, 'letto')]); const dentro = elenca(join(l, 'letto/assets/sito'));
  if (dentro.join() !== pagine.join()) errori.push('i file delle pagine non sono gli stessi del sito'); for (const f of dentro) if (impronta(readFileSync(join(l, 'letto/assets/sito', f))) !== impronta(readFileSync(join(sito, f)))) errori.push(`${f} è diverso`);
  if (!existsSync(join(l, 'letto/classes.dex'))) errori.push('manca il codice'); if (/application-debuggable/.test(dati)) errori.push('è marcato come versione di sviluppo');
  if (errori.length) { console.error(`L'APK non va bene:\n- ${errori.join('\n- ')}`); process.exit(1); }
  console.log(`Controllato: ${APP}, versione ${version}, ${dentro.length} file del sito identici agli originali, ${permessi.length} permessi, firma ${certificato.slice(0, 16)}…`);
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) costruisci();
