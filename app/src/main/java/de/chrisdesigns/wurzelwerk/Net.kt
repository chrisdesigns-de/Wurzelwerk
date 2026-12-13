package de.chrisdesigns.wurzelwerk

import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/** Einfache HTTP-Abrufe ohne Zusatzbibliotheken. */
object Net {
    class HttpError(val status: Int) : Exception("HTTP $status")

    private fun open(url: String, timeoutMs: Int): HttpURLConnection {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = timeoutMs
        c.readTimeout = timeoutMs
        c.instanceFollowRedirects = true
        c.setRequestProperty("User-Agent", "Wurzelwerk/" + BuildConfig.VERSION_NAME)
        return c
    }

    fun getText(url: String, timeoutMs: Int = 15000): String {
        val c = open(url, timeoutMs)
        try {
            val code = c.responseCode
            if (code != 200) throw HttpError(code)
            return c.inputStream.use { it.readBytes().toString(Charsets.UTF_8) }
        } finally {
            c.disconnect()
        }
    }

    fun download(url: String, target: File, onProgress: (Long, Long) -> Unit = { _, _ -> }) {
        val c = open(url, 30000)
        try {
            val code = c.responseCode
            if (code != 200) throw HttpError(code)
            val total = c.contentLengthLong
            var done = 0L
            c.inputStream.use { input ->
                target.outputStream().use { out ->
                    val buf = ByteArray(64 * 1024)
                    while (true) {
                        val n = input.read(buf)
                        if (n < 0) break
                        out.write(buf, 0, n)
                        done += n
                        onProgress(done, total)
                    }
                }
            }
        } finally {
            c.disconnect()
        }
    }
}
