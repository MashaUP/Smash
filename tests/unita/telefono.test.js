// Prova la prova: tests/android/telefono.mjs gira su emulatori veri solo su GitHub, qui guida un telefono finto.
// Le risposte di adb sono scritte a mano secondo la documentazione di Android, salvo dove è detto che sono state viste: dicono che la logica regge, non che un telefono vero risponda così.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { annotazioni, APP, guasti, leggi, provaTelefono, riepilogo } from '../android/telefono.mjs';

const LANCIATORE = 'com.google.android.apps.nexuslauncher', NOSTRA = `${APP}/${APP}.Smash`, riga = (chi, testo) => `12-28 16:05:11.123  5120  5141 ${chi}: ${testo}`;
const SINTASSI = riga('I chromium', '[INFO:CONSOLE(50)] "Uncaught SyntaxError: Unexpected token \'(\'", source: https://localhost/js/suono/motore.js (50)'); // così la scrive Chromium 83, il motore di Android 11
const ALTRA_CADE = [riga('E AndroidRuntime', 'FATAL EXCEPTION: main'), riga('E AndroidRuntime', 'Process: com.google.android.apps.messaging, PID: 900'), riga('E AndroidRuntime', 'java.lang.IllegalStateException: non è affar nostro'), riga('I chromium', '[INFO:CONSOLE(1)] "Uncaught TypeError: x", source: https://www.google.com/a.js (1)')];
const NOI_CADIAMO = [riga('E AndroidRuntime', 'FATAL EXCEPTION: main'), riga('E AndroidRuntime', `Process: ${APP}, PID: 5120`), riga('E AndroidRuntime', 'java.lang.NullPointerException: qui sì')];

/** Un telefono con Smash! e una schermata iniziale. Due comportamenti sono quelli visti sugli emulatori di GitHub il 28/12/2026:
 *  - `blocca` (Android 15): a un certo punto la schermata iniziale si blocca. La finestra di Android ha il fuoco e si prende i tocchi, ma uiautomator descrive ancora Smash!, che sta sotto;
 *  - `lento` (Android 14): la schermata iniziale ci mette tanti ms a tornare, e se intanto Smash! è stata riaperta le passa davanti.
 *  `sordo`: Indietro non fa niente. */
function telefono({ vecchio = false, lento = 200, blocca = '', bloccaChi = LANCIATORE, sordo = false, registro = [], emulatore = true, giaInstallata = false } = {}) {
  const t = { adesso: 0, installata: giaInstallata, davanti: `${LANCIATORE}/.Casa`, poi: null, pagina: 'home', azioni: 0, girato: 0, bloccata: '', volte: 1, file: '', comandi: [], impostazioni: { accelerometer_rotation: '1', user_rotation: 'null', wifi_on: '1', mobile_data: '0' } };
  const pezzo = (nome, x, y) => `<node index="0" text="${nome}" resource-id="" class="android.view.View" package="x" content-desc="" bounds="[${x - 50},${y - 50}][${x + 50},${y + 50}]" />`;
  const disegna = () => {
    const home = pezzo('Home', 100, 2200) + pezzo('Soundboard', 300, 2200), s = t.davanti !== NOSTRA ? pezzo('Gmail', 100, 1900) + pezzo('Home', 500, 1000) : vecchio ? pezzo('Per Smash! serve un «Android System WebView» più recente: aggiornalo dal Play Store, poi riapri l’app.', 500, 900) : t.pagina === 'home' ? home + pezzo('Smash. Tieni premuto per Mega Smash', 500, 700) + pezzo('Pass. Tieni premuto per Mega Pass', 500, 1200) + pezzo(`Statistiche: ${t.azioni} azion${t.azioni === 1 ? 'e' : 'i'}`, 500, 1700) : home + pezzo('Bruh', 200, 600);
    return t.davanti ? `<?xml version='1.0' encoding='UTF-8' standalone='yes' ?><hierarchy rotation="${t.girato}">${s}</hierarchy>` : '';
  };
  const siBlocca = (quando) => { if (blocca && blocca === quando && t.volte-- > 0) t.bloccata = bloccaChi; return !!t.bloccata; };
  const chiusa = (perche) => { if (t.davanti === NOSTRA) { t.poi = { quando: t.adesso + lento, chi: `${LANCIATORE}/.Casa`, perche }; t.davanti = ''; } t.pagina = 'home'; };
  const tocco = (x, y) => { if (siBlocca(y === 2200 && x === 300 ? 'soundboard' : y === 700 ? 'smash' : '') || t.davanti !== NOSTRA) return; if (y === 2200) t.pagina = x === 300 ? 'soundboard' : 'home'; else if (t.pagina === 'home' && (y === 700 || y === 1200)) t.azioni++; };
  const RISPOSTE = {
    getprop: ([k]) => ({ 'ro.build.version.release': '14', 'ro.build.version.sdk': '34', 'ro.kernel.qemu': emulatore ? '1' : '', 'ro.product.manufacturer': 'Google', 'ro.product.model': 'sdk_gphone64_x86_64' })[k] ?? '',
    dumpsys: ([cosa, chi]) => { const f = t.bloccata ? `Application Not Responding: ${t.bloccata}` : t.davanti; return cosa === 'package' ? (chi === 'com.google.android.webview' ? '    versionName=113.0.5672.136\n' : 'Unable to find package') : cosa === 'audio' ? `source: ${APP}` : `  mCurrentFocus=${f ? `Window{a1b2c3 u0 ${f}}` : 'null'}\n`; },
    pm: ([c]) => { if (c === 'list') return t.installata ? `package:${APP}\n` : ''; chiusa(); t.azioni = 0; return 'Success'; },
    am: ([c, chi]) => { if (c === 'start') { t.davanti = NOSTRA; return 'Starting: Intent { cmp=x }\nStatus: ok\nLaunchState: COLD\nTotalTime: 812\nComplete\n'; } if (c === 'force-stop' && chi === APP) chiusa(); else if (c === 'broadcast' || chi === t.bloccata) t.bloccata = ''; return ''; },
    uiautomator: () => { t.file = disegna(); return ''; }, rm: () => { t.file = ''; return ''; }, svc: () => '',
    settings: ([c, , k, v]) => { if (c === 'get') return `${t.impostazioni[k] ?? 'null'}\n`; t.impostazioni[k] = c === 'delete' ? 'null' : v; if (k === 'user_rotation') t.girato = v === '1' ? 1 : 0; return ''; },
    input: ([c, x, y]) => { if (c !== 'keyevent') tocco(Number(x), Number(y)); else if (x === 'KEYCODE_HOME') chiusa(); else if (!siBlocca('indietro') && t.davanti === NOSTRA) { if (t.pagina === 'soundboard') t.pagina = 'home'; else if (!sordo) chiusa(); } return ''; },
  };
  const adb = (...a) => {
    t.adesso += 40; t.comandi.push(a.join(' ')); if (t.poi && t.adesso >= t.poi.quando) { t.davanti = t.poi.chi; t.poi = null; }
    if (a[0] === 'shell') return RISPOSTE[a[1]](a.slice(2)); if (a[0] === 'install') { chiusa(); t.installata = true; return 'Performing Streamed Install\nSuccess\n'; } if (a[0] === 'uninstall') { chiusa(); Object.assign(t, { installata: false, azioni: 0 }); return 'Success'; }
    if (a[0] === 'exec-out') return t.file || 'cat: /sdcard/smash.xml: No such file or directory\n'; return a.includes('-d') ? registro.join('\n') : '';
  };
  return Object.assign(t, { lancia: async (altro = {}) => { const detto = []; const r = await provaTelefono({ adb, apk: 'Smash.apk', vecchio, dici: (x) => detto.push(x), ora: () => t.adesso, aspetta: async (ms) => { t.adesso += ms; }, ...altro }); return { ...r, detto: detto.join('\n'), fallite: r.esiti.filter((e) => e.perche) }; } });
}

test('telefono: quando va tutto bene passano tutte, e alla fine le impostazioni sono quelle di prima', async () => {
  const t = telefono(), prima = { ...t.impostazioni }, r = await t.lancia(); assert.deepEqual(r.fallite, []); assert.equal(r.esiti.length, 13); assert.equal(r.webview, '113.0.5672.136'); assert.deepEqual(t.impostazioni, prima);
  assert.ok(t.comandi.includes('shell svc wifi enable')); assert.ok(!t.comandi.some((c) => c.startsWith('shell svc data')), 'i dati erano già spenti: non vanno accesi'); assert.deepEqual(annotazioni(r), []);
});
test('telefono: un WebView troppo vecchio registra per forza un errore di sintassi, e non è un guasto; su uno recente sì', async () => {
  assert.deepEqual((await telefono({ vecchio: true, registro: [SINTASSI] }).lancia()).fallite, []); assert.match((await telefono({ registro: [SINTASSI] }).lancia()).fallite[0].perche, /SyntaxError.*motore\.js/);
  assert.match((await telefono({ vecchio: true, registro: [SINTASSI, ...NOI_CADIAMO] }).lancia()).fallite[0].perche, /l'app è caduta: java\.lang\.NullPointerException/);
});
test('telefono: se cade un’altra app non è colpa di Smash!', () => { assert.deepEqual(guasti(ALTRA_CADE.join('\n')), []); assert.equal(guasti([...ALTRA_CADE, ...NOI_CADIAMO].join('\n')).length, 1); assert.equal(guasti(riga('E ActivityManager', `ANR in ${APP} (${APP}/.Smash)`)).length, 1); });
test('telefono: una schermata iniziale lenta a tornare non fa fallire niente (Android 14); se Indietro non fa niente, sì', async () => {
  for (const lento of [200, 1500, 6000]) assert.deepEqual((await telefono({ lento }).lancia()).fallite, [], `${lento} ms`); const r = await telefono({ sordo: true }).lancia(); assert.equal(r.fallite.length, 1); assert.match(r.fallite[0].perche, /davanti c'è ancora io\.github\.mashaup\.smash/);
});
test('telefono: se si blocca un’altra app (Android 15) la si chiude e la prova si rifà una volta, coi conti giusti, e resta scritto', async () => {
  for (const blocca of ['soundboard', 'smash', 'indietro']) { const t = telefono({ blocca }), r = await t.lancia(); assert.deepEqual(r.fallite, [], blocca); assert.equal(r.esiti.length, 13); assert.ok(t.comandi.includes(`shell am force-stop ${LANCIATORE}`)); const a = annotazioni(r); assert.equal(a.length, 1); assert.match(a[0], /^::notice title=.*rifatta, si era bloccata un'altra app \(com\.google\.android\.apps\.nexuslauncher\)/); }
});
test('telefono: se si blocca Smash! è un errore, e non si rifà niente', async () => { const t = telefono({ blocca: 'soundboard', bloccaChi: APP }), r = await t.lancia(); assert.match(r.fallite[0].perche, /Android dice «Application Not Responding: io\.github\.mashaup\.smash»/); assert.match(r.fallite[0].titolo, /^Soundboard/); assert.doesNotMatch(r.detto, /La rifaccio/); });
test('telefono: su un telefono vero dove Smash! c’è già non si tocca niente, salvo --cancella', async () => {
  const t = telefono({ emulatore: false, giaInstallata: true }), r = await t.lancia(); assert.equal(r.giaQui, true); assert.ok(!t.comandi.some((c) => /^install|^uninstall|clear|force-stop|settings put|svc/.test(c)));
  const c = telefono({ emulatore: false, giaInstallata: true }), s = await c.lancia({ cancella: true }); assert.deepEqual(s.fallite, []); assert.ok(c.comandi.includes(`uninstall ${APP}`));
});
test('telefono: il motivo di un errore arriva intero nella pagina di GitHub', () => {
  const r = { versione: 'Android 14 (API 34)', webview: '113.0', esiti: [{ titolo: 'si apre', nota: '812 ms' }, { titolo: 'Indietro, poi di nuovo: i conti', perche: 'al 100% | non\ncompare' }] };
  assert.deepEqual(annotazioni(r), ['::error title=Android 14 (API 34)%3A Indietro%2C poi di nuovo%3A i conti::al 100%25 | non%0Acompare (WebView 113.0)']); assert.match(riepilogo(r), /\| ✖ \| Indietro, poi di nuovo: i conti \| al 100% {3}non compare \|/);
});
test('telefono: lo schermo si legge senza i pezzi vuoti', () => { assert.deepEqual(leggi('<node text="Uno &amp; due" content-desc="" bounds="[0,0][100,50]" /><node text="vuoto" bounds="[5,5][5,5]" />'), [{ nome: 'Uno & due', x: 50, y: 25 }]); });
