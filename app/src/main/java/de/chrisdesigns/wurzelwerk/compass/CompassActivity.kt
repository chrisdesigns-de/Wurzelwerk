package de.chrisdesigns.wurzelwerk.compass

import de.chrisdesigns.wurzelwerk.tr
import android.Manifest
import android.annotation.SuppressLint
import android.app.AlertDialog
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.hardware.GeomagneticField
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Bundle
import android.os.Looper
import android.text.InputType
import android.view.Gravity
import android.view.Surface
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import de.chrisdesigns.wurzelwerk.LocationConsent
import de.chrisdesigns.wurzelwerk.Ui
import de.chrisdesigns.wurzelwerk.map.Waypoints
import de.chrisdesigns.wurzelwerk.rescue.Rescue
import de.chrisdesigns.wurzelwerk.route.Geo
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin

/**
 * Kompass mit Peilung: Richtung festhalten und ihr folgen. Mit Zielpunkt (aus der Karte)
 * zeigt er Richtung und Entfernung zum Ziel. Funktioniert ohne Internet.
 */
class CompassActivity : ComponentActivity(), SensorEventListener {

    private lateinit var view: CompassView
    private lateinit var headingText: TextView
    private lateinit var hint: TextView
    private lateinit var guide: TextView
    private lateinit var accuracyText: TextView
    private lateinit var bearingBtn: TextView

    private var sm: SensorManager? = null
    private var smoothSin = 0.0
    private var smoothCos = 1.0
    private var started = false
    private var heading = 0f
    private var declination = 0f
    private var bearing: Float? = null
    private var here: Location? = null

    // Ziel aus der Karte
    private var targetName: String? = null
    private var targetLat = Double.NaN
    private var targetLon = Double.NaN
    private val hasTarget get() = !targetLat.isNaN() && !targetLon.isNaN()

    private val rot = FloatArray(9)
    private val orient = FloatArray(3)
    private val remapped = FloatArray(9)
    private var grav: FloatArray? = null
    private var geo: FloatArray? = null

    private val locListener = LocationListener { onLocation(it) }
    private val askLocation = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { startLocation() }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Ui.edgeToEdge(this)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        targetName = intent.getStringExtra(EXTRA_NAME)?.take(60)
        targetLat = intent.getDoubleExtra(EXTRA_LAT, Double.NaN).takeIf { it in -90.0..90.0 } ?: Double.NaN
        targetLon = intent.getDoubleExtra(EXTRA_LON, Double.NaN).takeIf { it in -180.0..180.0 } ?: Double.NaN
        bearing = savedInstanceState?.getFloat("bearing", -1f)?.takeIf { it >= 0 }

        val col = Ui.column(this)
        col.addView(Ui.header(this, if (hasTarget) tr("Ziel:") + " " + (targetName ?: tr("Punkt")) else tr("Kompass"), tr("Funktioniert ohne Netz")))
        view = CompassView(this)
        col.addView(view, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        headingText = Ui.text(this, "–", 34f, bold = true).apply { gravity = Gravity.CENTER }
        col.addView(headingText)
        guide = Ui.text(this, "", 18f, Ui.PRIMARY, bold = true).apply { gravity = Gravity.CENTER }
        col.addView(guide)
        accuracyText = Ui.text(this, "", 13f, 0xFFF2B84B.toInt()).apply { gravity = Gravity.CENTER }
        col.addView(accuracyText)

        if (!hasTarget) {
            bearingBtn = Ui.button(this, tr("Peilung festhalten"), primary = true) { toggleBearing() } as TextView
            col.addView(bearingBtn)
            col.addView(row(
                Ui.button(this, "−10°") { adjust(-10f) }, Ui.button(this, "−1°") { adjust(-1f) },
                Ui.button(this, "+1°") { adjust(1f) }, Ui.button(this, "+10°") { adjust(10f) },
            ))
            col.addView(Ui.button(this, tr("Richtung eingeben")) { enterBearing() })
        } else {
            bearingBtn = TextView(this)
        }

        hint = Ui.text(this, "", 13f, Ui.MUTED)
        col.addView(hint)
        col.addView(Ui.text(this,
            if (hasTarget) tr("Der orange Pfeil zeigt zum Ziel, die grüne Markierung oben ist deine Blickrichtung. Dreh dich, bis beide übereinstimmen. Die Richtung ist die Luftlinie – Wege, Bäche und Hänge musst du selbst beachten.")
            else tr("So peilst du: Handy waagerecht halten und mit der Oberkante auf das Ziel richten (z. B. einen Berg oder Turm), dann „Peilung festhalten“. Danach zeigt der orange Pfeil die gemerkte Richtung, auch wenn du dich umdrehst. Für den Rückweg: 180° dazurechnen."),
            13f, Ui.MUTED))
        col.addView(Ui.text(this, tr("Metall, Magnete, Handyhüllen mit Magnet und Autos lenken den Kompass ab. Er zeigt rechtweisend Nord, sobald ein Standort bekannt ist, sonst magnetisch Nord."), 12f, Ui.MUTED))
        Ui.setContent(this, ScrollView(this).apply { setBackgroundColor(Ui.BG); addView(col) })

        sm = getSystemService(SensorManager::class.java)
        if (sm?.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR) == null && sm?.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD) == null) {
            headingText.text = tr("Kein Kompass")
            hint.text = tr("Dieses Gerät hat keinen Magnetfeldsensor. Nutze die Sonne oder eine Karte zur Orientierung.")
        }
        updateTexts()
        if (hasTarget || hasLocation()) startLocation()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putFloat("bearing", bearing ?: -1f)
    }

    private fun row(vararg v: android.view.View) = LinearLayout(this).apply {
        orientation = LinearLayout.HORIZONTAL
        v.forEachIndexed { i, b ->
            b.layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply {
                if (i < v.size - 1) marginEnd = Ui.dp(this@CompassActivity, 6)
            }
            Ui.fitOneLine(b)
            addView(b)
        }
    }

    // ---------- Sensoren ----------
    override fun onResume() {
        super.onResume()
        val s = sm ?: return
        val rv = s.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)
        if (rv != null) {
            s.registerListener(this, rv, SensorManager.SENSOR_DELAY_UI)
            s.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD)?.let { s.registerListener(this, it, SensorManager.SENSOR_DELAY_UI) }
        } else {
            s.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)?.let { s.registerListener(this, it, SensorManager.SENSOR_DELAY_UI) }
            s.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD)?.let { s.registerListener(this, it, SensorManager.SENSOR_DELAY_UI) }
        }
    }

    override fun onPause() {
        super.onPause()
        sm?.unregisterListener(this)
    }

    override fun onDestroy() {
        super.onDestroy()
        try { getSystemService(LocationManager::class.java).removeUpdates(locListener) } catch (e: Exception) { }
    }

    override fun onSensorChanged(e: SensorEvent) {
        val rvAvailable = sm?.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR) != null
        when (e.sensor.type) {
            Sensor.TYPE_ROTATION_VECTOR -> SensorManager.getRotationMatrixFromVector(rot, e.values)
            Sensor.TYPE_ACCELEROMETER -> { grav = e.values.clone(); if (!fromAccMag()) return }
            Sensor.TYPE_MAGNETIC_FIELD -> { if (rvAvailable) return; geo = e.values.clone(); if (!fromAccMag()) return }
            else -> return
        }
        // Bildschirmdrehung berücksichtigen
        @Suppress("DEPRECATION")
        val r = (getSystemService(Context.WINDOW_SERVICE) as WindowManager).defaultDisplay.rotation
        val (ax, ay) = when (r) {
            Surface.ROTATION_90 -> SensorManager.AXIS_Y to SensorManager.AXIS_MINUS_X
            Surface.ROTATION_180 -> SensorManager.AXIS_MINUS_X to SensorManager.AXIS_MINUS_Y
            Surface.ROTATION_270 -> SensorManager.AXIS_MINUS_Y to SensorManager.AXIS_X
            else -> SensorManager.AXIS_X to SensorManager.AXIS_Y
        }
        SensorManager.remapCoordinateSystem(rot, ax, ay, remapped)
        SensorManager.getOrientation(remapped, orient)
        val az = Math.toDegrees(orient[0].toDouble())
        // Glätten über Sinus/Kosinus, damit der Sprung bei 0°/360° nicht stört
        val k = if (started) 0.15 else 1.0
        started = true
        smoothSin += k * (sin(Math.toRadians(az)) - smoothSin)
        smoothCos += k * (cos(Math.toRadians(az)) - smoothCos)
        val h = ((Math.toDegrees(atan2(smoothSin, smoothCos)) + declination + 360) % 360).toFloat()
        if (abs(h - heading) < 0.4f) return
        heading = h
        view.heading = h
        updateTexts()
    }

    private fun fromAccMag(): Boolean {
        val g = grav ?: return false
        val m = geo ?: return false
        return SensorManager.getRotationMatrix(rot, null, g, m)
    }

    override fun onAccuracyChanged(sensor: Sensor, accuracy: Int) {
        if (sensor.type != Sensor.TYPE_MAGNETIC_FIELD) return
        accuracyText.text = when (accuracy) {
            SensorManager.SENSOR_STATUS_UNRELIABLE, SensorManager.SENSOR_STATUS_ACCURACY_LOW ->
                tr("Kompass ungenau: Handy einige Male in Form einer liegenden 8 bewegen.")
            else -> ""
        }
    }

    // ---------- Standort ----------
    private fun hasLocation() = ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED

    @SuppressLint("MissingPermission")
    private fun startLocation() {
        if (!hasLocation()) {
            if (hasTarget) LocationConsent.ensure(this, {
                askLocation.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION))
            })
            return
        }
        val lm = getSystemService(LocationManager::class.java)
        for (p in listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)) {
            try {
                if (lm.isProviderEnabled(p)) {
                    lm.getLastKnownLocation(p)?.let { if (here == null || it.time > here!!.time) onLocation(it) }
                    lm.requestLocationUpdates(p, 2000L, 2f, locListener, Looper.getMainLooper())
                }
            } catch (e: SecurityException) { }
        }
    }

    private fun onLocation(loc: Location) {
        here = loc
        declination = GeomagneticField(loc.latitude.toFloat(), loc.longitude.toFloat(), loc.altitude.toFloat(), System.currentTimeMillis()).declination
        updateTexts()
    }

    // ---------- Peilung ----------
    private fun toggleBearing() {
        bearing = if (bearing == null) heading.roundToInt().toFloat() % 360 else null
        updateTexts()
    }

    private fun adjust(d: Float) {
        bearing = (((bearing ?: heading.roundToInt().toFloat()) + d) % 360 + 360) % 360
        updateTexts()
    }

    private fun enterBearing() {
        val input = Ui.input(this, tr("Grad, z. B. 135"), bearing?.roundToInt()?.toString() ?: "").apply { inputType = InputType.TYPE_CLASS_NUMBER }
        val box = FrameLayout(this).apply {
            val p = Ui.dp(this@CompassActivity, 20)
            setPadding(p, Ui.dp(this@CompassActivity, 8), p, 0)
            addView(input)
        }
        AlertDialog.Builder(this).setTitle(tr("Richtung in Grad (0–359)")).setView(box)
            .setPositiveButton(tr("Übernehmen")) { _, _ ->
                input.text.toString().toIntOrNull()?.let { bearing = ((it % 360 + 360) % 360).toFloat(); updateTexts() }
            }
            .setNegativeButton(tr("Abbrechen"), null).show()
    }

    private fun updateTexts() {
        val h = heading.roundToInt() % 360
        headingText.text = "$h° ${Waypoints.direction(heading.toDouble())}"
        val loc = here
        val tb: Float? = when {
            hasTarget && loc != null -> Rescue.bearing(loc.latitude, loc.longitude, targetLat, targetLon).toFloat()
            hasTarget -> null
            else -> bearing
        }
        view.target = tb
        if (!hasTarget) bearingBtn.text = if (bearing == null) tr("Peilung festhalten") else tr("Peilung löschen (${bearing!!.roundToInt()}° ${Waypoints.direction(bearing!!.toDouble())})")
        guide.text = when {
            hasTarget && loc == null -> tr("Warte auf GPS …")
            tb == null -> ""
            else -> {
                val diff = (((tb - heading) % 360 + 540) % 360) - 180
                val turn = when {
                    abs(diff) <= 5 -> tr("Auf Kurs")
                    diff > 0 -> "${abs(diff).roundToInt()}° nach rechts drehen"
                    else -> "${abs(diff).roundToInt()}° nach links drehen"
                }
                if (hasTarget && loc != null) {
                    val d = Geo.distance(loc.latitude, loc.longitude, targetLat, targetLon)
                    if (d < 15) tr("Ziel erreicht") else "${Geo.fmtDistance(d)} · ${tb.roundToInt()}° · $turn"
                } else tr("Ziel ${tb.roundToInt()}° · $turn")
            }
        }
        hint.text = when {
            hasTarget && loc != null -> tr("GPS-Genauigkeit ca. ${loc.accuracy.roundToInt()} m")
            loc != null -> "Rechtweisend Nord (Missweisung ${"%.1f".format(declination)}°)"
            else -> tr("Magnetisch Nord")
        }
    }

    companion object {
        const val EXTRA_NAME = "ziel_name"
        const val EXTRA_LAT = "ziel_lat"
        const val EXTRA_LON = "ziel_lon"

        fun open(ctx: Context, name: String? = null, lat: Double? = null, lon: Double? = null) {
            val i = Intent(ctx, CompassActivity::class.java)
            if (lat != null && lon != null) i.putExtra(EXTRA_NAME, name).putExtra(EXTRA_LAT, lat).putExtra(EXTRA_LON, lon)
            ctx.startActivity(i)
        }
    }
}
