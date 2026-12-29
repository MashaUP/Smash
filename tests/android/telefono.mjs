// Prova l'APK vero su un telefono collegato con il debug USB, o su un emulatore: si installa, si apre, si preme, si tiene premuto, si torna indietro, si riapre.
// Uso: node tests/android/telefono.mjs dist/Smash.apk [--vecchio] [--cancella] [--foto cartella]
//      La prova disinstalla l'app e ne cancella i dati: su un telefono dove Smash! c'è già si ferma, e va avanti solo con --cancella
//      --vecchio: sul telefono c'è un WebView troppo vecchio, e l'app deve dirlo invece di restare ferma
// Legge lo schermo come farebbe un lettore di schermo (uiautomator): così si prova anche che i pulsanti abbiano un nome.
// Su GitHub il motivo di ogni errore compare anche nella pagina del lavoro: non serve aprire il registro.
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const APP = 'io.github.mashaup.smash';
const PAGINE = 'https://localhost/', SCHERMO = '/sdcard/smash.xml';

/** I pezzi dello schermo descritti da uiautomator: il nome che direbbe un lettore di schermo e il centro. Quelli senza superficie non si possono toccare. */
export const leggi = (xml) => [...xml.replaceAll('&#10;', ' ').replaceAll('&amp;', '&').matchAll(/<node [^>]*>/g)].flatMap(([n]) => {
  const nome = [...n.matchAll(/(?:text|content-desc)="([^"]*)"/g)].map((m) => m[1]).join(' ').trim(), b = /bounds="\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]"/.exec(n)?.slice(1).map(Number);
  return b && b[2] > b[0] && b[3] > b[1] ? [{ nome, x: Math.round((b[0] + b[2]) / 2), y: Math.round((b[1] + b[3]) / 2) }] : [];
});

/** Gli errori di Smash! nel registro di Android, dove scrivono tutte le app: se ne cade un'altra non è un nostro difetto.
 *  Con un WebView troppo vecchio la pagina non capisce la sintassi nuova e il registro lo dice: è previsto, conta che l'app lo spieghi a parole. */
export function guasti(registro, vecchio = false) {
  const righe = registro.split('\n');
  return righe.flatMap((r, i) => {
    if (r.includes(`AndroidRuntime: Process: ${APP}`)) return [`l'app è caduta: ${(righe[i + 1] ?? '').replace(/^.*AndroidRuntime: /, '').trim()}`];
    if (r.includes(`ANR in ${APP}`) || r.includes(`>>> ${APP}`)) return [r.trim()];
    return /chromium\s*: .*(Uncaught|SyntaxError)/.test(r) && r.includes(`source: ${PAGINE}`) && !(vecchio && r.includes('SyntaxError')) ? [r.replace(/^.*?chromium\s*: /, '').trim()] : [];
  });
}

/** Un'altra app si è bloccata: la finestra di Android copre Smash! e si prende i tocchi. */
class Disturbo extends Error { constructor(app) { super(`si era bloccata un'altra app (${app}) e la finestra di Android copriva Smash!`); this.app = app; } }
const BLOCCATA = /^Application (?:Not Responding|Error): (\S+)/;

/** Fa tutte le prove e dice com'è andata ognuna. `adb`, l'orologio e le attese arrivano da fuori: tests/unita/telefono.test.js ci mette un telefono finto. */
export async function provaTelefono({ adb, apk, vecchio = false, cancella = false, scatta = () => {}, dici = console.log, ora = Date.now, aspetta = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const shell = (...a) => adb('shell', ...a), esiti = [], tasto = (k) => shell('input', 'keyevent', k), impostazione = (dove, k) => shell('settings', 'get', dove, k).trim(); let aperta = 'niente';
  async function finche(f, secondi) { for (const fine = ora() + secondi * 1000; ora() < fine; await aspetta(300)) if (f()) return true; return false; }

  // ── Che cosa si vede ──
  /** Il file si toglie prima: se Android non riesce a descrivere lo schermo non si deve rileggere quello di prima. */
  const schermo = () => { try { shell('rm', '-f', SCHERMO); shell('uiautomator', 'dump', SCHERMO); const xml = adb('exec-out', 'cat', SCHERMO); return { pezzi: leggi(xml), girato: /<hierarchy rotation="[13]"/.test(xml) }; } catch { return { pezzi: [], girato: false }; } };
  /** Chi ha davanti chi guarda: «pacchetto/schermata», oppure niente mentre si passa da una all'altra. La finestra di un'app bloccata si riconosce solo da qui: uiautomator continua a descrivere l'app che sta sotto. */
  const fuoco = () => /mCurrentFocus=Window\{\S+ \S+ ([^}]+)\}/.exec(shell('dumpsys', 'window'))?.[1] ?? '';
  const davanti = () => { const f = fuoco(), b = BLOCCATA.exec(f)?.[1]; if (b?.startsWith(APP)) throw new Error(`Android dice «${f}»`); if (b) throw new Disturbo(b); return f; }, nostra = () => davanti().startsWith(APP);
  /** Aspetta che sullo schermo compaia qualcosa con quel nome e dice dove sta il suo centro. */
  async function trova(cosa, secondi = 25) {
    let pezzi = [], chi = '';
    for (const fine = ora() + secondi * 1000; ora() < fine; await aspetta(700)) { chi = davanti(); ({ pezzi } = schermo()); const n = pezzi.find((x) => cosa.test(x.nome)); if (n) return n; }
    throw new Error(`in ${secondi} secondi sullo schermo non compare ${cosa}. Davanti c'è ${chi || 'niente'}, con: ${pezzi.map((n) => n.nome).filter(Boolean).slice(0, 5).join(' | ').slice(0, 160) || 'nessun testo'}${chi.startsWith(APP) ? '' : `. Aprendo l'app Android aveva detto: ${aperta}`}`);
  }

  // ── Che cosa si fa ──
  const SMASH = /^Smash\. Tieni premuto/, PASS = /^Pass\. Tieni premuto/, azioni = (n) => trova(new RegExp(`Statistiche: ${n} azion`)), conti = async () => Number(/Statistiche: (\d+)/.exec((await trova(/Statistiche: \d+ azion/)).nome)[1]);
  const tocca = async (p, ms = 0) => { if (ms) shell('input', 'swipe', p.x, p.y, p.x, p.y, ms); else shell('input', 'tap', p.x, p.y); await aspetta(600); };
  const installa = () => { const r = adb('install', '-r', apk); if (!r.includes('Success')) throw new Error(`installazione rifiutata: ${r.trim()}`); };
  const apri = () => { const r = shell('am', 'start', '-W', '-n', `${APP}/.Smash`); aperta = r.slice(Math.max(0, r.indexOf('Status'))).replace(/\s+/g, ' ').trim(); return r; };
  /** La schermata iniziale del telefono è tornata, e ferma. Si riapre l'app solo dopo, come farebbe una persona: riaprendola nell'istante in cui si chiude, su Android 14 la schermata iniziale le torna davanti. */
  const aCasa = (secondi) => finche(() => davanti() && !nostra() && schermo().pezzi.length, secondi);
  const lasciata = async () => { if (!(await aCasa(40))) throw new Error(`dopo 40 secondi davanti c'è ancora ${davanti() || 'niente'}`); }, riapri = async () => { await lasciata(); apri(); await finche(nostra, 15); };
  /** Smash! davanti, sulla Home (il contatore c'è solo lì). Ogni prova parte da qui e conta da quanto c'era: così si può rifare. */
  const pronta = async () => { if (!nostra()) await riapri(); else if (!schermo().pezzi.some((x) => SMASH.test(x.nome))) await tocca(await trova(/^Home$/)); return conti(); };
  /** Una prova si rifà da capo solo se l'ha disturbata un'altra app, e resta scritto. Se sbaglia Smash!, è fallita e basta. */
  const prova = async (titolo, f) => {
    for (let giro = 1, rifatta = ''; ; giro++) {
      try { const nota = [await f(), rifatta].filter(Boolean).join('; '); esiti.push({ titolo, nota }); dici(`  ✔ ${titolo}${nota ? `: ${nota}` : ''}`); return; }
      catch (e) {
        if (e instanceof Disturbo && giro < 4) { rifatta = `rifatta, ${e.message}`; dici(`  · ${titolo}: ${e.message}. La rifaccio`); const via = () => !BLOCCATA.test(fuoco()); shell('am', 'force-stop', e.app); if (!(await finche(via, 10))) { shell('am', 'broadcast', '-a', 'android.intent.action.CLOSE_SYSTEM_DIALOGS'); await finche(via, 10); } continue; }
        const perche = String(e?.message ?? e).split('\n')[0]; esiti.push({ titolo, perche }); scatta(`errore-${esiti.filter((x) => x.perche).length}`); dici(`  ✖ ${titolo}\n      ${perche}`); return;
      }
    }
  };

  const p = (k) => shell('getprop', k).trim(), versione = `Android ${p('ro.build.version.release')} (API ${p('ro.build.version.sdk')})`; dici(`${p('ro.product.manufacturer')} ${p('ro.product.model')}, ${versione}`);
  let webview = '?'; for (const w of ['com.google.android.webview', 'com.android.webview']) try { webview = /versionName=(\S+)/.exec(shell('dumpsys', 'package', w))?.[1] ?? webview; } catch { /* su questo telefono si chiama in un altro modo */ } dici(`WebView: ${webview}\n`);
  const emulatore = p('ro.kernel.qemu') === '1' || p('ro.boot.qemu') === '1', installata = () => shell('pm', 'list', 'packages', APP).includes(APP);
  if (installata() && !emulatore && !cancella) return { versione, webview, esiti, giaQui: true };
  const rotazione = ['accelerometer_rotation', 'user_rotation'].map((k) => [k, impostazione('system', k)]), reti = [['wifi', 'wifi_on'], ['data', 'mobile_data']].filter(([, k]) => impostazione('global', k) !== '0').map(([r]) => r); // alla fine il telefono torna com'era

  adb('logcat', '-c');
  await prova('si installa', async () => { if (emulatore) await aCasa(60); if (installata()) adb('uninstall', APP); installa(); }); // un emulatore appena acceso ha ancora da fare
  await prova('si apre', () => { const t = /TotalTime: (\d+)/.exec(apri())?.[1]; return t && `${t} ms`; });
  if (vecchio) await prova('con un WebView troppo vecchio lo dice', async () => { if (!nostra()) await riapri(); await trova(/Android System WebView/); scatta('vecchio'); });
  else {
    await prova('compaiono Smash e Pass, con un nome leggibile', async () => { await pronta(); await trova(SMASH); await trova(PASS); scatta('1-home'); });
    await prova('un tocco su Smash conta uno e chiede l’audio', async () => { const n = await pronta(); await tocca(await trova(SMASH)); const audio = shell('dumpsys', 'audio').includes(APP); scatta('2-smash'); await azioni(n + 1); return audio ? '' : 'attenzione, non vedo la richiesta dell’audio'; });
    await prova('tenere premuto fa un Mega solo', async () => { const n = await pronta(); await tocca(await trova(SMASH), 900); scatta('3-mega'); await azioni(n + 1); });
    await prova('Soundboard, poi Indietro torna alla Home', async () => { await pronta(); await tocca(await trova(/^Soundboard$/)); await tocca(await trova(/^Bruh$/)); scatta('4-soundboard'); tasto('KEYCODE_BACK'); await trova(SMASH); });
    await prova('girando il telefono non si perde niente', async () => {
      const n = await pronta();
      try { shell('settings', 'put', 'system', 'accelerometer_rotation', '0'); shell('settings', 'put', 'system', 'user_rotation', '1'); const girato = await finche(() => schermo().girato, 10); await azioni(n); scatta('5-girato'); return girato ? '' : 'attenzione, lo schermo non si è girato'; }
      finally { shell('settings', 'put', 'system', 'user_rotation', '0'); await finche(() => !schermo().girato, 10); for (const [k, v] of rotazione) if (v === 'null') shell('settings', 'delete', 'system', k); else shell('settings', 'put', 'system', k, v); }
    });
    await prova('Indietro dalla Home la mette da parte; riaprendola i conti ci sono', async () => { const n = await pronta(); tasto('KEYCODE_BACK'); await riapri(); await azioni(n); });
    await prova('chiusa dal sistema e riaperta: i conti ci sono ancora', async () => { const n = await pronta(); shell('am', 'force-stop', APP); await riapri(); await azioni(n); scatta('6-riaperta'); });
    // La pagina ci mette un po' ad aprirsi: chi esce in quel momento la trova a metà. Se qualcosa non va lo dice l'ultima prova, che legge il registro
    await prova('aperta e lasciata subito, tre volte: i conti ci sono ancora', async () => { const n = await pronta(); for (const ms of [0, 300, 900]) { shell('am', 'force-stop', APP); await lasciata(); apri(); await aspetta(ms); tasto('KEYCODE_HOME'); } await riapri(); await azioni(n); });
    await prova('installata di nuovo sopra, come un aggiornamento: i conti ci sono ancora', async () => { const n = await pronta(); installa(); await aCasa(20); apri(); await azioni(n); });
    await prova('senza rete, dal primo avvio dopo una nuova installazione', async () => { shell('pm', 'clear', APP); for (const r of reti) shell('svc', r, 'disable'); try { await riapri(); await tocca(await trova(PASS)); await azioni(1); } finally { for (const r of reti) shell('svc', r, 'enable'); } });
  }
  await prova('nessun crash e nessun errore della pagina', () => { const g = guasti(adb('logcat', '-d'), vecchio); if (g.length) throw new Error(g.slice(0, 3).join(' | ')); });
  return { versione, webview, esiti, giaQui: false };
}

/** Le righe con cui GitHub mostra errori e avvisi nella pagina del lavoro, che si legge senza accesso; il registro invece lo chiede. */
export function annotazioni({ versione, webview, esiti }) {
  const dato = (t) => t.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A'), titolo = (t) => dato(t).replace(/:/g, '%3A').replace(/,/g, '%2C');
  return esiti.filter((e) => e.perche || /attenzione|rifatta/.test(e.nota ?? '')).map((e) => `::${e.perche ? 'error' : 'notice'} title=${titolo(`${versione}: ${e.titolo}`)}::${dato(`${e.perche ?? e.nota} (WebView ${webview})`)}`);
}
export const riepilogo = ({ versione, webview, esiti }) => { const cella = (t) => t.replace(/[|\n]/g, ' ').replace(/</g, '&lt;'); return `### ${versione}, WebView ${webview}\n\n| | Prova | |\n| --- | --- | --- |\n${esiti.map((e) => `| ${e.perche ? '✖' : '✔'} | ${cella(e.titolo)} | ${cella(e.perche ?? e.nota ?? '')} |`).join('\n')}\n`; };

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const [apk] = process.argv.slice(2), scelta = (n) => process.argv.includes(n), iFoto = process.argv.indexOf('--foto'), foto = iFoto > 0 ? process.argv[iFoto + 1] : null;
  if (!apk || apk.startsWith('--')) { console.error('Uso: node tests/android/telefono.mjs <file.apk> [--vecchio] [--cancella] [--foto cartella]'); process.exit(2); }
  const adb = (...a) => { try { return execFileSync('adb', a.map(String), { encoding: 'utf8', maxBuffer: 64 << 20 }); } catch (e) { throw new Error(`adb ${a.join(' ').slice(0, 80)}: ${`${e.stderr ?? ''}`.trim() || `${e.stdout ?? ''}`.trim() || e.message}`, { cause: e }); } };
  if (foto) mkdirSync(foto, { recursive: true });
  const scatta = (nome) => { if (foto) try { writeFileSync(join(foto, `${nome}.png`), execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 64 << 20 })); } catch (e) { console.log(`  · niente foto «${nome}»: ${e.message.split('\n')[0]}`); } };
  const r = await provaTelefono({ adb, apk, vecchio: scelta('--vecchio'), cancella: scelta('--cancella'), scatta }), male = r.esiti.filter((e) => e.perche).length;
  if (r.giaQui) { console.error('Su questo telefono Smash! è già installata, e questa prova ne cancella i dati. Salva un backup dall’app (Impostazioni › Salva un backup), poi ripeti con --cancella.'); process.exit(2); }
  console.log(`\n${r.esiti.length - male} superate, ${male} fallite su ${r.esiti.length}`);
  if (process.env.GITHUB_ACTIONS) for (const a of annotazioni(r)) console.log(a);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, riepilogo(r));
  process.exit(male ? 1 : 0);
}
