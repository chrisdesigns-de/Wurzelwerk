package de.chrisdesigns.wurzelwerk

import android.content.Context
import android.content.Intent
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.webkit.JavascriptInterface
import de.chrisdesigns.wurzelwerk.map.MapActivity
import de.chrisdesigns.wurzelwerk.tour.TourActivity
import de.chrisdesigns.wurzelwerk.tour.TourStore

/** Funktionen, die die Web-Oberfläche über window.WurzelwerkNative aufrufen kann. */
class NativeBridge(private val activity: MainActivity) {

    @JavascriptInterface
    fun appVersion(): String = BuildConfig.VERSION_NAME

    @JavascriptInterface
    fun torch(on: Boolean): Boolean {
        return try {
            val cm = activity.getSystemService(Context.CAMERA_SERVICE) as CameraManager
            val id = cm.cameraIdList.firstOrNull { cm.getCameraCharacteristics(it).get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true }
                ?: return false
            cm.setTorchMode(id, on)
            true
        } catch (e: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun shareText(title: String, text: String) {
        val send = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_SUBJECT, title)
            putExtra(Intent.EXTRA_TEXT, text)
        }
        activity.runOnUiThread { activity.startActivity(Intent.createChooser(send, title)) }
    }

    /** Speichert Text als Datei und öffnet das Teilen-Menü (z. B. „In Dateien speichern“). */
    @JavascriptInterface
    fun saveFile(name: String, mime: String, content: String) {
        activity.runOnUiThread { Files.share(activity, name, mime, content) }
    }

    @JavascriptInterface
    fun notificationStatus(): String = if (Notifications.allowed(activity)) "granted" else "default"

    @JavascriptInterface
    fun requestNotifications() {
        activity.runOnUiThread { activity.requestNotificationPermission() }
    }

    @JavascriptInterface
    fun setSchedule(json: String) {
        Reminders.saveSchedule(activity, json)
    }

    @JavascriptInterface
    fun openMap() {
        activity.runOnUiThread { activity.startActivity(Intent(activity, MapActivity::class.java)) }
    }

    @JavascriptInterface
    fun openTour(contactsJson: String) {
        TourStore.saveContacts(activity, contactsJson)
        activity.runOnUiThread { activity.startActivity(Intent(activity, TourActivity::class.java)) }
    }
}
