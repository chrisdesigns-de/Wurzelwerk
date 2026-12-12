package de.chrisdesigns.wurzelwerk.tour

import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.IBinder
import android.os.Looper
import androidx.core.content.ContextCompat
import de.chrisdesigns.wurzelwerk.Notifications
import de.chrisdesigns.wurzelwerk.R

/** Zeichnet während einer Tour den GPS-Weg auf (ohne Google-Dienste). */
class TourService : Service() {

    private val listener = LocationListener { loc ->
        TourStore.addPoint(this, loc.latitude, loc.longitude, loc.time)
    }

    override fun onBind(intent: Intent?): IBinder? = null

    @SuppressLint("MissingPermission")
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val tour = TourStore.load(this)
        if (tour == null || !tour.active) { stopSelf(); return START_NOT_STICKY }

        val n = notification(tour)
        if (Build.VERSION.SDK_INT >= 29) startForeground(NOTIF_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION)
        else startForeground(NOTIF_ID, n)

        val lm = getSystemService(LocationManager::class.java)
        lm.removeUpdates(listener)
        try {
            if (lm.isProviderEnabled(LocationManager.GPS_PROVIDER))
                lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 30_000L, 15f, listener, Looper.getMainLooper())
            if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER))
                lm.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 120_000L, 50f, listener, Looper.getMainLooper())
        } catch (e: SecurityException) {
            // ohne Standortfreigabe läuft nur die Rückkehr-Erinnerung
        }
        return START_STICKY
    }

    private fun notification(t: Tour): Notification = buildNotification(this, t)

    override fun onDestroy() {
        getSystemService(LocationManager::class.java).removeUpdates(listener)
        super.onDestroy()
    }

    companion object {
        const val NOTIF_ID = 2001

        fun start(ctx: Context) {
            ContextCompat.startForegroundService(ctx, Intent(ctx, TourService::class.java))
        }

        fun stop(ctx: Context) {
            ctx.stopService(Intent(ctx, TourService::class.java))
        }

        /** Laufende Benachrichtigung mit neuer Rückkehrzeit aktualisieren */
        fun refresh(ctx: Context) {
            val t = TourStore.load(ctx) ?: return
            if (t.active && Notifications.allowed(ctx))
                ctx.getSystemService(NotificationManager::class.java).notify(NOTIF_ID, buildNotification(ctx, t))
        }

        fun buildNotification(ctx: Context, t: Tour): Notification {
        val open = PendingIntent.getActivity(
            ctx, 0, Intent(ctx, TourActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        return Notification.Builder(ctx, Notifications.CH_TOUR_RUNNING)
            .setSmallIcon(R.drawable.ic_stat)
            .setContentTitle("Tour läuft" + if (t.name.isNotBlank()) ": ${t.name}" else "")
            .setContentText("Zurück bis ${TourStore.fmtTime(t.returnAt)}")
            .setContentIntent(open)
            .setOngoing(true)
            .build()
    }
    }
}
