package de.chrisdesigns.wurzelwerk

import android.app.Activity
import android.content.Context
import android.content.Intent
import androidx.core.content.FileProvider
import java.io.File

object Files {
    /** Schreibt Text in eine Datei und öffnet das Teilen-Menü (Speichern, Messenger, E-Mail …). */
    fun share(ctx: Context, name: String, mime: String, content: String, title: String = name) {
        val dir = File(ctx.cacheDir, "shared").apply { mkdirs() }
        cleanup(ctx)
        // Nur einfache Dateinamen im Ordner „shared“ (keine versteckten Dateien, kein „..“)
        val safe = name.replace(Regex("[^A-Za-z0-9._-]"), "_").trimStart('.').take(80).ifEmpty { "datei.txt" }
        val file = File(dir, safe).apply { writeText(content, Charsets.UTF_8) }
        val uri = FileProvider.getUriForFile(ctx, ctx.packageName + ".files", file)
        val send = Intent(Intent.ACTION_SEND).apply {
            type = mime
            putExtra(Intent.EXTRA_STREAM, uri)
            putExtra(Intent.EXTRA_SUBJECT, title)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        val chooser = Intent.createChooser(send, title)
        if (ctx !is Activity) chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        ctx.startActivity(chooser)
    }

    /**
     * Geteilte Dateien (z. B. Datensicherungen mit dem Notfallplan) nicht dauerhaft im Cache liegen lassen:
     * alles älter als eine Stunde wird gelöscht.
     */
    fun cleanup(ctx: Context, maxAgeMs: Long = 60 * 60 * 1000L) {
        val dir = File(ctx.cacheDir, "shared")
        val limit = System.currentTimeMillis() - maxAgeMs
        dir.listFiles()?.forEach { if (it.lastModified() < limit) it.delete() }
    }

    fun slug(s: String) = s.lowercase()
        .replace("ä", "ae").replace("ö", "oe").replace("ü", "ue").replace("ß", "ss")
        .replace(Regex("[^a-z0-9]+"), "-").trim('-').ifEmpty { "route" }
}
