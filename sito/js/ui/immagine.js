// Il riepilogo in un'immagine, da mandare al gruppo. La disegna il telefono con i colori del tema: non passa da nessun server.
import { numero, quanti } from '../nucleo/base.js';
import { classifica } from '../nucleo/classifiche.js';
import { inScena } from '../nucleo/premi.js';
import { annota } from '../piattaforma/diagnosi.js';
import { salvaFile } from '../piattaforma/piattaforma.js';
import { avviso } from './avvisi.js';
import { h, ridisegna } from './disegna.js';
import { apri } from './finestre.js';
import { ICONE_SUONI } from './icone-suoni.js';
import { icona } from './pezzi.js';

const LARGA = 1080, ALTA = 1920, BASSA = 1350, BORDO = 64, FACCINE = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"';
const TITOLO = { neon: ['italic 900', 'Kanit'], arcade: ['700', 'Jersey'], chiaro: ['800', 'Rubik'], festa: ['400', 'Titan'] };

export async function disegnaRiepilogo(r, { premi, numeri, totali }) {
  const tema = document.documentElement.dataset.tema, stile = getComputedStyle(document.documentElement), col = (n) => stile.getPropertyValue(`--${n}`).trim(), [peso, famiglia] = TITOLO[tema] ?? TITOLO.neon, titolo = (px) => `${peso} ${px}px ${famiglia}, Rubik, sans-serif`, testo = (px, p = 500) => `${p} ${px}px Rubik, ${FACCINE}, sans-serif`;
  await Promise.all([document.fonts.load(titolo(80), 'Smash!'), document.fonts.load(testo(30)), document.fonts.load(testo(30, 700))]).catch(() => {});
  const tela = Object.assign(document.createElement('canvas'), { width: LARGA, height: ALTA }), c = tela.getContext('2d'), largo = LARGA - BORDO * 2; c.textBaseline = 'alphabetic';
  /** Scrive in una riga sola: se non ci sta, prima rimpicciolisce un po', poi taglia. */
  const scrivi = (t, x, y, { font, px, colore = col('testo'), max = largo, allinea = 'left', minimo = 0.72 }) => { let n = px; c.font = font(n); while (n > px * minimo && c.measureText(t).width > max) c.font = font((n -= 1)); if (c.measureText(t).width > max) { const p = [...t]; while (p.length > 1 && c.measureText(`${p.join('')}…`).width > max) p.pop(); t = `${p.join('').trimEnd()}…`; } c.fillStyle = colore; c.textAlign = allinea; c.fillText(t, x, y); return c.measureText(t).width; };
  const riquadro = (x, y, w, a, { fondo = col('pannello'), orlo = col('linea'), spesso = 2 } = {}) => { const raggio = tema === 'arcade' ? 0 : 28; c.beginPath(); c.roundRect(x, y, w, a, raggio); c.fillStyle = fondo; c.fill(); if (spesso) { c.lineWidth = spesso; c.strokeStyle = orlo; c.stroke(); } };
  const segno = (nome, x, y, lato, colore) => { if (nome.startsWith('emoji:')) { c.font = `${lato * 0.86}px ${FACCINE}`; c.textAlign = 'center'; c.fillStyle = colore; c.fillText(nome.slice(6), x + lato / 2, y + lato * 0.84); return; } c.save(); c.translate(x, y); c.scale(lato / 256, lato / 256); c.fillStyle = colore; c.fill(new Path2D(ICONE_SUONI[nome] ?? ICONE_SUONI.note)); c.restore(); };
  const volto = (p, x, y, d) => { c.beginPath(); if (tema === 'arcade') c.rect(x - d / 2, y - d / 2, d, d); else c.arc(x, y, d / 2, 0, Math.PI * 2); c.fillStyle = col(`tinta-${p.colore}`); c.fill(); scrivi([...p.nome][0]?.toLocaleUpperCase('it') ?? '?', x, y + d * 0.17, { font: (n) => testo(n, 700), px: d * 0.46, colore: col('su-tinta'), allinea: 'center' }); };

  c.fillStyle = col('fondo'); c.fillRect(0, 0, LARGA, ALTA);
  // Testata
  let y = 150; const w = scrivi('Smash', BORDO, y, { font: titolo, px: 116, colore: col(tema === 'festa' ? 'smash-testo' : 'smash-luce') }); scrivi('!', BORDO + w + 4, y, { font: titolo, px: 116, colore: col(tema === 'festa' ? 'pass-testo' : 'pass-luce') });
  scrivi(new Date(r.finita).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }), LARGA - BORDO, y - 44, { font: testo, px: 34, colore: col('tenue'), allinea: 'right', max: 480 }); scrivi(`${totali.persone} ${totali.persone === 1 ? 'persona' : 'persone'}`, LARGA - BORDO, y, { font: testo, px: 34, colore: col('tenue'), allinea: 'right', max: 480 });
  y += 78; scrivi(`La serata di ${r.nome}`, BORDO, y, { font: (n) => testo(n, 700), px: 48 });
  // Numeri
  y += 44; const caselle = [['Smash', totali.smash, 'smash-testo'], ['Pass', totali.pass, 'pass-testo'], ['Mega', totali.megaSmash + totali.megaPass, 'testo'], ['Suoni', totali.suoni, 'testo']], q = (largo - 3 * 20) / 4;
  caselle.forEach(([n, v, k], i) => { const x = BORDO + i * (q + 20); riquadro(x, y, q, 158); scrivi(numero(v), x + q / 2, y + 86, { font: titolo, px: 72, colore: col(k), allinea: 'center', max: q - 28, minimo: 0.5 }); scrivi(n, x + q / 2, y + 132, { font: testo, px: 30, colore: col('tenue'), allinea: 'center', max: q - 20 }); }); y += 158 + 40;
  // Podio
  const primi = classifica(r.persone, numeri, 'tutto').filter((x) => x.n > 0).slice(0, 3);
  if (primi.length) {
    const alto = 360, base = y + alto, w3 = (largo - 2 * 20) / 3, posti = primi.length === 1 ? [[0, 1]] : primi.length === 2 ? [[0, 0], [1, 1]] : [[1, 0], [0, 1], [2, 2]], massimo = primi[0].n;
    for (const [i, dove] of posti) { const p = primi[i], x = BORDO + dove * (w3 + 20), a = Math.max(110, 190 * Math.sqrt(p.n / massimo)); riquadro(x, base - a, w3, a, { fondo: col(`tinta-${p.persona.colore}`), spesso: 0 }); volto(p.persona, x + w3 / 2, base - a - 92, 92); scrivi(p.persona.nome, x + w3 / 2, base - a - 16, { font: (n) => testo(n, 700), px: 34, allinea: 'center', max: w3 - 16 }); scrivi(`${p.posto}°`, x + w3 / 2, base - a + 62, { font: titolo, px: 58, colore: col('su-tinta'), allinea: 'center' }); scrivi(quanti(p.n, 'azione', 'azioni'), x + w3 / 2, base - a + 98, { font: testo, px: 28, colore: col('su-tinta'), allinea: 'center', max: w3 - 20 }); }
    y = base + 44;
  }
  // Premi
  const scelti = inScena(premi, 6).reverse(), altezza = 214, meta = (largo - 20) / 2;
  scelti.forEach((p, i) => { const x = BORDO + (i % 2) * (meta + 20), yy = y + Math.floor(i / 2) * (altezza + 20); riquadro(x, yy, meta, altezza); segno(p.icona, x + 24, yy + 24, 64, tema === 'festa' ? col('testo') : col(`tinta-${p.colore}`)); scrivi(p.nome, x + 104, yy + 68, { font: (n) => testo(n, 700), px: 32, max: meta - 124 }); scrivi(p.vincitori.map((v) => v.nome).join(', '), x + 24, yy + 142, { font: titolo, px: 46, max: meta - 48, colore: col('testo') }); scrivi(p.dato, x + 24, yy + 184, { font: testo, px: 25, max: meta - 48, colore: col('tenue') }); });
  y += Math.ceil(scelti.length / 2) * (altezza + 20) + 24;
  // Votazioni, finché c'è posto; poi le emoji e la firma
  for (const p of r.votazioni) { if (y + 96 > ALTA - 190) break; const m = Math.max(0, ...Object.values(p.conti)), chi = p.opzioni.filter((o) => m > 0 && p.conti[o.id] === m).map((o) => o.testo).join(', '); if (!chi) continue; scrivi(p.domanda, BORDO, y + 28, { font: testo, px: 28, colore: col('tenue') }); scrivi(chi, BORDO, y + 74, { font: (n) => testo(n, 700), px: 40 }); y += 104; }
  // Una serata con poco da dire fa un'immagine più corta, non mezza vuota
  const fine = Math.round(Math.min(ALTA, Math.max(BASSA, y + 170)));
  if (r.emoji.length) scrivi(r.emoji.slice(0, 5).map((e) => e.emoji).join(' '), BORDO, fine - 74, { font: (n) => `${n}px ${FACCINE}`, px: 58, max: 560 }); scrivi('mashaup.github.io/Smash', LARGA - BORDO, fine - 78, { font: testo, px: 32, colore: col('tenue'), allinea: 'right', max: 440 });
  const giusta = Object.assign(document.createElement('canvas'), { width: LARGA, height: fine }); giusta.getContext('2d').drawImage(tela, 0, 0);
  return new Promise((ok, no) => giusta.toBlob((b) => (b ? ok(b) : no(new Error('Immagine non creata'))), 'image/png'));
}

/** Fa vedere l'immagine e lascia scegliere: condividerla o salvarla. */
export async function mostraImmagine(r, calcolato) {
  let blob = null, url = null, guasta = false; const nome = `Smash-serata-${new Date(r.finita).toISOString().slice(0, 10)}.png`;
  void apri({
    titolo: 'Immagine della serata', classe: 'media', suChiusura: () => { if (url) URL.revokeObjectURL(url); }, corpo: () => (guasta ? h('p', { class: 'guaio' }, icona('attenzione'), 'Questo browser non riesce a creare l’immagine.') : url ? h('img', { class: 'immagine-serata', src: url, alt: `Riepilogo della serata di ${r.nome}: ${calcolato.premi.slice(0, 6).map((p) => `${p.nome}, ${p.vincitori.map((v) => v.nome).join(' e ')}`).join('; ')}` }) : h('p', { class: 'testo centro' }, 'La disegno…')),
    piede: () => { const file = blob && new File([blob], nome, { type: 'image/png' }), manda = file && navigator.canShare?.({ files: [file] }); return blob && [h('button', { chiave: 'salva', class: `tasto ${manda ? '' : 'pieno'}`, type: 'button', onclick: async () => { try { if (await salvaFile(blob, nome)) avviso('Immagine salvata.', { tipo: 'bene' }); } catch (e) { avviso(e?.message ?? 'Non riesco a salvarla.', { tipo: 'guaio' }); } } }, icona('scarica'), 'Salva'), manda && h('button', { chiave: 'manda', class: 'tasto pieno', type: 'button', onclick: () => void navigator.share({ files: [file], title: 'Smash!' }).catch(() => {}) }, icona('fuori'), 'Condividi')]; },
  });
  try { blob = await disegnaRiepilogo(r, calcolato); url = URL.createObjectURL(blob); } catch (e) { annota('immagine', e); guasta = true; } ridisegna();
}
