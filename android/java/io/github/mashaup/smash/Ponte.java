package io.github.mashaup.smash;

import android.content.Context;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import org.json.JSONException;
import org.json.JSONObject;

/** Ciò che la pagina può chiedere al telefono, e nient'altro. Nella pagina si chiama «SmashAndroid»; la usa solo sito/js/piattaforma/piattaforma.js. */
final class Ponte implements AudioManager.OnAudioFocusChangeListener {
  private final Smash app;
  private final AudioManager audio;
  private final HandlerThread filo = new HandlerThread("smash");
  private final Handler dietro;
  private File provvisorio;
  private OutputStream uscita;

  Ponte(Smash app) { this.app = app; audio = (AudioManager) app.getSystemService(Context.AUDIO_SERVICE); filo.start(); dietro = new Handler(filo.getLooper()); }
  void chiudi() { audio.abandonAudioFocus(this); filo.quitSafely(); }

  @JavascriptInterface public String info() {
    try {
      PackageInfo p = app.getPackageManager().getPackageInfo(app.getPackageName(), 0);
      return new JSONObject().put("versione", p.versionName).put("sdk", Build.VERSION.SDK_INT).put("daPlay", "com.android.vending".equals(app.getPackageManager().getInstallerPackageName(app.getPackageName()))).put("firma", Aggiornamento.firma(app, null)).put("carattere", app.getResources().getConfiguration().fontScale).toString();
    } catch (PackageManager.NameNotFoundException e) { return "{}"; } catch (JSONException e) { return "{}"; }
  }

  // ── Audio degli altri ──
  /** La musica delle altre app si abbassa mentre Smash! suona, oppure si ferma se l'audio è esclusivo. */
  @JavascriptInterface public void chiediFuoco(final boolean esclusivo) {
    dietro.post(new Runnable() { @Override public void run() {
      if (audio.requestAudioFocus(Ponte.this, AudioManager.STREAM_MUSIC, esclusivo ? AudioManager.AUDIOFOCUS_GAIN_TRANSIENT : AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK) != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) fuoco("negato");
    } });
  }
  @JavascriptInterface public void lasciaFuoco() { dietro.post(new Runnable() { @Override public void run() { audio.abandonAudioFocus(Ponte.this); } }); }
  /** Una telefonata o un'altra app vuole l'audio: ci si ferma. Se basta abbassarsi, ci pensa Android. */
  @Override public void onAudioFocusChange(int come) { if (come == AudioManager.AUDIOFOCUS_LOSS || come == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) fuoco("perso"); }
  private void fuoco(String tipo) { try { app.manda("fuoco", new JSONObject().put("tipo", tipo)); } catch (JSONException e) { /* impossibile */ } }

  // ── Salvare un file: la pagina lo passa a pezzi, poi Android chiede dove metterlo ──
  @JavascriptInterface public synchronized boolean salvaInizio() {
    butta(); try { provvisorio = File.createTempFile("salva", null, app.getCacheDir()); uscita = new FileOutputStream(provvisorio); return true; } catch (IOException e) { butta(); return false; }
  }
  @JavascriptInterface public synchronized boolean salvaPezzo(String base64) {
    if (uscita == null) return false; try { uscita.write(Base64.decode(base64, Base64.DEFAULT)); return true; } catch (IOException e) { butta(); return false; } catch (IllegalArgumentException e) { butta(); return false; }
  }
  @JavascriptInterface public synchronized void salvaFine(final String nome, final String tipo) {
    try { if (uscita == null) { salvato("errore"); return; } uscita.close(); uscita = null; } catch (IOException e) { salvato("errore"); return; }
    app.runOnUiThread(new Runnable() { @Override public void run() { app.chiediDove(nome, tipo); } });
  }
  void copiaIn(final Uri dove) {
    dietro.post(new Runnable() { @Override public void run() {
      String esito = "errore"; InputStream da = null; OutputStream a = null;
      try { da = new FileInputStream(provvisorio); a = apriPerScrivere(dove); if (a != null) { byte[] b = new byte[65536]; int n; while ((n = da.read(b)) > 0) a.write(b, 0, n); a.close(); a = null; esito = "fatto"; } }
      catch (IOException e) { /* errore */ } catch (RuntimeException e) { /* il gestore dei file ha rifiutato */ }
      finally { try { if (da != null) da.close(); if (a != null) a.close(); } catch (IOException e) { /* pazienza */ } }
      salvato(esito);
    } });
  }
  /** «wt» svuota il file prima di scriverci: serve se si sovrascrive un backup più grande. Qualche gestore di file non lo conosce. */
  private OutputStream apriPerScrivere(Uri dove) throws IOException { try { return app.getContentResolver().openOutputStream(dove, "wt"); } catch (IOException e) { return app.getContentResolver().openOutputStream(dove, "w"); } catch (RuntimeException e) { return app.getContentResolver().openOutputStream(dove, "w"); } }
  void salvato(String esito) { butta(); try { app.manda("salvato", new JSONObject().put("esito", esito)); } catch (JSONException e) { /* impossibile */ } }
  private synchronized void butta() { try { if (uscita != null) uscita.close(); } catch (IOException e) { /* pazienza */ } uscita = null; if (provvisorio != null) provvisorio.delete(); provvisorio = null; }

  // ── Aspetto, uscita, aggiornamento ──
  @JavascriptInterface public void barre(final String colore, final boolean chiaro) { app.runOnUiThread(new Runnable() { @Override public void run() { try { app.colora(Color.parseColor(colore), chiaro); } catch (IllegalArgumentException e) { /* resta com'era */ } } }); }
  @JavascriptInterface public void esci() { app.runOnUiThread(new Runnable() { @Override public void run() { app.moveTaskToBack(true); } }); }
  @JavascriptInterface public void aggiorna(final String versione) { dietro.post(new Aggiornamento(app, versione)); }
}
