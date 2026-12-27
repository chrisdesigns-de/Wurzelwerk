package de.chrisdesigns.wurzelwerk.map

import de.chrisdesigns.wurzelwerk.tr
import android.Manifest
import android.annotation.SuppressLint
import android.app.AlertDialog
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.provider.OpenableColumns
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import de.chrisdesigns.wurzelwerk.Files
import de.chrisdesigns.wurzelwerk.LocationConsent
import de.chrisdesigns.wurzelwerk.rescue.Rescue
import de.chrisdesigns.wurzelwerk.rescue.RescuePoint
import de.chrisdesigns.wurzelwerk.utm.Utm
import android.content.Intent
import de.chrisdesigns.wurzelwerk.Ui
import de.chrisdesigns.wurzelwerk.route.Geo
import de.chrisdesigns.wurzelwerk.route.Gpx
import de.chrisdesigns.wurzelwerk.route.Route
import de.chrisdesigns.wurzelwerk.route.RoutePoint
import de.chrisdesigns.wurzelwerk.route.RouteStore
import de.chrisdesigns.wurzelwerk.tour.TourStore
import org.mapsforge.core.graphics.Canvas
import org.mapsforge.core.graphics.Paint
import org.mapsforge.core.graphics.Style
import org.mapsforge.core.model.BoundingBox
import org.mapsforge.core.model.Dimension
import org.mapsforge.core.model.LatLong
import org.mapsforge.core.model.Point
import org.mapsforge.core.util.LatLongUtils
import org.mapsforge.map.android.graphics.AndroidGraphicFactory
import org.mapsforge.map.android.util.AndroidUtil
import org.mapsforge.map.android.view.MapView
import org.mapsforge.map.datastore.MultiMapDataStore
import org.mapsforge.map.layer.Layer
import org.mapsforge.map.layer.overlay.FixedPixelCircle
import org.mapsforge.map.layer.overlay.Polyline
import org.mapsforge.map.layer.renderer.TileRendererLayer
import org.mapsforge.map.reader.MapFile
import org.mapsforge.map.rendertheme.InternalRenderTheme
import kotlin.math.max
import kotlin.math.roundToInt

/** Offline-Karte mit Routenplanung (Wegpunkte, GPX) und einfacher Navigation. */
class MapActivity : ComponentActivity() {

    private enum class Screen { MAP, REGIONS, ROUTES, POINTS }
    private enum class Mode { VIEW, PLAN, NAV, GOTO }

    private var screen = Screen.MAP
    private var mode = Mode.VIEW

    private var mapView: MapView? = null
    private var store: MultiMapDataStore? = null
    private var position: FixedPixelCircle? = null
    private var centeredOnFix = false
    private val handler = Handler(Looper.getMainLooper())
    private var regionList: LinearLayout? = null

    // Planung
    private val planPoints = mutableListOf<RoutePoint>()
    private var planLine: Polyline? = null
    private val planMarkers = mutableListOf<FixedPixelCircle>()

    // Womit die Karte geöffnet wurde (bestimmt, wohin „Zurück“ führt)
    private var entryScreen: Screen? = null
    private var entryNav = false

    // Navigation
    private var navRoute: Route? = null
    private var follow = true
    private var askedLocation = false
    private var focusMe = false
    private var offCount = 0
    private var offWarned = false

    // Navigation zu einem Punkt (Luftlinie)
    private var gotoTarget: Waypoint? = null
    private var gotoLine: Polyline? = null
    private var arrived = false
    private var waypointLayer: WaypointLayer? = null

    // Bedienelemente auf der Karte
    private var info: TextView? = null
    private var info2: TextView? = null
    private var panel: LinearLayout? = null

    private val locationListener = LocationListener { loc -> onLocation(loc) }

    private val askLocation = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
        startLocation()
    }

    private val importGpx = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) importFrom(uri)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Ui.edgeToEdge(this)
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() = goBack()
        })
        val routeId = intent.getStringExtra(EXTRA_ROUTE_ID)
        val route = RouteStore.get(this, routeId)
        when {
            MapRegions.installed(this).isEmpty() -> showRegions()
            route != null -> showMap(Mode.NAV, route)
            intent.getBooleanExtra(EXTRA_RESCUE, false) -> { focusMe = true; showMap(Mode.VIEW) }
            intent.getBooleanExtra(EXTRA_ROUTES, false) -> showRoutes()
            intent.getBooleanExtra(EXTRA_POINTS, false) -> showPoints()
            else -> showMap(Mode.VIEW)
        }
        entryScreen = screen
        entryNav = screen == Screen.MAP && mode == Mode.NAV
    }

    private fun hasMaps() = MapRegions.installed(this).isNotEmpty()

    private fun goBack() {
        when {
            screen == Screen.MAP && mode == Mode.PLAN && planPoints.isNotEmpty() ->
                AlertDialog.Builder(this).setMessage(tr("Planung verwerfen?"))
                    .setPositiveButton(tr("Verwerfen")) { _, _ -> planPoints.clear(); showRoutes() }
                    .setNegativeButton(tr("Weiter planen"), null).show()
            // Zurück auf der Seite, mit der die Karte geöffnet wurde: zur App zurückkehren
            screen != Screen.MAP && screen == entryScreen -> finish()
            screen == Screen.MAP && mode == Mode.NAV && entryNav -> finish()
            screen == Screen.MAP && mode == Mode.GOTO && entryScreen == Screen.POINTS -> showPoints()
            screen == Screen.MAP && (mode == Mode.NAV || mode == Mode.PLAN) && entryScreen == Screen.ROUTES -> showRoutes()
            screen == Screen.MAP && mode != Mode.VIEW -> showMap(Mode.VIEW)
            screen != Screen.MAP && hasMaps() -> showMap(Mode.VIEW)
            else -> finish()
        }
    }

    // =====================================================================
    // Karte
    // =====================================================================
    private fun paint(color: Int, width: Float, style: Style): Paint {
        val p = AndroidGraphicFactory.INSTANCE.createPaint()
        p.setColor(color)
        p.setStrokeWidth(width)
        p.setStyle(style)
        return p
    }

    private fun line(points: List<RoutePoint>, color: Int, widthDp: Int): Polyline {
        val l = Polyline(paint(color, Ui.dp(this, widthDp).toFloat(), Style.STROKE), AndroidGraphicFactory.INSTANCE)
        l.setPoints(points.map { LatLong(it.lat, it.lon) })
        return l
    }

    private fun dot(p: RoutePoint, color: Int, radius: Float = 7f) =
        FixedPixelCircle(LatLong(p.lat, p.lon), radius, paint(color, 0f, Style.FILL), paint(0xFFFFFFFF.toInt(), 3f, Style.STROKE))

    private fun showMap(m: Mode, route: Route? = null, target: Waypoint? = null) {
        stopRefresh()
        destroyMap()
        screen = Screen.MAP
        mode = m
        if (m == Mode.VIEW) { entryScreen = null; entryNav = false }
        navRoute = if (m == Mode.NAV) route else null
        gotoTarget = if (m == Mode.GOTO) target else null
        arrived = false
        offCount = 0; offWarned = false; follow = m == Mode.NAV
        if (m == Mode.PLAN) planPoints.clear()

        val files = MapRegions.installed(this)
        val mv = MapView(this).apply {
            isClickable = true
            mapScaleBar.isVisible = true
            setBuiltInZoomControls(true)
        }
        val cache = AndroidUtil.createTileCache(
            this, "kartencache", mv.model.displayModel.tileSize, 1f, mv.model.frameBufferModel.overdrawFactor
        )
        val ds = MultiMapDataStore(MultiMapDataStore.DataPolicy.RETURN_ALL)
        files.forEach { ds.addMapDataStore(MapFile(it), false, false) }
        store = ds
        val renderer = TileRendererLayer(cache, ds, mv.model.mapViewPosition, AndroidGraphicFactory.INSTANCE)
        renderer.setXmlRenderTheme(InternalRenderTheme.DEFAULT)
        val layers = mv.layerManager.layers
        layers.add(renderer)

        // Aufgezeichnete Tour (orange) in der Übersicht
        val track = TourStore.track(this)
        if (m == Mode.VIEW && track.size > 1) layers.add(line(track.map { RoutePoint(it.first, it.second) }, 0xFFE07A2E.toInt(), 4))

        // Route für die Navigation (dunkelgrün) mit Start- und Zielpunkt
        navRoute?.let { r ->
            layers.add(line(r.points, 0xCC1E6B2E.toInt(), 6))
            layers.add(dot(r.points.first(), 0xFF2E7D32.toInt(), 9f))
            if (r.points.size > 1) layers.add(dot(r.points.last(), 0xFFB3261E.toInt(), 9f))
        }

        // Planung: Linie + Wegpunkte, Tippen fügt Punkte hinzu
        if (m == Mode.PLAN) {
            planLine = line(emptyList(), 0xCC1E6B2E.toInt(), 5).also { layers.add(it) }
        }

        // Rettungspunkte (KWF)
        if (Rescue.installed(this)) {
            layers.add(RescueLayer(this, { mapView?.model?.mapViewPosition?.zoomLevel?.toInt() ?: 0 }) { showRescue(it) })
        }

        // Gemerkte Punkte; langes Drücken legt einen neuen an
        if (m != Mode.PLAN) {
            waypointLayer = WaypointLayer(this, { mapView?.model?.mapViewPosition?.zoomLevel?.toInt() ?: 0 },
                { showWaypoint(it) }, { if (mode == Mode.VIEW || mode == Mode.GOTO) askNewPoint(it) }).also {
                it.points = Waypoints.all(this)
                it.target = gotoTarget
                layers.add(it)
            }
        }
        if (m == Mode.GOTO) gotoLine = line(emptyList(), 0xCCB3261E.toInt(), 3).also { layers.add(it) }

        // eigener Standort
        val bbox = ds.boundingBox()
        val last = lastKnown()?.let { LatLong(it.latitude, it.longitude) }?.takeIf { bbox?.contains(it) == true }
        val start = when {
            navRoute != null -> LatLong(navRoute!!.points.first().lat, navRoute!!.points.first().lon)
            gotoTarget != null && last == null -> LatLong(gotoTarget!!.lat, gotoTarget!!.lon)
            m == Mode.VIEW && track.isNotEmpty() -> LatLong(track.last().first, track.last().second)
            last != null -> last
            else -> bbox.centerPoint
        }
        if (m == Mode.PLAN) {
            layers.add(object : Layer() {
                override fun draw(boundingBox: BoundingBox, zoomLevel: Byte, canvas: Canvas, topLeftPoint: Point) {}
                override fun onTap(tapLatLong: LatLong?, layerXY: Point?, tapXY: Point?): Boolean {
                    if (tapLatLong == null) return false
                    addPlanPoint(RoutePoint(tapLatLong.latitude, tapLatLong.longitude)); return true
                }
            })
        }
        position = FixedPixelCircle(start, 9f, paint(0xFF2F80ED.toInt(), 0f, Style.FILL), paint(0xFFFFFFFF.toInt(), 4f, Style.STROKE))
            .also { it.isVisible = false; layers.add(it) }
        mv.setCenter(start)
        mv.setZoomLevel(if (m == Mode.VIEW && track.isEmpty() && last == null) 10 else 14)
        mapView = mv
        navRoute?.let { r -> mv.post { fitTo(r.points) } }
        gotoTarget?.let { t -> if (last != null) mv.post { fitTo(listOf(RoutePoint(last.latitude, last.longitude), RoutePoint(t.lat, t.lon))) } }

        // Oberfläche
        val root = FrameLayout(this)
        root.addView(mv)
        root.addView(buildPanel(), FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP))
        root.addView(buildBar(), FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM))
        root.addView(TextView(this).apply {
            text = "© OpenStreetMap-Mitwirkende" + if (Rescue.installed(this@MapActivity)) "\n" + Rescue.ATTRIBUTION else ""
            textSize = 10f
            setTextColor(0xFF333333.toInt())
            setBackgroundColor(0xB3FFFFFF.toInt())
            setPadding(8, 2, 8, 2)
        }, FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM or Gravity.END).apply {
            bottomMargin = Ui.dp(this@MapActivity, 78)
        })
        Ui.setContent(this, root, 0xFF0F1110.toInt())
        updatePanel()
        startLocation()
    }

    private fun fitTo(points: List<RoutePoint>) {
        val mv = mapView ?: return
        if (points.isEmpty() || mv.width == 0) return
        val bb = BoundingBox(
            points.minOf { it.lat }, points.minOf { it.lon },
            points.maxOf { it.lat }, points.maxOf { it.lon }
        )
        val zoom = LatLongUtils.zoomForBounds(Dimension(mv.width, (mv.height * 0.7).toInt()), bb, mv.model.displayModel.tileSize)
        mv.setCenter(bb.centerPoint)
        mv.setZoomLevel(zoom.toInt().coerceIn(8, 17).toByte())
    }

    private fun buildPanel(): View {
        val p = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = Ui.bg(0xF01A1D1B.toInt(), 16f, this@MapActivity, Ui.BORDER)
            val pad = Ui.dp(this@MapActivity, 12)
            setPadding(pad, pad, pad, pad)
        }
        info = Ui.text(this, "", 16f, bold = true).also { p.addView(it) }
        info2 = Ui.text(this, "", 13f, Ui.MUTED).also { p.addView(it) }
        panel = p
        // Zurück-Pfeil links, daneben die Hinweise (in der Übersicht nur der Pfeil)
        return LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            val m = Ui.dp(this@MapActivity, 10)
            setPadding(m, m, m, 0)
            addView(Ui.backButton(this@MapActivity))
            addView(p, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        }
    }

    private fun buildBar(): View {
        val bar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            val p = Ui.dp(this@MapActivity, 10)
            setPadding(p, p, Ui.dp(this@MapActivity, 4), p)
        }
        when (mode) {
            Mode.VIEW -> {
                bar.addView(barButton(tr("Standort"), true) { centerOnMe() })
                bar.addView(barButton(tr("Punkte")) { showPoints() })
                bar.addView(barButton(tr("Routen")) { showRoutes() })
                bar.addView(barButton(tr("Karten")) { showRegions() })
            }
            Mode.PLAN -> {
                bar.addView(barButton(tr("Rückgängig")) { undoPlanPoint() })
                bar.addView(barButton(tr("Speichern"), true) { savePlan() })
                bar.addView(barButton(tr("Abbrechen")) { goBack() })
            }
            Mode.NAV -> {
                bar.addView(barButton(if (follow) tr("Folgen: an") else tr("Folgen: aus"), true) { b ->
                    follow = !follow
                    (b as? TextView)?.text = if (follow) tr("Folgen: an") else tr("Folgen: aus")
                    if (follow) centerOnMe()
                })
                bar.addView(barButton(tr("Übersicht")) { navRoute?.let { fitTo(it.points) }; follow = false })
                bar.addView(barButton(tr("Beenden")) { showMap(Mode.VIEW) })
            }
            Mode.GOTO -> {
                bar.addView(barButton(tr("Kompass"), true) { gotoTarget?.let { t -> de.chrisdesigns.wurzelwerk.compass.CompassActivity.open(this, t.name, t.lat, t.lon) } })
                bar.addView(barButton(tr("Übersicht")) {
                    val t = gotoTarget ?: return@barButton
                    val me = position?.takeIf { it.isVisible }?.position
                    if (me != null) fitTo(listOf(RoutePoint(me.latitude, me.longitude), RoutePoint(t.lat, t.lon))) else mapView?.setCenter(LatLong(t.lat, t.lon))
                })
                bar.addView(barButton(tr("Beenden")) { showMap(Mode.VIEW) })
            }
        }
        return bar
    }

    private fun barButton(text: String, primary: Boolean = false, onClick: (View) -> Unit) =
        Ui.button(this, text, primary, onClick = onClick).apply {
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply {
                marginEnd = Ui.dp(this@MapActivity, 6)
            }
            textSize = 15f
            Ui.fitOneLine(this, 15)
        }

    private fun updatePanel(distanceToRoute: Double? = null, along: Double? = null) {
        val p = panel ?: return
        when (mode) {
            Mode.VIEW -> {
                p.visibility = View.GONE
            }
            Mode.PLAN -> {
                val len = Geo.length(planPoints)
                info?.text = if (planPoints.isEmpty()) tr("Tippe auf die Karte, um den Start zu setzen")
                    else "${Geo.fmtDistance(len)} · ca. ${Geo.fmtDuration(Geo.walkMinutes(len, 0.0, 0.0))}"
                info2?.text = if (planPoints.isEmpty()) tr("Jeder weitere Tipp setzt einen Wegpunkt. Folge dabei den Wegen auf der Karte.")
                    else "${planPoints.size} Wegpunkte · Gehzeit ohne Höhenmeter geschätzt"
            }
            Mode.GOTO -> {
                val t = gotoTarget ?: return
                val me = position?.takeIf { it.isVisible }?.position
                info?.text = tr("Ziel: ") + t.name
                p.background = Ui.bg(if (arrived) 0xF02E5D2A.toInt() else 0xF01A1D1B.toInt(), 16f, this, Ui.BORDER)
                info2?.setTextColor(if (arrived) 0xFFFFFFFF.toInt() else Ui.MUTED)
                info2?.text = when {
                    me == null -> tr("Warte auf GPS … Die rote Linie zeigt dann die Luftlinie zum Ziel.")
                    arrived -> tr("Ziel erreicht (unter 20 m)")
                    else -> Waypoints.describe(me.latitude, me.longitude, t) + tr(" · Luftlinie")
                }
            }
            Mode.NAV -> {
                val r = navRoute ?: return
                info?.text = r.name
                val off = offWarned && distanceToRoute != null
                p.background = Ui.bg(if (off) 0xF08C1D18.toInt() else 0xF01A1D1B.toInt(), 16f, this, Ui.BORDER)
                info2?.setTextColor(if (off) 0xFFFFFFFF.toInt() else Ui.MUTED)
                info2?.text = when {
                    off -> tr("Abseits der Route – etwa ${Geo.fmtDistance(distanceToRoute!!)} entfernt")
                    along != null -> {
                        val rest = max(0.0, r.lengthM - along)
                        val min = if (r.lengthM > 0) (r.walkMinutes * rest / r.lengthM).roundToInt() else 0
                        tr("Noch ${Geo.fmtDistance(rest)} · ca. ${Geo.fmtDuration(min)}")
                    }
                    else -> r.summary() + tr(" · warte auf GPS …")
                }
            }
        }
    }

    // ---------- Planung ----------
    private fun addPlanPoint(p: RoutePoint) {
        planPoints.add(p)
        planLine?.setPoints(planPoints.map { LatLong(it.lat, it.lon) })
        val color = if (planPoints.size == 1) 0xFF2E7D32.toInt() else 0xFF1E6B2E.toInt()
        val d = dot(p, color, if (planPoints.size == 1) 9f else 6f)
        planMarkers.add(d)
        mapView?.layerManager?.layers?.let { layers ->
            // Punkte unterhalb von Standort und Tipp-Ebene einfügen
            layers.add(max(0, layers.size() - 2), d)
        }
        planLine?.requestRedraw()
        updatePanel()
    }

    private fun undoPlanPoint() {
        if (planPoints.isEmpty()) return
        planPoints.removeAt(planPoints.size - 1)
        val d = planMarkers.removeAt(planMarkers.size - 1)
        mapView?.layerManager?.layers?.remove(d)
        planLine?.setPoints(planPoints.map { LatLong(it.lat, it.lon) })
        planLine?.requestRedraw()
        updatePanel()
    }

    private fun savePlan() {
        if (planPoints.size < 2) {
            Toast.makeText(this, tr("Setze mindestens zwei Punkte."), Toast.LENGTH_SHORT).show(); return
        }
        askName(tr("Route speichern"), "") { name ->
            val r = RouteStore.create(this, name, planPoints.toList())
            planPoints.clear()
            Toast.makeText(this, tr("„${r.name}“ gespeichert"), Toast.LENGTH_SHORT).show()
            showRoutes()
        }
    }

    private fun askName(title: String, value: String, onOk: (String) -> Unit) {
        val input = Ui.input(this, tr("z. B. Rundweg zum Aussichtsturm"), value)
        val box = FrameLayout(this).apply {
            val p = Ui.dp(this@MapActivity, 20)
            setPadding(p, Ui.dp(this@MapActivity, 8), p, 0)
            addView(input)
        }
        AlertDialog.Builder(this).setTitle(title).setView(box)
            .setPositiveButton(tr("Speichern")) { _, _ -> onOk(input.text.toString().trim().ifEmpty { tr("Route") }) }
            .setNegativeButton(tr("Abbrechen"), null).show()
    }

    // ---------- Standort ----------
    private fun lastKnown(): Location? {
        if (!hasLocation()) return null
        val lm = getSystemService(LocationManager::class.java)
        return try {
            listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)
                .mapNotNull { if (lm.isProviderEnabled(it)) lm.getLastKnownLocation(it) else null }
                .maxByOrNull { it.time }
        } catch (e: SecurityException) { null }
    }

    private fun hasLocation() = ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED

    @SuppressLint("MissingPermission")
    private fun startLocation() {
        if (mapView == null) return
        if (!hasLocation()) {
            if (!askedLocation) {
                askedLocation = true
                LocationConsent.ensure(this, {
                    askLocation.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION))
                })
            }
            return
        }
        val lm = getSystemService(LocationManager::class.java)
        lm.removeUpdates(locationListener)
        for (p in listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)) {
            if (lm.isProviderEnabled(p)) lm.requestLocationUpdates(p, 2000L, 3f, locationListener, Looper.getMainLooper())
        }
        lastKnown()?.let { showPosition(it) }
    }

    private fun showPosition(loc: Location) {
        val p = position ?: return
        p.setLatLong(LatLong(loc.latitude, loc.longitude))
        p.isVisible = true
        p.requestRedraw()
    }

    private fun onLocation(loc: Location) {
        showPosition(loc)
        val ll = LatLong(loc.latitude, loc.longitude)
        when (mode) {
            Mode.VIEW -> if (!centeredOnFix && (focusMe || TourStore.track(this).isEmpty())) {
                centeredOnFix = true
                mapView?.setCenter(ll)
                if (focusMe) mapView?.setZoomLevel(15)
            }
            Mode.PLAN -> {}
            Mode.GOTO -> {
                val t = gotoTarget ?: return
                gotoLine?.setPoints(listOf(ll, LatLong(t.lat, t.lon)))
                gotoLine?.requestRedraw()
                val d = Geo.distance(loc.latitude, loc.longitude, t.lat, t.lon)
                if (!arrived && d < 20 && loc.accuracy <= 30) { arrived = true; vibrate() }
                else if (arrived && d > 40) arrived = false
                updatePanel()
            }
            Mode.NAV -> {
                val r = navRoute ?: return
                if (follow) mapView?.setCenter(ll)
                val m = Geo.match(loc.latitude, loc.longitude, r.points) ?: return
                if (loc.accuracy <= 50) {
                    if (m.distanceM > 60) offCount++ else if (m.distanceM < 30) { offCount = 0; offWarned = false }
                    if (offCount >= 2 && !offWarned) { offWarned = true; vibrate() }
                }
                updatePanel(if (offWarned) m.distanceM else null, m.alongM)
            }
        }
    }

    private fun showRescue(p: RescuePoint) {
        if (isFinishing || isDestroyed) return
        try { showRescueDialog(p) } catch (e: Throwable) {
            de.chrisdesigns.wurzelwerk.CrashLog.record(this, "Rettungspunkt anzeigen", e)
            AlertDialog.Builder(this).setTitle(tr("Rettungspunkt ") + p.name)
                .setMessage(String.format(java.util.Locale.ROOT, "%.5f, %.5f", p.lat, p.lon))
                .setPositiveButton("OK", null).show()
        }
    }

    private fun showRescueDialog(p: RescuePoint) {
        val me = position?.takeIf { it.isVisible }?.position
        val sb = StringBuilder()
        if (p.desc.isNotBlank()) sb.append(p.desc).append("\n\n")
        if (me != null) {
            val d = Geo.distance(me.latitude, me.longitude, p.lat, p.lon)
            val dirs = arrayOf("N", "NO", "O", "SO", "S", "SW", "W", "NW")
            val b = Rescue.bearing(me.latitude, me.longitude, p.lat, p.lon)
            sb.append(tr("Entfernung: ")).append(Geo.fmtDistance(d)).append(tr(" Richtung ")).append(dirs[((b + 22.5) / 45).toInt() % 8]).append("\n")
        }
        sb.append("UTM: ").append(Utm.format(p.lat, p.lon)).append("\n")
        sb.append(String.format(java.util.Locale.ROOT, tr("Dezimal: %.5f, %.5f"), p.lat, p.lon)).append("\n\n")
        sb.append(tr("Am Notruf sagen: „Ich bin am Rettungspunkt ")).append(p.name).append("“.\n\n").append(Rescue.ATTRIBUTION)
        runOnUiThread {
            AlertDialog.Builder(this).setTitle(tr("Rettungspunkt ") + p.name).setMessage(sb.toString())
                .setPositiveButton(tr("112 anrufen")) { _, _ ->
                    try { startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:112"))) } catch (e: Exception) { }
                }
                .setNeutralButton(tr("Hinführen")) { _, _ -> showMap(Mode.GOTO, target = Waypoint("rettungspunkt", tr("Rettungspunkt ") + p.name, p.lat, p.lon)) }
                .setNegativeButton(tr("Schließen"), null).show()
        }
    }

    // ---------- Gemerkte Punkte ----------
    private fun askNewPoint(ll: LatLong) {
        if (isFinishing || isDestroyed) return
        val input = Ui.input(this, tr("z. B. Auto, Hütte, Treffpunkt"))
        val box = FrameLayout(this).apply {
            val p = Ui.dp(this@MapActivity, 20)
            setPadding(p, Ui.dp(this@MapActivity, 8), p, 0)
            addView(Ui.text(this@MapActivity, "UTM: " + Utm.format(ll.latitude, ll.longitude), 13f, Ui.MUTED))
            addView(input, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                topMargin = Ui.dp(this@MapActivity, 28)
            })
        }
        AlertDialog.Builder(this).setTitle(tr("Punkt merken")).setView(box)
            .setPositiveButton(tr("Speichern")) { _, _ ->
                Waypoints.add(this, input.text.toString(), ll.latitude, ll.longitude)
                waypointLayer?.let { it.points = Waypoints.all(this); it.requestRedraw() }
            }
            .setNeutralButton(tr("Hinführen")) { _, _ ->
                val name = input.text.toString().trim()
                val w = if (name.isNotEmpty()) Waypoints.add(this, name, ll.latitude, ll.longitude)
                    else Waypoint("ziel", tr("Ziel"), ll.latitude, ll.longitude)
                showMap(Mode.GOTO, target = w)
            }
            .setNegativeButton(tr("Abbrechen"), null).show()
    }

    private fun showWaypoint(w: Waypoint) {
        if (isFinishing || isDestroyed) return
        val me = position?.takeIf { it.isVisible }?.position ?: lastKnown()?.let { LatLong(it.latitude, it.longitude) }
        val saved = Waypoints.all(this).any { it.id == w.id }
        val title = w.name + (me?.let { "\n" + Waypoints.describe(it.latitude, it.longitude, w) } ?: "")
        val items = mutableListOf(tr("Hinführen (Karte)"), tr("Kompass zum Punkt"), tr("Koordinaten teilen"))
        if (saved) { items += tr("Umbenennen"); items += tr("Löschen") }
        AlertDialog.Builder(this).setTitle(title)
            .setItems(items.toTypedArray()) { _, which ->
                when (items[which]) {
                    tr("Hinführen (Karte)") -> showMap(Mode.GOTO, target = w)
                    tr("Kompass zum Punkt") -> de.chrisdesigns.wurzelwerk.compass.CompassActivity.open(this, w.name, w.lat, w.lon)
                    tr("Koordinaten teilen") -> shareWaypoint(w)
                    tr("Umbenennen") -> askName("Umbenennen", w.name) { n -> Waypoints.rename(this, w.id, n); refreshWaypoints() }
                    tr("Löschen") -> AlertDialog.Builder(this).setMessage(tr("„${w.name}“ löschen?"))
                        .setPositiveButton(tr("Löschen")) { _, _ -> Waypoints.delete(this, w.id); refreshWaypoints() }
                        .setNegativeButton(tr("Abbrechen"), null).show()
                }
            }.show()
    }

    private fun refreshWaypoints() {
        if (screen == Screen.POINTS) { showPoints(); return }
        waypointLayer?.let { it.points = Waypoints.all(this); it.requestRedraw() }
    }

    private fun shareWaypoint(w: Waypoint) {
        val text = "${w.name}\nUTM: ${Utm.format(w.lat, w.lon)}\n" +
            String.format(java.util.Locale.ROOT, tr("Dezimal: %.5f, %.5f"), w.lat, w.lon) +
            String.format(java.util.Locale.ROOT, "\nhttps://www.openstreetmap.org/?mlat=%.5f&mlon=%.5f#map=16/%.5f/%.5f", w.lat, w.lon, w.lat, w.lon)
        try {
            startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), w.name))
        } catch (e: Exception) { }
    }

    private fun showPoints() {
        stopRefresh()
        destroyMap()
        screen = Screen.POINTS
        val col = Ui.column(this)
        col.addView(Ui.header(this, tr("Punkte"), tr("Auf der Offline-Karte")))
        col.addView(Ui.text(this, tr("Merke dir Orte wie das Auto, die Hütte oder einen Treffpunkt und lass dich dorthin führen – per Karte oder Kompass, auch ohne Internet. Auf der Karte: lange auf eine Stelle drücken."), color = Ui.MUTED))
        val me = lastKnown()
        col.addView(Ui.button(this, tr("Aktuellen Standort merken"), primary = true) {
            val l = lastKnown()
            if (l == null) {
                AlertDialog.Builder(this).setMessage(tr("Noch kein Standort bekannt. Öffne die Karte und warte, bis dein Standort angezeigt wird.")).setPositiveButton("OK", null).show()
            } else askName(tr("Standort merken"), "") { n -> Waypoints.add(this, n.takeIf { it != tr("Route") } ?: tr("Standort"), l.latitude, l.longitude); showPoints() }
        })
        col.addView(Ui.button(this, tr("Kompass öffnen")) { de.chrisdesigns.wurzelwerk.compass.CompassActivity.open(this) })
        val list = Waypoints.all(this)
        col.addView(Ui.label(this, if (list.isEmpty()) tr("Noch keine Punkte") else tr("Gemerkte Punkte")))
        val sorted = if (me != null) list.sortedBy { Geo.distance(me.latitude, me.longitude, it.lat, it.lon) } else list.reversed()
        for (w in sorted) {
            val card = Ui.card(this)
            card.addView(Ui.text(this, w.name, 17f, bold = true))
            card.addView(Ui.text(this, (me?.let { Waypoints.describe(it.latitude, it.longitude, w) + " · " } ?: "") + "UTM " + Utm.format(w.lat, w.lon), 13f, Ui.MUTED))
            card.addView(row(
                Ui.button(this, tr("Hinführen"), primary = true) {
                    if (hasMaps()) showMap(Mode.GOTO, target = w) else de.chrisdesigns.wurzelwerk.compass.CompassActivity.open(this, w.name, w.lat, w.lon)
                },
                Ui.button(this, tr("Mehr …")) { showWaypoint(w) },
            ))
            col.addView(card)
        }
        Ui.setContent(this, ScrollView(this).apply { setBackgroundColor(Ui.BG); addView(col) })
    }

    private fun vibrate() {
        try {
            getSystemService(Vibrator::class.java)?.vibrate(VibrationEffect.createWaveform(longArrayOf(0, 300, 200, 300), -1))
        } catch (e: Exception) { }
    }

    private fun centerOnMe() {
        val p = position
        if (p != null && p.isVisible) {
            mapView?.setCenter(p.position)
            if ((mapView?.model?.mapViewPosition?.zoomLevel?.toInt() ?: 0) < 14) mapView?.setZoomLevel(15)
        } else {
            AlertDialog.Builder(this).setMessage(tr("Noch kein Standort. Geh nach draußen oder ans Fenster und warte einen Moment.")).setPositiveButton("OK", null).show()
        }
    }

    // =====================================================================
    // Routenliste
    // =====================================================================
    private fun showRoutes() {
        stopRefresh()
        destroyMap()
        screen = Screen.ROUTES
        val col = Ui.column(this)
        col.addView(Ui.header(this, tr("Routen"), tr("Für Wanderungen")))
        col.addView(Ui.text(this, tr("Plane Wanderungen direkt auf der Offline-Karte oder importiere GPX-Dateien, z. B. aus Komoot oder Outdooractive. Die Gehzeit wird nach DIN 33466 geschätzt (4 km/h, Höhenmeter nur bei GPX mit Höhendaten)."), color = Ui.MUTED))
        col.addView(Ui.button(this, tr("Neue Route planen"), primary = true) {
            if (hasMaps()) showMap(Mode.PLAN) else needMaps()
        })
        col.addView(Ui.button(this, tr("GPX-Datei importieren")) { importGpx.launch(arrayOf("*/*")) })

        val track = TourStore.trackPoints(this)
        if (track.size > 1) {
            col.addView(Ui.label(this, tr("Letzte aufgezeichnete Tour")))
            val tour = TourStore.load(this)
            val name = tour?.name?.ifBlank { null } ?: tr("Tour ${TourStore.fmtTime(track.first().time ?: 0)}")
            val card = Ui.card(this)
            card.addView(Ui.text(this, name, 17f, bold = true))
            card.addView(Ui.text(this, Geo.fmtDistance(Geo.length(track)) + tr(" aufgezeichnet"), 13f, Ui.MUTED))
            card.addView(row(
                Ui.button(this, tr("GPX teilen")) { Files.share(this, Files.slug(name) + ".gpx", "application/gpx+xml", Gpx.write(name, track), name) },
                Ui.button(this, tr("Als Route")) {
                    askName(tr("Als Route speichern"), name) { n ->
                        RouteStore.create(this, n, track.map { RoutePoint(it.lat, it.lon) }); showRoutes()
                    }
                },
            ))
            col.addView(card)
        }

        val routes = RouteStore.all(this)
        col.addView(Ui.label(this, if (routes.isEmpty()) tr("Noch keine Routen") else tr("Gespeicherte Routen")))
        for (r in routes) {
            val card = Ui.card(this)
            card.addView(Ui.text(this, r.name, 17f, bold = true))
            card.addView(Ui.text(this, r.summary(), 13f, Ui.MUTED))
            card.addView(Ui.button(this, tr("Auf der Karte / Navigation"), primary = true) {
                if (hasMaps()) showMap(Mode.NAV, r) else needMaps()
            })
            card.addView(row(
                Ui.button(this, tr("GPX teilen")) { Files.share(this, Files.slug(r.name) + ".gpx", "application/gpx+xml", Gpx.write(r.name, r.points), r.name) },
                Ui.button(this, tr("Mehr …")) { routeMenu(r) },
            ))
            col.addView(card)
        }
        Ui.setContent(this, ScrollView(this).apply { setBackgroundColor(Ui.BG); addView(col) })
    }

    private fun row(vararg views: View) = LinearLayout(this).apply {
        orientation = LinearLayout.HORIZONTAL
        views.forEachIndexed { i, v ->
            v.layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply {
                if (i < views.size - 1) marginEnd = Ui.dp(this@MapActivity, 8)
            }
            Ui.fitOneLine(v)
            addView(v)
        }
    }

    private fun routeMenu(r: Route) {
        AlertDialog.Builder(this).setTitle(r.name)
            .setItems(arrayOf(tr("Umbenennen"), tr("Umkehren (Start ↔ Ziel)"), tr("Löschen"))) { _, which ->
                when (which) {
                    0 -> askName(tr("Umbenennen"), r.name) { n -> RouteStore.save(this, r.copy(name = n)); showRoutes() }
                    1 -> { RouteStore.save(this, r.copy(points = r.points.reversed())); showRoutes() }
                    2 -> AlertDialog.Builder(this).setMessage(tr("„${r.name}“ löschen?"))
                        .setPositiveButton(tr("Löschen")) { _, _ -> RouteStore.delete(this, r.id); showRoutes() }
                        .setNegativeButton(tr("Abbrechen"), null).show()
                }
            }.show()
    }

    private fun needMaps() {
        AlertDialog.Builder(this).setMessage(tr("Lade zuerst die Offline-Karte deiner Region herunter."))
            .setPositiveButton(tr("Zu den Karten")) { _, _ -> showRegions() }
            .setNegativeButton(tr("Abbrechen"), null).show()
    }

    private fun importFrom(uri: Uri) {
        Thread {
            val result = try {
                contentResolver.openInputStream(uri)?.use { Gpx.parse(it) }
            } catch (e: Exception) { null }
            val fileName = try {
                contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use {
                    if (it.moveToFirst()) it.getString(0) else null
                }
            } catch (e: Exception) { null }
            runOnUiThread {
                if (result == null || result.points.size < 2) {
                    AlertDialog.Builder(this).setMessage(tr("In dieser Datei wurde keine Route gefunden. Bitte wähle eine GPX-Datei."))
                        .setPositiveButton("OK", null).show()
                } else {
                    val name = result.name.ifBlank { fileName?.substringBeforeLast('.') ?: tr("Route") }
                    askName(tr("Route importieren"), name) { n ->
                        val r = RouteStore.create(this, n, result.points)
                        Toast.makeText(this, "${r.summary()}", Toast.LENGTH_LONG).show()
                        showRoutes()
                    }
                }
            }
        }.start()
    }

    // =====================================================================
    // Kartenverwaltung
    // =====================================================================
    private fun showRegions() {
        destroyMap()
        screen = Screen.REGIONS
        val col = Ui.column(this)
        col.addView(Ui.header(this, tr("Offline-Daten"), tr("Karten und Rettungspunkte")))
        col.addView(Ui.text(this, tr("Lade die Karten für deine Region einmal herunter – danach funktioniert die Karte ohne Internet. Die Dateien sind groß, am besten im WLAN laden."), color = Ui.MUTED))
        col.addView(rescueCard())
        col.addView(Ui.label(this, tr("Kartendateien")))
        val list = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        regionList = list
        col.addView(list)
        col.addView(Ui.text(this, tr("Kartendaten: © OpenStreetMap-Mitwirkende (ODbL), Kartendateien: mapsforge.org"), 12f, Ui.MUTED))
        Ui.setContent(this, ScrollView(this).apply { setBackgroundColor(Ui.BG); addView(col) })
        renderRegions()
        startRefresh()
    }

    private fun renderRegions() {
        val list = regionList ?: return
        list.removeAllViews()
        if (hasMaps()) {
            list.addView(Ui.button(this, tr("Karte anzeigen"), primary = true) { showMap(Mode.VIEW) })
        }
        var loading = false
        for (r in MapRegions.ALL) {
            val st = MapRegions.state(this, r)
            val card = Ui.card(this)
            card.addView(Ui.text(this, tr(r.name), 17f, bold = true))
            when (st) {
                is MapRegions.State.Installed -> {
                    card.addView(Ui.text(this, tr("Heruntergeladen · ${MapRegions.file(this, r).length() / 1_000_000} MB"), 13f, Ui.PRIMARY))
                    card.addView(Ui.button(this, tr("Löschen")) {
                        AlertDialog.Builder(this).setMessage(tr("Karte ${r.name} löschen?"))
                            .setPositiveButton(tr("Löschen")) { _, _ -> MapRegions.delete(this, r); renderRegions() }
                            .setNegativeButton(tr("Abbrechen"), null).show()
                    })
                }
                is MapRegions.State.Loading -> {
                    loading = true
                    card.addView(Ui.text(this, tr("Wird geladen … ${st.percent} %"), 13f, Ui.MUTED))
                    card.addView(Ui.button(this, tr("Abbrechen")) { MapRegions.cancel(this, r); renderRegions() })
                }
                is MapRegions.State.Failed -> {
                    card.addView(Ui.text(this, tr("Download fehlgeschlagen (Code ${st.reason}). Bitte erneut versuchen."), 13f, Ui.DANGER))
                    card.addView(Ui.button(this, tr("Erneut laden (${r.sizeMb} MB)")) { askDownload(r) })
                }
                is MapRegions.State.None -> {
                    card.addView(Ui.button(this, tr("Herunterladen (${r.sizeMb} MB)")) { askDownload(r) })
                }
            }
            list.addView(card)
        }
        if (!loading) stopRefresh()
    }

    private var rescueBusy = false
    private var rescueText: TextView? = null

    private fun rescueCard(): View {
        val card = Ui.card(this)
        card.addView(Ui.text(this, tr("Rettungspunkte im Wald"), 17f, bold = true))
        rescueText = Ui.text(this, "", 13f, Ui.MUTED).also { card.addView(it) }
        fun refreshText() {
            rescueText?.text = when {
                rescueBusy -> rescueText?.text
                Rescue.installed(this) -> tr("Version ${Rescue.version(this)} · ${Rescue.count(this)} Punkte · ${Rescue.ATTRIBUTION}")
                else -> tr("Nummerierte Treffpunkte an Waldwegen, die der Rettungsdienst kennt. Etwa 6 MB, Daten des KWF (Lizenz CC BY-ND 4.0).")
            }
        }
        refreshText()
        if (Rescue.installed(this)) {
            card.addView(row(
                Ui.button(this, tr("Aktualisieren")) { startRescueDownload() },
                Ui.button(this, tr("Löschen")) {
                    AlertDialog.Builder(this).setMessage(tr("Rettungspunkte löschen?"))
                        .setPositiveButton(tr("Löschen")) { _, _ -> Rescue.delete(this); showRegions() }
                        .setNegativeButton(tr("Abbrechen"), null).show()
                },
            ))
        } else {
            card.addView(Ui.button(this, tr("Rettungspunkte laden"), primary = true) { askRescueTerms() })
        }
        return card
    }

    private fun askRescueTerms() {
        AlertDialog.Builder(this)
            .setTitle(tr("Nutzungsbedingungen"))
            .setMessage(tr("Die Rettungspunkte stellt das KWF (Kuratorium für Waldarbeit und Forsttechnik) kostenlos bereit. ") +
                tr("Sie werden unverändert angezeigt (Lizenz CC BY-ND 4.0). Für Richtigkeit und Vollständigkeit übernimmt das KWF keine Gewähr – ") +
                tr("im Zweifel gilt das Schild vor Ort.\n\nMit dem Laden akzeptierst du die Bedingungen auf rettungspunkte-forst.de."))
            .setPositiveButton(tr("Verstanden, laden")) { _, _ -> startRescueDownload() }
            .setNeutralButton(tr("Bedingungen lesen")) { _, _ ->
                try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://kwf2020.kwf-online.de/rettungspunkte-download/"))) } catch (e: Exception) { }
            }
            .setNegativeButton(tr("Abbrechen"), null)
            .show()
    }

    private fun startRescueDownload() {
        if (rescueBusy) return
        rescueBusy = true
        rescueText?.text = tr("Starte Download …")
        Thread {
            val err = try {
                Rescue.download(applicationContext) { msg -> runOnUiThread { rescueText?.text = msg } }
                null
            } catch (e: Exception) { e.message ?: tr("unbekannter Fehler") }
            runOnUiThread {
                rescueBusy = false
                if (err != null) {
                    AlertDialog.Builder(this).setMessage(tr("Die Rettungspunkte konnten nicht geladen werden ($err). Prüfe die Internetverbindung und versuch es erneut."))
                        .setPositiveButton("OK", null).show()
                } else {
                    Toast.makeText(this, "${Rescue.count(this)} Rettungspunkte gespeichert", Toast.LENGTH_LONG).show()
                }
                if (screen == Screen.REGIONS) showRegions()
            }
        }.start()
    }

    private fun askDownload(r: Region) {
        AlertDialog.Builder(this)
            .setTitle(tr("Karte ${r.name}"))
            .setMessage(tr("Die Datei ist etwa ${r.sizeMb} MB groß. Nur über WLAN laden?"))
            .setPositiveButton(tr("Nur WLAN")) { _, _ -> MapRegions.startDownload(this, r, true); renderRegions(); startRefresh() }
            .setNeutralButton(tr("Auch mobil")) { _, _ -> MapRegions.startDownload(this, r, false); renderRegions(); startRefresh() }
            .setNegativeButton(tr("Abbrechen"), null)
            .show()
    }

    private val tick = object : Runnable {
        override fun run() {
            renderRegions()
            handler.postDelayed(this, 1500)
        }
    }

    private fun startRefresh() { handler.removeCallbacks(tick); handler.postDelayed(tick, 1500) }
    private fun stopRefresh() { handler.removeCallbacks(tick) }

    private fun destroyMap() {
        getSystemService(LocationManager::class.java).removeUpdates(locationListener)
        mapView?.destroyAll()
        mapView = null
        store = null
        position = null
        planLine = null
        gotoLine = null
        waypointLayer = null
        planMarkers.clear()
        info = null; info2 = null; panel = null
    }

    override fun onDestroy() {
        stopRefresh()
        destroyMap()
        AndroidGraphicFactory.clearResourceMemoryCache()
        super.onDestroy()
    }

    companion object {
        const val EXTRA_ROUTE_ID = "routeId"
        const val EXTRA_ROUTES = "routes"
        const val EXTRA_RESCUE = "rescue"
        const val EXTRA_POINTS = "points"
    }
}
