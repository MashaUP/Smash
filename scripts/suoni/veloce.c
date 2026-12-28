// Parti pesanti della sintesi: oscillatori senza aliasing, filtro che si muove nel tempo, compressore, limitatore.
// gcc -O3 -march=native -shared -fPIC -o veloce.so veloce.c -lm
#include <math.h>
static double blep(double t, double dt) {
  if (t < dt) { t /= dt; return t + t - t * t - 1; }
  if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
  return 0;
}
// tipo: 0 sega, 1 quadra (con ampiezza d'impulso pw)
void osc(const double *f, double *y, int n, double sr, int tipo, double pw, double fase) {
  double p = fase - floor(fase);
  for (int i = 0; i < n; i++) {
    double dt = f[i] / sr; if (dt > 0.49) dt = 0.49; if (dt < 0) dt = 0;
    if (tipo == 0) y[i] = 2 * p - 1 - blep(p, dt);
    else { double q = p + 1 - pw; q -= floor(q); y[i] = (p < pw ? 1 : -1) + blep(p, dt) - blep(q, dt); }
    p += dt; if (p >= 1) p -= 1;
  }
}
// Filtro a variabili di stato (Zavalishin), con taglio e risonanza che cambiano campione per campione. modo: 0 passa basso, 1 passa banda, 2 passa alto
void svf(const double *x, double *y, const double *fc, const double *q, int n, double sr, int modo) {
  double s1 = 0, s2 = 0;
  for (int i = 0; i < n; i++) {
    double f = fc[i]; if (f > sr * 0.45) f = sr * 0.45; if (f < 5) f = 5;
    double g = tan(M_PI * f / sr), k = 1 / q[i], a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2;
    double v3 = x[i] - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3;
    s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
    y[i] = modo == 0 ? v2 : modo == 1 ? v1 * k : x[i] - k * v1 - v2;
  }
}
void compressore(const double *x, double *y, int n, double sr, double soglia, double rapporto, double attacco, double rilascio, double guadagno) {
  double inv = 0, aa = exp(-1 / (sr * attacco)), ar = exp(-1 / (sr * rilascio)), g = pow(10, guadagno / 20);
  for (int i = 0; i < n; i++) {
    double l = fabs(x[i]); inv = l > inv ? aa * inv + (1 - aa) * l : ar * inv + (1 - ar) * l;
    double db = 20 * log10(inv + 1e-9), over = db - soglia, r = over > 0 ? -over * (1 - 1 / rapporto) : 0;
    y[i] = x[i] * pow(10, r / 20) * g;
  }
}
// Limitatore che guarda avanti di «avanti» campioni: nessun picco oltre il tetto
void limita(const double *x, double *y, int n, double sr, double tetto, int avanti, double rilascio) {
  double g = 1, ar = exp(-1 / (sr * rilascio));
  for (int i = 0; i < n; i++) {
    double m = 0; for (int k = 0; k <= avanti && i + k < n; k++) { double a = fabs(x[i + k]); if (a > m) m = a; }
    double v = m > tetto ? tetto / m : 1; if (v < g) g += (v - g) * (1 - exp(-3.0 / avanti)); else g = ar * g + (1 - ar) * v;
    double u = x[i] * g; y[i] = u > tetto ? tetto : u < -tetto ? -tetto : u;
  }
}
