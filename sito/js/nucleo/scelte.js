// Quale suono parte quando si preme? Pacchetto, voce scelta, suono a caso. Smash pesca solo tra gli Smash e Pass solo tra i Pass.
import { PACCHETTI, SUONI } from './catalogo.js';
import { TIPI } from './conteggi.js';

export const eMio = (suono) => typeof suono === 'string' && suono.startsWith('mio:');
export const mio = (id) => `mio:${id}`;
export const idMio = (suono) => suono.slice(4);

const nessuna = () => ({ smash: null, pass: null, megaSmash: null, megaPass: null });
export const iniziali = () => ({ pacchetto: PACCHETTI[0].id, scelte: Object.fromEntries(PACCHETTI.map((p) => [p.id, nessuna()])), mie: { smash: [], pass: [], megaSmash: [], megaPass: [] }, caso: false, esclusi: { smash: [], pass: [] } });

export const pacchetto = (v) => PACCHETTI.find((p) => p.id === v.pacchetto) ?? PACCHETTI[0];
export const diSerie = (v, tipo) => pacchetto(v)[tipo][0];
export const scelto = (v, tipo) => v.scelte[v.pacchetto]?.[tipo] ?? diSerie(v, tipo);

/** Le voci tra cui scegliere, divise per pacchetto; in fondo i suoni aggiunti da chi usa l'app. */
export const gruppi = (v, tipo) => [...PACCHETTI.map((p) => ({ id: p.id, nome: p.nome, suoni: p[tipo] })), { id: 'mie', nome: 'I miei suoni', suoni: v.mie[tipo] }];
export const tutte = (v, tipo) => gruppi(v, tipo).flatMap((g) => g.suoni);
export const nelCaso = (v, tipo) => tutte(v, tipo).filter((s) => !v.esclusi[tipo].includes(s));

/** Pesca un suono diverso da quello di prima, se ce n'è più di uno. */
export function pesca(suoni, prima, dado = Math.random) {
  const altri = suoni.length > 1 ? suoni.filter((s) => s !== prima) : suoni;
  return altri.length ? altri[Math.min(altri.length - 1, Math.floor(dado() * altri.length))] : null;
}
/** Il suono di un'azione. I Mega non si pescano: hanno il loro. */
export function suonoPer(v, tipo, prima = null, dado = Math.random) {
  if (v.caso && (tipo === 'smash' || tipo === 'pass')) { const s = pesca(nelCaso(v, tipo), prima, dado); if (s) return s; }
  return scelto(v, tipo);
}

export const cambiaPacchetto = (v, id) => (v.pacchetto === id || !PACCHETTI.some((p) => p.id === id) ? v : { ...v, pacchetto: id });
/** Ogni pacchetto ricorda le sue scelte: cambiarlo e tornare indietro non fa perdere niente. suono null: la voce di serie. */
export function scegliVoce(v, tipo, suono) {
  if (!TIPI.includes(tipo) || (suono !== null && !tutte(v, tipo).includes(suono))) return v;
  const s = suono === pacchetto(v)[tipo][0] ? null : suono;
  return (v.scelte[v.pacchetto]?.[tipo] ?? null) === s ? v : { ...v, scelte: { ...v.scelte, [v.pacchetto]: { ...nessuna(), ...v.scelte[v.pacchetto], [tipo]: s } } };
}
/** Aggiunge un suono importato alle voci di un tipo e lo sceglie subito. */
export function assegna(v, tipo, suono) {
  if (!TIPI.includes(tipo) || !eMio(suono)) return v;
  return scegliVoce(v.mie[tipo].includes(suono) ? v : { ...v, mie: { ...v.mie, [tipo]: [...v.mie[tipo], suono] } }, tipo, suono);
}
export const accendiCaso = (v, si) => (v.caso === si ? v : { ...v, caso: si });
export function includi(v, tipo, suono, si) {
  const e = v.esclusi[tipo]; if (!e || e.includes(suono) === !si) return v;
  return { ...v, esclusi: { ...v.esclusi, [tipo]: si ? e.filter((s) => s !== suono) : [...e, suono] } };
}

/** Toglie un suono da un tipo solo: dove era scelto torna la voce di serie. */
export function toglida(v, tipo, suono) {
  if (!v.mie[tipo].includes(suono)) return v;
  return {
    ...v, mie: { ...v.mie, [tipo]: v.mie[tipo].filter((s) => s !== suono) },
    scelte: Object.fromEntries(Object.entries(v.scelte).map(([p, s]) => [p, s[tipo] === suono ? { ...s, [tipo]: null } : s])),
    esclusi: v.esclusi[tipo] ? { ...v.esclusi, [tipo]: v.esclusi[tipo].filter((s) => s !== suono) } : v.esclusi,
  };
}
export const senzaSuono = (v, suono) => TIPI.reduce((x, t) => toglida(x, t, suono), v);
export const usi = (v, suono) => TIPI.filter((t) => v.mie[t].includes(suono));
export const nomeSuono = (suono, miei) => (eMio(suono) ? miei.find((m) => mio(m.id) === suono)?.nome : SUONI[suono]?.nome) ?? 'Suono mancante';
