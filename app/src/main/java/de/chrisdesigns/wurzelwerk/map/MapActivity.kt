package de.chrisdesigns.wurzelwerk.map

import android.Manifest
import android.annotation.SuppressLint
import android.app.AlertDialog
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import de.chrisdesigns.wurzelwerk.Ui
import de.chrisdesigns.wurzelwerk.tour.TourStore
import org.mapsforge.core.graphics.Style
import org.mapsforge.core.model.LatLong
import org.mapsforge.map.android.graphics.AndroidGraphicFactory
import org.mapsforge.map.android.util.AndroidUtil
import org.mapsforge.map.android.view.MapView
import org.mapsforge.map.datastore.MultiMapDataStore
import org.mapsforge.map.layer.overlay.FixedPixelCircle
import org.mapsforge.map.layer.overlay.Polyline
import org.mapsforge.map.layer.renderer.TileRendererLayer
import org.mapsforge.map.reader.MapFile
import org.mapsforge.map.rendertheme.internal.MapsforgeThemes

/** Offline-Karte auf Basis heruntergeladener Mapsforge-Kartendateien. */
class MapActivity : ComponentActivity() {

    private var mapView: MapView? = null
    private var position: FixedPixelCircle? = null
    private var centeredOnFix = false
    private val handler = Handler(Looper.getMainLooper())
    private var regionList: LinearLayout? = null

    private val locationListener = LocationListener { loc -> onLocation(loc) }

    private val askLocation = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
        startLocation()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (MapRegions.installed(this).isEmpty()) showRegions() else showMap()
    }

    // ---------- Karte ----------
    private fun showMap() {
        stopRefresh()
        val files = MapRegions.installed(this)
        val mv = MapView(this).apply {
            isClickable = true
            mapScaleBar.isVisible = true
            setBuiltInZoomControls(true)
        }
        val cache = AndroidUtil.createTileCache(
            this, "kartencache", mv.model.displayModel.tileSize, 1f, mv.model.frameBufferModel.overdrawFactor
        )
        val store = MultiMapDataStore(MultiMapDataStore.DataPolicy.RETURN_ALL)
        files.forEach { store.addMapDataStore(MapFile(it), false, false) }
        val renderer = TileRendererLayer(cache, store, mv.model.mapViewPosition, AndroidGraphicFactory.INSTANCE)
        renderer.setXmlRenderTheme(MapsforgeThemes.DEFAULT)
        mv.layerManager.layers.add(renderer)

        // Aufgezeichnete Tour einzeichnen
        val track = TourStore.track(this)
        if (track.size > 1) {
            val paint = AndroidGraphicFactory.INSTANCE.createPaint()
            paint.setColor(0xFFE07A2E.toInt())
            paint.setStrokeWidth(Ui.dp(this@MapActivity, 4).toFloat())
            paint.setStyle(Style.STROKE)
            val line = Polyline(paint, AndroidGraphicFactory.INSTANCE)
            line.latLongs.addAll(track.map { LatLong(it.first, it.second) })
            mv.layerManager.layers.add(line)
        }

        val fill = AndroidGraphicFactory.INSTANCE.createPaint()
        fill.setColor(0xFF2F80ED.toInt()); fill.setStyle(Style.FILL)
        val stroke = AndroidGraphicFactory.INSTANCE.createPaint()
        stroke.setColor(0xFFFFFFFF.toInt()); stroke.setStrokeWidth(4f); stroke.setStyle(Style.STROKE)

        val start = when {
            track.isNotEmpty() -> LatLong(track.last().first, track.last().second)
            else -> lastKnown()?.let { LatLong(it.latitude, it.longitude) }?.takeIf { store.boundingBox()?.contains(it) == true }
                ?: store.boundingBox().centerPoint
        }
        position = FixedPixelCircle(start, 9f, fill, stroke).also { it.isVisible = false }
        mv.layerManager.layers.add(position)
        mv.setCenter(start)
        mv.setZoomLevel(if (track.isNotEmpty()) 14 else 12)
        mapView = mv

        val root = FrameLayout(this)
        root.addView(mv)
        val bar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            val p = Ui.dp(this@MapActivity, 12)
            setPadding(p, p, p, p)
        }
        bar.addView(Ui.button(this, "Mein Standort", primary = true) { centerOnMe() }.apply {
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = Ui.dp(this@MapActivity, 8) }
        })
        bar.addView(Ui.button(this, "Karten verwalten") { showRegions() }.apply {
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        })
        root.addView(bar, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM))
        root.addView(TextView(this).apply {
            text = "© OpenStreetMap-Mitwirkende"
            textSize = 11f
            setTextColor(0xFF333333.toInt())
            setBackgroundColor(0xB3FFFFFF.toInt())
            setPadding(8, 2, 8, 2)
        }, FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP or Gravity.END))
        setContentView(root)
        startLocation()
    }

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
            askLocation.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION))
            return
        }
        val lm = getSystemService(LocationManager::class.java)
        for (p in listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)) {
            if (lm.isProviderEnabled(p)) lm.requestLocationUpdates(p, 3000L, 3f, locationListener, Looper.getMainLooper())
        }
        lastKnown()?.let { onLocation(it, center = false) }
    }

    private fun onLocation(loc: Location, center: Boolean = true) {
        val p = position ?: return
        val ll = LatLong(loc.latitude, loc.longitude)
        p.setLatLong(ll)
        p.isVisible = true
        p.requestRedraw()
        if (center && !centeredOnFix && TourStore.track(this).isEmpty()) {
            centeredOnFix = true
            mapView?.setCenter(ll)
        }
    }

    private fun centerOnMe() {
        val p = position
        if (p != null && p.isVisible) {
            mapView?.setCenter(p.position)
            mapView?.setZoomLevel(15)
        } else {
            AlertDialog.Builder(this).setMessage("Noch kein Standort. Geh nach draußen oder ans Fenster und warte einen Moment.").setPositiveButton("OK", null).show()
        }
    }

    // ---------- Kartenverwaltung ----------
    private fun showRegions() {
        destroyMap()
        val col = Ui.column(this)
        col.addView(Ui.title(this, "Offline-Karten"))
        col.addView(Ui.text(this, "Lade die Karten für deine Region einmal herunter – danach funktioniert die Karte ohne Internet. Die Dateien sind groß, am besten im WLAN laden.", color = Ui.MUTED))
        val list = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        regionList = list
        col.addView(list)
        col.addView(Ui.text(this, "Kartendaten: © OpenStreetMap-Mitwirkende (ODbL), Kartendateien: mapsforge.org", 12f, Ui.MUTED))
        setContentView(ScrollView(this).apply { setBackgroundColor(Ui.BG); addView(col) })
        renderRegions()
        startRefresh()
    }

    private fun renderRegions() {
        val list = regionList ?: return
        list.removeAllViews()
        val installed = MapRegions.installed(this)
        if (installed.isNotEmpty()) {
            list.addView(Ui.button(this, "Karte anzeigen", primary = true) { showMap() })
        }
        var loading = false
        for (r in MapRegions.ALL) {
            val st = MapRegions.state(this, r)
            val card = Ui.card(this)
            card.addView(Ui.text(this, r.name, 17f, bold = true))
            when (st) {
                is MapRegions.State.Installed -> {
                    card.addView(Ui.text(this, "Heruntergeladen · ${MapRegions.file(this, r).length() / 1_000_000} MB", 13f, Ui.PRIMARY))
                    card.addView(Ui.button(this, "Löschen") {
                        AlertDialog.Builder(this).setMessage("Karte ${r.name} löschen?")
                            .setPositiveButton("Löschen") { _, _ -> MapRegions.delete(this, r); renderRegions() }
                            .setNegativeButton("Abbrechen", null).show()
                    })
                }
                is MapRegions.State.Loading -> {
                    loading = true
                    card.addView(Ui.text(this, "Wird geladen … ${st.percent} %", 13f, Ui.MUTED))
                    card.addView(Ui.button(this, "Abbrechen") { MapRegions.cancel(this, r); renderRegions() })
                }
                is MapRegions.State.Failed -> {
                    card.addView(Ui.text(this, "Download fehlgeschlagen (Code ${st.reason}). Bitte erneut versuchen.", 13f, Ui.DANGER))
                    card.addView(Ui.button(this, "Erneut laden (${r.sizeMb} MB)") { askDownload(r) })
                }
                is MapRegions.State.None -> {
                    card.addView(Ui.button(this, "Herunterladen (${r.sizeMb} MB)") { askDownload(r) })
                }
            }
            list.addView(card)
        }
        if (!loading) stopRefresh()
    }

    private fun askDownload(r: Region) {
        AlertDialog.Builder(this)
            .setTitle("Karte ${r.name}")
            .setMessage("Die Datei ist etwa ${r.sizeMb} MB groß. Nur über WLAN laden?")
            .setPositiveButton("Nur WLAN") { _, _ -> MapRegions.startDownload(this, r, true); renderRegions(); startRefresh() }
            .setNeutralButton("Auch mobil") { _, _ -> MapRegions.startDownload(this, r, false); renderRegions(); startRefresh() }
            .setNegativeButton("Abbrechen", null)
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
        position = null
    }

    override fun onDestroy() {
        stopRefresh()
        destroyMap()
        AndroidGraphicFactory.clearResourceMemoryCache()
        super.onDestroy()
    }
}
