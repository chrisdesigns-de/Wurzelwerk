package de.chrisdesigns.wurzelwerk.rescue

import de.chrisdesigns.wurzelwerk.tr
import android.content.Context
import android.util.Xml
import de.chrisdesigns.wurzelwerk.Net
import de.chrisdesigns.wurzelwerk.route.Geo
import org.xmlpull.v1.XmlPullParser
import java.io.File
import java.io.InputStream
import java.util.zip.ZipInputStream
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin

data class RescuePoint(val lat: Double, val lon: Double, val name: String, val desc: String)

/**
 * Forstliche Rettungspunkte des KWF (www.rettungspunkte-forst.de), Lizenz CC BY-ND 4.0.
 * Die Daten werden auf Wunsch einmal heruntergeladen und unverändert angezeigt.
 */
object Rescue {
    const val PAGE = "https://kwf2020.kwf-online.de/rettungspunkte-download-ja/"
    private const val FALLBACK = "https://docs.rettungspunkte-forst.de/KWF_RP_V2_21_GPX.zip"
    const val ATTRIBUTION = "© KWF-Rettungspunkte, Datenurheber, www.rettungspunkte-forst.de"

    private fun file(ctx: Context) = File(ctx.filesDir, "rettungspunkte.tsv")
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("rettungspunkte", Context.MODE_PRIVATE)

    @Volatile private var cache: Array<RescuePoint>? = null

    fun installed(ctx: Context) = file(ctx).exists() && file(ctx).length() > 0
    fun version(ctx: Context): String = prefs(ctx).getString("version", "").orEmpty()
    fun count(ctx: Context): Int = prefs(ctx).getInt("count", 0)
    fun loadedAt(ctx: Context): Long = prefs(ctx).getLong("loadedAt", 0)

    fun delete(ctx: Context) {
        file(ctx).delete()
        prefs(ctx).edit().clear().apply()
        cache = null
    }

    /** Lädt die aktuelle GPX-Ausgabe herunter (läuft im Hintergrund-Thread). */
    fun download(ctx: Context, progress: (String) -> Unit) {
        progress(tr("Suche aktuelle Version …"))
        val url = try {
            Regex("""https://docs\.rettungspunkte-forst\.de/KWF_RP_V[0-9_]+_GPX\.zip""").find(Net.getText(PAGE))?.value ?: FALLBACK
        } catch (e: Exception) { FALLBACK }
        val version = Regex("""V(\d+)_(\d+)""").find(url)?.let { "${it.groupValues[1]}.${it.groupValues[2]}" } ?: ""
        val zip = File(ctx.cacheDir, "rettungspunkte.zip")
        Net.download(url, zip, maxBytes = 60L * 1024 * 1024) { done, total ->
            progress(if (total > 0) tr("Lade … ${done * 100 / total} %") else tr("Lade … ${done / 1_000_000} MB"))
        }
        progress(tr("Bereite Daten auf …"))
        val points = ArrayList<RescuePoint>(70_000)
        ZipInputStream(zip.inputStream().buffered()).use { zin ->
            while (true) {
                val e = zin.nextEntry ?: break
                if (!e.isDirectory && e.name.lowercase().endsWith(".gpx")) parse(Limited(zin, 300L * 1024 * 1024), points)
                if (points.size > MAX_POINTS) throw IllegalStateException(tr("Unerwartet viele Rettungspunkte – Datei verworfen"))
            }
        }
        zip.delete()
        if (points.isEmpty()) throw IllegalStateException(tr("Keine Rettungspunkte in der Datei gefunden"))
        points.sortBy { it.lat }
        val tmp = File(ctx.filesDir, "rettungspunkte.tmp")
        tmp.bufferedWriter().use { w ->
            for (p in points) {
                w.append(p.lat.toString()).append('\t').append(p.lon.toString()).append('\t')
                    .append(clean(p.name)).append('\t').append(clean(p.desc)).append('\n')
            }
        }
        tmp.renameTo(file(ctx))
        prefs(ctx).edit().putString("version", version).putInt("count", points.size)
            .putLong("loadedAt", System.currentTimeMillis()).apply()
        cache = points.toTypedArray()
    }

    private fun clean(s: String) = s.replace('\t', ' ').replace('\n', ' ').replace('\r', ' ').trim()

    private const val MAX_POINTS = 500_000

    /** Liest höchstens [limit] Bytes (Schutz vor „Zip-Bomben“) und schließt den Zip-Strom nicht. */
    private class Limited(val inner: InputStream, val limit: Long) : InputStream() {
        private var count = 0L
        override fun read(): Int {
            val b = inner.read()
            if (b >= 0 && ++count > limit) throw IllegalStateException(tr("Datei zu groß"))
            return b
        }
        override fun read(b: ByteArray, off: Int, len: Int): Int {
            val n = inner.read(b, off, len)
            if (n > 0) { count += n; if (count > limit) throw IllegalStateException(tr("Datei zu groß")) }
            return n
        }
        override fun close() {}
    }

    private fun parse(input: InputStream, out: MutableList<RescuePoint>) {
        val p = Xml.newPullParser()
        p.setFeature(XmlPullParser.FEATURE_PROCESS_NAMESPACES, false)
        p.setInput(input, null)
        var inWpt = false
        var lat = 0.0; var lon = 0.0
        var name = ""; var desc = ""; var cmt = ""
        val text = StringBuilder()
        var ev = p.eventType
        while (ev != XmlPullParser.END_DOCUMENT) {
            val tag = p.name?.substringAfter(':')
            when (ev) {
                XmlPullParser.START_TAG -> {
                    text.setLength(0)
                    if (tag == "wpt") {
                        inWpt = true
                        lat = p.getAttributeValue(null, "lat")?.toDoubleOrNull() ?: Double.NaN
                        lon = p.getAttributeValue(null, "lon")?.toDoubleOrNull() ?: Double.NaN
                        name = ""; desc = ""; cmt = ""
                    }
                }
                XmlPullParser.TEXT -> text.append(p.text)
                XmlPullParser.END_TAG -> if (inWpt) when (tag) {
                    "name" -> name = text.toString().trim()
                    "desc" -> desc = text.toString().trim()
                    "cmt" -> cmt = text.toString().trim()
                    "wpt" -> {
                        inWpt = false
                        if (!lat.isNaN() && !lon.isNaN() && lat in -90.0..90.0 && lon in -180.0..180.0 && name.isNotEmpty() && out.size <= MAX_POINTS)
                            out.add(RescuePoint(lat, lon, name.take(40), desc.ifEmpty { cmt }.take(300)))
                    }
                }
            }
            ev = p.next()
        }
    }

    /** Alle Punkte, nach Breite sortiert (lazy aus der Datei gelesen). */
    fun points(ctx: Context): Array<RescuePoint> {
        cache?.let { return it }
        synchronized(this) {
            cache?.let { return it }
            val f = file(ctx)
            if (!f.exists()) return emptyArray()
            val list = ArrayList<RescuePoint>(70_000)
            f.bufferedReader().useLines { lines ->
                lines.forEach { l ->
                    val a = l.split('\t')
                    if (a.size >= 3) {
                        val la = a[0].toDoubleOrNull(); val lo = a[1].toDoubleOrNull()
                        if (la != null && lo != null) list.add(RescuePoint(la, lo, a[2], a.getOrElse(3) { "" }))
                    }
                }
            }
            return list.toTypedArray().also { cache = it }
        }
    }

    private fun lowerBound(arr: Array<RescuePoint>, lat: Double): Int {
        var lo = 0; var hi = arr.size
        while (lo < hi) { val m = (lo + hi) ushr 1; if (arr[m].lat < lat) lo = m + 1 else hi = m }
        return lo
    }

    fun inBox(ctx: Context, minLat: Double, maxLat: Double, minLon: Double, maxLon: Double, limit: Int = 3000): List<RescuePoint> {
        val arr = points(ctx)
        val out = ArrayList<RescuePoint>()
        var i = lowerBound(arr, minLat)
        while (i < arr.size && arr[i].lat <= maxLat && out.size < limit) {
            val p = arr[i]
            if (p.lon in minLon..maxLon) out.add(p)
            i++
        }
        return out
    }

    data class Near(val point: RescuePoint, val distance: Double, val bearing: Double)

    fun nearest(ctx: Context, lat: Double, lon: Double, n: Int = 3, maxKm: Double = 30.0): List<Near> {
        val dLat = maxKm / 111.0
        val dLon = maxKm / (111.0 * cos(Math.toRadians(lat)).coerceAtLeast(0.1))
        return inBox(ctx, lat - dLat, lat + dLat, lon - dLon, lon + dLon, 100_000)
            .map { Near(it, Geo.distance(lat, lon, it.lat, it.lon), bearing(lat, lon, it.lat, it.lon)) }
            .filter { it.distance <= maxKm * 1000 }
            .sortedBy { it.distance }
            .take(n)
    }

    fun bearing(lat1: Double, lon1: Double, lat2: Double, lon2: Double): Double {
        val p1 = Math.toRadians(lat1); val p2 = Math.toRadians(lat2)
        val dl = Math.toRadians(lon2 - lon1)
        val y = sin(dl) * cos(p2)
        val x = cos(p1) * sin(p2) - sin(p1) * cos(p2) * cos(dl)
        return (Math.toDegrees(atan2(y, x)) + 360) % 360
    }
}
