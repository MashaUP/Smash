// Il codice QR per entrare nella lobby (ISO/IEC 18004): testo → quadretti. Correzione d'errore M, cioè si legge anche se ne manca un settimo.
const MASSIMA = 10, RECUPERO = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLOCCHI = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5]; // per versione: parole di correzione in ogni blocco, quanti blocchi
const CENTRI = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
/** Quante parole di otto quadretti ci stanno, tolti i disegni fissi. */
const parole = (v) => { let n = (16 * v + 128) * v + 64; if (v >= 2) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v >= 7) n -= 36; } return n >> 3; };
const capienza = (v) => parole(v) - RECUPERO[v] * BLOCCHI[v];

// ── Correzione d'errore (Reed-Solomon) ──
const per = (a, b) => { let r = 0; for (let i = 7; i >= 0; i--) { r = (r << 1) ^ ((r >> 7) * 0x11d); r ^= ((b >> i) & 1) * a; } return r; };
function divisore(n) { const r = new Array(n - 1).fill(0); r.push(1); let g = 1; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { r[j] = per(r[j], g); if (j + 1 < n) r[j] ^= r[j + 1]; } g = per(g, 2); } return r; }
function resto(dati, d) { const r = d.map(() => 0); for (const b of dati) { const f = b ^ r.shift(); r.push(0); d.forEach((c, i) => { r[i] ^= per(c, f); }); } return r; }

function codifica(byte, v) {
  const bit = [], metti = (x, n) => { for (let i = n - 1; i >= 0; i--) bit.push((x >> i) & 1); }, posto = capienza(v) * 8;
  metti(4, 4); metti(byte.length, v < 10 ? 8 : 16); for (const b of byte) metti(b, 8); metti(0, Math.min(4, posto - bit.length)); metti(0, (8 - (bit.length % 8)) % 8); for (let p = 0xec; bit.length < posto; p ^= 0xec ^ 0x11) metti(p, 8);
  const dati = []; for (let i = 0; i < bit.length; i += 8) dati.push(bit.slice(i, i + 8).reduce((a, x) => (a << 1) | x, 0));
  const nb = BLOCCHI[v], corti = nb - (parole(v) % nb), lungo = Math.floor(parole(v) / nb), d = divisore(RECUPERO[v]), blocchi = []; let k = 0;
  for (let i = 0; i < nb; i++) { const q = dati.slice(k, (k += lungo - RECUPERO[v] + (i < corti ? 0 : 1))); blocchi.push({ q, e: resto(q, d) }); }
  const r = []; for (let i = 0; i <= lungo; i++) for (const b of blocchi) if (i < b.q.length) r.push(b.q[i]); for (let i = 0; i < RECUPERO[v]; i++) for (const b of blocchi) r.push(b.e[i]); return r;
}

const MASCHERE = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => ((x * y) % 2) + ((x * y) % 3), (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2];

/** @param {string} testo @returns {boolean[][]} righe di quadretti, vero = scuro. Senza il bordo bianco, che va lasciato intorno (quattro quadretti). */
export function qr(testo) {
  const byte = [...new TextEncoder().encode(testo)]; let v = 1; while (v <= MASSIMA && byte.length + (v < 10 ? 2 : 3) > capienza(v)) v++; if (v > MASSIMA) throw new Error('Testo troppo lungo per un codice QR');
  const lato = v * 4 + 17, m = Array.from({ length: lato }, () => new Array(lato).fill(false)), fisso = Array.from({ length: lato }, () => new Array(lato).fill(false)), segna = (x, y, s) => { if (x >= 0 && y >= 0 && x < lato && y < lato) { m[y][x] = !!s; fisso[y][x] = true; } };
  // Disegni fissi: le due righe a tratti, i tre occhi, i quadratini di allineamento
  for (let i = 0; i < lato; i++) { segna(6, i, i % 2 === 0); segna(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [lato - 4, 3], [3, lato - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); segna(cx + dx, cy + dy, d !== 2 && d !== 4); }
  const c = CENTRI[v]; c.forEach((x, i) => c.forEach((y, j) => { if ((i === 0 && j === 0) || (i === 0 && j === c.length - 1) || (i === c.length - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) segna(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
  const formato = (quale) => { // il livello M è 0
    let r = quale; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537); const b = ((quale << 10) | r) ^ 0x5412, bit = (i) => (b >> i) & 1;
    for (let i = 0; i <= 5; i++) segna(8, i, bit(i)); segna(8, 7, bit(6)); segna(8, 8, bit(7)); segna(7, 8, bit(8)); for (let i = 9; i < 15; i++) segna(14 - i, 8, bit(i)); for (let i = 0; i < 8; i++) segna(lato - 1 - i, 8, bit(i)); for (let i = 8; i < 15; i++) segna(8, lato - 15 + i, bit(i)); segna(8, lato - 8, true);
  };
  formato(0); if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >> 11) * 0x1f25); const b = (v << 12) | r; for (let i = 0; i < 18; i++) { const x = lato - 11 + (i % 3), y = Math.floor(i / 3); segna(x, y, (b >> i) & 1); segna(y, x, (b >> i) & 1); } }
  // I dati, a serpentina dal basso a destra
  const dati = codifica(byte, v); let i = 0;
  for (let destra = lato - 1; destra >= 1; destra -= 2) { if (destra === 6) destra = 5; for (let k = 0; k < lato; k++) for (let j = 0; j < 2; j++) { const x = destra - j, y = ((destra + 1) & 2) === 0 ? lato - 1 - k : k; if (!fisso[y][x] && i < dati.length * 8) { m[y][x] = ((dati[i >> 3] >> (7 - (i & 7))) & 1) === 1; i++; } } }
  // Otto maschere possibili: si tiene quella che confonde meno la fotocamera
  const gira = (n) => { for (let y = 0; y < lato; y++) for (let x = 0; x < lato; x++) if (!fisso[y][x] && MASCHERE[n](x, y) === 0) m[y][x] = !m[y][x]; }; let scelta = 0, minima = Infinity;
  for (let n = 0; n < 8; n++) { gira(n); formato(n); const p = penalita(m); if (p < minima) { minima = p; scelta = n; } gira(n); }
  gira(scelta); formato(scelta); return m;
}

function penalita(m) {
  const n = m.length; let p = 0, scuri = 0;
  for (const riga of [...m, ...m.map((_, x) => m.map((r) => r[x]))]) { // righe e colonne
    let fila = 0, colore = null; for (const q of riga) { if (q === colore) { fila++; if (fila === 5) p += 3; else if (fila > 5) p++; } else { colore = q; fila = 1; } }
    const t = `0000${riga.map((q) => (q ? 1 : 0)).join('')}0000`; for (const falso of ['10111010000', '00001011101']) for (let i = t.indexOf(falso); i >= 0; i = t.indexOf(falso, i + 1)) p += 40; // sembrerebbe un occhio
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (m[y][x]) scuri++; if (x && y && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x] && m[y][x] === m[y - 1][x - 1]) p += 3; }
  return p + Math.floor(Math.abs((scuri * 100) / (n * n) - 50) / 5) * 10;
}
/** Il disegno come un solo tracciato SVG, una casella per quadretto. */
export const tracciato = (m) => m.map((r, y) => r.map((s, x) => (s ? `M${x} ${y}h1v1h-1z` : '')).join('')).join('');
