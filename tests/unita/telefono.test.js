// Prova la prova: tests/android/telefono.mjs gira su emulatori veri solo su GitHub, qui guida un telefono finto.
// Le risposte di adb sono scritte secondo la documentazione di Android, non copiate da un telefono: dicono che la logica regge, non che un telefono vero risponda così.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { annotazioni, APP, guasti, leggi, provaTelefono, riepilogo } from '../android/telefono.mjs';

const LANCIATORE = 'com.google.android.apps.nexuslauncher', NOSTRA = `${APP}/${APP}.Smash`, riga = (chi, testo) => `12-28 16:05:11.123  5120  5141 ${chi}: ${testo}`;
const SINTASSI = riga('I chromium', '[INFO:CONSOLE(50)] "Uncaught SyntaxError: Unexpected token \'(\'", source: https://localhost/js/suono/motore.js (50)'); // così la scrive Chromium 83, il motore di Android 11
const ALTRA_CADE = [riga('E AndroidRuntime', 'FATAL EXCEPTION: main'), riga('E AndroidRuntime', 'Process: com.google.android.apps.messaging, PID: 900'), riga('E AndroidRuntime', 'java.lang.IllegalStateException: non è affar nostro'), riga('I chromium', '[INFO:CONSOLE(1)] "Uncaught TypeError: x", source: https://www.google.com/a.js (1)')];
const NOI_CADIAMO = [riga('E AndroidRuntime', 'FATAL EXCEPTION: main'), riga('E AndroidRuntime', `Process: ${APP}, PID: 5120`), riga('E AndroidRuntime', 'java.lang.NullPointerException: qui sì')];

/** Un telefono con Smash! e un lanciatore. `lento`: quanti ms ci mette il lanciatore a prendere il posto dell'app; `finestra`: titolo della finestra che Android apre quando si torna al lanciatore; `sordo`: Indietro non fa niente. */
function telefono({ vecchio = false, lento = 200, finestra = '', sordo = false, registro = [], emulatore = true, giaInstallata = false } = {}) {
  const t = { adesso: 0, installata: giaInstallata, davanti: `${LANCIATORE}/.Casa`, poi: null, pagina: 'home', azioni: 0, girato: 0, titolo: '', file: '', comandi: [], impostazioni: { accelerometer_rotation: '1', user_rotation: 'null', wifi_on: '1', mobile_data: '0' } };
  const pezzo = (nome, id, x, y) => `<node index="0" text="${nome}" resource-id="${id}" class="android.view.View" package="x" content-desc="" bounds="[${x - 50},${y - 50}][${x + 50},${y + 50}]" />`;
  const disegna = () => {
    let s = pezzo('Telefono', '', 100, 1900);
    if (t.davanti === NOSTRA) s = vecchio ? pezzo('Per Smash! serve un «Android System WebView» più recente: aggiornalo dal Play Store, poi riapri l’app.', '', 500, 900) : t.pagina === 'home' ? pezzo('Smash. Tieni premuto per Mega Smash', '', 500, 700) + pezzo('Pass. Tieni premuto per Mega Pass', '', 500, 1200) + pezzo(`Statistiche: ${t.azioni} azion${t.azioni === 1 ? 'e' : 'i'}`, '', 500, 1700) + pezzo('Soundboard', '', 300, 2200) : pezzo('Bruh', '', 200, 600);
    return `<?xml version='1.0' encoding='UTF-8' standalone='yes' ?><hierarchy rotation="${t.girato}">${t.titolo ? pezzo(t.titolo, 'android:id/alertTitle', 500, 900) + pezzo('Close app', 'android:id/aerr_close', 500, 1000) + pezzo('Wait', 'android:id/aerr_wait', 500, 1100) : s}</hierarchy>`;
  };
  const tocco = (x, y, a_lungo) => { if (t.titolo) { if (y === 1100 || y === 1000) t.titolo = ''; return; } if (t.davanti !== NOSTRA) return; if (t.pagina === 'home') { if (y === 700 || y === 1200) t.azioni++; else if (y === 2200) t.pagina = 'soundboard'; } assert.ok(!a_lungo || y === 700); };
  const RISPOSTE = {
    getprop: ([k]) => ({ 'ro.build.version.release': '14', 'ro.build.version.sdk': '34', 'ro.kernel.qemu': emulatore ? '1' : '', 'ro.product.manufacturer': 'Google', 'ro.product.model': 'sdk_gphone64_x86_64' })[k] ?? '',
    dumpsys: ([cosa, chi]) => (cosa === 'package' ? (chi === 'com.google.android.webview' ? '    versionName=113.0.5672.136\n' : 'Unable to find package') : cosa === 'audio' ? `source: ${APP}` : `  mCurrentFocus=null\n  mCurrentFocus=Window{a1b2c3 u0 ${t.titolo ? `Application Not Responding: ${LANCIATORE}` : t.davanti}}\n`),
    pm: ([c]) => { if (c === 'list') return t.installata ? `package:${APP}\n` : ''; Object.assign(t, { azioni: 0, pagina: 'home', davanti: `${LANCIATORE}/.Casa` }); return 'Success'; },
    am: ([c]) => { t.poi = null; if (c === 'start') t.davanti = NOSTRA; else Object.assign(t, { davanti: `${LANCIATORE}/.Casa`, pagina: 'home' }); return 'Status: ok\nTotalTime: 812\n'; },
    uiautomator: () => { t.file = disegna(); return ''; }, rm: () => { t.file = ''; return ''; }, svc: () => '',
    settings: ([c, , k, v]) => { if (c === 'get') return `${t.impostazioni[k] ?? 'null'}\n`; t.impostazioni[k] = c === 'delete' ? 'null' : v; if (k === 'user_rotation') t.girato = v === '1' ? 1 : 0; return ''; },
    input: ([c, x, y, , , ms]) => { if (c === 'keyevent') { if (t.pagina === 'soundboard') t.pagina = 'home'; else if (!sordo) t.poi = { quando: t.adesso + lento, chi: `${LANCIATORE}/.Casa`, titolo: finestra }; } else tocco(Number(x), Number(y), Number(ms) > 0); return ''; },
  };
  const adb = (...a) => {
    t.adesso += 40; t.comandi.push(a.join(' ')); if (t.poi && t.adesso >= t.poi.quando) { t.davanti = t.poi.chi; t.titolo = t.poi.titolo; t.poi = null; }
    if (a[0] === 'shell') return RISPOSTE[a[1]](a.slice(2)); if (a[0] === 'install') { t.installata = true; return 'Performing Streamed Install\nSuccess\n'; } if (a[0] === 'uninstall') { t.installata = false; return 'Success'; }
    if (a[0] === 'exec-out') return t.file || 'cat: /sdcard/smash.xml: No such file or directory\n'; return a.includes('-d') ? registro.join('\n') : '';
  };
  return Object.assign(t, { lancia: async (altro = {}) => { const detto = []; const r = await provaTelefono({ adb, apk: 'Smash-prova.apk', vecchio, dici: (x) => detto.push(x), ora: () => t.adesso, aspetta: async (ms) => { t.adesso += ms; }, ...altro }); return { ...r, detto: detto.join('\n'), fallite: r.esiti.filter((e) => e.perche) }; } });
}

test('telefono: quando va tutto bene passano tutte, e alla fine le impostazioni sono quelle di prima', async () => {
  const t = telefono(), prima = { ...t.impostazioni }, r = await t.lancia(); assert.deepEqual(r.fallite, []); assert.equal(r.esiti.length, 11); assert.equal(r.webview, '113.0.5672.136'); assert.deepEqual(t.impostazioni, prima);
  assert.ok(t.comandi.includes('shell svc wifi enable')); assert.ok(!t.comandi.some((c) => c.startsWith('shell svc data')), 'i dati erano già spenti: non vanno accesi'); assert.deepEqual(annotazioni(r), []);
});
test('telefono: un WebView troppo vecchio registra per forza un errore di sintassi, e non è un guasto; su uno recente sì', async () => {
  assert.deepEqual((await telefono({ vecchio: true, registro: [SINTASSI] }).lancia()).fallite, []); assert.match((await telefono({ registro: [SINTASSI] }).lancia()).fallite[0].perche, /SyntaxError.*motore\.js/);
  assert.match((await telefono({ vecchio: true, registro: [SINTASSI, ...NOI_CADIAMO] }).lancia()).fallite[0].perche, /l'app è caduta: java\.lang\.NullPointerException/);
});
test('telefono: se cade un’altra app non è colpa di Smash!', () => { assert.deepEqual(guasti(ALTRA_CADE.join('\n')), []); assert.equal(guasti([...ALTRA_CADE, ...NOI_CADIAMO].join('\n')).length, 1); assert.equal(guasti(riga('E ActivityManager', `ANR in ${APP} (${APP}/.Smash)`)).length, 1); });
test('telefono: un lanciatore lento a comparire non fa fallire «Indietro»; se Indietro non fa niente, sì', async () => {
  assert.deepEqual((await telefono({ lento: 6000 }).lancia()).fallite, []); const r = await telefono({ sordo: true }).lancia(); assert.equal(r.fallite.length, 1); assert.match(r.fallite[0].perche, /davanti c'è ancora io\.github\.mashaup\.smash/);
});
test('telefono: la finestra su un’altra app bloccata si chiude e si dice; se parla di Smash! è un errore', async () => {
  const altra = await telefono({ finestra: 'Pixel Launcher isn&apos;t responding' }).lancia(); assert.deepEqual(altra.fallite, []); assert.match(altra.detto, /chiudo la finestra: «Pixel Launcher/);
  const nostra = await telefono({ finestra: 'Smash! isn&apos;t responding' }).lancia(); assert.ok(nostra.fallite.length > 0); assert.match(nostra.fallite[0].perche, /Android dice «Smash!/);
});
test('telefono: su un telefono vero dove Smash! c’è già non si tocca niente, salvo --cancella', async () => {
  const t = telefono({ emulatore: false, giaInstallata: true }), r = await t.lancia(); assert.equal(r.giaQui, true); assert.ok(!t.comandi.some((c) => /install|clear|force-stop|settings put|svc/.test(c)));
  const c = telefono({ emulatore: false, giaInstallata: true }), s = await c.lancia({ cancella: true }); assert.deepEqual(s.fallite, []); assert.ok(c.comandi.includes(`uninstall ${APP}`));
});
test('telefono: il motivo di un errore arriva intero nella pagina di GitHub', () => {
  const r = { versione: 'Android 14 (API 34)', webview: '113.0', esiti: [{ titolo: 'si apre', nota: '812 ms' }, { titolo: 'Indietro, poi di nuovo: i conti', perche: 'al 100% | non\ncompare' }] };
  assert.deepEqual(annotazioni(r), ['::error title=Android 14 (API 34)%3A Indietro%2C poi di nuovo%3A i conti::al 100%25 | non%0Acompare (WebView 113.0)']); assert.match(riepilogo(r), /\| ✖ \| Indietro, poi di nuovo: i conti \| al 100% {3}non compare \|/);
});
test('telefono: lo schermo si legge senza i pezzi vuoti', () => { assert.deepEqual(leggi('<node text="Uno &amp; due" content-desc="" resource-id="a:id/b" bounds="[0,0][100,50]" /><node text="vuoto" bounds="[5,5][5,5]" />'), [{ nome: 'Uno & due', id: 'a:id/b', x: 50, y: 25 }]); });
