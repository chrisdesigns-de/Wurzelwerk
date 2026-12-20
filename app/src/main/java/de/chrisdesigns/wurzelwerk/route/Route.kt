package de.chrisdesigns.wurzelwerk.route

import de.chrisdesigns.wurzelwerk.tr
import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.UUID

data class RoutePoint(val lat: Double, val lon: Double, val ele: Double? = null, val time: Long? = null)

data class Route(
    val id: String,
    val name: String,
    val points: List<RoutePoint>,
    val created: Long,
) {
    val lengthM: Double get() = Geo.length(points)
    val ascentM: Double? get() = Geo.ascent(points)?.first
    val descentM: Double? get() = Geo.ascent(points)?.second
    val walkMinutes: Int get() = Geo.walkMinutes(lengthM, ascentM ?: 0.0, descentM ?: 0.0)

    /** z. B. „12,4 km · ca. 3 Std 20 Min · ↑ 420 m“ */
    fun summary(): String {
        val sb = StringBuilder(Geo.fmtDistance(lengthM)).append(tr(" · ca. ")).append(Geo.fmtDuration(walkMinutes))
        ascentM?.let { sb.append(" · ↑ ").append(it.toInt()).append(" m") }
        return sb.toString()
    }
}

/** Gespeicherte Routen als JSON-Datei im App-Speicher. */
object RouteStore {
    private fun file(ctx: Context) = File(ctx.filesDir, "routes.json")

    fun all(ctx: Context): List<Route> = try {
        val arr = JSONArray(file(ctx).takeIf { it.exists() }?.readText() ?: "[]")
        (0 until arr.length()).map { i -> fromJson(arr.getJSONObject(i)) }.sortedByDescending { it.created }
    } catch (e: Exception) { emptyList() }

    fun get(ctx: Context, id: String?): Route? = if (id.isNullOrEmpty()) null else all(ctx).firstOrNull { it.id == id }

    fun save(ctx: Context, r: Route) {
        val list = all(ctx).filter { it.id != r.id } + r
        write(ctx, list)
    }

    fun create(ctx: Context, name: String, points: List<RoutePoint>): Route {
        val r = Route(UUID.randomUUID().toString(), name.ifBlank { tr("Route") }, points, System.currentTimeMillis())
        save(ctx, r)
        return r
    }

    fun delete(ctx: Context, id: String) = write(ctx, all(ctx).filter { it.id != id })

    private fun write(ctx: Context, list: List<Route>) {
        val arr = JSONArray()
        list.forEach { arr.put(toJson(it)) }
        file(ctx).writeText(arr.toString())
    }

    private fun toJson(r: Route): JSONObject {
        val pts = JSONArray()
        r.points.forEach { p ->
            val a = JSONArray().put(p.lat).put(p.lon)
            if (p.ele != null) a.put(p.ele)
            pts.put(a)
        }
        return JSONObject().put("id", r.id).put("name", r.name).put("created", r.created).put("points", pts)
    }

    private fun fromJson(o: JSONObject): Route {
        val arr = o.getJSONArray("points")
        val pts = (0 until arr.length()).map { i ->
            val a = arr.getJSONArray(i)
            RoutePoint(a.getDouble(0), a.getDouble(1), if (a.length() > 2) a.getDouble(2) else null)
        }
        return Route(o.getString("id"), o.optString("name", tr("Route")), pts, o.optLong("created"))
    }
}
