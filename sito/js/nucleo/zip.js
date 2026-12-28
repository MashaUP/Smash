// Lettura e scrittura di file ZIP, quanto basta per i backup. Si scrive senza comprimere (gli audio lo sono già) e si legge anche compresso.
const TABELLA = new Uint32Array(256).map((_, i) => { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
export function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TABELLA[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

const scrivi = (n, campi) => { const b = new Uint8Array(n), v = new DataView(b.buffer); let q = 0; for (const [byte, x] of campi) { if (byte === 2) v.setUint16(q, x, true); else v.setUint32(q, x, true); q += byte; } return b; };

/** @param {{ nome: string, dati: Uint8Array }[]} file → pezzi da passare a new Blob() */
export function creaZip(file, quando = new Date()) {
  const ora = (quando.getHours() << 11) | (quando.getMinutes() << 5) | (quando.getSeconds() >> 1), giorno = ((quando.getFullYear() - 1980) << 9) | ((quando.getMonth() + 1) << 5) | quando.getDate();
  const pezzi = [], indice = []; let dove = 0, lungo = 0;
  for (const { nome, dati } of file) {
    const n = new TextEncoder().encode(nome), crc = crc32(dati), comune = [[2, 20], [2, 0x800], [2, 0], [2, ora], [2, giorno], [4, crc], [4, dati.length], [4, dati.length], [2, n.length], [2, 0]];
    pezzi.push(scrivi(30, [[4, 0x04034b50], ...comune]), n, dati);
    const voce = scrivi(46, [[4, 0x02014b50], [2, 20], ...comune, [2, 0], [2, 0], [2, 0], [4, 0], [4, dove]]);
    indice.push(voce, n); lungo += voce.length + n.length; dove += 30 + n.length + dati.length;
  }
  return [...pezzi, ...indice, scrivi(22, [[4, 0x06054b50], [2, 0], [2, 0], [2, file.length], [2, file.length], [4, lungo], [4, dove], [2, 0]])];
}

export class ZipNonValido extends Error {}
const no = (t) => { throw new ZipNonValido(t); };

/** Apre uno ZIP senza leggerlo tutto: restituisce i nomi e una funzione per prendere un file alla volta. */
export async function apriZip(blob) {
  const byte = async (da, a) => new Uint8Array(await blob.slice(da, a).arrayBuffer());
  const inizioCoda = Math.max(0, blob.size - 65557), coda = await byte(inizioCoda, blob.size), vc = new DataView(coda.buffer);
  let q = coda.length - 22; while (q >= 0 && vc.getUint32(q, true) !== 0x06054b50) q--;
  if (q < 0) no('Non è un file ZIP, oppure è arrivato a metà.');
  const quanti = vc.getUint16(q + 10, true), lungo = vc.getUint32(q + 12, true), dove = vc.getUint32(q + 16, true);
  if (dove + lungo > blob.size) no('Il file è incompleto.');
  const ind = await byte(dove, dove + lungo), v = new DataView(ind.buffer), voci = new Map(); let p = 0;
  for (let i = 0; i < quanti; i++) {
    if (p + 46 > ind.length || v.getUint32(p, true) !== 0x02014b50) no("L'indice del file è rovinato.");
    const [n, e, c] = [28, 30, 32].map((x) => v.getUint16(p + x, true)), nome = new TextDecoder().decode(ind.subarray(p + 46, p + 46 + n));
    voci.set(nome, { nome, segni: v.getUint16(p + 8, true), metodo: v.getUint16(p + 10, true), crc: v.getUint32(p + 16, true), chiuso: v.getUint32(p + 20, true), aperto: v.getUint32(p + 24, true), dove: v.getUint32(p + 42, true) });
    p += 46 + n + e + c;
  }
  return {
    nomi: [...voci.keys()], misura: (nome) => voci.get(nome)?.aperto ?? 0,
    async leggi(nome, massimo = Infinity) {
      const f = voci.get(nome); if (!f) no(`Nel file manca «${nome}».`);
      if (f.segni & 1) no('Il file è protetto da una password.');
      if (f.aperto > massimo) no(`«${nome}» è troppo grande.`);
      const t = new DataView((await byte(f.dove, f.dove + 30)).buffer); if (t.byteLength < 30 || t.getUint32(0, true) !== 0x04034b50) no('Il file è rovinato.');
      const da = f.dove + 30 + t.getUint16(26, true) + t.getUint16(28, true); let d = await byte(da, da + f.chiuso);
      if (f.metodo === 8) d = await gonfia(d, f.aperto, nome); else if (f.metodo !== 0) no('Lo ZIP usa una compressione che non conosco.');
      if (d.length !== f.aperto || crc32(d) !== f.crc) no(`«${nome}» è rovinato: il codice di controllo non torna.`);
      return d;
    },
  };
}

async function gonfia(d, attesi, nome) {
  if (typeof DecompressionStream === 'undefined') no('Questo browser non apre gli ZIP compressi: usa il file così come l’ha salvato Smash!');
  const r = new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), pezzi = []; let n = 0;
  try { for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > attesi) { await r.cancel(); no(`«${nome}» contiene più di quanto dichiara.`); } pezzi.push(value); } } catch (e) { if (e instanceof ZipNonValido) throw e; no(`«${nome}» è rovinato.`); }
  const y = new Uint8Array(n); let q = 0; for (const p of pezzi) { y.set(p, q); q += p.length; } return y;
}
