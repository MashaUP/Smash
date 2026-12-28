// La Soundboard: pagine che si sfogliano con il dito, pulsanti che suonano, e una modalità per cambiarli.
import { app } from '../contesto.js';
import { MODELLI } from '../nucleo/catalogo.js';
import { nuovoId, quanti } from '../nucleo/base.js';
import * as Board from '../nucleo/soundboard.js';
import { tocco } from '../piattaforma/piattaforma.js';
import { h, ridisegna } from './disegna.js';
import { apri, chiediNome, conferma, menu } from './finestre.js';
import { cambiaBoard, iconaPad, modificaPad, nomePad, nuovoPad, suonaPad } from './pad.js';
import { icona, iconaSuono, rigaTasto, scelta, vuoto } from './pezzi.js';

const vista = { modifica: false, pagina: {}, trascina: null }; let nastro = null, bersaglio = null;
const conf = () => Board.attiva(app.stato.leggi('soundboard'));
const indice = (c) => Math.max(0, c.pagine.findIndex((p) => p.id === (vista.pagina[c.id] ?? c.iniziale)));
export const paginaAperta = () => { const c = conf(); return c.pagine[indice(c)]; };
export const suoniDellaPagina = () => paginaAperta().pulsanti.map((b) => b.suono).filter(Boolean);

// ── Sfogliare ──
function vai(i, { dolce = true } = {}) {
  const c = conf(), n = Math.max(0, Math.min(c.pagine.length - 1, i)); vista.pagina[c.id] = c.pagine[n].id; ridisegna(); if (!nastro) return;
  centra(c.pagine[n].id); bersaglio = n; const calmo = !dolce || matchMedia('(prefers-reduced-motion: reduce)').matches; nastro.scrollTo({ left: n * nastro.clientWidth, behavior: calmo ? 'instant' : 'smooth' }); clearTimeout(vai.timer); vai.timer = setTimeout(() => { bersaglio = null; allinea(); }, calmo ? 60 : 700);
}
/** Tiene in vista la linguetta della pagina aperta. */
function centra(id) { requestAnimationFrame(() => { const l = document.getElementById(`linguetta-${id}`), f = l?.parentElement; if (f) f.scrollTo({ left: l.offsetLeft - (f.clientWidth - l.offsetWidth) / 2, behavior: 'smooth' }); }); }
/** La pagina disegnata e quella salvata devono essere la stessa, anche dopo aver girato il telefono o eliminato una pagina. */
function allinea() { if (!nastro || bersaglio !== null) return; const x = indice(conf()) * nastro.clientWidth; if (Math.abs(nastro.scrollLeft - x) > 2) nastro.scrollTo({ left: x, behavior: 'instant' }); }
function collegaNastro(el) {
  nastro = el; let largo = el.clientWidth; const oss = new ResizeObserver(() => { if (el.clientWidth !== largo) { largo = el.clientWidth; allinea(); } }); oss.observe(el);
  const scorre = () => { if (!largo) return; const i = Math.round(el.scrollLeft / largo), c = conf(); if (bersaglio !== null) { if (i === bersaglio && Math.abs(el.scrollLeft - i * largo) < 2) bersaglio = null; return; } if (c.pagine[i] && i !== indice(c)) { vista.pagina[c.id] = c.pagine[i].id; centra(c.pagine[i].id); ridisegna(); void app.motore.deposito?.preparaTutti(suoniDellaPagina()); } };
  el.addEventListener('scroll', scorre, { passive: true }); requestAnimationFrame(allinea); return () => { oss.disconnect(); if (nastro === el) nastro = null; };
}

// ── Premere ──
// Il dito conta quando si alza, e solo se non è scivolato: così sfogliando non parte niente. Il mouse non sfoglia, quindi suona appena scende.
const dita = new Map(); let toccato = { id: null, ora: 0 }; // l'ultimo pulsante premuto: il «click» che segue la stessa pressione non deve suonare due volte
const giuPad = (e, b) => { if (e.button !== 0 || vista.modifica) return; if (e.pointerType === 'mouse') { toccato = { id: b.id, ora: performance.now() }; suonaPad(conf(), b, e.timeStamp); return; } dita.set(e.pointerId, { b, x: e.clientX, y: e.clientY }); };
const suPad = (e, b) => { const d = dita.get(e.pointerId); dita.delete(e.pointerId); if (!d || d.b.id !== b.id || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 14) return; toccato = { id: b.id, ora: performance.now() }; suonaPad(conf(), b, e.timeStamp); };
const clicPad = (e, b) => { if (vista.modifica) { void modificaPad(conf().id, b.id); return; } if (toccato.id === b.id && performance.now() - toccato.ora < 700) return; suonaPad(conf(), b, e.timeStamp); };

function Pad(c, b, i) {
  const m = app.motore, sue = m.inCorso('board', b.id), una = sue.at(-1), coda = m.inCoda('board').filter((v) => v.chiave === b.id).length, t = vista.trascina, nome = nomePad(b);
  return h('div', { chiave: b.id, class: `cella ${t?.id === b.id ? 'in-volo' : ''} ${t && t.verso === i && t.id !== b.id ? 'arriva' : ''}`, 'data-indice': i }, h('button', {
    type: 'button', class: `pad ${una ? 'suona' : ''} ${b.suono ? '' : 'muto'}`, style: { '--tinta': `var(--tinta-${b.colore})` }, 'data-pad': b.id, 'aria-label': vista.modifica ? `Modifica ${nome}` : `${nome}${b.ripeti ? ', si ripete' : ''}${b.suono ? '' : ', senza suono'}`, 'aria-pressed': b.ripeti && !vista.modifica ? String(sue.length > 0) : null,
    onpointerdown: (e) => giuPad(e, b), onpointerup: (e) => suPad(e, b), onpointercancel: (e) => dita.delete(e.pointerId), onclick: (e) => clicPad(e, b), oncontextmenu: (e) => { if (tocco()) e.preventDefault(); },
  }, una && h('span', { chiave: `avanza-${una.n}`, class: `avanza ${b.ripeti ? 'gira' : ''}`, 'aria-hidden': 'true', style: { '--durata': `${(una.durata ?? 1).toFixed(2)}s` } }), h('span', { class: 'pad-icona' }, iconaSuono(iconaPad(b))), h('span', { class: 'pad-nome' }, nome), b.ripeti && icona('ripeti', 'pad-segno'), coda > 0 && h('span', { chiave: 'coda', class: 'pad-coda' }, coda), !vista.modifica && i < 9 && h('kbd', { chiave: 'tasto', 'aria-hidden': 'true' }, i + 1)),
  vista.modifica && h('button', { chiave: 'maniglia', type: 'button', class: 'maniglia', tabIndex: -1, 'aria-hidden': 'true', onpointerdown: (e) => trascina(e, c, b) }, icona('maniglia')));
}

// ── Trascinare (modalità modifica) ──
function trascina(e, c, b) {
  if (e.button !== 0) return; e.preventDefault(); const man = e.currentTarget, cella = man.closest('.cella'), pad = cella.querySelector('.pad'), r = pad.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top, ombra = pad.cloneNode(true); let orlo = null, dito = e;
  ombra.classList.add('ombra'); ombra.style.width = `${r.width}px`; ombra.style.height = `${r.height}px`; ombra.removeAttribute('data-pad'); document.querySelector('#app').append(ombra); try { man.setPointerCapture(e.pointerId); } catch { /* resta valido finché il dito è sopra */ }
  vista.trascina = { id: b.id, verso: null }; const giro = setInterval(orli, 60);
  const muovi = (ev) => {
    dito = ev; ombra.style.translate = `${ev.clientX - dx}px ${ev.clientY - dy}px`; const pag = nastro?.children[indice(conf())]; if (!pag) return; let vicino = null, d = Infinity;
    for (const el of pag.querySelectorAll('.cella')) { const q = el.getBoundingClientRect(), dist = Math.hypot(ev.clientX - (q.left + q.width / 2), ev.clientY - (q.top + q.height / 2)); if (dist < d) { d = dist; vicino = Number(el.dataset.indice); } }
    if (vista.trascina.verso !== vicino) { vista.trascina.verso = vicino; ridisegna(); }
  };
  function orli() { // sul bordo si cambia pagina, in alto e in basso si scorre
    if (!nastro) return; const q = nastro.getBoundingClientRect(), lato = dito.clientX < q.left + 30 ? -1 : dito.clientX > q.right - 30 ? 1 : 0, pag = nastro.children[indice(conf())];
    if (dito.clientY < q.top + 40) pag?.scrollBy(0, -9); else if (dito.clientY > q.bottom - 40) pag?.scrollBy(0, 9);
    if (!lato) { orlo = null; return; } orlo ??= performance.now(); if (performance.now() - orlo > 650) { orlo = performance.now() + 500; vai(indice(conf()) + lato); }
  }
  const fine = (molla) => { clearInterval(giro); ombra.remove(); man.removeEventListener('pointermove', muovi); man.removeEventListener('pointerup', giu); man.removeEventListener('pointercancel', via); const t = vista.trascina; vista.trascina = null; if (molla) { const p = paginaAperta(); cambiaBoard((x) => Board.spostaPulsante(x, c.id, b.id, p.id, t.verso ?? Infinity)); } ridisegna(); };
  const giu = () => fine(true), via = () => fine(false); man.addEventListener('pointermove', muovi); man.addEventListener('pointerup', giu); man.addEventListener('pointercancel', via); muovi(e); ridisegna();
}

// ── Schermata ──
export function Soundboard() {
  const c = conf(), q = indice(c), m = app.motore, suonano = m.inCorso('board').length + m.inCoda('board').length, pagina = c.pagine[q];
  return h('div', { class: `schermata board misura-${c.misura} ${vista.modifica ? 'modifica' : ''}` },
    h('header', { class: 'testata' }, h('h1', { class: 'titolo-tasto' }, h('button', { class: 'gettone titolo', type: 'button', 'aria-haspopup': 'dialog', 'aria-label': `Soundboard ${c.nome}. Cambia o gestisci`, onclick: apriConfigurazioni }, h('span', null, c.nome), icona('giu', 'fioca'))),
      h('div', { class: 'testata-tasti' }, scelta({ nome: 'misura', etichetta: 'Dimensione dei pulsanti', classe: 'misure', valore: c.misura, opzioni: [['compatta', h('span', { class: 'letto' }, 'Compatta'), misurino(3)], ['normale', h('span', { class: 'letto' }, 'Normale'), misurino(2)], ['grande', h('span', { class: 'letto' }, 'Grande'), misurino(1)]], cambia: (x) => cambiaBoard((s) => Board.misura(s, c.id, x)) }),
        h('button', { class: `tasto piccolo ${vista.modifica ? 'pieno' : ''}`, type: 'button', 'aria-pressed': String(vista.modifica), 'aria-label': vista.modifica ? 'Fine: torna a suonare' : 'Modifica la Soundboard', onclick: () => { vista.modifica = !vista.modifica; ridisegna(); } }, icona(vista.modifica ? 'fatto' : 'matita'), h('span', { class: 'parola-larga' }, vista.modifica ? 'Fine' : 'Modifica')))),
    h('div', { class: 'fila-pagine' }, h('div', { class: 'linguette', role: 'tablist', 'aria-label': 'Pagine' }, c.pagine.map((p, i) => h('button', { chiave: p.id, class: 'linguetta', role: 'tab', type: 'button', id: `linguetta-${p.id}`, 'aria-selected': String(i === q), 'aria-controls': `pagina-${p.id}`, tabIndex: i === q ? 0 : -1, onclick: () => vai(i), onkeydown: (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); vai(i + d); requestAnimationFrame(() => document.querySelector('.linguetta[aria-selected="true"]')?.focus()); } } }, p.nome, c.iniziale === p.id && c.pagine.length > 1 && vista.modifica && icona('stella', 'piccola')))),
      c.pagine.length > 4 && h('button', { chiave: 'tutte', class: 'tondo piccolo', type: 'button', 'aria-label': 'Tutte le pagine', 'aria-haspopup': 'dialog', onclick: () => elencoPagine() }, icona('elenco')),
      vista.modifica && h('button', { chiave: 'pagina', class: 'tondo piccolo', type: 'button', 'aria-label': `Gestisci la pagina ${pagina.nome}`, 'aria-haspopup': 'dialog', onclick: () => gestisciPagina(c, pagina, q) }, icona('altro')), vista.modifica && h('button', { chiave: 'piu', class: 'tondo piccolo', type: 'button', 'aria-label': 'Aggiungi una pagina', onclick: () => void nuovaPagina(c) }, icona('piu'))),
    vista.modifica && h('p', { chiave: 'aiuto', class: 'aiuto-modifica' }, 'Tocca un pulsante per cambiarlo. Trascina i puntini per spostarlo.'),
    h('div', { chiave: `nastro-${c.id}`, class: 'pagine', rif: collegaNastro }, c.pagine.map((p, i) => h('section', { chiave: p.id, class: 'pagina', role: 'tabpanel', id: `pagina-${p.id}`, 'aria-labelledby': `linguetta-${p.id}`, inert: i !== q }, p.pulsanti.length || vista.modifica
      ? h('div', { class: 'griglia' }, p.pulsanti.map((b, k) => Pad(c, b, k)), vista.modifica && h('div', { chiave: 'nuovo', class: 'cella' }, h('button', { class: 'pad nuovo', type: 'button', onclick: () => void nuovoPad(c.id, p.id) }, h('span', { class: 'pad-icona' }, icona('piu')), h('span', { class: 'pad-nome' }, 'Aggiungi'))))
      : vuoto({ icona: 'griglia', titolo: 'Pagina vuota', testo: 'Mettici i suoni dell’app o i tuoi file.', tasto: h('button', { class: 'tasto pieno', type: 'button', onclick: () => void nuovoPad(c.id, p.id) }, icona('piu'), 'Aggiungi un suono') })))),
    h('footer', { class: 'piede-board' }, h('div', { class: 'punti' }, c.pagine.length > 1 && [h('button', { class: 'tondo piccolo piano', type: 'button', 'aria-label': 'Pagina precedente', disabled: q === 0, onclick: () => vai(q - 1) }, icona('sinistra')), c.pagine.length <= 8 ? h('span', { chiave: 'punti', class: 'pallini', 'aria-hidden': 'true' }, c.pagine.map((p, i) => h('i', { chiave: p.id, class: i === q ? 'qui' : '' }))) : null, h('span', { class: 'quale', 'aria-live': 'polite' }, `${q + 1} di ${c.pagine.length}`), h('button', { class: 'tondo piccolo piano', type: 'button', 'aria-label': 'Pagina successiva', disabled: q === c.pagine.length - 1, onclick: () => vai(q + 1) }, icona('destra'))]),
      h('button', { class: `ferma-tutto ${suonano ? 'attivo' : ''}`, type: 'button', 'aria-label': suonano ? `Ferma tutti i suoni della Soundboard, ${suonano} in corso` : 'Ferma tutti i suoni della Soundboard', onclick: () => m.ferma('board') }, icona('stop'), h('span', null, 'Stop'))));
}
const misurino = (n) => h('span', { class: `misurino m${n}`, 'aria-hidden': 'true' }, Array.from({ length: n * n }, (_, i) => h('i', { chiave: i })));

/** Esce dalla modifica: quando si cambia schermata si torna a suonare. */
export function esciDaModifica() { vista.modifica = false; vista.trascina = null; dita.clear(); }
export const inModifica = () => vista.modifica;

/** Tastiera: 1-9 per i pulsanti, frecce per le pagine. */
export function tasto(e) {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { vai(indice(conf()) + (e.key === 'ArrowRight' ? 1 : -1)); return true; }
  const n = /^[1-9]$/.test(e.key) ? Number(e.key) - 1 : -1, b = n >= 0 && !vista.modifica && !e.repeat ? paginaAperta().pulsanti[n] : null; if (!b) return false; suonaPad(conf(), b, e.timeStamp); return true;
}

// ── Pagine ──
async function nuovaPagina(c) { if (c.pagine.length >= Board.LIMITI.pagine) return; const n = await chiediNome({ titolo: 'Nuova pagina', valore: `Pagina ${c.pagine.length + 1}`, cosa: 'Crea' }); if (!n) return; const id = nuovoId(); cambiaBoard((x) => Board.aggiungiPagina(x, c.id, id, n)); vista.pagina[c.id] = id; ridisegna(); requestAnimationFrame(() => vai(conf().pagine.length - 1)); }
function gestisciPagina(c, p, i) {
  const f = (g) => cambiaBoard(g), segui = () => requestAnimationFrame(() => vai(indice(conf()), { dolce: false }));
  void menu({
    titolo: p.nome, voci: [
      { icona: 'matita', nome: 'Rinomina', fai: async () => { const n = await chiediNome({ titolo: 'Rinomina la pagina', valore: p.nome }); if (n) f((x) => Board.rinominaPagina(x, c.id, p.id, n)); } },
      { icona: 'copia', nome: 'Duplica', fai: () => { const id = nuovoId(); f((x) => Board.duplicaPagina(x, c.id, p.id, id)); vista.pagina[c.id] = id; segui(); } },
      { icona: 'sinistra', nome: 'Sposta a sinistra', spento: i === 0, fai: () => { f((x) => Board.spostaPagina(x, c.id, p.id, i - 1)); segui(); } }, { icona: 'destra', nome: 'Sposta a destra', spento: i === c.pagine.length - 1, fai: () => { f((x) => Board.spostaPagina(x, c.id, p.id, i + 1)); segui(); } },
      { icona: 'stella', nome: c.iniziale === p.id ? 'È già la pagina iniziale' : 'Apri sempre da qui', spento: c.iniziale === p.id, fai: () => f((x) => Board.scegliIniziale(x, c.id, p.id)) },
      { icona: 'cestino', nome: 'Elimina la pagina', pericolo: true, fai: async () => { if (p.pulsanti.length && !(await conferma({ titolo: `Eliminare «${p.nome}»?`, testo: `Si ${p.pulsanti.length === 1 ? 'elimina' : 'eliminano'} anche ${quanti(p.pulsanti.length, 'pulsante', 'pulsanti')}. I suoni che hai importato restano nella tua raccolta.`, cosa: 'Elimina' }))) return; f((x) => Board.eliminaPagina(x, c.id, p.id)); vista.pagina[c.id] = conf().pagine[Math.min(i, conf().pagine.length - 1)].id; segui(); } },
    ],
  });
}
function elencoPagine() { void apri({ titolo: 'Pagine', classe: 'piccola', corpo: (chiudi) => h('div', { class: 'menu' }, conf().pagine.map((p, i) => h('button', { chiave: p.id, class: `voce-menu ${i === indice(conf()) ? 'scelta-ora' : ''}`, type: 'button', onclick: () => { chiudi(); vai(i); } }, h('span', null, p.nome), h('small', null, quanti(p.pulsanti.length, 'suono', 'suoni'))))) }); }

// ── Configurazioni ──
function apriConfigurazioni() {
  void apri({
    titolo: 'Le tue Soundboard', classe: 'media', corpo: (chiudi) => {
      const sb = app.stato.leggi('soundboard'), a = Board.attiva(sb);
      return [
        h('div', { class: 'elenco-conf' }, sb.configurazioni.map((c) => h('div', { chiave: c.id, class: `voce ${c.id === a.id ? 'scelta-ora' : ''}` }, h('button', { class: 'voce-tasto', type: 'button', 'aria-current': c.id === a.id ? 'true' : null, onclick: () => { app.motore.ferma('board'); cambiaBoard((x) => Board.scegli(x, c.id)); chiudi(); void app.motore.deposito?.preparaTutti(suoniDellaPagina()); } }, h('span', { class: 'riga-testo' }, h('span', { class: 'riga-nome' }, c.nome), h('span', { class: 'riga-nota' }, `${quanti(c.pagine.length, 'pagina', 'pagine')}, ${quanti(c.pagine.reduce((n, p) => n + p.pulsanti.length, 0), 'suono', 'suoni')}`)), c.id === a.id && icona('fatto')), h('button', { class: 'tondo piano', type: 'button', 'aria-label': `Gestisci ${c.nome}`, 'aria-haspopup': 'dialog', onclick: () => gestisciConf(c, sb.configurazioni.length) }, icona('altro'))))),
        rigaTasto({ icona: 'piu', nome: 'Nuova Soundboard', fai: () => void nuovaConf(chiudi) }),
        h('h3', { class: 'titoletto' }, `Quando premi più suoni in «${a.nome}»`), scelta({ nome: 'insieme', etichetta: 'Più suoni insieme', valore: a.insieme, classe: 'larga', opzioni: [['sovrapponi', 'Insieme'], ['una', 'Uno solo'], ['coda', 'In coda']], cambia: (x) => { app.motore.ferma('board'); cambiaBoard((s) => Board.comeInsieme(s, a.id, x)); } }),
        h('p', { class: 'nota' }, { sovrapponi: 'I suoni si sovrappongono.', una: 'Il suono nuovo interrompe quello di prima.', coda: 'I suoni partono uno dopo l’altro, nell’ordine in cui li premi.' }[a.insieme]),
      ];
    },
  });
}
function gestisciConf(c, quante) {
  void menu({
    titolo: c.nome, voci: [
      { icona: 'matita', nome: 'Rinomina', fai: async () => { const n = await chiediNome({ titolo: 'Rinomina la Soundboard', valore: c.nome }); if (n) cambiaBoard((x) => Board.rinomina(x, c.id, n)); } }, { icona: 'copia', nome: 'Duplica', fai: () => { const id = nuovoId(); cambiaBoard((x) => Board.duplica(x, c.id, id)); } },
      c.modello && { icona: 'ripristina', nome: 'Ripristina com’era', fai: async () => { if (await conferma({ titolo: `Ripristinare «${c.nome}»?`, testo: 'Tornano le pagine, i pulsanti e i colori di partenza. Le modifiche a questa Soundboard si perdono; i suoni che hai importato restano nella tua raccolta.', cosa: 'Ripristina' })) { app.motore.ferma('board'); delete vista.pagina[c.id]; cambiaBoard((x) => Board.ripristina(x, c.id)); } } },
      { icona: 'cestino', nome: 'Elimina', pericolo: true, fai: async () => { if (await conferma({ titolo: `Eliminare «${c.nome}»?`, testo: `Si eliminano le sue pagine e i suoi pulsanti. I suoni che hai importato restano nella tua raccolta.${quante === 1 ? ' Al suo posto ne resta una vuota.' : ''}`, cosa: 'Elimina' })) { app.motore.ferma('board'); cambiaBoard((x) => Board.elimina(x, c.id)); } } },
    ],
  });
}
async function nuovaConf(chiudi) {
  let nome = '', da = ''; const crea = (fine) => { const id = nuovoId(); app.motore.ferma('board'); cambiaBoard((x) => Board.aggiungi(x, { id, modello: da || null, nome })); fine(true); chiudi(); if (!da) { vista.modifica = true; ridisegna(); } };
  await apri({
    titolo: 'Nuova Soundboard', classe: 'piccola', corpo: (fine) => h('form', { id: 'nuova-conf', onsubmit: (e) => { e.preventDefault(); crea(fine); } }, h('label', { class: 'campo' }, h('span', null, 'Nome'), h('input', { type: 'text', autofocus: true, maxlength: Board.LIMITI.nome, value: nome, placeholder: MODELLI[da]?.nome ?? 'La mia Soundboard', autocomplete: 'off', oninput: (e) => { nome = e.target.value; } })), h('p', { class: 'riga-nome' }, 'Parti da'), scelta({ nome: 'modello', etichetta: 'Parti da', valore: da, classe: 'larga', opzioni: [['', 'Vuota'], ...Object.entries(MODELLI).map(([k, x]) => [k, x.nome])], cambia: (x) => { da = x; ridisegna(); } })),
    piede: (fine) => [h('button', { class: 'tasto', type: 'button', onclick: () => fine() }, 'Annulla'), h('button', { class: 'tasto pieno', type: 'submit', form: 'nuova-conf' }, 'Crea')],
  });
}
