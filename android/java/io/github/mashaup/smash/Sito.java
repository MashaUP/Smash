package io.github.mashaup.smash;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/** Il sito, preso dall'APK. La pagina crede di stare su https://localhost/ (così il browser le concede tutto ciò che concede a un sito sicuro), ma non parte nessuna richiesta di rete. */
final class Sito {
  static final String CASA = "https://localhost/";
  private static final Map<String, String> TIPI = new HashMap<String, String>(), INTESTAZIONI = new HashMap<String, String>();
  static {
    String[] t = { "html", "text/html", "js", "text/javascript", "css", "text/css", "json", "application/json", "svg", "image/svg+xml", "png", "image/png", "woff2", "font/woff2", "mp3", "audio/mpeg", "txt", "text/plain" };
    for (int i = 0; i < t.length; i += 2) TIPI.put(t[i], t[i + 1]);
    INTESTAZIONI.put("Cache-Control", "no-cache"); INTESTAZIONI.put("X-Content-Type-Options", "nosniff");
  }
  private Sito() { }

  static boolean mio(Uri u) { return "https".equals(u.getScheme()) && "localhost".equals(u.getHost()); }

  static WebResourceResponse rispondi(AssetManager file, Uri u) {
    String p = u.getPath(); if (p == null || p.isEmpty() || p.equals("/")) p = "/index.html";
    String tipo = TIPI.get(p.substring(p.lastIndexOf('.') + 1));
    if (tipo != null && !p.contains("..")) {
      try { InputStream f = file.open("sito" + p); return new WebResourceResponse(tipo, tipo.startsWith("text/") || tipo.endsWith("json") || tipo.endsWith("xml") ? "utf-8" : null, 200, "OK", INTESTAZIONI, f); } catch (IOException e) { /* non c'è: 404 */ }
    }
    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", INTESTAZIONI, new ByteArrayInputStream(new byte[0]));
  }
}
