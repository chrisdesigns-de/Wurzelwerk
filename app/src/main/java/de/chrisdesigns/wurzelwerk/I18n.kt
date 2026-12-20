package de.chrisdesigns.wurzelwerk

import android.content.Context
import org.json.JSONObject

/**
 * Sprache der nativen Bildschirme und Benachrichtigungen.
 * Deutsch steht direkt im Code; für Englisch nutzt die App dasselbe Wörterbuch wie die
 * Weboberfläche (assets/www/i18n/en.json): exakte Sätze und Regeln für Texte mit Zahlen.
 * Die Sprache wählt man in der App (Einrichtung oder Einstellungen), nicht im System.
 */
object I18n {
    private const val PREFS = "app"
    private const val KEY = "lang"

    /** Wird in WurzelwerkApp.onCreate gesetzt */
    @Volatile var app: Context? = null

    @Volatile private var strings: Map<String, String>? = null
    @Volatile private var rules: List<Pair<Regex, String>> = emptyList()

    fun lang(ctx: Context): String =
        ctx.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "de") ?: "de"

    fun setLang(ctx: Context, lang: String) {
        if (lang != "de" && lang != "en") return
        ctx.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, lang).apply()
    }

    private fun load(ctx: Context) {
        if (strings != null) return
        synchronized(this) {
            if (strings != null) return
            try {
                val text = ctx.applicationContext.assets.open("www/i18n/en.json").bufferedReader().use { it.readText() }
                val j = JSONObject(text)
                val s = j.getJSONObject("strings")
                val map = HashMap<String, String>(s.length() * 2)
                s.keys().forEach { k -> map[k] = s.getString(k) }
                val r = j.optJSONArray("rules")
                val list = ArrayList<Pair<Regex, String>>()
                if (r != null) for (i in 0 until r.length()) {
                    val pair = r.getJSONArray(i)
                    runCatching { list.add(Regex("^" + pair.getString(0) + "$", RegexOption.DOT_MATCHES_ALL) to pair.getString(1)) }
                }
                rules = list
                strings = map
            } catch (e: Exception) {
                strings = emptyMap()
            }
        }
    }

    /** Text in der gewählten Sprache; ohne Übersetzung bleibt er deutsch. */
    fun t(ctx: Context, de: String): String {
        if (lang(ctx) != "en") return de
        load(ctx)
        return translate(de)
    }

    private fun translate(s: String): String {
        if (s.contains('\n')) return s.split('\n').joinToString("\n") { translate(it) }
        val key = s.trim().replace(Regex("\\s+"), " ")
        if (key.isEmpty()) return s
        val map = strings ?: return s
        map[key]?.let { return s.replace(key, it).takeIf { r -> r != s } ?: it }
        for ((re, rep) in rules) {
            val m = re.matchEntire(key) ?: continue
            val out = Regex("\\$(\\d)").replace(rep) { g ->
                val i = g.groupValues[1].toInt()
                translate(m.groupValues.getOrElse(i) { "" })
            }
            return out
        }
        return s
    }
}

/** Kurzform überall im Code: tr("Deutscher Text"). Nutzt den App-Kontext aus WurzelwerkApp. */
fun tr(de: String): String = I18n.app?.let { I18n.t(it, de) } ?: de
