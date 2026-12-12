package de.chrisdesigns.wurzelwerk.tour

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
import de.chrisdesigns.wurzelwerk.Notifications
import de.chrisdesigns.wurzelwerk.Ui
import de.chrisdesigns.wurzelwerk.map.MapActivity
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

    private val askPermissions = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
        if (hasLocation()) doStart()
        else AlertDialog.Builder(this)
            .setMessage("Ohne Standortfreigabe kann der Weg nicht aufgezeichnet werden. Die Rückkehr-Erinnerung funktioniert trotzdem.")
            .setPositiveButton("Trotzdem starten") { _, _ -> doStart() }
            .setNegativeButton("Abbrechen", null).show()
    }

    override fun onResume() {
        super.onResume()
        render()
    }

    private fun render() {
        val t = TourStore.load(this)
        val col = Ui.column(this)
        if (t != null && t.active) renderActive(col, t) else renderNew(col)
        setContentView(ScrollView(this).apply { setBackgroundColor(Ui.BG); addView(col) })
    }

    // ---------- Neue Tour ----------
    private fun renderNew(col: LinearLayout) {
        col.addView(Ui.title(this, "Tour-Tracker"))
        col.addView(Ui.text(this, "Melde deine Tour an. Bist du zur geplanten Zeit nicht zurück, erinnert dich die App und schlägt vor, deinem Notfallkontakt eine vorbereitete Nachricht mit deinem letzten Standort zu senden.", color = Ui.MUTED))

        col.addView(Ui.label(this, "Tour"))
        nameField = Ui.input(this, "z. B. Rundweg Vogelsberg").also { col.addView(it) }
        noteField = Ui.input(this, "Route, Ziel, Begleitung (optional)", multiline = true).also { col.addView(it) }

        col.addView(Ui.label(this, "Zurück bis"))
        returnLabel = Ui.text(this, "", 20f, bold = true)
        col.addView(returnLabel)
        updateReturnLabel()
        val quick = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        for (h in listOf(1, 2, 3, 5)) {
            quick.addView(Ui.button(this, "${h} Std") {
                returnAt = System.currentTimeMillis() + h * 3600_000L; updateReturnLabel()
            }.apply {
                layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = Ui.dp(this@TourActivity, 6) }
            })
        }
        col.addView(quick)
        col.addView(Ui.button(this, "Uhrzeit wählen …") { pickTime() })

        col.addView(Ui.label(this, "Notfallkontakt"))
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
            g.addView(RadioButton(this).apply { id = 99; text = "Andere Nummer"; setTextColor(Ui.TEXT); textSize = 16f })
            g.check(100)
            contactGroup = g
            col.addView(g)
            col.addView(Ui.text(this, "Kontakte stammen aus deinem Familien-Notfallplan.", 12f, Ui.MUTED))
        } else {
            col.addView(Ui.text(this, "Tipp: Trage Notfallkontakte im Familien-Notfallplan ein, dann kannst du sie hier auswählen.", 13f, Ui.MUTED))
        }
        telField = Ui.input(this, "Telefonnummer (optional)", phone = true).also { col.addView(it) }

        col.addView(Ui.button(this, "Tour starten", primary = true) { start() }.apply {
            layoutParams = Ui.lp(this@TourActivity, top = 12, bottom = 10)
        })

        val track = TourStore.track(this)
        if (track.size > 1) col.addView(Ui.button(this, "Letzte Tour auf der Karte") { openMap() })
    }

    private fun updateReturnLabel() {
        returnLabel.text = TourStore.fmtTime(returnAt) + " Uhr"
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
                .setMessage("Ohne Notfallkontakt erinnert dich die App nur selbst. Trotzdem starten?")
                .setPositiveButton("Starten") { _, _ -> requestAndStart() }
                .setNegativeButton("Abbrechen", null).show()
        } else requestAndStart()
    }

    private fun requestAndStart() {
        val need = mutableListOf<String>()
        if (!hasLocation()) { need += Manifest.permission.ACCESS_FINE_LOCATION; need += Manifest.permission.ACCESS_COARSE_LOCATION }
        if (Build.VERSION.SDK_INT >= 33 && !Notifications.allowed(this)) need += Manifest.permission.POST_NOTIFICATIONS
        if (need.isEmpty()) doStart() else askPermissions.launch(need.toTypedArray())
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
        col.addView(Ui.title(this, if (t.name.isNotBlank()) t.name else "Tour läuft"))
        val card = Ui.card(this)
        card.addView(Ui.text(this, "Zurück bis ${TourStore.fmtTime(t.returnAt)} Uhr", 20f, bold = true))
        if (System.currentTimeMillis() > t.returnAt) card.addView(Ui.text(this, "Rückkehrzeit überschritten!", 15f, Ui.DANGER, bold = true))
        card.addView(Ui.text(this, "Gestartet ${TourStore.fmtTime(t.startedAt)} Uhr", 13f, Ui.MUTED))
        if (t.contactTel.isNotBlank()) card.addView(Ui.text(this, "Notfallkontakt: ${t.contactName.ifBlank { t.contactTel }} (${t.contactTel})", 14f, Ui.MUTED))
        val pts = TourStore.track(this).size
        card.addView(Ui.text(this,
            if (t.lastTime != null) "Letzter Standort: ${TourStore.fmtTime(t.lastTime)} Uhr · $pts Punkte" else "Noch kein GPS-Standort aufgezeichnet",
            13f, Ui.MUTED))
        if (t.note.isNotBlank()) card.addView(Ui.text(this, t.note, 14f))
        col.addView(card)

        col.addView(Ui.button(this, "Ich bin zurück", primary = true) {
            TourActionReceiver.finishTour(this); render()
        })
        col.addView(Ui.button(this, "30 Minuten verlängern") {
            TourActionReceiver.extend(this, 30); render()
        })
        col.addView(Ui.button(this, "Weg auf der Karte") { openMap() })
        if (t.contactTel.isNotBlank()) {
            col.addView(Ui.button(this, "Nachricht jetzt senden") {
                val cur = TourStore.load(this) ?: t
                try { startActivity(TourAlarmReceiver.smsIntent(cur)) } catch (e: Exception) { }
            })
        }

        if (Build.VERSION.SDK_INT >= 31 && !getSystemService(AlarmManager::class.java).canScheduleExactAlarms()) {
            col.addView(Ui.label(this, "Hinweis"))
            col.addView(Ui.text(this, "Für eine pünktliche Erinnerung braucht die App die Berechtigung „Wecker und Erinnerungen“. Ohne sie kann sich die Erinnerung um einige Minuten verzögern.", 13f, Ui.MUTED))
            col.addView(Ui.button(this, "Berechtigung erteilen") {
                try {
                    startActivity(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:$packageName")))
                } catch (e: Exception) { }
            })
        }
    }

    private fun openMap() = startActivity(Intent(this, MapActivity::class.java))
}
