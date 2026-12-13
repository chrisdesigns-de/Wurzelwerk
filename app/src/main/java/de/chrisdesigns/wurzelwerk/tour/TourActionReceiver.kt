package de.chrisdesigns.wurzelwerk.tour

import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Aktionen aus der Benachrichtigung: zurück / verlängern. */
class TourActionReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            ACTION_BACK -> finishTour(context)
            ACTION_EXTEND -> extend(context, 30)
        }
    }

    companion object {
        const val ACTION_BACK = "de.chrisdesigns.wurzelwerk.TOUR_BACK"
        const val ACTION_EXTEND = "de.chrisdesigns.wurzelwerk.TOUR_EXTEND"

        fun finishTour(ctx: Context) {
            TourAlarms.cancel(ctx)
            TourStore.finish(ctx)
            TourService.stop(ctx)
            ctx.getSystemService(NotificationManager::class.java).cancel(TourAlarmReceiver.NOTIF_ID)
            ctx.getSystemService(NotificationManager::class.java).cancel(TourService.ROUTE_NOTIF_ID)
        }

        fun extend(ctx: Context, minutes: Int) {
            val t = TourStore.load(ctx) ?: return
            if (!t.active) return
            val base = maxOf(t.returnAt, System.currentTimeMillis())
            val updated = t.copy(returnAt = base + minutes * 60_000L)
            TourStore.save(ctx, updated)
            TourAlarms.schedule(ctx, updated.returnAt)
            ctx.getSystemService(NotificationManager::class.java).cancel(TourAlarmReceiver.NOTIF_ID)
            TourService.refresh(ctx) // Benachrichtigung mit neuer Zeit aktualisieren
        }
    }
}
