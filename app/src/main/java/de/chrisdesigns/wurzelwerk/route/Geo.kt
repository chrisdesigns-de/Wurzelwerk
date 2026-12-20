package de.chrisdesigns.wurzelwerk.route

import de.chrisdesigns.wurzelwerk.I18n
import de.chrisdesigns.wurzelwerk.tr

import java.util.Locale
import kotlin.math.abs
import kotlin.math.asin
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt

object Geo {
    private const val R = 6_371_000.0

    fun distance(lat1: Double, lon1: Double, lat2: Double, lon2: Double): Double {
        val dLat = Math.toRadians(lat2 - lat1)
        val dLon = Math.toRadians(lon2 - lon1)
        val a = sin(dLat / 2) * sin(dLat / 2) +
            cos(Math.toRadians(lat1)) * cos(Math.toRadians(lat2)) * sin(dLon / 2) * sin(dLon / 2)
        return 2 * R * asin(sqrt(min(1.0, a)))
    }

    fun distance(a: RoutePoint, b: RoutePoint) = distance(a.lat, a.lon, b.lat, b.lon)

    fun length(pts: List<RoutePoint>): Double {
        var s = 0.0
        for (i in 1 until pts.size) s += distance(pts[i - 1], pts[i])
        return s
    }

    /** Auf- und Abstieg in Metern, nur wenn Höhendaten vorhanden sind (kleine Schwankungen werden ignoriert). */
    fun ascent(pts: List<RoutePoint>): Pair<Double, Double>? {
        val e = pts.mapNotNull { it.ele }
        if (e.size < 2 || e.size < pts.size / 2) return null
        var up = 0.0; var down = 0.0; var ref = e[0]
        for (v in e.drop(1)) {
            val d = v - ref
            if (abs(d) >= 5) { if (d > 0) up += d else down -= d; ref = v }
        }
        return up to down
    }

    /**
     * Gehzeit nach DIN 33466: 4 km/h in der Ebene, 300 Hm/h bergauf, 500 Hm/h bergab.
     * Der kleinere Wert zählt zur Hälfte zum größeren.
     */
    fun walkMinutes(lengthM: Double, up: Double, down: Double): Int {
        val h = lengthM / 1000.0 / 4.0
        val v = up / 300.0 + down / 500.0
        return ((max(h, v) + min(h, v) / 2) * 60).roundToInt()
    }

    fun fmtDistance(m: Double): String =
        if (m < 1000) "${m.roundToInt()} m" else String.format(if (I18n.app?.let { I18n.lang(it) } == "en") Locale.UK else Locale.GERMANY, "%.1f km", m / 1000)

    fun fmtDuration(min: Int): String {
        val h = min / 60; val m = min % 60
        return when {
            h == 0 -> tr("$m Min")
            m == 0 -> tr("$h Std")
            else -> tr("$h Std $m Min")
        }
    }

    /** Abstand eines Punkts zur Route und zurückgelegte Strecke entlang der Route. */
    data class Match(val distanceM: Double, val alongM: Double)

    fun match(lat: Double, lon: Double, pts: List<RoutePoint>): Match? {
        if (pts.isEmpty()) return null
        if (pts.size == 1) return Match(distance(lat, lon, pts[0].lat, pts[0].lon), 0.0)
        // lokale ebene Projektion in Metern
        val kx = 111_320.0 * cos(Math.toRadians(lat)); val ky = 110_540.0
        var best = Double.MAX_VALUE; var along = 0.0; var acc = 0.0
        for (i in 1 until pts.size) {
            val ax = (pts[i - 1].lon - lon) * kx; val ay = (pts[i - 1].lat - lat) * ky
            val bx = (pts[i].lon - lon) * kx; val by = (pts[i].lat - lat) * ky
            val dx = bx - ax; val dy = by - ay
            val len2 = dx * dx + dy * dy
            val t = if (len2 == 0.0) 0.0 else ((-ax * dx - ay * dy) / len2).coerceIn(0.0, 1.0)
            val px = ax + t * dx; val py = ay + t * dy
            val d = sqrt(px * px + py * py)
            val seg = sqrt(len2)
            if (d < best) { best = d; along = acc + t * seg }
            acc += seg
        }
        return Match(best, along)
    }

    fun osmLink(lat: Double, lon: Double) =
        String.format(Locale.ROOT, "https://www.openstreetmap.org/?mlat=%.5f&mlon=%.5f#map=15/%.5f/%.5f", lat, lon, lat, lon)
}
