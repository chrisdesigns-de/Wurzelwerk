package de.chrisdesigns.wurzelwerk

import android.app.Activity
import android.app.AlertDialog
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.widget.Toast
import java.io.File
import java.io.PrintWriter
import java.io.StringWriter
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Absturzberichte – nur lokal. Bei einem Absturz wird der technische Fehlertext im App-Speicher abgelegt.
 * Beim nächsten Start fragt die App, ob der Bericht per E-Mail gesendet werden soll. Ohne Zustimmung geht nichts raus.
 */
object CrashLog {
    private const val FILE = "absturzbericht.txt"
    private const val MAX = 16_000

    private fun file(ctx: Context) = File(ctx.filesDir, FILE)

    fun install(ctx: Context) {
        val app = ctx.applicationContext
        val previous = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { thread, e ->
            try { write(app, "Absturz im Thread ${thread.name}", e) } catch (_: Throwable) { }
            previous?.uncaughtException(thread, e)
        }
    }

    /** Fehler festhalten, ohne die App zu beenden (z. B. abgefangene Fehler in der Karte). */
    fun record(ctx: Context, where: String, e: Throwable) {
        try { write(ctx.applicationContext, where, e) } catch (_: Throwable) { }
    }

    private fun write(ctx: Context, where: String, e: Throwable) {
        val sw = StringWriter(); e.printStackTrace(PrintWriter(sw))
        val text = buildString {
            append("Wurzelwerk ").append(BuildConfig.VERSION_NAME).append(" (").append(BuildConfig.VERSION_CODE).append(")\n")
            append("Android ").append(Build.VERSION.RELEASE).append(" (API ").append(Build.VERSION.SDK_INT).append("), ")
            append(Build.MANUFACTURER).append(' ').append(Build.MODEL).append('\n')
            append(SimpleDateFormat("dd.MM.yyyy HH:mm:ss", Locale.GERMANY).format(Date())).append('\n')
            append(where).append("\n\n").append(sw.toString())
        }
        file(ctx).writeText(text.take(MAX))
    }

    /** Beim Start: gespeicherten Bericht anbieten. */
    fun offer(a: Activity) {
        val f = file(a)
        if (!f.exists()) return
        val text = try { f.readText() } catch (_: Throwable) { "" }
        if (text.isBlank()) { f.delete(); return }
        AlertDialog.Builder(a)
            .setTitle(tr("Wurzelwerk wurde unerwartet beendet"))
            .setMessage(tr("Ein Fehlerbericht liegt auf deinem Gerät. Er enthält nur technische Angaben (App- und Android-Version, Gerätemodell, Fehlerstelle), keine Eingaben und keinen Standort.\n\nMöchtest du ihn per E-Mail an den Entwickler senden? Du siehst die Mail vor dem Absenden."))
            .setPositiveButton(tr("Per E-Mail senden")) { _, _ ->
                val i = Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:"))
                    .putExtra(Intent.EXTRA_EMAIL, arrayOf("wurzelwerk@chrisdesigns.de"))
                    .putExtra(Intent.EXTRA_SUBJECT, tr("Wurzelwerk Fehlerbericht"))
                    .putExtra(Intent.EXTRA_TEXT, text)
                try { a.startActivity(i) } catch (_: Exception) { copy(a, text) }
                f.delete()
            }
            .setNeutralButton(tr("Kopieren")) { _, _ -> copy(a, text); f.delete() }
            .setNegativeButton(tr("Verwerfen")) { _, _ -> f.delete() }
            .show()
    }

    private fun copy(a: Activity, text: String) {
        val cm = a.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        cm.setPrimaryClip(ClipData.newPlainText(tr("Wurzelwerk Fehlerbericht"), text))
        Toast.makeText(a, tr("Fehlerbericht kopiert"), Toast.LENGTH_SHORT).show()
    }
}
