package de.chrisdesigns.wurzelwerk.tour

import de.chrisdesigns.wurzelwerk.tr
import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import de.chrisdesigns.wurzelwerk.Notifications
import de.chrisdesigns.wurzelwerk.R

/**
 * Rückkehrzeit überschritten: Benachrichtigung mit dem Vorschlag, eine
 * vorgefertigte Nachricht an den Notfallkontakt zu senden. Es wird nichts
 * automatisch verschickt – du entscheidest selbst.
 */
class TourAlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val tour = TourStore.load(context) ?: return
        if (!tour.active) return
        show(context, tour)
        // Nach 15 Minuten erneut erinnern, bis die Tour beendet wird
        TourAlarms.schedule(context, System.currentTimeMillis() + 15 * 60_000L)
    }

    companion object {
        const val NOTIF_ID = 2002

        fun smsIntent(tour: Tour): Intent {
            val uri = Uri.parse("smsto:" + Uri.encode(tour.contactTel))
            return Intent(Intent.ACTION_SENDTO, uri).apply {
                putExtra("sms_body", TourStore.message(tour))
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
        }

        fun show(ctx: Context, tour: Tour) {
            val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            val open = PendingIntent.getActivity(ctx, 10, Intent(ctx, TourActivity::class.java), flags)
            val back = PendingIntent.getBroadcast(ctx, 11,
                Intent(ctx, TourActionReceiver::class.java).setAction(TourActionReceiver.ACTION_BACK), flags)
            val extend = PendingIntent.getBroadcast(ctx, 12,
                Intent(ctx, TourActionReceiver::class.java).setAction(TourActionReceiver.ACTION_EXTEND), flags)

            val b = Notification.Builder(ctx, Notifications.CH_TOUR_ALARM)
                .setSmallIcon(R.drawable.ic_stat)
                .setContentTitle(tr("Bist du zurück?"))
                .setCategory(Notification.CATEGORY_REMINDER)
                .setContentIntent(open)
                .setAutoCancel(false)
                .addAction(Notification.Action.Builder(null, tr("Ich bin zurück"), back).build())
                .addAction(Notification.Action.Builder(null, tr("+30 Min"), extend).build())

            if (tour.contactTel.isNotBlank()) {
                val sms = PendingIntent.getActivity(ctx, 13, smsIntent(tour), flags)
                val text = tr("Deine geplante Rückkehr (${TourStore.fmtTime(tour.returnAt)}) ist vorbei. ") +
                    tr("Soll ${tour.contactName.ifBlank { tour.contactTel }} eine vorbereitete Nachricht mit deinem letzten Standort bekommen?")
                b.setContentText(text).setStyle(Notification.BigTextStyle().bigText(text))
                b.addAction(Notification.Action.Builder(null, tr("Nachricht senden"), sms).build())
            } else {
                val text = tr("Deine geplante Rückkehr (${TourStore.fmtTime(tour.returnAt)}) ist vorbei. Melde dich bei jemandem, falls du Hilfe brauchst.")
                b.setContentText(text).setStyle(Notification.BigTextStyle().bigText(text))
            }
            if (Notifications.allowed(ctx)) ctx.getSystemService(NotificationManager::class.java).notify(NOTIF_ID, b.build())
        }
    }
}
