package io.github.mashaup.smash;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.Signature;
import android.net.Uri;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLConnection;
import java.net.URLStreamHandler;
import java.nio.file.Files;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class Prove {
  // ── Rete finta: ogni indirizzo ha una risposta, un eventuale rimando, un contenuto ──
  static final Map<String, Object[]> RETE = new HashMap<>(); static final List<String> CHIESTI = new ArrayList<>();
  static class Finta extends HttpURLConnection {
    Object[] r; Finta(URL u) { super(u); CHIESTI.add(u.toString()); r = RETE.get(u.toString()); }
    @Override public int getResponseCode() throws IOException { if (r == null) throw new IOException("rete assente"); if (r[1] != null) url = new URL((String) r[1]); return (Integer) r[0]; }
    @Override public InputStream getInputStream() { final byte[] b = (byte[]) r[2]; return r.length > 3 ? new InputStream() { int i; @Override public int read() { return b[i++]; } @Override public int read(byte[] d, int da, int n) throws IOException { if (i > b.length / 2) throw new IOException("caduta la rete"); n = Math.min(n, b.length - i); System.arraycopy(b, i, d, da, n); i += n; return n; } } : new ByteArrayInputStream(b); }
    @Override public int getContentLength() { return r.length > 4 ? (Integer) r[4] : ((byte[]) r[2]).length; }
    @Override public void disconnect() { } @Override public boolean usingProxy() { return false; } @Override public void connect() { }
  }
  static final String BASE = "https://github.com/MashaUP/Smash/releases/download/v1.1.0/Smash.apk", MAGAZZINO = "https://release-assets.githubusercontent.com/file?sig=1", IO = "io.github.mashaup.smash";
  static String impronta(byte[] b) throws Exception { StringBuilder s = new StringBuilder(); for (byte x : MessageDigest.getInstance("SHA-256").digest(b)) s.append(String.format("%02x", x)); return s.toString(); }
  static PackageInfo pacchetto(String nome, int codice, String chiave) { PackageInfo p = new PackageInfo(); p.packageName = nome; p.versionCode = codice; p.versionName = "1.0.0"; p.signatures = chiave == null ? null : new Signature[] { new Signature(chiave) }; return p; }

  static File cartella; static byte[] apk; static int bene = 0, male = 0;
  static Smash telefono() { Smash s = new Smash(cartella); s.pacchetti.mia = pacchetto(IO, 10000, "chiave"); s.pacchetti.archivio = pacchetto(IO, 10100, "chiave"); RETE.clear(); CHIESTI.clear(); try { RETE.put(BASE, new Object[] { 200, MAGAZZINO, apk }); RETE.put(BASE + ".sha256", new Object[] { 200, MAGAZZINO, (impronta(apk) + "  Smash.apk\n").getBytes() }); } catch (Exception e) { throw new RuntimeException(e); } return s; }
  static String aggiorna(Smash s, String v) { new Aggiornamento(s, v).run(); return s.detti.isEmpty() ? "" : s.detti.get(s.detti.size() - 1); }
  static void vero(boolean x, String che) { if (!x) throw new AssertionError(che); }
  interface Prova { void fai() throws Exception; }
  static void prova(String titolo, Prova p) { try { p.fai(); bene++; System.out.println("  ✔ " + titolo); } catch (Throwable e) { male++; System.out.println("  ✖ " + titolo + "\n      " + e); if (!(e instanceof AssertionError)) e.printStackTrace(System.out); } }
  static void rifiuta(String titolo, String atteso, java.util.function.Consumer<Smash> guasta) { prova(titolo, () -> { Smash s = telefono(); guasta.accept(s); String u = aggiorna(s, "1.1.0"); vero(u.contains("guaio") && u.contains(atteso), "ha detto: " + u); vero(s.pacchetti.installatore.consegne == 0, "non doveva consegnare niente ad Android"); vero(!new File(cartella, "aggiornamento.apk").exists(), "il file scaricato va tolto"); }); }

  public static void main(String[] a) throws Exception {
    URL.setURLStreamHandlerFactory(p -> p.equals("https") || p.equals("http") ? new URLStreamHandler() { @Override protected URLConnection openConnection(URL u) { return new Finta(u); } } : null);
    cartella = Files.createTempDirectory("smash").toFile(); apk = new byte[300000]; new java.util.Random(1).nextBytes(apk);

    System.out.println("\nAggiornamento");
    prova("tutto in regola: scarica, controlla, consegna ad Android il file identico, e basta", () -> {
      Smash s = telefono(); String u = aggiorna(s, "1.1.0"); PackageInstaller i = s.pacchetti.installatore;
      vero(u.contains("pronto"), u); vero(i.consegne == 1 && IO.equals(i.nome), "una consegna"); vero(Arrays.equals(i.scritto.toByteArray(), apk), "il file è lo stesso"); vero((i.bandiere & (1 << 25)) != 0, "Android 12 vuole FLAG_MUTABLE"); vero(CHIESTI.equals(Arrays.asList(BASE + ".sha256", BASE)), CHIESTI.toString());
      vero(s.detti.stream().anyMatch(x -> x.contains("scarico") && x.contains("percento=100")) && s.detti.stream().anyMatch(x -> x.contains("controllo")), "dice a che punto è"); vero(!new File(cartella, "aggiornamento.apk").exists(), "non lascia file");
    });
    rifiuta("un byte cambiato", "rovinato", s -> { byte[] b = apk.clone(); b[1000] ^= 1; RETE.put(BASE, new Object[] { 200, MAGAZZINO, b }); });
    rifiuta("un'altra app con l'impronta giusta", "non è Smash!", s -> s.pacchetti.archivio.packageName = "com.altro");
    rifiuta("un file che non è un APK", "non è Smash!", s -> s.pacchetti.archivio = null);
    rifiuta("firmata con un'altra chiave", "altra chiave", s -> s.pacchetti.archivio.signatures = new Signature[] { new Signature("un'altra") });
    rifiuta("firma illeggibile: nel dubbio niente", "firma", s -> s.pacchetti.archivio.signatures = null);
    rifiuta("due firme: nel dubbio niente", "firma", s -> s.pacchetti.archivio.signatures = new Signature[] { new Signature("chiave"), new Signature("x") });
    rifiuta("versione uguale o più vecchia", "non è più nuova", s -> s.pacchetti.archivio.versionCode = 10000);
    rifiuta("rimando verso un altro sito", "non è di GitHub", s -> RETE.put(BASE, new Object[] { 200, "https://cattivo.example/Smash.apk", apk }));
    rifiuta("rimando verso un nome che somiglia", "non è di GitHub", s -> RETE.put(BASE, new Object[] { 200, "https://githubusercontent.com.example/Smash.apk", apk }));
    rifiuta("rimando senza cifratura", "non è di GitHub", s -> RETE.put(BASE, new Object[] { 200, "http://github.com/Smash.apk", apk }));
    rifiuta("impronta mancante", "non è ancora pronto", s -> RETE.put(BASE + ".sha256", new Object[] { 404, null, new byte[0] }));
    rifiuta("impronta che non è un'impronta", "manca l'impronta", s -> RETE.put(BASE + ".sha256", new Object[] { 200, null, "<html>".getBytes() }));
    rifiuta("GitHub ha un problema", "errore (503)", s -> RETE.put(BASE, new Object[] { 503, null, new byte[0] }));
    rifiuta("rete che cade a metà", "connessione", s -> RETE.put(BASE, new Object[] { 200, MAGAZZINO, apk, true }));
    rifiuta("rete assente", "connessione", s -> RETE.clear());
    rifiuta("file spropositato", "troppo grande", s -> RETE.put(BASE, new Object[] { 200, MAGAZZINO, apk, null, 300 << 20 }));
    prova("telefono pieno: lo dice e abbandona la sessione", () -> { Smash s = telefono(); s.pacchetti.installatore.pieno = true; String u = aggiorna(s, "1.1.0"); vero(u.contains("guaio") && u.contains("spazio"), u); vero(s.pacchetti.installatore.abbandoni == 1 && s.pacchetti.installatore.consegne == 0, "sessione abbandonata"); });
    prova("numeri di versione inventati: nessuna richiesta in rete", () -> { for (String v : new String[] { "../../x", "1.1", "1.1.0/../../evil", "", "1.1.0?x=1", "99999.0.0" }) { Smash s = telefono(); String u = aggiorna(s, v); vero(u.contains("non è valido"), v + ": " + u); vero(CHIESTI.isEmpty(), "ha chiesto " + CHIESTI); } });

    System.out.println("\nEsito dell'installazione");
    prova("Android chiede conferma: si apre la sua finestra", () -> { Smash s = telefono(); Esito.app = s; Intent i = new Intent(null, Esito.class), c = new Intent(null, Object.class); i.extra.put(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_PENDING_USER_ACTION); i.extra.put(Intent.EXTRA_INTENT, c); new Esito().onReceive(s, i); vero(s.aperta == c, "aperta"); });
    prova("rinuncia: nessun errore. Fallimento: lo spiega. App chiusa: niente", () -> { Smash s = telefono(); Esito.app = s; Intent i = new Intent(null, Esito.class); i.extra.put(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE_ABORTED); new Esito().onReceive(s, i); vero(s.detti.isEmpty(), "" + s.detti); i.extra.put(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE_STORAGE); new Esito().onReceive(s, i); vero(s.detti.get(0).contains("spazio"), "" + s.detti); s.chiusa = true; new Esito().onReceive(s, i); vero(s.detti.size() == 1, "chiusa"); Esito.app = null; new Esito().onReceive(s, i); });

    System.out.println("\nPagine dentro l'app");
    prova("tipi giusti, 404 per il resto, nessun modo di uscire dalla cartella", () -> {
      android.content.res.AssetManager f = new android.content.res.AssetManager(); f.file.put("sito/index.html", "<p>"); f.file.put("sito/js/avvio.js", "1"); f.file.put("sito/suoni/bruh.mp3", "x"); f.file.put("sito/font/rubik.woff2", "x"); f.file.put("AndroidManifest.xml", "segreto"); String[][] c = { { "/", "text/html", "utf-8" }, { "/index.html", "text/html", "utf-8" }, { "/js/avvio.js", "text/javascript", "utf-8" }, { "/suoni/bruh.mp3", "audio/mpeg", null }, { "/font/rubik.woff2", "font/woff2", null } };
      for (String[] x : c) { WebResourceResponse r = Sito.rispondi(f, Uri.parse("https://localhost" + x[0])); vero(r.stato == 200 && r.tipo.equals(x[1]) && java.util.Objects.equals(r.codifica, x[2]), x[0] + " " + r.stato + " " + r.tipo + " " + r.codifica); }
      for (String x : new String[] { "/niente.js", "/../AndroidManifest.xml", "/sw.js", "/js/", "/x.exe" }) vero(Sito.rispondi(f, Uri.parse("https://localhost" + x)).stato == 404, x);
      vero(Sito.mio(Uri.parse("https://localhost/x")) && !Sito.mio(Uri.parse("http://localhost/")) && !Sito.mio(Uri.parse("https://localhost.example/")) && !Sito.mio(Uri.parse("https://ko-fi.com/")), "solo la propria casa");
    });

    System.out.println("\nPonte");
    prova("salva un file a pezzi: arriva intero dove si è scelto, e non lascia avanzi", () -> {
      Smash s = telefono(); Ponte p = new Ponte(s); ByteArrayOutputStream o = new ByteArrayOutputStream(); s.file.apri = (u, m) -> o; vero(p.salvaInizio(), "inizio"); for (int i = 0; i < apk.length; i += 99999) vero(p.salvaPezzo(java.util.Base64.getEncoder().encodeToString(Arrays.copyOfRange(apk, i, Math.min(apk.length, i + 99999)))), "pezzo"); p.salvaFine("copia.zip", "application/zip"); vero("copia.zip application/zip".equals(s.dove), s.dove);
      p.copiaIn(Uri.parse("content://x/1")); vero(Arrays.equals(o.toByteArray(), apk), "intero"); vero(s.detti.get(0).contains("fatto"), "" + s.detti); vero(cartella.list().length == 0, "avanzi: " + Arrays.toString(cartella.list()));
    });
    prova("il gestore dei file rifiuta «wt»: si riprova con «w»; rifiuta tutto: errore, non un crash", () -> {
      Smash s = telefono(); Ponte p = new Ponte(s); ByteArrayOutputStream o = new ByteArrayOutputStream(); s.file.apri = (u, m) -> { if (m.equals("wt")) throw new UnsupportedOperationException(); return o; }; p.salvaInizio(); p.salvaPezzo("YWJj"); p.salvaFine("a", "b"); p.copiaIn(Uri.parse("content://x")); vero(o.toString().equals("abc") && s.detti.get(0).contains("fatto"), o + " " + s.detti);
      s.file.apri = (u, m) -> { throw new SecurityException(); }; p.salvaInizio(); p.salvaPezzo("YWJj"); p.salvaFine("a", "b"); p.copiaIn(Uri.parse("content://x")); vero(s.detti.get(1).contains("errore"), "" + s.detti); vero(!p.salvaPezzo("YWJj"), "senza inizio non si scrive"); vero(p.salvaInizio() && !p.salvaPezzo("***"), "base64 rovinato"); p.salvaFine("a", "b"); vero(s.detti.get(2).contains("errore"), "" + s.detti);
    });
    prova("audio degli altri: abbassare, fermare, occupato, telefonata", () -> { Smash s = telefono(); Ponte p = new Ponte(s); p.chiediFuoco(false); vero(s.audio.chiesto == 3, "abbassa"); p.chiediFuoco(true); vero(s.audio.chiesto == 2, "ferma"); vero(s.detti.isEmpty(), "" + s.detti); s.audio.risposta = 0; p.chiediFuoco(false); vero(s.detti.get(0).contains("negato"), "" + s.detti); p.onAudioFocusChange(-3); vero(s.detti.size() == 1, "abbassarsi lo fa Android"); p.onAudioFocusChange(-2); vero(s.detti.get(1).contains("perso"), "" + s.detti); p.lasciaFuoco(); vero(s.audio.lasciato == 1, "lasciato"); });
    prova("dati dell'app, barre, uscita", () -> { Smash s = telefono(); Ponte p = new Ponte(s); String i = p.info(); vero(i.contains("versione=1.0.0") && i.contains("sdk=34") && i.contains("daPlay=false") && i.contains("carattere=1.15"), i); s.pacchetti.da = "com.android.vending"; vero(p.info().contains("daPlay=true"), "Play"); p.barre("#0a1019", false); vero(s.colore == 0x0a1019, "colore"); p.barre("rosso", false); vero(s.colore == 0x0a1019, "colore sbagliato: resta"); p.esci(); vero(s.uscite == 1, "esci"); });

    System.out.println("\n" + bene + " superate, " + male + " fallite su " + (bene + male)); System.exit(male == 0 ? 0 : 1);
  }
}
