// Soundboard: configurazioni → pagine → pulsanti. Ogni funzione prende lo stato e restituisce quello nuovo, senza toccare il vecchio.
// Gli identificativi nuovi arrivano da fuori: la stessa modifica, rifatta sui dati salvati, deve dare lo stesso risultato.
import { cambiaIn, sposta, testoPulito } from './base.js';
import { MODELLI } from './catalogo.js';

export const MISURE = ['compatta', 'normale', 'grande'];
export const INSIEME = ['sovrapponi', 'una', 'coda'];
export const COLORI = 10;
export const LIMITI = { configurazioni: 40, pagine: 40, pulsanti: 200, nome: 24 };

const copia = (id, p, i) => ({ ...p, id: `${id}-${i}` });

/** Costruisce una configurazione da un modello pronto, oppure vuota. */
export function nuovaConfigurazione(id, modello = null, nome = '') {
  const m = MODELLI[modello];
  const pagine = m
    ? m.pagine.map((p, i) => ({ id: `${id}-p${i}`, nome: p.nome, pulsanti: p.pulsanti.map(([suono, colore, ripeti], k) => pulsanteOriginale(`${id}-p${i}-${k}`, suono, colore, !!ripeti)) }))
    : [{ id: `${id}-p0`, nome: 'Pagina 1', pulsanti: [] }];
  return { id, nome: testoPulito(nome, LIMITI.nome) || m?.nome || 'La mia Soundboard', modello: m ? modello : null, misura: 'normale', insieme: 'sovrapponi', iniziale: pagine[0].id, pagine };
}

/** Nome e icona non si scrivono finché sono quelli del catalogo: nome e icona null vogliono dire «quelli del suono». */
export const pulsanteOriginale = (id, suono, colore = 0, ripeti = false) => ({ id, nome: null, icona: null, colore, suono, originale: suono, ripeti });

export const iniziale = () => ({ attiva: 'meme', configurazioni: [nuovaConfigurazione('meme', 'meme'), nuovaConfigurazione('music', 'music')] });

export const attiva = (sb) => sb.configurazioni.find((c) => c.id === sb.attiva) ?? sb.configurazioni[0];
export const paginaIniziale = (c) => c.pagine.find((p) => p.id === c.iniziale) ?? c.pagine[0];
export const trova = (sb, id) => { for (const c of sb.configurazioni) for (const p of c.pagine) for (const [i, b] of p.pulsanti.entries()) if (b.id === id) return { configurazione: c, pagina: p, pulsante: b, indice: i }; return null; };

const conConf = (sb, id, f) => { const configurazioni = cambiaIn(sb.configurazioni, id, f); return configurazioni === sb.configurazioni ? sb : { ...sb, configurazioni }; };
const conPagine = (sb, conf, f) => conConf(sb, conf, (c) => { const pagine = f(c.pagine); return pagine === c.pagine ? c : { ...c, pagine, iniziale: pagine.some((p) => p.id === c.iniziale) ? c.iniziale : pagine[0].id }; });
const conPagina = (sb, conf, pag, f) => conPagine(sb, conf, (pp) => cambiaIn(pp, pag, f));

// ── Configurazioni ──
export const scegli = (sb, id) => (sb.attiva === id || !sb.configurazioni.some((c) => c.id === id) ? sb : { ...sb, attiva: id });

export function aggiungi(sb, { id, modello = null, nome = '' }) {
  if (sb.configurazioni.length >= LIMITI.configurazioni || sb.configurazioni.some((c) => c.id === id)) return sb;
  return { ...sb, attiva: id, configurazioni: [...sb.configurazioni, nuovaConfigurazione(id, modello, nome)] };
}

export function duplica(sb, conf, id) {
  const i = sb.configurazioni.findIndex((c) => c.id === conf);
  if (i < 0 || sb.configurazioni.length >= LIMITI.configurazioni || sb.configurazioni.some((c) => c.id === id)) return sb;
  const c = sb.configurazioni[i], pagine = c.pagine.map((p, k) => ({ ...p, id: `${id}-p${k}`, pulsanti: p.pulsanti.map((b, j) => copia(`${id}-p${k}`, b, j)) }));
  const nuova = { ...c, id, nome: testoPulito(`${c.nome.slice(0, LIMITI.nome - 6)} copia`, LIMITI.nome), modello: null, pagine, iniziale: pagine[Math.max(0, c.pagine.findIndex((p) => p.id === c.iniziale))].id };
  return { ...sb, attiva: id, configurazioni: [...sb.configurazioni.slice(0, i + 1), nuova, ...sb.configurazioni.slice(i + 1)] };
}

/** L'ultima configurazione non si elimina: al suo posto ne resta una vuota. */
export function elimina(sb, conf) {
  const i = sb.configurazioni.findIndex((c) => c.id === conf);
  if (i < 0) return sb;
  const configurazioni = sb.configurazioni.filter((c) => c.id !== conf);
  if (!configurazioni.length) configurazioni.push(nuovaConfigurazione(`${conf}-v`));
  return { attiva: sb.attiva === conf ? configurazioni[Math.min(i, configurazioni.length - 1)].id : sb.attiva, configurazioni };
}

export const rinomina = (sb, conf, nome) => { const n = testoPulito(nome, LIMITI.nome); return n ? conConf(sb, conf, (c) => (c.nome === n ? c : { ...c, nome: n })) : sb; };
export const misura = (sb, conf, m) => (MISURE.includes(m) ? conConf(sb, conf, (c) => (c.misura === m ? c : { ...c, misura: m })) : sb);
export const comeInsieme = (sb, conf, m) => (INSIEME.includes(m) ? conConf(sb, conf, (c) => (c.insieme === m ? c : { ...c, insieme: m })) : sb);

/** Rimette i pulsanti, le pagine e le impostazioni di serie di una configurazione pronta. Il nome che le hai dato resta. */
export const ripristina = (sb, conf) => conConf(sb, conf, (c) => (c.modello ? { ...nuovaConfigurazione(c.id, c.modello), nome: c.nome } : c));

// ── Pagine ──
export const aggiungiPagina = (sb, conf, id, nome = '') => conPagine(sb, conf, (pp) => (pp.length >= LIMITI.pagine || pp.some((p) => p.id === id) ? pp : [...pp, { id, nome: testoPulito(nome, LIMITI.nome) || `Pagina ${pp.length + 1}`, pulsanti: [] }]));
export const rinominaPagina = (sb, conf, pag, nome) => { const n = testoPulito(nome, LIMITI.nome); return n ? conPagina(sb, conf, pag, (p) => (p.nome === n ? p : { ...p, nome: n })) : sb; };
export const spostaPagina = (sb, conf, pag, verso) => conPagine(sb, conf, (pp) => sposta(pp, pp.findIndex((p) => p.id === pag), verso));
export const eliminaPagina = (sb, conf, pag) => conPagine(sb, conf, (pp) => { if (!pp.some((p) => p.id === pag)) return pp; const r = pp.filter((p) => p.id !== pag); return r.length ? r : [{ id: `${pag}-v`, nome: 'Pagina 1', pulsanti: [] }]; });
export const scegliIniziale = (sb, conf, pag) => conConf(sb, conf, (c) => (c.iniziale === pag || !c.pagine.some((p) => p.id === pag) ? c : { ...c, iniziale: pag }));
export const duplicaPagina = (sb, conf, pag, id) => conPagine(sb, conf, (pp) => {
  const i = pp.findIndex((p) => p.id === pag);
  if (i < 0 || pp.length >= LIMITI.pagine || pp.some((p) => p.id === id)) return pp;
  return [...pp.slice(0, i + 1), { id, nome: testoPulito(`${pp[i].nome.slice(0, LIMITI.nome - 6)} copia`, LIMITI.nome), pulsanti: pp[i].pulsanti.map((b, k) => copia(id, b, k)) }, ...pp.slice(i + 1)];
});

// ── Pulsanti ──
export const aggiungiPulsante = (sb, conf, pag, b) => conPagina(sb, conf, pag, (p) => (p.pulsanti.length >= LIMITI.pulsanti || p.pulsanti.some((x) => x.id === b.id) ? p : { ...p, pulsanti: [...p.pulsanti, b] }));

export function cambiaPulsante(sb, conf, id, modifiche) {
  return conPagine(sb, conf, (pp) => { let t = false; const r = pp.map((p) => { const pulsanti = cambiaIn(p.pulsanti, id, (b) => ({ ...b, ...modifiche, id: b.id, originale: b.originale })); if (pulsanti === p.pulsanti) return p; t = true; return { ...p, pulsanti }; }); return t ? r : pp; });
}

export const eliminaPulsante = (sb, conf, id) => conPagine(sb, conf, (pp) => (pp.some((p) => p.pulsanti.some((b) => b.id === id)) ? pp.map((p) => ({ ...p, pulsanti: p.pulsanti.filter((b) => b.id !== id) })) : pp));

/** Sposta un pulsante dentro la sua pagina o in un'altra. indice: la posizione che deve avere alla fine. */
export function spostaPulsante(sb, conf, id, pagVerso, indice = Infinity) {
  return conPagine(sb, conf, (pp) => {
    const da = pp.find((p) => p.pulsanti.some((b) => b.id === id)), verso = pp.find((p) => p.id === pagVerso);
    if (!da || !verso) return pp;
    if (da === verso) { const pulsanti = sposta(da.pulsanti, da.pulsanti.findIndex((b) => b.id === id), indice); return pulsanti === da.pulsanti ? pp : pp.map((p) => (p === da ? { ...p, pulsanti } : p)); }
    if (verso.pulsanti.length >= LIMITI.pulsanti) return pp;
    const b = da.pulsanti.find((x) => x.id === id), dove = Math.min(indice, verso.pulsanti.length);
    return pp.map((p) => (p === da ? { ...p, pulsanti: p.pulsanti.filter((x) => x !== b) } : p === verso ? { ...p, pulsanti: [...p.pulsanti.slice(0, dove), b, ...p.pulsanti.slice(dove)] } : p));
  });
}

// ── Audio ──
export const usi = (sb, suono) => sb.configurazioni.flatMap((c) => c.pagine.flatMap((p) => p.pulsanti.filter((b) => b.suono === suono).map((b) => ({ configurazione: c, pagina: p, pulsante: b }))));

/** Un audio sta per sparire: chi lo usava torna al suo suono originale o, se non l'ha, resta senza suono e lo dice. */
export function senzaSuono(sb, suono) {
  if (!usi(sb, suono).length) return sb;
  return { ...sb, configurazioni: sb.configurazioni.map((c) => ({ ...c, pagine: c.pagine.map((p) => ({ ...p, pulsanti: p.pulsanti.map((b) => (b.suono === suono ? { ...b, suono: b.originale } : b)) })) })) };
}
