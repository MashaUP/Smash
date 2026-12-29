// Reazioni: si scrivono con la tastiera delle emoji del telefono, oppure con un tocco sulla barra rapida. Compaiono sulla faccia di chi le manda, volano sullo schermo e restano in un piccolo elenco.
import { app } from '../contesto.js';
import { quandoFu } from '../nucleo/base.js';
import { aggiungi, chiave, prepara, RAPIDE, SEDICI } from '../nucleo/emoji.js';
import { reagisci, rete, suReazione } from '../rete/collegamento.js';
import { avviso } from './avvisi.js';
import { h, ridisegna, ridisegnaSubito } from './disegna.js';
import { apri } from './finestre.js';
import { faccia, icona, interruttore, vuoto } from './pezzi.js';

const SULLA_FACCIA = 2800, IN_VOLO = 12; let scritto = '', acceso = false; const facce = new Map();
suReazione((r) => { facce.set(r.chi, r); setTimeout(() => { if (facce.get(r.chi) === r) { facce.delete(r.chi); ridisegna(); } }, SULLA_FACCIA); });
/** L'emoji che una persona ha appena mandato, se è ancora in vista. */
export const appena = (uid) => facce.get(uid) ?? null;

const nomeDi = (uid) => rete.stanza?.tutte.find((p) => p.id === uid)?.nome ?? '?';
async function manda(testo) {
  const e = await reagisci(testo);
  if (e === 'vuota') avviso('Qui vanno solo le emoji: aprile dalla tastiera.', { chiave: 'reazione' }); else if (e === 'spente') avviso('L’host ha spento le reazioni.', { chiave: 'reazione' }); else if (e === 'rete') avviso('Senza rete le reazioni non partono.', { tipo: 'guaio', chiave: 'reazione' }); else if (e === 'negata') avviso('La reazione non è partita. Riprova.', { tipo: 'guaio', chiave: 'reazione' });
  return e;
}
const rapida = async (e, x) => { const b = e.currentTarget, r = await manda(x); b.classList.remove('scatta', 'aspetta'); void b.offsetWidth; b.classList.add(r === 'fatta' ? 'scatta' : 'aspetta'); };

// ── La barra rapida: ognuno ci mette le sue, qualunque siano ──
const barra = () => app.stato.leggi('online').barra ?? RAPIDE, cambiaBarra = (f) => app.stato.cambia({ online: (o) => ({ ...o, barra: f(o.barra ?? RAPIDE) }) });
function tieni(testo) {
  const prima = barra(), dopo = aggiungi(prima, testo), n = dopo.length - prima.length; if (n) cambiaBarra(() => dopo);
  avviso(n ? `${dopo.slice(-n).join(' ')} ${n === 1 ? 'è' : 'sono'} nella tua barra.` : prima.length >= SEDICI ? `La barra è piena: ne tiene ${SEDICI}. Togline una da «Emoji rapide», nel menu.` : 'Ce l’hai già nella barra.', { tipo: n ? 'bene' : 'info', chiave: 'reazione' }); return n > 0;
}
/** Scegliere le emoji pronte: qualsiasi, dalla tastiera del telefono. Restano su questo dispositivo, per tutte le lobby. */
export function apriBarra() {
  let nuova = ''; void apri({
    titolo: 'Emoji rapide', classe: 'media', corpo: () => { const o = app.stato.leggi('online'), mie = barra(); return [
      h('div', { class: 'scheda' }, interruttore({ nome: 'Mostra le emoji rapide', nota: 'Spente, resta il campo per scriverle', acceso: o.rapide, cambia: (rapide) => app.stato.cambia({ online: (x) => ({ ...x, rapide }) }) })),
      h('form', { class: 'campo', onsubmit: (e) => { e.preventDefault(); if (tieni(nuova)) nuova = ''; ridisegna(); } }, h('span', null, 'Aggiungine una, qualsiasi, dalla tastiera'), h('div', { class: 'aggiungi-emoji' }, h('input', { type: 'text', value: nuova, maxlength: 200, autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', placeholder: '🙂', 'aria-label': 'Emoji da aggiungere', oninput: (e) => { nuova = e.target.value; ridisegnaSubito(); } }), h('button', { class: 'tasto pieno', type: 'submit', disabled: !prepara(nuova).emoji.length }, icona('piu'), 'Aggiungi'))),
      h('div', { class: 'barra-mia', role: 'group', 'aria-label': 'Le tue emoji rapide' }, mie.map((e) => h('button', { chiave: chiave(e), type: 'button', class: 'emoji-mia', 'aria-label': `Togli ${e}`, onclick: () => cambiaBarra((b) => b.filter((x) => x !== e)) }, h('span', null, e), icona('chiudi')))),
      h('p', { class: 'nota' }, mie.length ? 'Tocca un’emoji per toglierla.' : 'La barra è vuota.'), o.barra && h('button', { chiave: 'serie', class: 'tasto', type: 'button', onclick: () => app.stato.cambia({ online: (x) => ({ ...x, barra: null }) }) }, icona('ripristina'), 'Rimetti quelle di partenza')]; },
  });
}

/** La barra in basso: emoji pronte e campo per la tastiera. */
export function Reazioni() {
  if (!rete.stanza.reazioni) return h('p', { chiave: 'reazioni', class: 'reagisci spente' }, icona('muto'), 'L’host ha spento le reazioni');
  const p = prepara(scritto), mie = barra(), rapide = app.stato.leggi('online').rapide && mie.length > 0 && !acceso && !scritto, daTenere = p.emoji.some((e) => !mie.some((x) => chiave(x) === chiave(e)));
  const invia = async (e) => { e.preventDefault(); const campo = e.currentTarget.querySelector('input'); if (!p.emoji.length) { if (scritto.trim()) void manda(scritto); campo.focus(); return; } if (p.troppe) avviso(`Al massimo ${p.emoji.length} emoji per volta: ho mandato le prime.`, { chiave: 'reazione' }); if ((await manda(p.testo)) !== 'presto') { scritto = ''; campo.value = ''; ridisegna(); } };
  return h('form', { chiave: 'reazioni', class: `reagisci ${acceso || scritto ? 'scrive' : ''} ${rapide ? '' : 'intera'}`, 'aria-label': 'Manda una reazione', onsubmit: (e) => void invia(e) },
    rapide && h('div', { chiave: 'rapide', class: 'rapide' }, mie.map((x) => h('button', { chiave: x, type: 'button', class: 'emoji-tasto', 'aria-label': `Manda ${x}`, onclick: (e) => void rapida(e, x) }, x))),
    // Il campo è di testo vero: così si apre la tastiera del telefono, con tutte le sue emoji. Ciò che non è un'emoji si ignora all'invio, senza toccare quello che si sta scrivendo (alcune tastiere si confondono)
    h('input', { chiave: 'campo', type: 'text', class: 'campo-emoji', value: scritto, placeholder: rapide ? 'Altre 🙂' : 'Scrivi un’emoji 🙂', 'aria-label': 'Scrivi una o più emoji, qualsiasi, dalla tastiera', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'send', maxlength: 200, onfocus: () => { acceso = true; ridisegna(); }, onblur: () => { acceso = false; setTimeout(ridisegna, 150); }, oninput: (e) => { scritto = e.target.value; ridisegnaSubito(); } }),
    daTenere && h('button', { chiave: 'tieni', class: 'tondo', type: 'button', 'aria-label': 'Metti nella barra rapida', onpointerdown: (e) => e.preventDefault(), onclick: () => { if (tieni(scritto)) { scritto = ''; ridisegna(); } } }, icona('piu')),
    (acceso || scritto) && h('button', { chiave: 'manda', class: `tondo pieno ${p.emoji.length ? '' : 'vuoto-ora'}`, type: 'submit', 'aria-label': 'Manda la reazione', onpointerdown: (e) => e.preventDefault() /* la tastiera resta aperta: se ne manda un'altra subito */ }, icona('freccia')));
}

/** Due che arrivano insieme non si coprono: ognuna parte dalla corsia dopo, lontana da quella prima. */
let partite = 0; const corsia = (lunga) => { const c = lunga ? [4, 40] : [8, 54, 30, 70]; return c[partite++ % c.length]; };
/** Le emoji che volano: nascono qui, si muovono con il CSS, spariscono da sole. Non prendono mai il dito. */
export const Volo = () => h('div', { chiave: 'volo', class: 'volo', opaco: true, 'aria-hidden': 'true', rif: (el) => suReazione((r) => {
  while (el.childElementCount >= IN_VOLO) el.firstElementChild.remove(); const x = document.createElement('div'), e = document.createElement('span'), n = document.createElement('small'); e.textContent = r.emoji.join(''); n.textContent = nomeDi(r.chi); x.append(e, n); x.style.setProperty('--dove', `${corsia(r.emoji.length > 2) + Math.random() * 6}%`); x.style.setProperty('--storta', `${Math.round(Math.random() * 24 - 12)}deg`); x.className = r.emoji.length > 2 ? 'lunga' : ''; el.append(x); setTimeout(() => x.remove(), 2900);
}) });

export const Feed = () => (rete.reazioni.length ? h('ol', { class: 'feed' }, rete.reazioni.toReversed().map((r) => { const p = rete.stanza.tutte.find((x) => x.id === r.chi); return p && !p.cacciata && h('li', { chiave: r.id }, faccia(p), h('span', { class: 'riga-nome' }, p.nome), h('span', { class: 'emoji-riga' }, r.emoji.join('')), h('time', null, quandoFu(r.q))); })) : vuoto({ icona: 'cuore', titolo: 'Ancora nessuna reazione', testo: 'La prima la mandi tu.' }));
export const pulisciReazioni = () => { scritto = ''; acceso = false; facce.clear(); };
