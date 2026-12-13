package de.chrisdesigns.wurzelwerk.route

import android.util.Xml
import org.xmlpull.v1.XmlPullParser
import java.io.InputStream
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

/** Einfaches Lesen und Schreiben von GPX-Dateien (Tracks, Routen, Wegpunkte). */
object Gpx {

    data class Result(val name: String, val points: List<RoutePoint>)

    fun parse(input: InputStream): Result {
        val p = Xml.newPullParser()
        p.setFeature(XmlPullParser.FEATURE_PROCESS_NAMESPACES, false)
        p.setInput(input, null)
        val trk = mutableListOf<RoutePoint>()
        val rte = mutableListOf<RoutePoint>()
        val wpt = mutableListOf<RoutePoint>()
        var name = ""
        var current: MutableList<RoutePoint>? = null
        var lat = 0.0; var lon = 0.0; var ele: Double? = null
        var depthName = false
        var inPoint = false
        var text = StringBuilder()
        var event = p.eventType
        while (event != XmlPullParser.END_DOCUMENT) {
            val tag = p.name?.substringAfter(':')
            when (event) {
                XmlPullParser.START_TAG -> {
                    text = StringBuilder()
                    when (tag) {
                        "trkpt", "rtept", "wpt" -> {
                            current = when (tag) { "trkpt" -> trk; "rtept" -> rte; else -> wpt }
                            lat = p.getAttributeValue(null, "lat")?.toDoubleOrNull() ?: Double.NaN
                            lon = p.getAttributeValue(null, "lon")?.toDoubleOrNull() ?: Double.NaN
                            ele = null; inPoint = true
                        }
                        "name" -> depthName = !inPoint && name.isEmpty()
                    }
                }
                XmlPullParser.TEXT -> text.append(p.text)
                XmlPullParser.END_TAG -> when (tag) {
                    "ele" -> if (inPoint) ele = text.toString().trim().toDoubleOrNull()
                    "name" -> if (depthName) { name = text.toString().trim(); depthName = false }
                    "trkpt", "rtept", "wpt" -> {
                        if (!lat.isNaN() && !lon.isNaN()) current?.add(RoutePoint(lat, lon, ele))
                        inPoint = false
                    }
                }
            }
            event = p.next()
        }
        val pts = when {
            trk.size >= 2 -> trk
            rte.size >= 2 -> rte
            else -> wpt
        }
        return Result(name, simplify(pts))
    }

    /** Sehr dichte Tracks ausdünnen (Punkte näher als 5 m entfernen). */
    private fun simplify(pts: List<RoutePoint>): List<RoutePoint> {
        if (pts.size < 3) return pts
        val out = mutableListOf(pts.first())
        for (i in 1 until pts.size - 1) if (Geo.distance(out.last(), pts[i]) >= 5) out.add(pts[i])
        out.add(pts.last())
        return out
    }

    private fun esc(s: String) = s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;")

    fun write(name: String, points: List<RoutePoint>, asTrack: Boolean = true): String {
        val iso = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.ROOT).apply { timeZone = TimeZone.getTimeZone("UTC") }
        val sb = StringBuilder()
        sb.append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n")
        sb.append("<gpx version=\"1.1\" creator=\"Wurzelwerk\" xmlns=\"http://www.topografix.com/GPX/1/1\">\n")
        sb.append("  <metadata><name>").append(esc(name)).append("</name></metadata>\n")
        val (outer, seg, pt) = if (asTrack) Triple("trk", "trkseg", "trkpt") else Triple("rte", null, "rtept")
        sb.append("  <$outer><name>").append(esc(name)).append("</name>\n")
        if (seg != null) sb.append("    <$seg>\n")
        for (p in points) {
            sb.append(String.format(Locale.ROOT, "      <%s lat=\"%.6f\" lon=\"%.6f\">", pt, p.lat, p.lon))
            p.ele?.let { sb.append(String.format(Locale.ROOT, "<ele>%.1f</ele>", it)) }
            p.time?.let { sb.append("<time>").append(iso.format(Date(it))).append("</time>") }
            sb.append("</$pt>\n")
        }
        if (seg != null) sb.append("    </$seg>\n")
        sb.append("  </$outer>\n</gpx>\n")
        return sb.toString()
    }
}
