package de.chrisdesigns.wurzelwerk

import android.app.Application
import org.mapsforge.map.android.graphics.AndroidGraphicFactory

class WurzelwerkApp : Application() {
    override fun onCreate() {
        super.onCreate()
        I18n.app = applicationContext
        CrashLog.install(this)
        Notifications.createChannels(this)
        Files.cleanup(this)
        AndroidGraphicFactory.createInstance(this)
        Reminders.schedulePeriodic(this)
        de.chrisdesigns.wurzelwerk.warn.Warnings.schedule(this)
        de.chrisdesigns.wurzelwerk.warn.Pegel.schedule(this)
    }
}
