package de.chrisdesigns.wurzelwerk

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import de.chrisdesigns.wurzelwerk.tour.TourAlarms
import de.chrisdesigns.wurzelwerk.tour.TourStore

/** Nach einem Neustart: Erinnerungen und ggf. den Tour-Alarm wieder einplanen. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Intent.ACTION_BOOT_COMPLETED) return
        Reminders.schedulePeriodic(context)
        val tour = TourStore.load(context)
        if (tour != null && tour.active) TourAlarms.schedule(context, tour.returnAt)
    }
}
