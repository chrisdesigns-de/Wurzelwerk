package de.chrisdesigns.wurzelwerk.warn

import de.chrisdesigns.wurzelwerk.tr
import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import de.chrisdesigns.wurzelwerk.MainActivity
import de.chrisdesigns.wurzelwerk.Net
import de.chrisdesigns.wurzelwerk.Notifications
import de.chrisdesigns.wurzelwerk.R
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

/**
 * Hochwasser-Pegel (PEGELONLINE, Wasserstraßen- und Schifffahrtsverwaltung des Bundes).
 * Prüft die gemerkten Pegel etwa alle 30 Minuten und meldet, wenn einer die eigene Warnmarke
 * oder das mittlere Hochwasser (MHW) erreicht. Eine Meldung pro Anstieg; Entwarnung, wenn er wieder fällt.
 */
object Pegel {
    private const val API = "https://www.pegelonline.wsv.de/webservices/rest-api/v2/stations"
    private const val WORK = "pegel"
    private const val WORK_NOW = "pegel-jetzt"
    private val UUID = Regex("^[0-9a-f-]{36}$")

    data class Station(val uuid: String, val name: String, val water: String, val limit: Int?)

    private fun prefs(ctx: Context) = ctx.getSharedPreferences("pegel", Context.MODE_PRIVATE)

    fun stations(ctx: Context): List<Station> = try {
        val arr = JSONObject(prefs(ctx).getString("config", "{}")!!).optJSONArray("stations") ?: JSONArray()
        (0 until arr.length()).map { arr.getJSONObject(it) }
            .filter { UUID.matches(it.optString("uuid")) }
            .map {
                val l = it.optInt("limit", 0)
                Station(it.getString("uuid"), it.optString("name").take(80), it.optString("water").take(80), l.takeIf { v -> v in 1..4999 })
            }.take(10)
    } catch (e: Exception) { emptyList() }

    fun saveConfig(ctx: Context, json: String) {
        if (json.length > 10_000) return
        val old = prefs(ctx).getString("config", null)
        prefs(ctx).edit().putString("config", json).apply()
        if (stations(ctx).isEmpty()) {
            WorkManager.getInstance(ctx).cancelUniqueWork(WORK)
            prefs(ctx).edit().remove("alerted").apply()
            return
        }
        schedule(ctx)
        if (old != json) {
            WorkManager.getInstance(ctx).enqueueUniqueWork(WORK_NOW, ExistingWorkPolicy.REPLACE,
                OneTimeWorkRequestBuilder<PegelWorker>().setConstraints(net()).build())
        }
    }

    private fun net() = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()

    fun schedule(ctx: Context) {
        if (stations(ctx).isEmpty()) return
        WorkManager.getInstance(ctx).enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.KEEP,
            PeriodicWorkRequestBuilder<PegelWorker>(30, TimeUnit.MINUTES).setConstraints(net()).build())
    }

    fun check(ctx: Context) {
        val list = stations(ctx)
        if (list.isEmpty()) return
        val alerted = prefs(ctx).getStringSet("alerted", emptySet())!!.toMutableSet()
        for (s in list) {
            val m = try { JSONObject(Net.getText("$API/${s.uuid}/W/currentmeasurement.json", maxBytes = 20_000)) } catch (e: Exception) { continue }
            if (!m.has("value")) continue
            val value = m.optDouble("value")
            if (value.isNaN()) continue
            val state = m.optString("stateMnwMhw")
            if (state == "out-dated" || state == "commented") continue
            val overLimit = s.limit != null && value >= s.limit
            val high = overLimit || state == "high"
            val wasAlerted = s.uuid in alerted
            if (high && !wasAlerted) {
                alerted += s.uuid
                notify(ctx, s, value, overLimit, entwarnung = false)
            } else if (!high && wasAlerted && (s.limit == null || value < s.limit - 5)) {
                alerted -= s.uuid
                notify(ctx, s, value, false, entwarnung = true)
            }
        }
        prefs(ctx).edit().putStringSet("alerted", alerted).apply()
    }

    private fun notify(ctx: Context, s: Station, value: Double, overLimit: Boolean, entwarnung: Boolean) {
        if (!Notifications.allowed(ctx) || !Notifications.pegelOn(ctx)) return
        val open = PendingIntent.getActivity(ctx, s.uuid.hashCode(),
            Intent(ctx, MainActivity::class.java)
                .putExtra(MainActivity.EXTRA_ROUTE, "#/pegel")
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val cm = "${Math.round(value)} cm"
        val place = listOf(s.name, s.water).filter { it.isNotBlank() }.joinToString(" · ")
        val title = if (entwarnung) tr("Pegel fällt: $place") else tr("Hochwasser: $place")
        val text = when {
            entwarnung -> tr("Der Wasserstand liegt wieder bei $cm.")
            overLimit -> tr("Der Wasserstand hat deine Warnmarke von ${s.limit} cm erreicht: $cm.")
            else -> tr("Der Wasserstand liegt über dem mittleren Hochwasser: $cm.")
        }
        val n = Notification.Builder(ctx, Notifications.CH_PEGEL)
            .setSmallIcon(R.drawable.ic_stat)
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(Notification.BigTextStyle().bigText("$text\n\nQuelle: PEGELONLINE (WSV). Achte auf amtliche Warnungen."))
            .setContentIntent(open)
            .setAutoCancel(true)
            .build()
        ctx.getSystemService(NotificationManager::class.java).notify("pegel", s.uuid.hashCode(), n)
    }
}

class PegelWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result = try {
        Pegel.check(applicationContext)
        Result.success()
    } catch (e: Exception) {
        Result.retry()
    }
}
