package io.github.mashaup.smash;

import android.content.Intent;
import android.net.Uri;
import java.io.File;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONObject;

/** Al posto della schermata vera: tiene nota di ciò che il codice in prova le chiede. */
public class Smash extends android.content.Context {
  final List<String> detti = new ArrayList<>(); final android.content.pm.PackageManager pacchetti = new android.content.pm.PackageManager(); final android.media.AudioManager audio = new android.media.AudioManager(); final android.content.ContentResolver file = new android.content.ContentResolver();
  final File cartella; Intent aperta; boolean chiusa; String dove; int colore; int uscite;
  Smash(File cartella) { this.cartella = cartella; }
  void manda(String nome, JSONObject dati) { detti.add(nome + " " + (dati == null ? "" : dati)); }
  void runOnUiThread(Runnable r) { r.run(); }
  void chiediDove(String nome, String tipo) { dove = nome + " " + tipo; }
  void colora(int c, boolean chiaro) { colore = c; }
  boolean moveTaskToBack(boolean x) { uscite++; return true; }
  boolean isDestroyed() { return chiusa; }
  void startActivity(Intent i) { aperta = i; }
  File getCacheDir() { return cartella; }
  Object getSystemService(String n) { return audio; }
  @Override public String getPackageName() { return "io.github.mashaup.smash"; }
  @Override public android.content.pm.PackageManager getPackageManager() { return pacchetti; }
  android.content.ContentResolver getContentResolver() { return file; }
  android.content.res.Resources getResources() { return new android.content.res.Resources(); }
}
