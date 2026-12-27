package de.chrisdesigns.wurzelwerk.tour

import de.chrisdesigns.wurzelwerk.tr
import android.Manifest
import android.app.AlarmManager
import android.app.AlertDialog
import android.app.TimePickerDialog
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.ViewGroup
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.RadioButton
import android.widget.RadioGroup
import android.widget.ScrollView
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import de.chrisdesigns.wurzelwerk.LocationConsent
import de.chrisdesigns.wurzelwerk.Notifications
import de.chrisdesigns.wurzelwerk.Ui
import de.chrisdesigns.wurzelwerk.Files
import de.chrisdesigns.wurzelwerk.map.MapActivity
import de.chrisdesigns.wurzelwerk.route.Gpx
import de.chrisdesigns.wurzelwerk.route.Route
import de.chrisdesigns.wurzelwerk.route.RouteStore
import java.util.Calendar

/** Tour-Tracker: Tour anmelden, Rückkehrzeit festlegen, Weg aufzeichnen. */
class TourActivity : ComponentActivity() {

    private var returnAt: Long = System.currentTimeMillis() + 3 * 3600_000L
    private lateinit var returnLabel: TextView
    private var nameField: EditText? = null
    private var noteField: EditText? = null
    private var telField: EditText? = null
    private var contactGroup: RadioGroup? = null
    private var contacts: List<Contact> = emptyList()
    private var routes: List<Route> = emptyList()
    private var selectedRoute: Route? = null
    private var routeHint: TextView? = null

    private val askPermissions = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
        if (hasLocation()) doStart()
        else AlertDialog.Builder(this)
            .setMessage(tr("Ohne Standortfreigabe kann der Weg nicht aufgezeichnet werden. Die Rückkehr-Erinnerung funktioniert trotzdem."))
            .setPositiveButton(tr("Trotzdem starten")) { _, _ -> doStart() }
            .setNegativeButton(tr("Abbrechen"), null).show()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Ui.edgeToEdge(this)
    }

    override fun onResume() {
        super.onResume()
        render()
    }

    private fun render() {
        val t = TourStore.load(this)
        val col = Ui.column(this)
        if (t != null && t.active) renderActive(col, t) else renderNew(col)
        Ui.setContent(this, ScrollView(this).apply { setBackgroundColor(Ui.BG); addView(col) })
    }

    // ---------- Neue Tour ----------
    private fun renderNew(col: LinearLayout) {
        col.addView(Ui.header(this, tr("Tour-Tracker"), tr("Rückkehrzeit überwachen")))
        col.addView(Ui.text(this, tr("Melde deine Tour an. Bist du zur geplanten Zeit nicht zurück, erinnert dich die App und schlägt vor, deinem Notfallkontakt eine vorbereitete Nachricht mit deinem letzten Standort zu senden."), color = Ui.MUTED))

        col.addView(Ui.label(this, tr("Tour")))
        nameField = Ui.input(this, tr("z. B. Rundweg Vogelsberg")).also { col.addView(it) }
        noteField = Ui.input(this, tr("Route, Ziel, Begleitung (optional)"), multiline = true).also { col.addView(it) }

        routes = RouteStore.all(this)
        if (routes.isNotEmpty()) {
            col.addView(Ui.label(this, tr("Route (optional)")))
            val rg = RadioGroup(this)
            rg.addView(RadioButton(this).apply { id = 999; text = tr("Ohne Route"); setTextColor(Ui.TEXT); textSize = 16f })
            routes.forEachIndexed { i, r ->
                rg.addView(RadioButton(this).apply {
                    id = 1000 + i
                    text = "${r.name}\n${r.summary()}"
                    setTextColor(Ui.TEXT)
                    textSize = 15f
                    setPadding(paddingLeft, Ui.dp(this@TourActivity, 6), paddingRight, Ui.dp(this@TourActivity, 6))
                })
            }
            rg.check(selectedRoute?.let { sel -> 1000 + routes.indexOfFirst { it.id == sel.id } }?.takeIf { it >= 1000 } ?: 999)
            rg.setOnCheckedChangeListener { _, id ->
                selectedRoute = routes.getOrNull(id - 1000)
                selectedRoute?.let { r ->
                    returnAt = System.currentTimeMillis() + (r.walkMinutes + 30) * 60_000L
                    updateReturnLabel()
                    if (nameField?.text.isNullOrBlank()) nameField?.setText(r.name)
                }
                routeHint?.visibility = if (selectedRoute != null) android.view.View.VISIBLE else android.view.View.GONE
            }
            col.addView(rg)
            routeHint = Ui.text(this, tr("Rückkehrzeit vorgeschlagen: Gehzeit plus 30 Minuten Puffer für Pausen. Verlässt du die Route, meldet sich die App."), 12f, Ui.MUTED).also {
                it.visibility = if (selectedRoute != null) android.view.View.VISIBLE else android.view.View.GONE
                col.addView(it)
            }
        }

        col.addView(Ui.label(this, tr("Zurück bis")))
        returnLabel = Ui.text(this, "", 20f, bold = true)
        col.addView(returnLabel)
        updateReturnLabel()
        val quick = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        for (h in listOf(1, 2, 3, 5)) {
            quick.addView(Ui.button(this, tr("${h} Std")) {
                returnAt = System.currentTimeMillis() + h * 3600_000L; updateReturnLabel()
            }.apply {
                layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = Ui.dp(this@TourActivity, 6) }
                Ui.fitOneLine(this)
            })
        }
        col.addView(quick)
        col.addView(Ui.button(this, tr("Uhrzeit wählen …")) { pickTime() })

        col.addView(Ui.label(this, tr("Notfallkontakt")))
        contacts = TourStore.contacts(this)
        if (contacts.isNotEmpty()) {
            val g = RadioGroup(this)
            contacts.forEachIndexed { i, c ->
                g.addView(RadioButton(this).apply {
                    id = 100 + i
                    text = "${c.name} · ${c.tel}"
                    setTextColor(Ui.TEXT)
                    textSize = 16f
                })
            }
            g.addView(RadioButton(this).apply { id = 99; text = tr("Andere Nummer"); setTextColor(Ui.TEXT); textSize = 16f })
            g.check(100)
            contactGroup = g
            col.addView(g)
            col.addView(Ui.text(this, tr("Kontakte stammen aus deinem Familien-Notfallplan."), 12f, Ui.MUTED))
        } else {
            col.addView(Ui.text(this, tr("Tipp: Trage Notfallkontakte im Familien-Notfallplan ein, dann kannst du sie hier auswählen."), 13f, Ui.MUTED))
        }
        telField = Ui.input(this, tr("Telefonnummer (optional)"), phone = true).also { col.addView(it) }

        col.addView(Ui.button(this, tr("Tour starten"), primary = true) { start() }.apply {
            layoutParams = Ui.lp(this@TourActivity, top = 12, bottom = 10)
        })

        val track = TourStore.track(this)
        if (track.size > 1) col.addView(Ui.button(this, tr("Letzte Tour auf der Karte")) { openMap() })
    }

    private fun updateReturnLabel() {
        returnLabel.text = TourStore.fmtTime(returnAt) + tr(" Uhr")
    }

    private fun pickTime() {
        val c = Calendar.getInstance().apply { timeInMillis = returnAt }
        TimePickerDialog(this, { _, h, m ->
            val cal = Calendar.getInstance().apply {
                set(Calendar.HOUR_OF_DAY, h); set(Calendar.MINUTE, m); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0)
            }
            if (cal.timeInMillis <= System.currentTimeMillis()) cal.add(Calendar.DAY_OF_MONTH, 1)
            returnAt = cal.timeInMillis
            updateReturnLabel()
        }, c.get(Calendar.HOUR_OF_DAY), c.get(Calendar.MINUTE), true).show()
    }

    private fun selectedContact(): Contact? {
        val manual = telField?.text?.toString()?.trim().orEmpty()
        val sel = contactGroup?.checkedRadioButtonId ?: 99
        if (sel >= 100 && sel - 100 < contacts.size && manual.isEmpty()) return contacts[sel - 100]
        return if (manual.isNotEmpty()) Contact("", manual) else null
    }

    private fun hasLocation() = ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED

    private fun start() {
        if (selectedContact() == null) {
            AlertDialog.Builder(this)
                .setMessage(tr("Ohne Notfallkontakt erinnert dich die App nur selbst. Trotzdem starten?"))
                .setPositiveButton(tr("Starten")) { _, _ -> requestAndStart() }
                .setNegativeButton(tr("Abbrechen"), null).show()
        } else requestAndStart()
    }

    private fun requestAndStart() {
        val need = mutableListOf<String>()
        if (!hasLocation()) { need += Manifest.permission.ACCESS_FINE_LOCATION; need += Manifest.permission.ACCESS_COARSE_LOCATION }
        if (Build.VERSION.SDK_INT >= 33 && !Notifications.allowed(this)) need += Manifest.permission.POST_NOTIFICATIONS
        when {
            need.isEmpty() -> doStart()
            !hasLocation() -> LocationConsent.ensure(this, { askPermissions.launch(need.toTypedArray()) }, { doStart() })
            else -> askPermissions.launch(need.toTypedArray())
        }
    }

    private fun doStart() {
        val c = selectedContact()
        val t = Tour(
            active = true,
            name = nameField?.text?.toString()?.trim().orEmpty(),
            note = noteField?.text?.toString()?.trim().orEmpty(),
            startedAt = System.currentTimeMillis(),
            returnAt = returnAt,
            contactName = c?.name.orEmpty(),
            contactTel = c?.tel.orEmpty(),
            routeId = selectedRoute?.id.orEmpty(),
            routeName = selectedRoute?.name.orEmpty(),
            routeKm = (selectedRoute?.lengthM ?: 0.0) / 1000.0,
        )
        TourStore.start(this, t)
        TourAlarms.schedule(this, t.returnAt)
        if (hasLocation()) TourService.start(this)
        render()
    }

    // ---------- Laufende Tour ----------
    private fun renderActive(col: LinearLayout, t: Tour) {
        // falls inzwischen die Wecker-Berechtigung erteilt wurde: neu einplanen
        if (t.returnAt > System.currentTimeMillis()) TourAlarms.schedule(this, t.returnAt)
        col.addView(Ui.header(this, if (t.name.isNotBlank()) t.name else tr("Tour läuft"), tr("Tour-Tracker")))
        val card = Ui.card(this)
        card.addView(Ui.text(this, tr("Zurück bis ${TourStore.fmtTime(t.returnAt)} Uhr"), 20f, bold = true))
        if (System.currentTimeMillis() > t.returnAt) card.addView(Ui.text(this, tr("Rückkehrzeit überschritten!"), 15f, Ui.DANGER, bold = true))
        card.addView(Ui.text(this, tr("Gestartet ${TourStore.fmtTime(t.startedAt)} Uhr"), 13f, Ui.MUTED))
        if (t.contactTel.isNotBlank()) card.addView(Ui.text(this, tr("Notfallkontakt: ${t.contactName.ifBlank { t.contactTel }} (${t.contactTel})"), 14f, Ui.MUTED))
        val pts = TourStore.track(this).size
        card.addView(Ui.text(this,
            if (t.lastTime != null) tr("Letzter Standort: ${TourStore.fmtTime(t.lastTime)} Uhr · $pts Punkte") else tr("Noch kein GPS-Standort aufgezeichnet"),
            13f, Ui.MUTED))
        if (t.routeName.isNotBlank()) card.addView(Ui.text(this, tr("Route: ${t.routeName}") + if (t.offRoute) tr(" · zuletzt abseits der Route") else "", 14f, if (t.offRoute) Ui.DANGER else Ui.MUTED))
        if (t.note.isNotBlank()) card.addView(Ui.text(this, t.note, 14f))
        col.addView(card)

        col.addView(Ui.button(this, tr("Ich bin zurück"), primary = true) {
            TourActionReceiver.finishTour(this); render()
        })
        col.addView(Ui.button(this, tr("30 Minuten verlängern")) {
            TourActionReceiver.extend(this, 30); render()
        })
        val route = RouteStore.get(this, t.routeId)
        if (route != null) {
            col.addView(Ui.button(this, tr("Navigation starten")) {
                startActivity(Intent(this, MapActivity::class.java).putExtra(MapActivity.EXTRA_ROUTE_ID, route.id))
            })
            col.addView(Ui.button(this, tr("Route teilen (GPX)")) {
                Files.share(this, Files.slug(route.name) + ".gpx", "application/gpx+xml", Gpx.write(route.name, route.points), tr("Meine geplante Route: ${route.name}"))
            })
        } else {
            col.addView(Ui.button(this, tr("Weg auf der Karte")) { openMap() })
        }
        if (t.contactTel.isNotBlank()) {
            col.addView(Ui.button(this, tr("Nachricht jetzt senden")) {
                val cur = TourStore.load(this) ?: t
                try { startActivity(TourAlarmReceiver.smsIntent(cur)) } catch (e: Exception) { }
            })
        }

        if (Build.VERSION.SDK_INT >= 31 && !getSystemService(AlarmManager::class.java).canScheduleExactAlarms()) {
            col.addView(Ui.label(this, tr("Hinweis")))
            col.addView(Ui.text(this, tr("Für eine pünktliche Erinnerung braucht die App die Berechtigung „Wecker und Erinnerungen“. Ohne sie kann sich die Erinnerung um einige Minuten verzögern."), 13f, Ui.MUTED))
            col.addView(Ui.button(this, tr("Berechtigung erteilen")) {
                try {
                    startActivity(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:$packageName")))
                } catch (e: Exception) { }
            })
        }
    }

    private fun openMap() = startActivity(Intent(this, MapActivity::class.java))
}
