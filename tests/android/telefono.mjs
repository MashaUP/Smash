// Prova l'APK vero su un telefono collegato con il debug USB, o su un emulatore: si installa, si apre, si preme, si tiene premuto, si torna indietro, si riapre.
// Uso: node tests/android/telefono.mjs dist/Smash-prova.apk [--vecchio] [--cancella] [--foto cartella]
//      La prova disinstalla l'app e ne cancella i dati: su un telefono dove Smash! c'è già si ferma, e va avanti solo con --cancella
//      --vecchio: sul telefono c'è un WebView troppo vecchio, e l'app deve dirlo invece di restare ferma
// Legge lo schermo come farebbe un lettore di schermo (uiautomator): così si prova anche che i pulsanti abbiano un nome.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const APP = 'io.github.mashaup.smash', [apk] = process.argv.slice(2), vecchio = process.argv.includes('--vecchio'), iFoto = process.argv.indexOf('--foto'), foto = iFoto > 0 ? process.argv[iFoto + 1] : null;
if (!apk || apk.startsWith('--')) { console.error('Uso: node tests/android/telefono.mjs <file.apk> [--vecchio] [--foto cartella]'); process.exit(2); }
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 64 << 20 }), aspetta = (ms) => new Promise((r) => setTimeout(r, ms));
if (foto) mkdirSync(foto, { recursive: true });
const scatta = (nome) => { if (foto) writeFileSync(join(foto, `${nome}.png`), execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 64 << 20 })); };
const leggi = () => { try { adb('shell', 'uiautomator', 'dump', '/sdcard/smash.xml'); return adb('exec-out', 'cat', '/sdcard/smash.xml').replaceAll('&#10;', ' ').replaceAll('&amp;', '&'); } catch { return ''; } };
/** Aspetta che sullo schermo compaia qualcosa con quel nome e dice dove sta il suo centro. */
async function trova(cosa, secondi = 25) {
  for (const fine = Date.now() + secondi * 1000; Date.now() < fine; await aspetta(700)) {
    for (const [nodo] of leggi().matchAll(/<node [^>]*>/g)) { const nome = [...nodo.matchAll(/(?:text|content-desc)="([^"]*)"/g)].map((m) => m[1]).join(' ').trim(), b = /bounds="\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]"/.exec(nodo); if (b && cosa.test(nome)) { const [x1, y1, x2, y2] = b.slice(1).map(Number); if (x2 > x1 && y2 > y1) return { x: Math.round((x1 + x2) / 2), y: Math.round((y1 + y2) / 2), nome }; } }
  }
  throw new Error(`sullo schermo non compare ${cosa}`);
}
let bene = 0, male = 0;
const prova = async (titolo, f) => { try { const r = await f(); bene++; console.log(`  ✔ ${titolo}${r ? `: ${r}` : ''}`); } catch (e) { male++; scatta(`errore-${male}`); console.log(`  ✖ ${titolo}\n      ${e.message.split('\n')[0]}`); } };
const tocca = async (p, ms = 0) => { if (ms) adb('shell', 'input', 'swipe', p.x, p.y, p.x, p.y, ms); else adb('shell', 'input', 'tap', p.x, p.y); await aspetta(600); };
const apri = () => adb('shell', 'am', 'start', '-W', '-n', `${APP}/.Smash`), azioni = async (n) => (await trova(new RegExp(`Statistiche: ${n} azion`))).nome;

const p = (k) => adb('shell', 'getprop', k).trim(); console.log(`${p('ro.product.manufacturer')} ${p('ro.product.model')}, Android ${p('ro.build.version.release')} (API ${p('ro.build.version.sdk')})`);
console.log(`WebView: ${/versionName=(\S+)/.exec((() => { try { return adb('shell', 'dumpsys', 'package', 'com.google.android.webview') + adb('shell', 'dumpsys', 'package', 'com.android.webview'); } catch { return ''; } })())?.[1] ?? '?'}\n`);
const emulatore = p('ro.kernel.qemu') === '1' || p('ro.boot.qemu') === '1', giaQui = adb('shell', 'pm', 'list', 'packages', APP).includes(APP);
if (giaQui && !emulatore && !process.argv.includes('--cancella')) { console.error('Su questo telefono Smash! è già installata, e questa prova ne cancella i dati. Salva un backup dall’app (Impostazioni › Salva un backup), poi ripeti con --cancella.'); process.exit(2); }
adb('logcat', '-c');
await prova('si installa', () => { if (giaQui) adb('uninstall', APP); if (!/Success/.test(adb('install', '-r', apk))) throw new Error('installazione rifiutata'); });
await prova('si apre', () => { const t = /TotalTime: (\d+)/.exec(apri())?.[1]; return t && `${t} ms`; });
if (vecchio) await prova('con un WebView troppo vecchio lo dice', async () => { await trova(/Android System WebView/); scatta('vecchio'); });
else {
  await prova('compaiono Smash e Pass, con un nome leggibile', async () => { await trova(/^Smash\. Tieni premuto/); await trova(/^Pass\. Tieni premuto/); scatta('1-home'); });
  await prova('un tocco su Smash conta uno e chiede l’audio', async () => { await tocca(await trova(/^Smash\. Tieni premuto/)); const f = adb('shell', 'dumpsys', 'audio'); scatta('2-smash'); await azioni(1); return f.includes(APP) ? 'il telefono dà l’audio a Smash!' : 'attenzione: non vedo la richiesta dell’audio'; });
  await prova('tenere premuto fa un Mega solo', async () => { await tocca(await trova(/^Smash\. Tieni premuto/), 900); scatta('3-mega'); await azioni(2); });
  await prova('Soundboard, poi Indietro torna alla Home', async () => { await tocca(await trova(/^Soundboard$/)); await tocca(await trova(/^Bruh$/)); scatta('4-soundboard'); adb('shell', 'input', 'keyevent', 'KEYCODE_BACK'); await trova(/^Smash\. Tieni premuto/); });
  await prova('girando il telefono non si perde niente', async () => { adb('shell', 'settings', 'put', 'system', 'accelerometer_rotation', '0'); adb('shell', 'settings', 'put', 'system', 'user_rotation', '1'); await aspetta(1500); await azioni(2); scatta('5-girato'); adb('shell', 'settings', 'put', 'system', 'user_rotation', '0'); await aspetta(1000); });
  await prova('Indietro dalla Home la mette da parte; riaprendola i conti ci sono', async () => { adb('shell', 'input', 'keyevent', 'KEYCODE_BACK'); await aspetta(1000); if (/mCurrentFocus=\S+ \S+ io\.github\.mashaup\.smash/.test(adb('shell', 'dumpsys', 'window'))) throw new Error('è ancora in primo piano'); apri(); await azioni(2); });
  await prova('chiusa dal sistema e riaperta: i conti ci sono ancora', async () => { adb('shell', 'am', 'force-stop', APP); apri(); await azioni(2); scatta('6-riaperta'); });
  await prova('senza rete, dal primo avvio dopo una nuova installazione', async () => { adb('shell', 'pm', 'clear', APP); adb('shell', 'svc', 'wifi', 'disable'); adb('shell', 'svc', 'data', 'disable'); try { apri(); await tocca(await trova(/^Pass\. Tieni premuto/)); await azioni(1); } finally { adb('shell', 'svc', 'wifi', 'enable'); adb('shell', 'svc', 'data', 'enable'); } });
}
await prova('nessun crash e nessun errore della pagina', () => { const r = adb('logcat', '-d').split('\n').filter((x) => /FATAL EXCEPTION|AndroidRuntime: .*mashaup|chromium: .*(Uncaught|SyntaxError)/.test(x)); if (r.length) throw new Error(r.slice(0, 3).join(' | ')); });
console.log(`\n${bene} superate, ${male} fallite su ${bene + male}`); process.exit(male ? 1 : 0);
