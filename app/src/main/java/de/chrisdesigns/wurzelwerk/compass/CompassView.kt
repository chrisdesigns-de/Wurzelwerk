package de.chrisdesigns.wurzelwerk.compass

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Typeface
import android.view.View
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin

/**
 * Kompassrose: dreht sich mit der Blickrichtung, die Markierung oben zeigt die aktuelle Richtung.
 * Optional zeigt ein oranges Dreieck auf dem Ring die Zielrichtung (Peilung oder Richtung zum Ziel).
 */
class CompassView(ctx: Context) : View(ctx) {

    /** Blickrichtung in Grad (0 = Nord) */
    var heading: Float = 0f
        set(v) { field = v; invalidate() }

    /** Zielrichtung in Grad oder null */
    var target: Float? = null
        set(v) { field = v; invalidate() }

    private val dp = resources.displayMetrics.density
    private val ringPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = 2 * dp; color = 0xFF343A36.toInt() }
    private val facePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL; color = 0xFF1A1D1B.toInt() }
    private val tick = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xFFA3ACA5.toInt(); strokeWidth = 1.5f * dp }
    private val tickBig = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xFFECEFEB.toInt(); strokeWidth = 2.5f * dp }
    private val letter = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = 0xFFECEFEB.toInt(); textAlign = Paint.Align.CENTER; typeface = Typeface.DEFAULT_BOLD
    }
    private val north = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = 0xFFE5735F.toInt(); textAlign = Paint.Align.CENTER; typeface = Typeface.DEFAULT_BOLD
    }
    private val number = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xFFA3ACA5.toInt(); textAlign = Paint.Align.CENTER }
    private val index = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xFF8CBF7F.toInt(); style = Paint.Style.FILL }
    private val targetPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xFFE07A2E.toInt(); style = Paint.Style.FILL }
    private val needle = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0x66E07A2E; strokeWidth = 4 * dp; strokeCap = Paint.Cap.ROUND }

    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        val w = MeasureSpec.getSize(widthMeasureSpec)
        val s = min(w, (resources.displayMetrics.heightPixels * 0.5f).toInt())
        setMeasuredDimension(w, s)
    }

    override fun onDraw(c: Canvas) {
        val cx = width / 2f
        val cy = height / 2f
        val r = min(width, height) / 2f - 14 * dp
        c.drawCircle(cx, cy, r, facePaint)
        c.drawCircle(cx, cy, r, ringPaint)

        // feste Markierung oben = Blickrichtung
        val ip = Path().apply {
            moveTo(cx, cy - r - 12 * dp); lineTo(cx - 9 * dp, cy - r + 4 * dp); lineTo(cx + 9 * dp, cy - r + 4 * dp); close()
        }
        c.drawPath(ip, index)

        c.save()
        c.rotate(-heading, cx, cy)
        for (deg in 0 until 360 step 5) {
            val big = deg % 30 == 0
            val len = if (big) 14 * dp else if (deg % 10 == 0) 9 * dp else 5 * dp
            val a = Math.toRadians(deg.toDouble())
            val sx = cx + (r - len) * sin(a).toFloat(); val sy = cy - (r - len) * cos(a).toFloat()
            val ex = cx + r * sin(a).toFloat(); val ey = cy - r * cos(a).toFloat()
            c.drawLine(sx, sy, ex, ey, if (big) tickBig else tick)
        }
        letter.textSize = 22 * dp; north.textSize = 24 * dp; number.textSize = 11 * dp
        val labels = mapOf(0 to "N", 90 to "O", 180 to "S", 270 to "W")
        for (deg in 0 until 360 step 30) {
            c.save()
            c.rotate(deg.toFloat(), cx, cy)
            val l = labels[deg]
            if (l != null) c.drawText(l, cx, cy - r + 42 * dp, if (deg == 0) north else letter)
            else c.drawText(deg.toString(), cx, cy - r + 32 * dp, number)
            c.restore()
        }
        target?.let { t ->
            c.save()
            c.rotate(t, cx, cy)
            c.drawLine(cx, cy, cx, cy - r + 54 * dp, needle)
            val tp = Path().apply {
                moveTo(cx, cy - r + 2 * dp); lineTo(cx - 10 * dp, cy - r - 12 * dp); lineTo(cx + 10 * dp, cy - r - 12 * dp); close()
            }
            c.drawPath(tp, targetPaint)
            c.restore()
        }
        c.restore()
    }
}
