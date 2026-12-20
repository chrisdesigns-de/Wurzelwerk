package de.chrisdesigns.wurzelwerk.warn

import de.chrisdesigns.wurzelwerk.tr
import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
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
import de.chrisdesigns.wurzelwerk.widget.WurzelwerkWidget
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

data class Warning(
    val id: String,
    val headline: String,
    val severity: String,
    val msgType: String,
    val provider: String,
    val sent: String,
    val region: String,
) {
    val rank: Int get() = rankOf(severity)
    val isCancel: Boolean get() = msgType.equals("Cancel", ignoreCase = true)

    companion object {
        fun rankOf(s: String) = when (s) { "Extreme" -> 4; "Severe" -> 3; "Moderate" -> 2; "Minor" -> 1; else -> 0 }
    }
}

/**
 * Amtliche Warnungen (NINA, warnung.bund.de) für die in der App gewählten Kreise.
 * Fragt im Hintergrund etwa alle 15 Minuten ab und meldet neue Warnungen.
 */
object Warnings {
    private const val API = "https://warnung.bund.de/api31"
    private const val WORK = "nina-warnungen"
    private const val WORK_NOW = "nina-warnungen-jetzt"
    private val KGS = Regex("^\\d{5}$")

    private fun prefs(ctx: Context) = ctx.getSharedPreferences("warnungen", Context.MODE_PRIVATE)

    data class Region(val kgs: String, val name: String)

    fun regions(ctx: Context): List<Region> = try {
        val arr = JSONObject(prefs(ctx).getString("config", "{}")!!).optJSONArray("regions") ?: JSONArray()
        (0 until arr.length()).map { i -> arr.getJSONObject(i).let { Region(it.getString("kgs"), it.optString("name").take(80)) } }
            .filter { KGS.matches(it.kgs) }.take(20)
    } catch (e: Exception) { emptyList() }

    private fun level(ctx: Context): String = try {
        JSONObject(prefs(ctx).getString("config", "{}")!!).optString("level", "Moderate")
    } catch (e: Exception) { "Moderate" }

    fun saveConfig(ctx: Context, json: String) {
        if (json.length > 10_000) return
        val old = prefs(ctx).getString("config", null)
        prefs(ctx).edit().putString("config", json).apply()
        if (regions(ctx).isEmpty()) {
            WorkManager.getInstance(ctx).cancelUniqueWork(WORK)
            prefs(ctx).edit().remove("current").apply()
            WurzelwerkWidget.updateAll(ctx)
            return
        }
        schedule(ctx)
        if (old != json) checkSoon(ctx)
    }

    fun schedule(ctx: Context) {
        if (regions(ctx).isEmpty()) return
        val req = PeriodicWorkRequestBuilder<WarnWorker>(15, TimeUnit.MINUTES)
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
            .build()
        WorkManager.getInstance(ctx).enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.KEEP, req)
    }

    private fun checkSoon(ctx: Context) {
        val req = OneTimeWorkRequestBuilder<WarnWorker>()
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
            .build()
        WorkManager.getInstance(ctx).enqueueUniqueWork(WORK_NOW, ExistingWorkPolicy.REPLACE, req)
    }

    /** Zuletzt abgerufene Warnungen (für Widget) */
    fun current(ctx: Context): List<Warning> = try {
        val arr = JSONArray(prefs(ctx).getString("current", "[]"))
        (0 until arr.length()).map { i ->
            val o = arr.getJSONObject(i)
            Warning(o.getString("id"), o.optString("headline"), o.optString("severity"), o.optString("msgType"),
                o.optString("provider"), o.optString("sent"), o.optString("region"))
        }
    } catch (e: Exception) { emptyList() }

    /** Abruf aller Regionen; neue Meldungen werden gemeldet. */
    fun check(ctx: Context) {
        val regions = regions(ctx)
        if (regions.isEmpty()) return
        val found = LinkedHashMap<String, Warning>()
        var anyOk = false
        for (r in regions) {
            try {
                val arr = JSONArray(Net.getText("$API/dashboard/${r.kgs}0000000.json"))
                anyOk = true
                for (i in 0 until arr.length()) {
                    val item = arr.getJSONObject(i)
                    val id = item.getString("id")
                    if (found.containsKey(id)) continue
                    val data = item.optJSONObject("payload")?.optJSONObject("data") ?: JSONObject()
                    val title = item.optJSONObject("i18nTitle")?.optString("de").orEmpty().ifBlank { data.optString("headline", tr("Warnung")) }
                    found[id] = Warning(id, title, data.optString("severity", "Unknown"), data.optString("msgType", "Alert"),
                        data.optString("provider"), item.optString("sent"), r.kgs)
                }
            } catch (e: Exception) {
                // Region beim nächsten Mal erneut versuchen; bisherige Meldungen dieser Region behalten
                current(ctx).filter { it.region == r.kgs }.forEach { found.putIfAbsent(it.id, it) }
            }
        }
        if (!anyOk) return

        val list = found.values.sortedByDescending { it.rank }
        val arr = JSONArray()
        list.forEach {
            arr.put(JSONObject().put("id", it.id).put("headline", it.headline).put("severity", it.severity)
                .put("msgType", it.msgType).put("provider", it.provider).put("sent", it.sent).put("region", it.region))
        }
        val seen = prefs(ctx).getStringSet("seen", emptySet())!!
        prefs(ctx).edit()
            .putString("current", arr.toString())
            .putStringSet("seen", list.map { it.id }.toSet())
            .putLong("checkedAt", System.currentTimeMillis())
            .apply()

        val lvl = level(ctx)
        if (lvl != "off" && Notifications.allowed(ctx)) {
            val min = Warning.rankOf(lvl)
            val names = regions.associate { it.kgs to it.name }
            list.filter { it.id !in seen && (it.rank >= min || it.isCancel && min <= 2) }
                .forEach { notify(ctx, it, names[it.region].orEmpty()) }
        }
        WurzelwerkWidget.updateAll(ctx)
    }

    private fun notify(ctx: Context, w: Warning, region: String) {
        val route = "#/warnungen/" + Uri.encode(w.id)
        val open = PendingIntent.getActivity(
            ctx, w.id.hashCode(),
            Intent(ctx, MainActivity::class.java)
                .putExtra(MainActivity.EXTRA_ROUTE, route)
                .setData(Uri.parse("wurzelwerk://warnung/" + Uri.encode(w.id)))
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val label = when {
            w.isCancel -> tr("Entwarnung")
            w.rank >= 4 -> tr("Extreme Gefahr")
            w.rank == 3 -> tr("Gefahr")
            w.rank == 2 -> tr("Warnung")
            else -> tr("Information")
        }
        val channel = if (w.rank >= 2 && !w.isCancel) Notifications.CH_WARN else Notifications.CH_WARN_INFO
        val n = Notification.Builder(ctx, channel)
            .setSmallIcon(R.drawable.ic_stat)
            .setContentTitle(listOf(label, region).filter { it.isNotBlank() }.joinToString(" · "))
            .setContentText(w.headline)
            .setStyle(Notification.BigTextStyle().bigText(w.headline + tr("\n\nQuelle: NINA (warnung.bund.de)")))
            .setCategory(Notification.CATEGORY_ALARM)
            .setContentIntent(open)
            .setAutoCancel(true)
            .build()
        ctx.getSystemService(NotificationManager::class.java).notify("nina", w.id.hashCode(), n)
    }
}

class WarnWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result {
        return try {
            Warnings.check(applicationContext)
            Result.success()
        } catch (e: Exception) {
            Result.retry()
        }
    }
}
