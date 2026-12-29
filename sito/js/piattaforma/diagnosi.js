// Report da allegare a una segnalazione. Dice com'è messa l'app, mai che cosa contiene: niente nomi, titoli, file o link.
import { app } from '../contesto.js';
import { SCHEMA } from '../nucleo/schema.js';
import { agg } from './aggiornamenti.js';
import { android, infoAndroid, installata, iOS, spazio } from './piattaforma.js';
import { VERSIONE } from './versione.js';

const errori = [];
/** Tiene gli ultimi 50 errori tecnici, solo in memoria. Gli indirizzi si accorciano al nome del file. */
export function annota(dove, e) { const t = `${e?.name ?? 'Errore'}: ${e?.message ?? e}`.replace(/\b(?:https?|blob|file):\/\/\S+/g, (u) => `…/${u.split('/').pop().split('?')[0].slice(0, 30)}`).slice(0, 200); errori.push(`${new Date().toISOString().slice(11, 19)} ${dove}: ${t}`); if (errori.length > 50) errori.shift(); }
export const quantiErrori = () => errori.length;

export async function report() {
  const s = app.stato, i = s.leggi('impostazioni'), v = s.leggi('voci'), b = s.leggi('soundboard'), m = app.motore.diagnosi(), q = await spazio(), a = infoAndroid(), n = (x) => x.length;
  const righe = [
    `Smash! ${VERSIONE} · ${new Date().toISOString().slice(0, 16)}Z`,
    `Dove: ${android ? `app Android ${a?.versione ?? '?'} (Android API ${a?.sdk ?? '?'}${a?.daPlay ? ', da Play' : ''})` : installata() ? 'PWA installata' : 'sito nel browser'}${iOS ? ', iOS' : ''}`,
    `Browser: ${navigator.userAgent}`,
    `Schermo: ${innerWidth} × ${innerHeight}, densità ${devicePixelRatio}, lingua ${navigator.language}, rete ${navigator.onLine ? 'sì' : 'no'}`,
    `Audio: ${m.stato}, ${m.frequenza ?? '?'} Hz, uscita ${m.uscitaMs ?? '?'} ms, dal tocco al suono ${m.ritardoMs ?? '?'} ms, ${m.suoniPronti} suoni pronti (${m.memoriaMB} MB)`,
    `Impostazioni: tema ${i.tema}, volume ${Math.round(i.volume * 100)}%, suoni ${i.effetti ? 'accesi' : 'spenti'}, vibrazione ${i.vibrazione ? 'sì' : 'no'}, sovrapposizione ${i.insieme}, esclusivo ${i.esclusivo ? 'sì' : 'no'}, Mega ${i.mega ? `${i.soglia} ms` : 'spento'}, pacchetto ${v.pacchetto}, a caso ${v.caso ? 'sì' : 'no'}`,
    `Dati: schema ${SCHEMA}, salvataggio ${s.guasto ?? 'regolare'}, ${n(b.configurazioni)} soundboard, ${n(b.configurazioni.flatMap((c) => c.pagine))} pagine, ${n(b.configurazioni.flatMap((c) => c.pagine.flatMap((p) => p.pulsanti)))} pulsanti, ${n(s.leggi('suoni').elenco)} audio importati, ${n(s.leggi('turni').partite)} partite, ${n(s.leggi('lobby').lobby)} lobby, ${n(s.leggi('online').stanze)} su più telefoni`,
    `Lobby su più telefoni: ${app.online()}`,
    `Spazio: ${q ? `${Math.round(q.usati / 1048576)} MB usati, ${Math.round(q.liberi / 1048576)} MB disponibili` : 'non lo dice'}`,
    `Senza rete: ${android ? 'sì, i file sono nell’app' : agg.prontaSenzaRete ? 'pronta' : agg.errore ? `no (${agg.errore.name})` : 'non ancora'}${agg.inAttesa ? ', versione nuova in attesa' : ''}`,
    `Errori tecnici: ${errori.length ? `\n${errori.join('\n')}` : 'nessuno'}`,
  ];
  return righe.join('\n');
}
