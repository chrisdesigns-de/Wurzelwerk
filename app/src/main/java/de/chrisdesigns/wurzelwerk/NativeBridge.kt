package de.chrisdesigns.wurzelwerk

import android.content.Context
import android.content.Intent
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.webkit.JavascriptInterface
import androidx.core.content.FileProvider
import de.chrisdesigns.wurzelwerk.map.MapActivity
import de.chrisdesigns.wurzelwerk.tour.TourActivity
import de.chrisdesigns.wurzelwerk.tour.TourStore
import java.io.File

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
        val dir = File(activity.cacheDir, "shared").apply { mkdirs() }
        val safe = name.replace(Regex("[^A-Za-z0-9._-]"), "_")
        val file = File(dir, safe).apply { writeText(content, Charsets.UTF_8) }
        val uri = FileProvider.getUriForFile(activity, activity.packageName + ".files", file)
        val send = Intent(Intent.ACTION_SEND).apply {
            type = mime
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        activity.runOnUiThread { activity.startActivity(Intent.createChooser(send, safe)) }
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
