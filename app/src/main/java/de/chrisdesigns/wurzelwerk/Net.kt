package de.chrisdesigns.wurzelwerk

import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/** Einfache HTTP-Abrufe ohne Zusatzbibliotheken. */
object Net {
    class HttpError(val status: Int) : Exception("HTTP $status")
    class TooLarge : Exception(tr("Datei zu groß"))

    private fun open(url: String, timeoutMs: Int): HttpURLConnection {
        val u = URL(url)
        require(u.protocol == "https") { tr("Nur verschlüsselte Verbindungen erlaubt") }
        val c = u.openConnection() as HttpURLConnection
        c.connectTimeout = timeoutMs
        c.readTimeout = timeoutMs
        c.instanceFollowRedirects = true
        c.setRequestProperty("User-Agent", "Wurzelwerk/" + BuildConfig.VERSION_NAME)
        return c
    }

    /**
     * Nur HTTPS; Antworten über [maxBytes] werden verworfen (Schutz vor Speicherüberlauf).
     * Mit [onlyHost] muss auch nach einer Weiterleitung noch derselbe Server antworten.
     */
    fun getText(url: String, timeoutMs: Int = 15000, maxBytes: Int = 5 * 1024 * 1024, onlyHost: String? = null): String {
        val c = open(url, timeoutMs)
        try {
            val code = c.responseCode
            if (onlyHost != null && (c.url.host != onlyHost || c.url.protocol != "https")) throw HttpError(403)
            if (code != 200) throw HttpError(code)
            if (c.contentLengthLong > maxBytes) throw TooLarge()
            return c.inputStream.use { input ->
                val out = java.io.ByteArrayOutputStream()
                val buf = ByteArray(16 * 1024)
                while (true) {
                    val n = input.read(buf)
                    if (n < 0) break
                    out.write(buf, 0, n)
                    if (out.size() > maxBytes) throw TooLarge()
                }
                out.toString("UTF-8")
            }
        } finally {
            c.disconnect()
        }
    }

    fun download(url: String, target: File, maxBytes: Long = 100L * 1024 * 1024, onProgress: (Long, Long) -> Unit = { _, _ -> }) {
        val c = open(url, 30000)
        try {
            val code = c.responseCode
            if (code != 200) throw HttpError(code)
            val total = c.contentLengthLong
            if (total > maxBytes) throw TooLarge()
            var done = 0L
            c.inputStream.use { input ->
                target.outputStream().use { out ->
                    val buf = ByteArray(64 * 1024)
                    while (true) {
                        val n = input.read(buf)
                        if (n < 0) break
                        out.write(buf, 0, n)
                        done += n
                        if (done > maxBytes) throw TooLarge()
                        onProgress(done, total)
                    }
                }
            }
        } finally {
            c.disconnect()
        }
    }
}
