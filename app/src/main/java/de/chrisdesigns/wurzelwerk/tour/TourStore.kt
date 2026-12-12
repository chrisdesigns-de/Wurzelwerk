package de.chrisdesigns.wurzelwerk.tour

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
            )
        } catch (e: Exception) { null }
    }

    fun save(ctx: Context, t: Tour) {
        val o = JSONObject()
            .put("active", t.active).put("name", t.name).put("note", t.note)
            .put("startedAt", t.startedAt).put("returnAt", t.returnAt)
            .put("contactName", t.contactName).put("contactTel", t.contactTel)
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

    /** Vorgefertigte Nachricht an den Notfallkontakt */
    fun message(t: Tour): String {
        val sb = StringBuilder()
        sb.append("Hallo ${t.contactName.ifBlank { "" }}".trim()).append(", ich bin von meiner Tour")
        if (t.name.isNotBlank()) sb.append(" „${t.name}“")
        sb.append(" noch nicht zurück (geplant bis ${fmtTime(t.returnAt)}).")
        if (t.lastLat != null && t.lastLon != null) {
            sb.append(" Letzter bekannter Standort (${fmtTime(t.lastTime ?: 0)}): ")
            sb.append(String.format(java.util.Locale.ROOT, "%.5f, %.5f", t.lastLat, t.lastLon))
            sb.append(" – https://www.openstreetmap.org/?mlat=")
            sb.append(String.format(java.util.Locale.ROOT, "%.5f&mlon=%.5f#map=16/%.5f/%.5f", t.lastLat, t.lastLon, t.lastLat, t.lastLon))
        }
        if (t.note.isNotBlank()) sb.append(" Hinweis: ${t.note}")
        sb.append(" Bitte melde dich bei mir. (Gesendet mit Wurzelwerk)")
        return sb.toString()
    }

    fun fmtTime(ms: Long): String =
        java.text.SimpleDateFormat("dd.MM. HH:mm", java.util.Locale.GERMANY).format(java.util.Date(ms))
}
