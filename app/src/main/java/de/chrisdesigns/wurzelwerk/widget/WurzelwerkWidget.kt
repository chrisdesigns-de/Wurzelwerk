package de.chrisdesigns.wurzelwerk.widget

import de.chrisdesigns.wurzelwerk.tr
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.view.View
import android.widget.RemoteViews
import de.chrisdesigns.wurzelwerk.MainActivity
import de.chrisdesigns.wurzelwerk.R
import de.chrisdesigns.wurzelwerk.warn.Warnings
import org.json.JSONObject
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit
import java.util.Locale

/** Home-Screen-Widget: Vorsorge-Status, nächste Aufgaben, amtliche Warnungen und SOS. */
class WurzelwerkWidget : AppWidgetProvider() {

    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        ids.forEach { manager.updateAppWidget(it, build(context)) }
    }

    companion object {
        private fun prefs(ctx: Context) = ctx.getSharedPreferences("widget", Context.MODE_PRIVATE)

        fun saveData(ctx: Context, json: String) {
            if (json.length > 20_000) return
            prefs(ctx).edit().putString("data", json).apply()
            updateAll(ctx)
        }

        fun updateAll(ctx: Context) {
            val mgr = AppWidgetManager.getInstance(ctx)
            val ids = mgr.getAppWidgetIds(ComponentName(ctx, WurzelwerkWidget::class.java))
            if (ids.isNotEmpty()) ids.forEach { mgr.updateAppWidget(it, build(ctx)) }
        }

        private fun open(ctx: Context, route: String, code: Int): PendingIntent {
            val i = Intent(ctx, MainActivity::class.java)
                .putExtra(MainActivity.EXTRA_ROUTE, route)
                .setData(Uri.parse("wurzelwerk://widget/$code"))
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            return PendingIntent.getActivity(ctx, 900 + code, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        }

        private fun relDate(iso: String): String {
            val d = try { LocalDate.parse(iso.take(10)) } catch (e: Exception) { return "" }
            val days = ChronoUnit.DAYS.between(LocalDate.now(), d)
            return when {
                days < -1 -> tr("seit ${-days} Tagen fällig")
                days == -1L -> tr("seit gestern fällig")
                days == 0L -> "heute"
                days == 1L -> "morgen"
                days < 14 -> tr("in $days Tagen")
                else -> d.format(DateTimeFormatter.ofPattern("dd.MM.", Locale.GERMANY))
            }
        }

        fun build(ctx: Context): RemoteViews {
            val v = RemoteViews(ctx.packageName, R.layout.widget)
            val data = try { JSONObject(prefs(ctx).getString("data", "{}")!!) } catch (e: Exception) { JSONObject() }

            if (!data.has("total")) {
                v.setTextViewText(R.id.w_status, tr("Öffne die App, um loszulegen"))
                v.setTextViewText(R.id.w_next, tr("Notvorrat, Notfallrucksack und Notfallplan an einem Ort."))
            } else {
                val water = data.optDouble("waterDays", 0.0)
                val days = data.optInt("days", 10)
                v.setTextViewText(R.id.w_status, tr("Vorsorge ${data.optInt("total")} % · Wasser ${fmt(water)}/$days Tage"))
                val next = data.optJSONArray("next")
                val lines = mutableListOf<String>()
                if (next != null) for (i in 0 until next.length()) {
                    val o = next.getJSONObject(i)
                    val when_ = relDate(o.optString("date"))
                    lines.add("• " + o.optString("title") + if (when_.isNotEmpty()) tr(" – $when_") else "")
                }
                v.setTextViewText(R.id.w_next, if (lines.isEmpty()) tr("Alles erledigt – gerade steht nichts an.") else lines.joinToString("\n"))
            }

            val warns = Warnings.current(ctx).filter { !it.isCancel && it.rank >= 2 }
            if (warns.isNotEmpty()) {
                val top = warns.first()
                val more = if (warns.size > 1) tr(" (+${warns.size - 1})") else ""
                v.setTextViewText(R.id.w_warn, "⚠ " + top.headline + more)
                v.setViewVisibility(R.id.w_warn, View.VISIBLE)
                v.setOnClickPendingIntent(R.id.w_warn, open(ctx, "#/warnungen", 2))
            } else {
                v.setViewVisibility(R.id.w_warn, View.GONE)
            }

            v.setOnClickPendingIntent(R.id.w_open, open(ctx, "#/start", 0))
            v.setOnClickPendingIntent(R.id.w_next, open(ctx, "#/start", 0))
            v.setOnClickPendingIntent(R.id.w_sos, open(ctx, "#/sos", 1))
            return v
        }

        private fun fmt(d: Double) = if (d % 1.0 == 0.0) d.toInt().toString() else String.format(Locale.GERMANY, "%.1f", d)
    }
}
