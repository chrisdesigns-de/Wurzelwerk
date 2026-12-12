package de.chrisdesigns.wurzelwerk

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import org.json.JSONObject
import java.time.LocalDate
import java.util.concurrent.TimeUnit

/** Erinnerungen: Die Web-Oberfläche übergibt die Termine, die App prüft sie im Hintergrund. */
object Reminders {
    private const val PREFS = "erinnerungen"

    fun saveSchedule(ctx: Context, json: String) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("schedule", json).apply()
        WorkManager.getInstance(ctx).enqueueUniqueWork(
            "erinnerungen-jetzt", ExistingWorkPolicy.REPLACE,
            OneTimeWorkRequestBuilder<ReminderWorker>().build()
        )
    }

    fun schedulePeriodic(ctx: Context) {
        WorkManager.getInstance(ctx).enqueueUniquePeriodicWork(
            "erinnerungen", ExistingPeriodicWorkPolicy.KEEP,
            PeriodicWorkRequestBuilder<ReminderWorker>(8, TimeUnit.HOURS).build()
        )
    }

    fun check(ctx: Context) {
        if (!Notifications.allowed(ctx)) return
        val prefs = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val raw = prefs.getString("schedule", null) ?: return
        val data = try { JSONObject(raw) } catch (e: Exception) { return }
        if (!data.optBoolean("enabled")) return
        val items = data.optJSONArray("items") ?: return
        val sent = JSONObject(prefs.getString("sent", "{}") ?: "{}")
        val today = LocalDate.now().toString()

        val fresh = (0 until items.length()).map { items.getJSONObject(it) }
            .filter { it.optString("date") <= today && !sent.has(it.optString("key")) }
        if (fresh.isEmpty()) return

        val open = PendingIntent.getActivity(
            ctx, 0, Intent(ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val nm = NotificationManagerCompat.from(ctx)
        val shown = if (fresh.size > 3) {
            listOf(Triple(
                "Wurzelwerk",
                "${fresh.size} Dinge stehen an: " + fresh.take(3).joinToString(", ") { it.optString("title") } + " …",
                "sammel".hashCode()
            ))
        } else {
            fresh.map { Triple(it.optString("title"), it.optString("body"), it.optString("key").hashCode()) }
        }
        try {
            for ((title, body, id) in shown) {
                val n = NotificationCompat.Builder(ctx, Notifications.CH_REMINDERS)
                    .setSmallIcon(R.drawable.ic_stat)
                    .setContentTitle(title)
                    .setContentText(body)
                    .setStyle(NotificationCompat.BigTextStyle().bigText(body))
                    .setContentIntent(open)
                    .setAutoCancel(true)
                    .build()
                nm.notify(id, n)
            }
        } catch (e: SecurityException) {
            return
        }
        fresh.forEach { sent.put(it.optString("key"), today) }
        prefs.edit().putString("sent", sent.toString()).apply()
    }
}

class ReminderWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result {
        Reminders.check(applicationContext)
        return Result.success()
    }
}
