package de.chrisdesigns.wurzelwerk.map

import de.chrisdesigns.wurzelwerk.tr
import android.content.Context
import de.chrisdesigns.wurzelwerk.route.Geo
import org.json.JSONArray
import org.json.JSONObject
import org.mapsforge.core.graphics.Align
import org.mapsforge.core.graphics.Canvas
import org.mapsforge.core.graphics.FontFamily
import org.mapsforge.core.graphics.FontStyle
import org.mapsforge.core.graphics.Style
import org.mapsforge.core.model.BoundingBox
import org.mapsforge.core.model.LatLong
import org.mapsforge.core.model.Point
import org.mapsforge.core.util.MercatorProjection
import org.mapsforge.map.android.graphics.AndroidGraphicFactory
import org.mapsforge.map.layer.Layer
import kotlin.math.hypot

/** Gemerkter Punkt auf der Karte (z. B. Auto, Hütte, Treffpunkt), zu dem man navigieren kann. */
data class Waypoint(val id: String, val name: String, val lat: Double, val lon: Double)

object Waypoints {
    private const val MAX = 200
    private fun prefs(ctx: Context) = ctx.getSharedPreferences("punkte", Context.MODE_PRIVATE)

    fun all(ctx: Context): List<Waypoint> = try {
        val arr = JSONArray(prefs(ctx).getString("list", "[]"))
        (0 until arr.length()).map { arr.getJSONObject(it) }.mapNotNull {
            val lat = it.optDouble("lat"); val lon = it.optDouble("lon")
            if (lat.isNaN() || lon.isNaN() || lat !in -90.0..90.0 || lon !in -180.0..180.0) null
            else Waypoint(it.optString("id"), it.optString("name").take(60).ifBlank { tr("Punkt") }, lat, lon)
        }
    } catch (e: Exception) { emptyList() }

    private fun write(ctx: Context, list: List<Waypoint>) {
        val arr = JSONArray()
        list.takeLast(MAX).forEach { arr.put(JSONObject().put("id", it.id).put("name", it.name).put("lat", it.lat).put("lon", it.lon)) }
        prefs(ctx).edit().putString("list", arr.toString()).apply()
    }

    fun add(ctx: Context, name: String, lat: Double, lon: Double): Waypoint {
        val w = Waypoint(java.util.UUID.randomUUID().toString(), name.trim().take(60).ifBlank { tr("Punkt") }, lat, lon)
        write(ctx, all(ctx) + w)
        return w
    }

    fun rename(ctx: Context, id: String, name: String) =
        write(ctx, all(ctx).map { if (it.id == id) it.copy(name = name.trim().take(60).ifBlank { it.name }) else it })

    fun delete(ctx: Context, id: String) = write(ctx, all(ctx).filterNot { it.id == id })

    /** Himmelsrichtung als Text, z. B. „NO“ */
    fun direction(bearing: Double): String {
        val dirs = arrayOf("N", "NO", "O", "SO", "S", "SW", "W", "NW")
        return tr(dirs[(((bearing % 360) + 360) % 360 / 45 + 0.5).toInt() % 8])
    }

    fun describe(fromLat: Double, fromLon: Double, w: Waypoint): String {
        val d = Geo.distance(fromLat, fromLon, w.lat, w.lon)
        val b = de.chrisdesigns.wurzelwerk.rescue.Rescue.bearing(fromLat, fromLon, w.lat, w.lon)
        return "${Geo.fmtDistance(d)} · ${direction(b)} (${Math.round(b)}°)"
    }
}

/**
 * Zeichnet gemerkte Punkte (orange) und das aktuelle Ziel (rot).
 * Tippen auf einen Punkt wählt ihn aus, langes Drücken auf die Karte legt einen neuen Punkt an.
 * Mapsforge übergibt für Ebenen ohne eigene Position layerXY = null – daher sind alle Parameter nullable.
 */
class WaypointLayer(
    private val ctx: Context,
    private val zoom: () -> Int,
    private val onSelect: (Waypoint) -> Unit,
    private val onLongPress: (LatLong) -> Unit,
) : Layer() {

    var points: List<Waypoint> = emptyList()
    var target: Waypoint? = null

    private val gf = AndroidGraphicFactory.INSTANCE
    private val fill = gf.createPaint().apply { setColor(0xFFE07A2E.toInt()); setStyle(Style.FILL) }
    private val targetFill = gf.createPaint().apply { setColor(0xFFB3261E.toInt()); setStyle(Style.FILL) }
    private val ring = gf.createPaint().apply { setColor(0xFFFFFFFF.toInt()); setStyle(Style.STROKE); setStrokeWidth(3f) }
    private val label = gf.createPaint().apply {
        setColor(0xFF3A1A00.toInt()); setStyle(Style.FILL)
        setTypeface(FontFamily.SANS_SERIF, FontStyle.BOLD); setTextAlign(Align.CENTER)
    }
    private val halo = gf.createPaint().apply {
        setColor(0xFFFFFFFF.toInt()); setStyle(Style.STROKE); setStrokeWidth(5f)
        setTypeface(FontFamily.SANS_SERIF, FontStyle.BOLD); setTextAlign(Align.CENTER)
    }

    private fun all(): List<Waypoint> = target?.let { t -> points.filterNot { it.id == t.id } + t } ?: points

    override fun draw(boundingBox: BoundingBox, zoomLevel: Byte, canvas: Canvas, topLeftPoint: Point) {
        val scale = displayModel?.scaleFactor ?: 1f
        val mapSize = MercatorProjection.getMapSize(zoomLevel, displayModel?.tileSize ?: 256)
        val r = (8 * scale).toInt()
        label.setTextSize(12 * scale); halo.setTextSize(12 * scale)
        for (p in all()) {
            if (!boundingBox.contains(LatLong(p.lat, p.lon))) continue
            val x = (MercatorProjection.longitudeToPixelX(p.lon, mapSize) - topLeftPoint.x).toInt()
            val y = (MercatorProjection.latitudeToPixelY(p.lat, mapSize) - topLeftPoint.y).toInt()
            val isTarget = target?.id == p.id
            canvas.drawCircle(x, y, if (isTarget) r + 2 else r, if (isTarget) targetFill else fill)
            canvas.drawCircle(x, y, if (isTarget) r + 2 else r, ring)
            if (zoomLevel >= 13 || isTarget) {
                val ty = y - r - (5 * scale).toInt()
                canvas.drawText(p.name, x, ty, halo)
                canvas.drawText(p.name, x, ty, label)
            }
        }
    }

    private fun hit(tap: LatLong): Waypoint? {
        val list = all()
        if (list.isEmpty()) return null
        val mapSize = MercatorProjection.getMapSize(zoom().coerceIn(0, 22).toByte(), displayModel?.tileSize ?: 256)
        val tx = MercatorProjection.longitudeToPixelX(tap.longitude, mapSize)
        val ty = MercatorProjection.latitudeToPixelY(tap.latitude, mapSize)
        val limit = 24 * (displayModel?.scaleFactor ?: 1f)
        val best = list.minByOrNull {
            hypot(MercatorProjection.longitudeToPixelX(it.lon, mapSize) - tx, MercatorProjection.latitudeToPixelY(it.lat, mapSize) - ty)
        } ?: return null
        val d = hypot(MercatorProjection.longitudeToPixelX(best.lon, mapSize) - tx, MercatorProjection.latitudeToPixelY(best.lat, mapSize) - ty)
        return best.takeIf { d <= limit }
    }

    override fun onTap(tapLatLong: LatLong?, layerXY: Point?, tapXY: Point?): Boolean = try {
        val w = tapLatLong?.let { hit(it) }
        if (w != null) android.os.Handler(android.os.Looper.getMainLooper()).post { onSelect(w) }
        w != null
    } catch (e: Throwable) {
        de.chrisdesigns.wurzelwerk.CrashLog.record(ctx, "Tippen auf Punkt", e)
        false
    }

    override fun onLongPress(tapLatLong: LatLong?, layerXY: Point?, tapXY: Point?): Boolean {
        val ll = tapLatLong ?: return false
        android.os.Handler(android.os.Looper.getMainLooper()).post { onLongPress(ll) }
        return true
    }
}
