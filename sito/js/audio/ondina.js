// L'onda che si muove mentre un suono è in corso. Disegna solo quando serve: a riposo non consuma niente.
export function ondina(tela, motore, { sezione = 'home' } = {}) {
  const ctx = tela.getContext('2d'), calma = matchMedia('(prefers-reduced-motion: reduce)'); let giro = 0, viva = true, barre = [];
  const misura = () => { const r = devicePixelRatio || 1, w = tela.clientWidth, h = tela.clientHeight; if (tela.width !== Math.round(w * r) || tela.height !== Math.round(h * r)) { tela.width = Math.round(w * r); tela.height = Math.round(h * r); } ctx.setTransform(r, 0, 0, r, 0, 0); return [w, h]; };
  const dati = new Uint8Array(1024);
  function disegna() {
    giro = 0; const suona = motore.pronto && motore.inCorso(sezione).some((v) => v.stato === 'suona'), [w, h] = misura(), n = Math.min(41, Math.floor(w / 9) | 1); if (barre.length !== n) barre = Array(n).fill(0);
    if (suona) motore.analisi.getByteTimeDomainData(dati);
    const passo = Math.floor(dati.length / n); let ancora = false;
    for (let i = 0; i < n; i++) {
      let v = 0; if (suona) { for (let k = i * passo; k < (i + 1) * passo; k++) v = Math.max(v, Math.abs(dati[k] - 128) / 128); v = Math.min(1, v * 1.7) * (0.35 + 0.65 * Math.cos(((i - (n - 1) / 2) / n) * Math.PI)); }
      barre[i] = calma.matches ? (suona ? 0.4 * Math.cos(((i - (n - 1) / 2) / n) * Math.PI) : 0) : Math.max(v, barre[i] * 0.8); if (barre[i] > 0.01) ancora = true;
    }
    ctx.clearRect(0, 0, w, h);
    if (ancora || suona) { ctx.fillStyle = getComputedStyle(tela).color; const l = w / n; for (let i = 0; i < n; i++) { const a = Math.max(3, barre[i] * h); ctx.beginPath(); ctx.roundRect(i * l + l / 2 - 2, (h - a) / 2, 4, a, 2); ctx.fill(); } }
    if (viva && (suona || ancora) && !(calma.matches && !suona)) giro = requestAnimationFrame(disegna);
  }
  const via = () => { if (!giro && viva) giro = requestAnimationFrame(disegna); }, smetti = motore.ascolta(via); via();
  return () => { viva = false; smetti(); cancelAnimationFrame(giro); };
}
