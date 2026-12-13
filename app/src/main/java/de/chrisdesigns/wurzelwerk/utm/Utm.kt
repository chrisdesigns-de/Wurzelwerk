package de.chrisdesigns.wurzelwerk.utm

import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt
import kotlin.math.tan

/** WGS84 → UTM (wie in js/utm.js der Web-App). */
object Utm {
    private const val A = 6378137.0
    private const val F = 1 / 298.257223563
    private const val K0 = 0.9996
    private val E2 = F * (2 - F)
    private val EP2 = E2 / (1 - E2)

    fun format(lat: Double, lon: Double): String {
        if (lat < -80 || lat > 84) return ""
        var zone = floor((lon + 180) / 6).toInt() + 1
        if (lat >= 56 && lat < 64 && lon >= 3 && lon < 12) zone = 32
        val lon0 = Math.toRadians((zone - 1) * 6 - 180 + 3.0)
        val phi = Math.toRadians(lat)
        val n = A / sqrt(1 - E2 * sin(phi).pow(2))
        val t = tan(phi).pow(2)
        val c = EP2 * cos(phi).pow(2)
        val a = cos(phi) * (Math.toRadians(lon) - lon0)
        val m = A * ((1 - E2 / 4 - 3 * E2 * E2 / 64 - 5 * E2.pow(3) / 256) * phi -
            (3 * E2 / 8 + 3 * E2 * E2 / 32 + 45 * E2.pow(3) / 1024) * sin(2 * phi) +
            (15 * E2 * E2 / 256 + 45 * E2.pow(3) / 1024) * sin(4 * phi) -
            (35 * E2.pow(3) / 3072) * sin(6 * phi))
        val e = K0 * n * (a + (1 - t + c) * a.pow(3) / 6 + (5 - 18 * t + t * t + 72 * c - 58 * EP2) * a.pow(5) / 120) + 500000
        var no = K0 * (m + n * tan(phi) * (a * a / 2 + (5 - t + 9 * c + 4 * c * c) * a.pow(4) / 24 +
            (61 - 58 * t + t * t + 600 * c - 330 * EP2) * a.pow(6) / 720))
        if (lat < 0) no += 10000000
        val band = "CDEFGHJKLMNPQRSTUVWXX"[floor((lat + 80) / 8).toInt()]
        return "$zone$band ${floor(e).toLong()} ${floor(no).toLong()}"
    }
}
