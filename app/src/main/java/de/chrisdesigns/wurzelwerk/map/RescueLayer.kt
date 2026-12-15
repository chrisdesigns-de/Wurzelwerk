package de.chrisdesigns.wurzelwerk.map

import android.content.Context
import de.chrisdesigns.wurzelwerk.rescue.Rescue
import de.chrisdesigns.wurzelwerk.rescue.RescuePoint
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

/** Zeichnet die Rettungspunkte als grüne Schilder mit Nummer (ab Zoomstufe 11). */
class RescueLayer(
    private val ctx: Context,
    private val zoom: () -> Int,
    private val onSelect: (RescuePoint) -> Unit,
) : Layer() {

    private val gf = AndroidGraphicFactory.INSTANCE
    private val fill = gf.createPaint().apply { setColor(0xFF1F7A3A.toInt()); setStyle(Style.FILL) }
    private val ring = gf.createPaint().apply { setColor(0xFFFFFFFF.toInt()); setStyle(Style.STROKE); setStrokeWidth(3f) }
    private val label = gf.createPaint().apply {
        setColor(0xFF0E3B1C.toInt()); setStyle(Style.FILL)
        setTypeface(FontFamily.SANS_SERIF, FontStyle.BOLD); setTextAlign(Align.CENTER)
    }
    private val halo = gf.createPaint().apply {
        setColor(0xFFFFFFFF.toInt()); setStyle(Style.STROKE); setStrokeWidth(5f)
        setTypeface(FontFamily.SANS_SERIF, FontStyle.BOLD); setTextAlign(Align.CENTER)
    }

    private var lastDrawn: List<RescuePoint> = emptyList()

    override fun draw(boundingBox: BoundingBox, zoomLevel: Byte, canvas: Canvas, topLeftPoint: Point) {
        if (zoomLevel < 11) { lastDrawn = emptyList(); return }
        val scale = displayModel?.scaleFactor ?: 1f
        val tile = displayModel?.tileSize ?: 256
        val mapSize = MercatorProjection.getMapSize(zoomLevel, tile)
        val pts = Rescue.inBox(ctx, boundingBox.minLatitude, boundingBox.maxLatitude, boundingBox.minLongitude, boundingBox.maxLongitude)
        lastDrawn = pts
        val r = (7 * scale).toInt()
        label.setTextSize(11 * scale); halo.setTextSize(11 * scale)
        for (p in pts) {
            val x = (MercatorProjection.longitudeToPixelX(p.lon, mapSize) - topLeftPoint.x).toInt()
            val y = (MercatorProjection.latitudeToPixelY(p.lat, mapSize) - topLeftPoint.y).toInt()
            canvas.drawCircle(x, y, r, fill)
            canvas.drawCircle(x, y, r, ring)
            if (zoomLevel >= 14) {
                val ty = y - r - (4 * scale).toInt()
                canvas.drawText(p.name, x, ty, halo)
                canvas.drawText(p.name, x, ty, label)
            }
        }
    }

    override fun onTap(tapLatLong: LatLong?, layerXY: Point?, tapXY: Point?): Boolean = try {
        // Mapsforge übergibt für Ebenen ohne eigene Position layerXY = null – daher alles nullable
        tapLatLong != null && tap(tapLatLong)
    } catch (e: Throwable) {
        de.chrisdesigns.wurzelwerk.CrashLog.record(ctx, "Tippen auf Rettungspunkt", e)
        false
    }

    private fun tap(tapLatLong: LatLong): Boolean {
        val z = zoom()
        if (z < 11 || lastDrawn.isEmpty()) return false
        val tile = displayModel?.tileSize ?: 256
        val mapSize = MercatorProjection.getMapSize(z.toByte(), tile)
        val tx = MercatorProjection.longitudeToPixelX(tapLatLong.longitude, mapSize)
        val ty = MercatorProjection.latitudeToPixelY(tapLatLong.latitude, mapSize)
        val limit = 24 * (displayModel?.scaleFactor ?: 1f)
        val hit = lastDrawn.minByOrNull {
            hypot(MercatorProjection.longitudeToPixelX(it.lon, mapSize) - tx, MercatorProjection.latitudeToPixelY(it.lat, mapSize) - ty)
        } ?: return false
        val d = hypot(MercatorProjection.longitudeToPixelX(hit.lon, mapSize) - tx, MercatorProjection.latitudeToPixelY(hit.lat, mapSize) - ty)
        if (d > limit) return false
        // erst nach dem Tippen ausführen, nicht mitten in der Gestenverarbeitung der Karte
        android.os.Handler(android.os.Looper.getMainLooper()).post { onSelect(hit) }
        return true
    }
}
