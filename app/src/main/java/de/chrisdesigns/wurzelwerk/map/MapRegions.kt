package de.chrisdesigns.wurzelwerk.map

import android.app.DownloadManager
import android.content.Context
import android.net.Uri
import java.io.File

/** Kartendateien von download.mapsforge.org (OpenStreetMap-Daten, Lizenz ODbL). */
data class Region(val id: String, val name: String, val path: String, val sizeMb: Int)

object MapRegions {
    private const val BASE = "https://download.mapsforge.org/maps/v5/europe/"

    val ALL = listOf(
        Region("baden-wuerttemberg", "Baden-Württemberg", "germany/baden-wuerttemberg.map", 406),
        Region("bayern", "Bayern", "germany/bayern.map", 551),
        Region("berlin", "Berlin", "germany/berlin.map", 50),
        Region("brandenburg", "Brandenburg", "germany/brandenburg.map", 188),
        Region("bremen", "Bremen", "germany/bremen.map", 13),
        Region("hamburg", "Hamburg", "germany/hamburg.map", 28),
        Region("hessen", "Hessen", "germany/hessen.map", 219),
        Region("mecklenburg-vorpommern", "Mecklenburg-Vorpommern", "germany/mecklenburg-vorpommern.map", 96),
        Region("niedersachsen", "Niedersachsen", "germany/niedersachsen.map", 349),
        Region("nordrhein-westfalen", "Nordrhein-Westfalen", "germany/nordrhein-westfalen.map", 586),
        Region("rheinland-pfalz", "Rheinland-Pfalz", "germany/rheinland-pfalz.map", 183),
        Region("saarland", "Saarland", "germany/saarland.map", 35),
        Region("sachsen", "Sachsen", "germany/sachsen.map", 166),
        Region("sachsen-anhalt", "Sachsen-Anhalt", "germany/sachsen-anhalt.map", 124),
        Region("schleswig-holstein", "Schleswig-Holstein", "germany/schleswig-holstein.map", 110),
        Region("thueringen", "Thüringen", "germany/thueringen.map", 112),
        Region("austria", "Österreich", "austria.map", 528),
        Region("switzerland", "Schweiz", "switzerland.map", 319),
        Region("luxembourg", "Luxemburg", "luxembourg.map", 32),
        Region("denmark", "Dänemark", "denmark.map", 324),
        Region("netherlands", "Niederlande", "netherlands.map", 903),
    )

    fun dir(ctx: Context): File = File(ctx.getExternalFilesDir(null) ?: ctx.filesDir, "maps").apply { mkdirs() }

    fun file(ctx: Context, r: Region) = File(dir(ctx), r.id + ".map")
    private fun partFile(ctx: Context, r: Region) = File(dir(ctx), r.id + ".part")

    fun installed(ctx: Context): List<File> = ALL.map { file(ctx, it) }.filter { it.exists() && it.length() > 0 }

    private fun prefs(ctx: Context) = ctx.getSharedPreferences("karten", Context.MODE_PRIVATE)

    fun startDownload(ctx: Context, r: Region, wifiOnly: Boolean) {
        val dm = ctx.getSystemService(DownloadManager::class.java)
        partFile(ctx, r).delete()
        val req = DownloadManager.Request(Uri.parse(BASE + r.path))
            .setTitle("Karte ${r.name}")
            .setDescription("Wurzelwerk Offline-Karte")
            .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE)
            .setDestinationUri(Uri.fromFile(partFile(ctx, r)))
            .setAllowedOverMetered(!wifiOnly)
            .setAllowedOverRoaming(false)
        val id = dm.enqueue(req)
        prefs(ctx).edit().putLong(r.id, id).apply()
    }

    sealed class State {
        object None : State()
        object Installed : State()
        data class Loading(val percent: Int) : State()
        data class Failed(val reason: Int) : State()
    }

    /** Status einer Region; fertige Downloads werden dabei an ihren Platz verschoben. */
    fun state(ctx: Context, r: Region): State {
        val id = prefs(ctx).getLong(r.id, -1L)
        if (id >= 0) {
            val dm = ctx.getSystemService(DownloadManager::class.java)
            dm.query(DownloadManager.Query().setFilterById(id)).use { c ->
                if (c.moveToFirst()) {
                    val status = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))
                    when (status) {
                        DownloadManager.STATUS_SUCCESSFUL -> {
                            val part = partFile(ctx, r)
                            if (part.exists()) { file(ctx, r).delete(); part.renameTo(file(ctx, r)) }
                            prefs(ctx).edit().remove(r.id).apply()
                        }
                        DownloadManager.STATUS_FAILED -> {
                            prefs(ctx).edit().remove(r.id).apply()
                            return State.Failed(c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON)))
                        }
                        else -> {
                            val done = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR))
                            val total = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES))
                            return State.Loading(if (total > 0) (done * 100 / total).toInt() else 0)
                        }
                    }
                } else {
                    prefs(ctx).edit().remove(r.id).apply()
                }
            }
        }
        return if (file(ctx, r).exists()) State.Installed else State.None
    }

    fun cancel(ctx: Context, r: Region) {
        val id = prefs(ctx).getLong(r.id, -1L)
        if (id >= 0) ctx.getSystemService(DownloadManager::class.java).remove(id)
        prefs(ctx).edit().remove(r.id).apply()
        partFile(ctx, r).delete()
    }

    fun delete(ctx: Context, r: Region) {
        cancel(ctx, r)
        file(ctx, r).delete()
    }
}
