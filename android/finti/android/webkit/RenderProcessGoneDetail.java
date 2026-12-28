package android.webkit;

/** Serve solo a compilare con un SDK vecchio (questa classe esiste da Android 8). Non finisce nell'APK: sul telefono c'è quella vera. */
public abstract class RenderProcessGoneDetail {
  public abstract boolean didCrash();
}
