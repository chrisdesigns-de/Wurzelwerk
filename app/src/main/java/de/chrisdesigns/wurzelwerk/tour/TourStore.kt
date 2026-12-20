package de.chrisdesigns.wurzelwerk.tour

import de.chrisdesigns.wurzelwerk.I18n
import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File

/** Gespeicherter Zustand einer Tour (eine aktive Tour gleichzeitig). */
data class Tour(
    val active: Boolean,
    val name: String,
    val note: String,
    val startedAt: Long,
    val returnAt: Long,
    val contactName: String,
    val contactTel: String,
    val lastLat: Double? = null,
    val lastLon: Double? = null,
    val lastTime: Long? = null,
    val routeId: String = "",
    val routeName: String = "",
    val routeKm: Double = 0.0,
    val offRoute: Boolean = false,
)

data class Contact(val name: String, val tel: String)

object TourStore {
    private const val PREFS = "tour"

    private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    private fun trackFile(ctx: Context) = File(ctx.filesDir, "tour-track.csv")

    fun load(ctx: Context): Tour? {
        val raw = prefs(ctx).getString("tour", null) ?: return null
        return try {
            val o = JSONObject(raw)
            Tour(
                active = o.optBoolean("active"),
                name = o.optString("name"),
                note = o.optString("note"),
                startedAt = o.optLong("startedAt"),
                returnAt = o.optLong("returnAt"),
                contactName = o.optString("contactName"),
                contactTel = o.optString("contactTel"),
                lastLat = if (o.has("lastLat")) o.getDouble("lastLat") else null,
                lastLon = if (o.has("lastLon")) o.getDouble("lastLon") else null,
                lastTime = if (o.has("lastTime")) o.getLong("lastTime") else null,
                routeId = o.optString("routeId"),
                routeName = o.optString("routeName"),
                routeKm = o.optDouble("routeKm", 0.0),
                offRoute = o.optBoolean("offRoute"),
            )
        } catch (e: Exception) { null }
    }

    fun save(ctx: Context, t: Tour) {
        val o = JSONObject()
            .put("active", t.active).put("name", t.name).put("note", t.note)
            .put("startedAt", t.startedAt).put("returnAt", t.returnAt)
            .put("contactName", t.contactName).put("contactTel", t.contactTel)
            .put("routeId", t.routeId).put("routeName", t.routeName).put("routeKm", t.routeKm)
            .put("offRoute", t.offRoute)
        t.lastLat?.let { o.put("lastLat", it) }
        t.lastLon?.let { o.put("lastLon", it) }
        t.lastTime?.let { o.put("lastTime", it) }
        prefs(ctx).edit().putString("tour", o.toString()).apply()
    }

    fun start(ctx: Context, t: Tour) {
        trackFile(ctx).delete()
        save(ctx, t)
    }

    fun finish(ctx: Context) {
        load(ctx)?.let { save(ctx, it.copy(active = false)) }
    }

    fun addPoint(ctx: Context, lat: Double, lon: Double, time: Long) {
        val t = load(ctx) ?: return
        save(ctx, t.copy(lastLat = lat, lastLon = lon, lastTime = time))
        trackFile(ctx).appendText("$lat,$lon,$time\n")
    }

    /** Aufgezeichneter Weg mit Zeitstempeln (für GPX) */
    fun trackPoints(ctx: Context): List<de.chrisdesigns.wurzelwerk.route.RoutePoint> {
        val f = trackFile(ctx)
        if (!f.exists()) return emptyList()
        return f.readLines().mapNotNull { line ->
            val p = line.split(',')
            val lat = p.getOrNull(0)?.toDoubleOrNull(); val lon = p.getOrNull(1)?.toDoubleOrNull()
            if (lat == null || lon == null) null
            else de.chrisdesigns.wurzelwerk.route.RoutePoint(lat, lon, null, p.getOrNull(2)?.toLongOrNull())
        }
    }

    fun track(ctx: Context): List<Pair<Double, Double>> {
        val f = trackFile(ctx)
        if (!f.exists()) return emptyList()
        return f.readLines().mapNotNull { line ->
            val p = line.split(',')
            if (p.size >= 2) p[0].toDoubleOrNull()?.let { a -> p[1].toDoubleOrNull()?.let { b -> a to b } } else null
        }
    }

    /** Notfallkontakte aus dem Familienplan der Web-App */
    fun saveContacts(ctx: Context, json: String) {
        prefs(ctx).edit().putString("contacts", json).apply()
    }

    fun contacts(ctx: Context): List<Contact> = try {
        val arr = JSONArray(prefs(ctx).getString("contacts", "[]"))
        (0 until arr.length()).mapNotNull { i ->
            val o = arr.optJSONObject(i) ?: return@mapNotNull null
            val tel = o.optString("tel").trim()
            if (tel.isEmpty()) null else Contact(o.optString("name").ifBlank { tel }, tel)
        }
    } catch (e: Exception) { emptyList() }

    /** Vorgefertigte Nachricht an den Notfallkontakt (in der Sprache der App) */
    fun message(t: Tour): String {
        val en = I18n.app?.let { I18n.lang(it) } == "en"
        val sb = StringBuilder()
        val hello = if (en) "Hi" else "Hallo"
        sb.append("$hello ${t.contactName.ifBlank { "" }}".trim())
        sb.append(if (en) ", I'm not back from my tour" else ", ich bin von meiner Tour")
        if (t.name.isNotBlank()) sb.append(" „${t.name}“")
        sb.append(if (en) " yet (planned until ${fmtTime(t.returnAt)})." else " noch nicht zurück (geplant bis ${fmtTime(t.returnAt)}).")
        if (t.lastLat != null && t.lastLon != null) {
            sb.append(if (en) " Last known location (${fmtTime(t.lastTime ?: 0)}): " else " Letzter bekannter Standort (${fmtTime(t.lastTime ?: 0)}): ")
            sb.append(String.format(java.util.Locale.ROOT, "%.5f, %.5f", t.lastLat, t.lastLon))
            sb.append(" (UTM ").append(de.chrisdesigns.wurzelwerk.utm.Utm.format(t.lastLat, t.lastLon)).append(")")
            sb.append(" – https://www.openstreetmap.org/?mlat=")
            sb.append(String.format(java.util.Locale.ROOT, "%.5f&mlon=%.5f#map=16/%.5f/%.5f", t.lastLat, t.lastLon, t.lastLat, t.lastLon))
        }
        if (t.routeName.isNotBlank()) {
            sb.append(if (en) " Planned route: „${t.routeName}“" else " Geplante Route: „${t.routeName}“")
            if (t.routeKm > 0) sb.append(String.format(if (en) java.util.Locale.UK else java.util.Locale.GERMANY, " (%.1f km)", t.routeKm))
            sb.append(".")
            if (t.offRoute) sb.append(if (en) " I was last off the route." else " Ich war zuletzt abseits der Route.")
        }
        if (t.note.isNotBlank()) sb.append(if (en) " Note: ${t.note}" else " Hinweis: ${t.note}")
        sb.append(if (en) " Please get in touch with me. (Sent with Wurzelwerk)" else " Bitte melde dich bei mir. (Gesendet mit Wurzelwerk)")
        return sb.toString()
    }

    fun fmtTime(ms: Long): String =
        java.text.SimpleDateFormat("dd.MM. HH:mm", java.util.Locale.GERMANY).format(java.util.Date(ms))
}
