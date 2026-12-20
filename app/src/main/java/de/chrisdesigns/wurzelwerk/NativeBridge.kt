package de.chrisdesigns.wurzelwerk

import android.content.Context
import android.content.Intent
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.webkit.JavascriptInterface
import de.chrisdesigns.wurzelwerk.map.MapActivity
import de.chrisdesigns.wurzelwerk.rescue.Rescue
import de.chrisdesigns.wurzelwerk.warn.Warnings
import de.chrisdesigns.wurzelwerk.widget.WurzelwerkWidget
import org.json.JSONArray
import org.json.JSONObject
import de.chrisdesigns.wurzelwerk.tour.TourActivity
import de.chrisdesigns.wurzelwerk.tour.TourStore

/** Funktionen, die die Web-Oberfläche über window.WurzelwerkNative aufrufen kann. */
class NativeBridge(private val activity: MainActivity) {

    @JavascriptInterface
    fun appVersion(): String = BuildConfig.VERSION_NAME

    /** Sprache der nativen Bildschirme und Benachrichtigungen ("de" oder "en") */
    @JavascriptInterface
    fun setLanguage(lang: String) {
        val old = I18n.lang(activity)
        I18n.setLang(activity, lang)
        // Widget und Benachrichtigungskanäle sofort in der neuen Sprache
        if (old != I18n.lang(activity)) activity.runOnUiThread {
            runCatching { Notifications.createChannels(activity) }
            runCatching { de.chrisdesigns.wurzelwerk.widget.WurzelwerkWidget.updateAll(activity) }
        }
    }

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
        if (text.length > 200_000) return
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
        if (content.length > 20_000_000) return
        val type = if (mime in setOf("application/json", "text/calendar", "text/plain", "application/gpx+xml")) mime else "application/octet-stream"
        activity.runOnUiThread { Files.share(activity, name.take(80), type, content) }
    }

    @JavascriptInterface
    fun notificationStatus(): String = if (Notifications.allowed(activity)) "granted" else "default"

    @JavascriptInterface
    fun requestNotifications() {
        activity.runOnUiThread { activity.requestNotificationPermission() }
    }

    @JavascriptInterface
    fun setNotifyPrefs(json: String) {
        Notifications.savePrefs(activity.applicationContext, json)
    }

    @JavascriptInterface
    fun openNotificationSettings() {
        activity.runOnUiThread {
            try {
                activity.startActivity(Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, activity.packageName))
            } catch (e: Exception) { }
        }
    }

    @JavascriptInterface
    fun setSchedule(json: String) {
        if (json.length > 500_000) return
        Reminders.saveSchedule(activity, json)
    }

    @JavascriptInterface
    fun openCompass() {
        activity.runOnUiThread { de.chrisdesigns.wurzelwerk.compass.CompassActivity.open(activity) }
    }

    @JavascriptInterface
    fun openRoutes() {
        activity.runOnUiThread { activity.startActivity(Intent(activity, MapActivity::class.java).putExtra(MapActivity.EXTRA_ROUTES, true)) }
    }

    @JavascriptInterface
    fun openPoints() {
        activity.runOnUiThread { activity.startActivity(Intent(activity, MapActivity::class.java).putExtra(MapActivity.EXTRA_POINTS, true)) }
    }

    @JavascriptInterface
    fun openMap() {
        activity.runOnUiThread { activity.startActivity(Intent(activity, MapActivity::class.java)) }
    }

    /** Abruf für die Web-Oberfläche (nur erlaubte Dienste), Antwort als Ereignis „http“. */
    @JavascriptInterface
    fun httpGet(id: String, url: String) {
        val u = android.net.Uri.parse(url)
        val path = u.path ?: ""
        val allowed = u.scheme == "https" && u.port == -1 && u.encodedUserInfo == null && !path.contains("..") &&
            ((u.host == "warnung.bund.de" && path.startsWith("/api31/")) ||
                (u.host == "www.pegelonline.wsv.de" && path.startsWith("/webservices/rest-api/v2/")))
        Thread {
            val detail = JSONObject().put("type", "http").put("id", id)
            try {
                if (!allowed) throw Net.HttpError(403)
                detail.put("ok", true).put("status", 200).put("body", Net.getText(url, onlyHost = u.host))
            } catch (e: Net.HttpError) {
                detail.put("ok", false).put("status", e.status)
            } catch (e: Exception) {
                detail.put("ok", false).put("status", 0)
            }
            activity.sendJson(detail)
        }.start()
    }

    @JavascriptInterface
    fun setPegelConfig(json: String) {
        de.chrisdesigns.wurzelwerk.warn.Pegel.saveConfig(activity.applicationContext, json)
    }

    @JavascriptInterface
    fun setWarnConfig(json: String) {
        Warnings.saveConfig(activity.applicationContext, json)
    }

    @JavascriptInterface
    fun setWidgetData(json: String) {
        WurzelwerkWidget.saveData(activity.applicationContext, json)
    }

    @JavascriptInterface
    fun rescueStatus(): String = JSONObject()
        .put("installed", Rescue.installed(activity))
        .put("count", Rescue.count(activity))
        .put("version", Rescue.version(activity))
        .toString()

    @JavascriptInterface
    fun nearestRescue(lat: Double, lon: Double): String {
        if (!Rescue.installed(activity)) return "[]"
        val arr = JSONArray()
        Rescue.nearest(activity, lat, lon).forEach {
            arr.put(JSONObject().put("name", it.point.name).put("desc", it.point.desc)
                .put("lat", it.point.lat).put("lon", it.point.lon)
                .put("dist", it.distance).put("bearing", it.bearing))
        }
        return arr.toString()
    }

    @JavascriptInterface
    fun openRescue() {
        activity.runOnUiThread {
            activity.startActivity(Intent(activity, MapActivity::class.java).putExtra(MapActivity.EXTRA_RESCUE, true))
        }
    }

    @JavascriptInterface
    fun openTour(contactsJson: String) {
        if (contactsJson.length <= 20_000) TourStore.saveContacts(activity, contactsJson)
        activity.runOnUiThread { activity.startActivity(Intent(activity, TourActivity::class.java)) }
    }
}
