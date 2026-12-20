package de.chrisdesigns.wurzelwerk

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.content.ContextCompat

object Notifications {
    const val CH_REMINDERS = "erinnerungen"
    const val CH_TOUR_ALARM = "tour_alarm"
    const val CH_TOUR_RUNNING = "tour_laufend"
    const val CH_TOUR_ROUTE = "tour_route"
    const val CH_WARN = "warnungen"
    const val CH_WARN_INFO = "warnungen_info"
    const val CH_PEGEL = "pegel"

    fun createChannels(ctx: Context) {
        val nm = ctx.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(
            NotificationChannel(CH_REMINDERS, tr("Erinnerungen"), NotificationManager.IMPORTANCE_DEFAULT).apply {
                description = tr("Ablaufende Vorräte, fällige Prüfungen und anstehende Reisen")
            }
        )
        nm.createNotificationChannel(
            NotificationChannel(CH_TOUR_ALARM, tr("Tour: Rückmeldung fällig"), NotificationManager.IMPORTANCE_HIGH).apply {
                description = tr("Meldet sich, wenn du nach einer Tour nicht rechtzeitig zurück bist")
                enableVibration(true)
            }
        )
        nm.createNotificationChannel(
            NotificationChannel(CH_TOUR_RUNNING, tr("Tour läuft"), NotificationManager.IMPORTANCE_LOW).apply {
                description = tr("Zeigt an, dass der Tour-Tracker aktiv ist")
            }
        )
        nm.createNotificationChannel(
            NotificationChannel(CH_WARN, tr("Amtliche Warnungen"), NotificationManager.IMPORTANCE_HIGH).apply {
                description = tr("Warnungen aus NINA (warnung.bund.de) für deine Regionen")
                enableVibration(true)
            }
        )
        nm.createNotificationChannel(
            NotificationChannel(CH_WARN_INFO, tr("Hinweise und Entwarnungen"), NotificationManager.IMPORTANCE_DEFAULT).apply {
                description = tr("Weniger dringende Meldungen und Entwarnungen aus NINA")
            }
        )
        nm.createNotificationChannel(
            NotificationChannel(CH_TOUR_ROUTE, tr("Tour: Abseits der Route"), NotificationManager.IMPORTANCE_DEFAULT).apply {
                description = tr("Meldet sich, wenn du während einer Tour die geplante Route verlässt")
                enableVibration(true)
            }
        )
        nm.createNotificationChannel(
            NotificationChannel(CH_PEGEL, tr("Hochwasser-Pegel"), NotificationManager.IMPORTANCE_HIGH).apply {
                description = tr("Meldet, wenn ein gemerkter Pegel deine Warnmarke oder das mittlere Hochwasser erreicht")
                enableVibration(true)
            }
        )
    }

    /** Welche Benachrichtigungen der Nutzer in den Einstellungen eingeschaltet hat (Web-Oberfläche schreibt sie). */
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("benachrichtigungen", Context.MODE_PRIVATE)

    fun savePrefs(ctx: Context, json: String) {
        if (json.length > 2000) return
        val o = try { org.json.JSONObject(json) } catch (e: Exception) { return }
        prefs(ctx).edit()
            .putBoolean("tourRoute", o.optBoolean("tourRoute", true))
            .putBoolean("pegel", o.optBoolean("pegel", true))
            .apply()
    }

    fun tourRouteOn(ctx: Context) = prefs(ctx).getBoolean("tourRoute", true)
    fun pegelOn(ctx: Context) = prefs(ctx).getBoolean("pegel", true)

    fun allowed(ctx: Context): Boolean =
        Build.VERSION.SDK_INT < 33 ||
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
}
