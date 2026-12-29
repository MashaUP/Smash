// Service worker: Smash! intera sul dispositivo, una versione alla volta.
//
// Regola: una versione si installa solo se è completa. Ogni file si scarica, si confronta con la sua impronta e si mette da parte; se anche uno solo non torna
// (rete caduta, sito aggiornato a metà), non si installa niente e resta quella di prima. Così non si mescolano mai file di versioni diverse.

/* elenco: scritto da «npm run prepara» */
const VERSIONE = '1.2.0', IMPRONTA = 'cc1d7614', FILE = {
  'css/base.css': 'c90a20bdc7d113b3',
  'css/online.css': '1e2acf02f236475b',
  'css/schermate.css': '03f8e569ed5b7ac7',
  'css/temi.css': 'be328f2c9107dd0d',
  'font/jersey-10.woff2': 'faa31daceaa52631',
  'font/kanit-900-italic.woff2': '05bf6519b5824aba',
  'font/rubik.woff2': '174597b3164a860d',
  'font/titan-one.woff2': '0538e1ed9bd73e78',
  'icone/apple-touch-icon.png': '5ea6a3445a7b6147',
  'icone/coriandoli-tenui.svg': '12549b960d210ae7',
  'icone/coriandoli.svg': '814cfeba0fc06831',
  'icone/icona-192.png': '14054a42e15c551f',
  'icone/icona-512.png': '4fe7c001379bae43',
  'icone/icona-piena-512.png': '41256b22c8a04f60',
  'icone/icona.svg': '0595bb3f3376ddbd',
  'index.html': 'dff69ad1cf15b556',
  'js/audio/deposito.js': '1483b09f7f6b94fa',
  'js/audio/importa.js': 'd3529b8591d1f68c',
  'js/audio/motore.js': '1322023e58493190',
  'js/audio/ondina.js': 'bbf726f3c598dbf9',
  'js/avvio.js': '79bfdc4cb85624c2',
  'js/config.js': '46f5399f683963d3',
  'js/contesto.js': 'a1f67bee19a2a768',
  'js/dati/archivio.js': '7d29ca15d7926690',
  'js/dati/miei-suoni.js': 'd95abdb880770cb1',
  'js/dati/stato.js': 'da81648330690b7f',
  'js/librerie/firebase-app.js': '9558a33dd8eb96cd',
  'js/librerie/firebase-database.js': 'f37794dd26f5ac29',
  'js/nucleo/backup.js': '7b72b3215bcf1de3',
  'js/nucleo/base.js': '0c0025031e2c4791',
  'js/nucleo/catalogo.js': 'cf0e866567a7817d',
  'js/nucleo/classifiche.js': '57dbd9ef4ad22a66',
  'js/nucleo/conteggi.js': '61d85f027d5378d4',
  'js/nucleo/emoji.js': 'a439b7ce676971f3',
  'js/nucleo/lobby.js': '1d8372bbdceb804e',
  'js/nucleo/premi.js': '75674cef7e43caed',
  'js/nucleo/pressione.js': 'de8f38cdbc0b249e',
  'js/nucleo/qr.js': 'cc1387d0517530c0',
  'js/nucleo/riepilogo.js': '91d38a8034b30731',
  'js/nucleo/scelte.js': '8dfa5326bbadcaa6',
  'js/nucleo/schema.js': '7761cd9da1a6dafa',
  'js/nucleo/soundboard.js': 'aa02b8ce013f9fb9',
  'js/nucleo/stanza.js': '7be5c52e3516caec',
  'js/nucleo/suono-file.js': '53ffaf507be4ec1b',
  'js/nucleo/turni.js': 'a0ffa45dfe076a8e',
  'js/nucleo/votazioni.js': 'e6ae257bcd5183de',
  'js/nucleo/zip.js': '1340e5e7937d7be4',
  'js/piattaforma/aggiornamenti.js': '2b304df4d0c9b274',
  'js/piattaforma/collegamenti.js': 'a23847685f723872',
  'js/piattaforma/diagnosi.js': 'd2c29516dc341440',
  'js/piattaforma/installa.js': '387866cd48ca2eaf',
  'js/piattaforma/piattaforma.js': 'c98651be6c0e6120',
  'js/piattaforma/scarica.js': '66b7ffebfc9e019f',
  'js/piattaforma/versione.js': '141aeddc1cb0aaf4',
  'js/rete/collegamento.js': 'fcb92921093e3194',
  'js/rete/identita.js': 'f22989b372d11e8c',
  'js/tema.js': 'c106c3f266f4ab7d',
  'js/ui/aggiornamenti.js': 'c67521ad109faa45',
  'js/ui/avvisi.js': '70fc49e013e71e10',
  'js/ui/azioni.js': 'a13392ed4f9518e7',
  'js/ui/classifiche.js': '63bc0502db315bb5',
  'js/ui/disegna.js': 'bb793a5720a14f10',
  'js/ui/finestre.js': '2e2c550fb8ed4a55',
  'js/ui/gioco-lobby.js': '1868de08b911818d',
  'js/ui/gioco-turni.js': 'ad17ab5e45cdbfe5',
  'js/ui/gruppo.js': '3321b8ec6ae9a38a',
  'js/ui/home.js': '45e1d3dbd40b16c1',
  'js/ui/icone-suoni.js': '8b0f23ea9c8f5f76',
  'js/ui/icone.js': 'e7508436662a7ccf',
  'js/ui/immagine.js': 'efed9e10857f3973',
  'js/ui/importa.js': 'c60c9ff31e3e1f33',
  'js/ui/impostazioni.js': '1fb9733daff052ef',
  'js/ui/online-finale.js': '3dcb3cf2d511b599',
  'js/ui/online-ingresso.js': '4ce4e8d0565a6e43',
  'js/ui/online-reazioni.js': 'aec4a15a66825c3b',
  'js/ui/online-voti.js': '6542acb4e68f5ae1',
  'js/ui/online.js': '4379fd6de978fe54',
  'js/ui/pad.js': 'c7feb571fb05af3f',
  'js/ui/persone.js': '61053e4fd335d5aa',
  'js/ui/pezzi.js': 'b78c653669c33bad',
  'js/ui/raccolta.js': 'bd817e05997e9bfb',
  'js/ui/rotte.js': 'e2c11fdd50326941',
  'js/ui/scarica.js': 'fa08a9670faab026',
  'js/ui/scegli-suono.js': '64d1dac60889723d',
  'js/ui/soundboard.js': 'c84e20c20dc7c68e',
  'js/ui/tastone.js': 'bf85e9e780edf8ed',
  'js/ui/voci.js': 'be81fd65459296d1',
  'licenze.txt': '8bad52fc6dd2a5bb',
  'manifest.webmanifest': 'd7a9af32736c01bc',
  'suoni/applausi.mp3': 'a29410c0fa452c67',
  'suoni/arbitro.mp3': '0958c21289a015d2',
  'suoni/base-8bit.mp3': 'bd6592f014ab1622',
  'suoni/base-festa.mp3': '13e624e878dd754d',
  'suoni/base-quiz.mp3': '4e991d83e5dc660d',
  'suoni/base-relax.mp3': '0170dd856e09a6c7',
  'suoni/battuta.mp3': '23efd541e5d73f67',
  'suoni/boing.mp3': '402e8eabc10ee8b4',
  'suoni/bonk.mp3': 'b80f5d1762b2ee2d',
  'suoni/boom.mp3': '019690a9b48e51b6',
  'suoni/bruh.mp3': '01558e0310309454',
  'suoni/campanella.mp3': 'a05f4216c27842f5',
  'suoni/conto.mp3': '3599b91b45f8ea3c',
  'suoni/coulisse.mp3': '41215664ae34ba6f',
  'suoni/fail.mp3': '4d34bcb5f3d1d313',
  'suoni/fruscio.mp3': 'dd7f0bddcc167059',
  'suoni/game-over.mp3': '822fdd4174a6157f',
  'suoni/giusto.mp3': 'b29945e91060f5ad',
  'suoni/grattata.mp3': '619a14132ee3c347',
  'suoni/grilli.mp3': 'feed4c4e130a1f14',
  'suoni/mega-pass-arcade.mp3': '6bce53040c10683d',
  'suoni/mega-pass-classic.mp3': '0918e8904b49fd9e',
  'suoni/mega-pass-meme.mp3': '7e3e080771573024',
  'suoni/mega-smash-arcade.mp3': '91f34f2627061eeb',
  'suoni/mega-smash-classic.mp3': 'c7341ab6b947605f',
  'suoni/mega-smash-meme.mp3': 'df2db3156c695d71',
  'suoni/papera.mp3': '5efeaa6da4633d82',
  'suoni/pass-annunciatore.mp3': 'e2bb02cc33c2ba89',
  'suoni/pass-chip.mp3': 'fd72d77153dec79a',
  'suoni/pass-distorta.mp3': '994b6a336de7b120',
  'suoni/pass-eco.mp3': '38ed1fa22fcae1c0',
  'suoni/pass-esagerata.mp3': 'be9e00e18db1255b',
  'suoni/pass-gruppo.mp3': 'aaee431785f24715',
  'suoni/pass-lei.mp3': '911327da93a8b9a8',
  'suoni/pass-lui.mp3': '4396038c10d8f0d2',
  'suoni/pass-profonda.mp3': 'f159fa3a6e9e5f4b',
  'suoni/pass-robot.mp3': '48808a6510ad78c7',
  'suoni/pass-scoiattolo.mp3': 'fa3ae8da7153e44e',
  'suoni/pernacchia.mp3': '13b77ae90b3954f2',
  'suoni/pop.mp3': 'b6d0498555119a0c',
  'suoni/risate.mp3': '4862b56c5c6a15c0',
  'suoni/rullo.mp3': '61eb5a35867e0cca',
  'suoni/sbagliato.mp3': '9b2b0dbfa4e54464',
  'suoni/smash-annunciatore.mp3': '0b9f045e6b5a3501',
  'suoni/smash-chip.mp3': '8811224141d5a387',
  'suoni/smash-distorta.mp3': '2508b3baf4f9fe67',
  'suoni/smash-eco.mp3': '8061fdb64c490c01',
  'suoni/smash-esagerata.mp3': 'dbbe26dd941f4b67',
  'suoni/smash-gruppo.mp3': '72eb1554fec3adbb',
  'suoni/smash-lei.mp3': 'd1d38909de556f91',
  'suoni/smash-lui.mp3': '1b995c041aa78f1a',
  'suoni/smash-profonda.mp3': 'd3cd28513f69148b',
  'suoni/smash-robot.mp3': '2f4bb95ba66f1caf',
  'suoni/smash-scoiattolo.mp3': '79ec0a664658a154',
  'suoni/suspense.mp3': 'cad04de2f6596341',
  'suoni/tada.mp3': 'b40bdb1dc26b8913',
  'suoni/trombetta.mp3': '7d1a6248fbdeb3fd',
  'suoni/uuuh.mp3': '1d76758d5fef6bde',
  'suoni/vittoria.mp3': '7e2793d81ece4375',
  'suoni/wow.mp3': 'c7d58cabb33215a7',
};
/* /elenco */
const DEPOSITO = `smash-${VERSIONE}-${IMPRONTA}`, ELENCO = '__elenco';

self.addEventListener('install', (e) => e.waitUntil(prepara()));
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const n of await caches.keys()) if (n.startsWith('smash-') && n !== DEPOSITO) await caches.delete(n); await self.clients.claim(); })()));
self.addEventListener('message', (e) => { if (e.data?.tipo === 'passa') void self.skipWaiting(); });

const impronta = async (b) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', b)), (x) => x.toString(16).padStart(2, '0')).join('').slice(0, 16);
const chiave = (f) => new URL(f, self.registration.scope).href;

async function prepara() {
  const nuovo = await caches.open(DEPOSITO), vecchi = (await caches.keys()).filter((n) => n.startsWith('smash-') && n !== DEPOSITO), giaQui = new Map();
  for (const n of vecchi) { const c = await caches.open(n), r = await c.match(chiave(ELENCO)); if (r) for (const [f, h] of Object.entries(await r.json())) giaQui.set(h, [c, f]); }
  const coda = Object.entries(FILE);
  const uno = async () => {
    for (let x; (x = coda.pop());) {
      const [f, h] = x; if (await nuovo.match(chiave(f))) continue; // un'installazione interrotta riprende da dove era arrivata
      const c = giaQui.get(h), copia = c && (await c[0].match(chiave(c[1]))); if (copia) { await nuovo.put(chiave(f), copia); continue; } // non è cambiato: niente da scaricare
      await nuovo.put(chiave(f), await scarica(f, h));
    }
  };
  try { await Promise.all(Array.from({ length: 6 }, uno)); } catch (e) { coda.length = 0; throw e; }
  await nuovo.put(chiave(ELENCO), new Response(JSON.stringify(FILE), { headers: { 'content-type': 'application/json' } }));
}

/** Prima la copia normale; se è quella vecchia rimasta in una cache lungo la strada, un indirizzo che quella cache non conosce. */
async function scarica(f, h) {
  for (const u of [f, `${f}?v=${h}`]) {
    const r = await fetch(new Request(chiave(u), { cache: 'no-cache' })); if (!r.ok) continue;
    const b = await r.arrayBuffer(); if ((await impronta(b)) === h) return new Response(b, { headers: { 'content-type': r.headers.get('content-type') ?? 'application/octet-stream', 'content-length': String(b.byteLength) } });
  }
  throw new Error(`${f}: non è quello di questa versione`);
}

self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url), base = new URL(self.registration.scope); if (r.method !== 'GET' || u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  let f = decodeURIComponent(u.pathname.slice(base.pathname.length)); if (r.mode === 'navigate' || f === '') f = 'index.html'; if (!Object.hasOwn(FILE, f)) return;
  e.respondWith((async () => (await (await caches.open(DEPOSITO)).match(chiave(f))) ?? scarica(f, FILE[f]).catch(() => fetch(r)))());
});
