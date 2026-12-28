package io.github.mashaup.smash;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import org.json.JSONException;
import org.json.JSONObject;

/** Che cosa è successo all'aggiornamento consegnato ad Android: di solito serve la conferma di chi usa il telefono, e la finestra la mostra Android. */
public final class Esito extends BroadcastReceiver {
  static Smash app;

  @Override public void onReceive(Context c, Intent i) {
    int s = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE); Smash a = app; if (a == null || a.isDestroyed()) return;
    if (s == PackageInstaller.STATUS_PENDING_USER_ACTION) { Intent conferma = i.getParcelableExtra(Intent.EXTRA_INTENT); if (conferma != null) a.startActivity(conferma); return; }
    if (s == PackageInstaller.STATUS_SUCCESS || s == PackageInstaller.STATUS_FAILURE_ABORTED) return; // fatto (l'app riparte da sola), oppure chi la usa ha detto di no
    String perche = s == PackageInstaller.STATUS_FAILURE_STORAGE ? "Non c'è abbastanza spazio per l'aggiornamento." : s == PackageInstaller.STATUS_FAILURE_CONFLICT || s == PackageInstaller.STATUS_FAILURE_INCOMPATIBLE ? "Android non può installare questa versione sopra quella che hai." : "Android non ha installato l'aggiornamento. Puoi scaricarlo dalla pagina della versione.";
    try { a.manda("aggiornamento", new JSONObject().put("fase", "guaio").put("perche", perche)); } catch (JSONException e) { /* impossibile */ }
  }
}
