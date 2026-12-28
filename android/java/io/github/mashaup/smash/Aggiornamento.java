package io.github.mashaup.smash;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.os.Build;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Locale;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Scarica l'APK di una versione dalla sua release su GitHub e lo consegna ad Android, che chiede conferma a chi usa il telefono.
 * Prima controlla quattro cose: l'impronta SHA-256 pubblicata, il nome dell'app, che sia una versione più nuova, e che la firma sia la stessa di quella installata.
 */
final class Aggiornamento implements Runnable {
  private static final String RELEASE = "https://github.com/MashaUP/Smash/releases/download/v";
  private static final int MASSIMO = 100 << 20;
  private final Smash app;
  private final String versione;
  Aggiornamento(Smash app, String versione) { this.app = app; this.versione = versione; }

  private static final class Guaio extends Exception { Guaio(String perche) { super(perche); } }

  @Override public void run() {
    File apk = new File(app.getCacheDir(), "aggiornamento.apk");
    try {
      if (!versione.matches("\\d{1,4}\\.\\d{1,4}\\.\\d{1,4}")) throw new Guaio("Il numero della versione non è valido.");
      String base = RELEASE + versione + "/Smash.apk", impronta = new String(leggi(base + ".sha256"), "UTF-8").trim().toLowerCase(Locale.ROOT); int s = impronta.indexOf(' '); if (s > 0) impronta = impronta.substring(0, s);
      if (!impronta.matches("[0-9a-f]{64}")) throw new Guaio("In questa versione manca l'impronta del file: scaricala dalla pagina della versione.");
      String trovata = scarica(base, apk); fase("controllo", -1, null);
      if (!trovata.equals(impronta)) throw new Guaio("Il file scaricato è rovinato o incompleto: non l'ho installato. Riprova.");
      PackageManager m = app.getPackageManager(); PackageInfo nuovo = m.getPackageArchiveInfo(apk.getPath(), 0), mio = m.getPackageInfo(app.getPackageName(), 0);
      if (nuovo == null || !app.getPackageName().equals(nuovo.packageName)) throw new Guaio("Il file scaricato non è Smash!: non l'ho installato.");
      if (nuovo.versionCode <= mio.versionCode) throw new Guaio("La versione scaricata non è più nuova di questa.");
      String f = firma(app, apk.getPath()), g = firma(app, null);
      if (f == null || g == null) throw new Guaio("Non riesco a controllare la firma del file: scaricalo dalla pagina della versione.");
      if (!f.equals(g)) throw new Guaio("Questa versione è firmata con un'altra chiave, quindi Android non può aggiornarla. Salva un backup, disinstalla l'app, installa la nuova e ripristina il backup.");
      installa(apk); fase("pronto", -1, null);
    } catch (Guaio e) { fase("guaio", -1, e.getMessage()); }
    catch (IOException e) { fase("guaio", -1, "Non riesco a scaricare l'aggiornamento: controlla la connessione e lo spazio libero, poi riprova."); }
    catch (PackageManager.NameNotFoundException e) { fase("guaio", -1, "Non riesco a controllare il file."); }
    catch (NoSuchAlgorithmException e) { fase("guaio", -1, "Non riesco a controllare il file."); }
    catch (RuntimeException e) { fase("guaio", -1, "Android non ha accettato il file."); }
    finally { apk.delete(); }
  }

  private void fase(String nome, int percento, String perche) { try { app.manda("aggiornamento", new JSONObject().put("fase", nome).put("percento", percento).put("perche", perche)); } catch (JSONException e) { /* impossibile */ } }

  // ── Rete ──
  private static HttpURLConnection apri(String indirizzo) throws IOException, Guaio {
    HttpURLConnection c = (HttpURLConnection) new URL(indirizzo).openConnection(); c.setConnectTimeout(15000); c.setReadTimeout(20000); c.setRequestProperty("Accept-Encoding", "identity");
    int r = c.getResponseCode(); URL u = c.getURL(); String h = u.getHost();
    if (!"https".equals(u.getProtocol()) || !(h.equals("github.com") || h.endsWith(".github.com") || h.endsWith(".githubusercontent.com"))) { c.disconnect(); throw new Guaio("L'indirizzo dell'aggiornamento non è di GitHub: mi sono fermato."); }
    if (r != 200) { c.disconnect(); throw new Guaio(r == 404 ? "Per questa versione l'APK non è ancora pronto: riprova tra qualche minuto." : "GitHub ha risposto con un errore (" + r + "). Riprova più tardi."); }
    return c;
  }
  private static byte[] leggi(String indirizzo) throws IOException, Guaio {
    HttpURLConnection c = apri(indirizzo); InputStream da = null;
    try { da = c.getInputStream(); ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[1024]; int n; while ((n = da.read(b)) > 0 && o.size() < 4096) o.write(b, 0, n); return o.toByteArray(); } finally { if (da != null) da.close(); c.disconnect(); }
  }
  private String scarica(String indirizzo, File dove) throws IOException, Guaio, NoSuchAlgorithmException {
    HttpURLConnection c = apri(indirizzo); int tutto = c.getContentLength(), fatto = 0, detto = -1; InputStream da = null; OutputStream a = null;
    if (tutto > MASSIMO) { c.disconnect(); throw new Guaio("Il file è troppo grande per essere Smash!: non l'ho scaricato."); }
    try {
      MessageDigest d = MessageDigest.getInstance("SHA-256"); da = c.getInputStream(); a = new FileOutputStream(dove); byte[] b = new byte[65536]; int n;
      while ((n = da.read(b)) > 0) { a.write(b, 0, n); d.update(b, 0, n); fatto += n; if (fatto > MASSIMO) throw new Guaio("Il file è troppo grande per essere Smash!: non l'ho scaricato."); int p = tutto > 0 ? (int) (fatto * 100L / tutto) : 0; if (p != detto) { detto = p; fase("scarico", p, null); } }
      return esadecimale(d.digest());
    } finally { if (da != null) da.close(); if (a != null) a.close(); c.disconnect(); }
  }

  // ── Firma ──
  /** Impronta del certificato con cui è firmata l'app installata (apk nullo) o un APK. Nulla se non si riesce a leggere. */
  @SuppressWarnings("deprecation") static String firma(Context c, String apk) {
    try {
      PackageManager m = c.getPackageManager(); PackageInfo p = apk == null ? m.getPackageInfo(c.getPackageName(), PackageManager.GET_SIGNATURES) : m.getPackageArchiveInfo(apk, PackageManager.GET_SIGNATURES);
      Signature[] f = p == null ? null : p.signatures; return f == null || f.length != 1 ? null : esadecimale(MessageDigest.getInstance("SHA-256").digest(f[0].toByteArray()));
    } catch (PackageManager.NameNotFoundException e) { return null; } catch (NoSuchAlgorithmException e) { return null; }
  }
  private static String esadecimale(byte[] b) { StringBuilder s = new StringBuilder(); for (byte x : b) s.append(Character.forDigit((x >> 4) & 15, 16)).append(Character.forDigit(x & 15, 16)); return s.toString(); }

  // ── Consegna ad Android ──
  private void installa(File apk) throws IOException {
    PackageInstaller i = app.getPackageManager().getPackageInstaller(); PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL); p.setAppPackageName(app.getPackageName()); p.setSize(apk.length());
    int id = i.createSession(p); PackageInstaller.Session s = i.openSession(id);
    try {
      OutputStream a = s.openWrite("smash", 0, apk.length()); InputStream da = new FileInputStream(apk);
      try { byte[] b = new byte[65536]; int n; while ((n = da.read(b)) > 0) a.write(b, 0, n); s.fsync(a); } finally { a.close(); da.close(); }
      Esito.app = app; int f = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? 1 << 25 : 0); // 1 << 25: FLAG_MUTABLE, Android deve poterci scrivere l'esito
      s.commit(PendingIntent.getBroadcast(app, id, new Intent(app, Esito.class), f).getIntentSender());
    } catch (IOException e) { s.abandon(); throw e; } catch (RuntimeException e) { s.abandon(); throw e; } finally { s.close(); }
  }
}
