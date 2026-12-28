package io.github.mashaup.smash;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import org.json.JSONObject;

/** L'unica schermata dell'app: una WebView con gli stessi file del sito. Qui sta solo ciò che un sito non può fare da solo; tutto il resto è in sito/. */
public final class Smash extends Activity {
  private static final int SCEGLI = 1, SALVA = 2;
  private FrameLayout telaio;
  private WebView web;
  private Ponte ponte;
  private ValueCallback<Uri[]> scelta;
  private long caduta;

  @Override protected void onCreate(Bundle stato) {
    super.onCreate(stato);
    setVolumeControlStream(AudioManager.STREAM_MUSIC); // i tasti del volume regolano sempre l'app, anche quando non sta suonando
    telaio = new FrameLayout(this); setContentView(telaio);
    telaio.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
      @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets i) { return bordi(v, i); }
    });
    colora(getPreferences(MODE_PRIVATE).getInt("fondo", getResources().getColor(R.color.fondo)), getPreferences(MODE_PRIVATE).getBoolean("chiaro", false));
    apri();
  }

  /** Dalla versione 15 Android disegna le app anche sotto le barre, la tastiera e la fotocamera: qui si torna dentro lo spazio libero. */
  @SuppressWarnings("deprecation") private static WindowInsets bordi(View v, WindowInsets i) {
    int[] b = { i.getSystemWindowInsetLeft(), i.getSystemWindowInsetTop(), i.getSystemWindowInsetRight(), i.getSystemWindowInsetBottom() }; WindowInsets resto = i.consumeSystemWindowInsets();
    if (Build.VERSION.SDK_INT >= 28) {
      try { // l'intaglio della fotocamera, che con il telefono girato sta di lato
        Object t = WindowInsets.class.getMethod("getDisplayCutout").invoke(i); String[] lati = { "getSafeInsetLeft", "getSafeInsetTop", "getSafeInsetRight", "getSafeInsetBottom" };
        if (t != null) for (int k = 0; k < 4; k++) b[k] = Math.max(b[k], (Integer) t.getClass().getMethod(lati[k]).invoke(t));
        resto = (WindowInsets) WindowInsets.class.getMethod("consumeDisplayCutout").invoke(resto); // già contato qui: la pagina non deve contarlo di nuovo
      } catch (Exception e) { /* si resta con i bordi delle barre */ }
    }
    v.setPadding(b[0], b[1], b[2], b[3]); return resto;
  }

  private void apri() {
    try { web = new WebView(this); } catch (RuntimeException e) { avvisa("A questo telefono manca «Android System WebView», il componente che mostra Smash!.\n\nInstallalo o aggiornalo dal Play Store, poi riapri l'app."); return; }
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setGeolocationEnabled(false); s.setSaveFormData(false); s.setMediaPlaybackRequiresUserGesture(false);
    s.setTextZoom(100); // la dimensione dei caratteri scelta nel telefono la applica la pagina, che così si dispone di conseguenza
    web.setBackgroundColor(Color.TRANSPARENT); web.setOverScrollMode(View.OVER_SCROLL_NEVER); web.setHapticFeedbackEnabled(false);
    web.setWebViewClient(new Pagina()); web.setWebChromeClient(new Finestre());
    if (ponte == null) ponte = new Ponte(this);
    web.addJavascriptInterface(ponte, "SmashAndroid");
    telaio.addView(web, new FrameLayout.LayoutParams(-1, -1)); web.loadUrl(Sito.CASA); web.requestFocus();
  }

  /** L'ultima risorsa, quando la pagina non si può proprio mostrare. */
  private void avvisa(String testo) {
    web = null; TextView t = new TextView(this); t.setGravity(Gravity.CENTER); t.setTextSize(18); t.setTextColor(Color.WHITE); t.setPadding(60, 60, 60, 60);
    t.setBackgroundColor(getResources().getColor(R.color.fondo)); t.setText(testo); telaio.addView(t, new FrameLayout.LayoutParams(-1, -1));
  }

  /** Manda un messaggio alla pagina. Si può chiamare da qualsiasi thread. */
  void manda(final String nome, final JSONObject dati) {
    runOnUiThread(new Runnable() { @Override public void run() { if (web != null) web.evaluateJavascript("window.smashDaAndroid&&smashDaAndroid(" + JSONObject.quote(nome) + "," + (dati == null ? "{}" : dati.toString()) + ")", null); } });
  }

  // ── La pagina ──
  private final class Pagina extends WebViewClient {
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return Sito.mio(r.getUrl()) ? Sito.rispondi(getAssets(), r.getUrl()) : null; }
    /** I link verso l'esterno si aprono nel browser: dentro l'app non si naviga altrove. */
    @Override @SuppressWarnings("deprecation") public boolean shouldOverrideUrlLoading(WebView v, String indirizzo) {
      Uri u = Uri.parse(indirizzo); if (Sito.mio(u)) return false;
      if ("https".equals(u.getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (ActivityNotFoundException e) { /* nessun browser */ }
      return true;
    }
    /** Android può chiudere il motore della pagina se manca memoria: si riapre da dove si era, invece di far cadere l'app. Se succede due volte di fila ci si ferma e lo si dice. */
    @SuppressWarnings("unused") public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
      if (v != web) return true;
      telaio.removeView(web); web.destroy(); long ora = SystemClock.elapsedRealtime(); boolean ancora = caduta > 0 && ora - caduta < 10000; caduta = ora;
      if (ancora) avvisa("Android ha chiuso Smash! due volte di fila: di solito è la memoria piena. Chiudi qualche altra app, poi riapri questa."); else apri();
      return true;
    }
  }

  private final class Finestre extends WebChromeClient {
    @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> risposta, FileChooserParams p) {
      if (scelta != null) scelta.onReceiveValue(null);
      scelta = risposta; boolean zip = false; for (String t : p.getAcceptTypes()) if (t.contains("zip")) zip = true;
      // Molti gestori di file danno agli audio un tipo sbagliato: si accetta anche quello, poi il contenuto lo controlla la pagina
      String[] tipi = zip ? new String[] { "application/zip", "application/x-zip-compressed", "application/octet-stream" } : new String[] { "audio/*", "application/ogg", "video/ogg", "video/mp4", "application/octet-stream" };
      try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES, tipi), SCEGLI); return true; }
      catch (ActivityNotFoundException e) { scelta = null; return false; }
    }
  }

  // ── File ──
  void chiediDove(String nome, String tipo) {
    try { startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(tipo).putExtra(Intent.EXTRA_TITLE, nome), SALVA); }
    catch (ActivityNotFoundException e) { ponte.salvato("errore"); }
  }

  @Override protected void onActivityResult(int richiesta, int esito, Intent dati) {
    Uri u = esito == RESULT_OK && dati != null ? dati.getData() : null;
    if (richiesta == SCEGLI && scelta != null) { scelta.onReceiveValue(u == null ? null : new Uri[] { u }); scelta = null; }
    else if (richiesta == SALVA) { if (u == null) ponte.salvato("annullato"); else ponte.copiaIn(u); }
    else super.onActivityResult(richiesta, esito, dati);
  }

  // ── Aspetto ──
  @SuppressWarnings("deprecation") void colora(int colore, boolean chiaro) {
    telaio.setBackgroundColor(colore); getWindow().setStatusBarColor(colore); getWindow().setNavigationBarColor(colore);
    int scure = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | 0x10; // 0x10: SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR, icone scure anche in basso
    int f = telaio.getSystemUiVisibility(); telaio.setSystemUiVisibility(chiaro ? f | scure : f & ~scure);
    getPreferences(MODE_PRIVATE).edit().putInt("fondo", colore).putBoolean("chiaro", chiaro).apply(); // così al prossimo avvio non lampeggia un altro colore
  }

  @Override public void onConfigurationChanged(Configuration c) {
    super.onConfigurationChanged(c); try { manda("carattere", new JSONObject().put("scala", c.fontScale)); } catch (org.json.JSONException e) { /* resta com'era */ }
  }

  // ── Vita dell'app ──
  /** Indietro lo decide la pagina: chiude una finestra, risale di una schermata, oppure chiede di uscire. */
  @Override public void onBackPressed() {
    if (web == null) { super.onBackPressed(); return; }
    web.evaluateJavascript("!!window.smashDaAndroid&&(smashDaAndroid('indietro',{}),true)", new ValueCallback<String>() { @Override public void onReceiveValue(String r) { if (!"true".equals(r)) moveTaskToBack(true); } });
  }
  @Override protected void onStop() { super.onStop(); manda("pausa", null); }
  @Override protected void onStart() { super.onStart(); manda("ripresa", null); }
  @Override protected void onDestroy() { if (Esito.app == this) Esito.app = null; if (ponte != null) ponte.chiudi(); if (web != null) { telaio.removeView(web); web.destroy(); web = null; } super.onDestroy(); }
}
