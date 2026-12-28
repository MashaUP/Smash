// Gira prima di tutto il resto, così la pagina nasce già con i colori giusti.
try { const t = localStorage.getItem('smash-tema'); document.documentElement.dataset.tema = ['neon', 'arcade', 'chiaro', 'festa'].includes(t) ? t : 'neon'; } catch { document.documentElement.dataset.tema = 'neon'; }
// Un browser troppo vecchio non capisce il resto dell'app e resterebbe fermo sulla scritta iniziale: meglio dire che cosa fare (sintassi antica apposta)
if (!(window.CSS && CSS.supports && CSS.supports('width', '1cqh') && CSS.supports('color', 'color-mix(in srgb, red, blue)') && [].toSorted)) { document.documentElement.dataset.vecchio = 'si'; addEventListener('DOMContentLoaded', function () {
  const p = document.querySelector('.sipario'); if (p) p.textContent = window.SmashAndroid ? 'Per Smash! serve un «Android System WebView» più recente: aggiornalo dal Play Store, poi riapri l’app.' : 'Questo browser è troppo vecchio per Smash!: aggiornalo e riapri la pagina.';
}); }
