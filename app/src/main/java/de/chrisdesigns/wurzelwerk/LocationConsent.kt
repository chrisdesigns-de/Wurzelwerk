package de.chrisdesigns.wurzelwerk

import android.Manifest
import android.app.Activity
import android.app.AlertDialog
import android.content.pm.PackageManager
import androidx.core.content.ContextCompat

/**
 * Deutlicher Hinweis, bevor Android nach dem Standort fragt (Vorgabe von Google Play):
 * wofür der Standort genutzt wird und dass er das Gerät nicht verlässt.
 */
object LocationConsent {
    fun granted(a: Activity) =
        ContextCompat.checkSelfPermission(a, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
            ContextCompat.checkSelfPermission(a, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED

    fun ensure(a: Activity, onAccept: () -> Unit, onDecline: () -> Unit = {}) {
        if (granted(a)) { onAccept(); return }
        AlertDialog.Builder(a)
            .setTitle("Standort verwenden?")
            .setMessage(
                "Wurzelwerk nutzt deinen Standort für:\n\n" +
                    "• SOS: Koordinaten und den nächsten Rettungspunkt anzeigen\n" +
                    "• Karte und Navigation: deine Position auf der Offline-Karte\n" +
                    "• Tour-Tracker: deinen Weg aufzeichnen, auch wenn die App im Hintergrund ist – nur solange eine Tour läuft und eine Benachrichtigung das anzeigt\n" +
                    "• Wetter: nur wenn du „Meinen Standort verwenden“ tippst, geht der Ort an den Wetterdienst\n\n" +
                    "Dein Standort wird nicht gespeichert oder weitergegeben – außer du teilst ihn selbst, z. B. per Nachricht an deinen Notfallkontakt."
            )
            .setPositiveButton("Weiter") { _, _ -> onAccept() }
            .setNegativeButton("Nicht jetzt") { _, _ -> onDecline() }
            .setOnCancelListener { onDecline() }
            .show()
    }
}
