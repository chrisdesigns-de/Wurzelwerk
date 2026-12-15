import { store } from '../store.js';
import { icon, esc, header, confirmDialog, toast } from '../ui.js';
import { APP } from '../config.js';
import { checkForUpdate, hardReload } from '../update.js';
import { isNative, native, saveFile } from '../native.js';
import { notifySupport, enableNotifications, buildICS, dueNow } from '../reminders.js';

function stepper(key, label, val, min, max) {
  return `<div class="stepper-row">
    <span>${label}</span>
    <div class="stepper">
      <button type="button" aria-label="${label} verringern" data-act="hh" data-key="${key}" data-d="-1" data-min="${min}" data-max="${max}">${icon('minus', 18)}</button>
      <output>${val}</output>
      <button type="button" class="plus" aria-label="${label} erhöhen" data-act="hh" data-key="${key}" data-d="1" data-min="${min}" data-max="${max}">${icon('plus', 18)}</button>
    </div>
  </div>`;
}

export default {
  render() {
    const h = store.state.household;
    const supportLinks = APP.support.filter(l => l.url);
    return `
      ${header('Einstellungen', { back: '#/start' })}

      <h2 class="section-title">Haushalt</h2>
      <section class="card">
        ${stepper('adults', 'Erwachsene', h.adults, 1, 12)}
        ${stepper('kids', 'Kinder', h.kids, 0, 12)}
        ${stepper('days', 'Vorrat für Tage', h.days, 3, 30)}
      </section>

      <h2 class="section-title">Erinnerungen</h2>
      <section class="card">
        ${(() => {
          const sup = notifySupport();
          const on = store.state.settings.notify && sup === 'granted';
          const due = dueNow(store.state).length;
          if (sup === 'none') return `<p class="small">Dieser Browser unterstützt keine Benachrichtigungen. Auf dem iPhone funktionieren sie nur, wenn Wurzelwerk über „Zum Home-Bildschirm“ installiert ist. Nutze sonst die Kalender-Datei.</p>`;
          if (sup === 'denied') return `<p class="small">Benachrichtigungen sind für diese Seite blockiert. Du kannst sie in den Einstellungen des Browsers wieder erlauben.</p>`;
          return `<label class="row" style="padding:0;border:0;min-height:44px"><input type="checkbox" class="check" data-change="notify" ${on ? 'checked' : ''}><span class="grow"><span class="title">Benachrichtigungen</span><span class="meta">Bei ablaufenden Vorräten, fälligen Prüfungen und anstehenden Reisen${on && due ? ' · gerade ' + due + ' fällig' : ''}</span></span></label>`;
        })()}
        <p class="small muted" style="margin-top:10px">${isNative ? 'Die App prüft mehrmals täglich im Hintergrund, ob etwas ansteht.' : 'Web-Apps melden sich zuverlässig, wenn du sie öffnest. Im Hintergrund klappt es nur bei installierter App und je nach Gerät. Für feste Termine ist die Kalender-Datei die sichere Wahl.'}</p>
        <button class="btn block" style="margin-top:12px" data-act="ics">${icon('calendar', 18)} Termine in den Kalender übernehmen</button>
      </section>

      <h2 class="section-title">Barcode-Scanner</h2>
      <section class="card">
        <label class="row" style="padding:0;border:0;min-height:44px"><input type="checkbox" class="check" data-change="productLookup" ${store.state.settings.productLookup ? 'checked' : ''}><span class="grow"><span class="title">Produktnamen online nachschlagen</span><span class="meta">Unbekannte Barcodes werden an Open Food Facts gesendet. Produktdaten: Open Food Facts, Lizenz ODbL.</span></span></label>
        <p class="small muted" style="margin-top:10px">Ausgeschaltet merkt sich die App nur die Produkte, die du selbst einmal eingetragen hast.</p>
      </section>

      <h2 class="section-title">Datensicherung</h2>
      <section class="card">
        <p class="small">Alle Daten liegen nur auf diesem Gerät. Sichere sie regelmäßig als Datei, z. B. vor einem Handywechsel.</p>
        <div class="btn-row" style="margin-top:12px">
          <button class="btn primary" data-act="export">${icon('download', 18)} Sichern</button>
          <label class="btn" style="cursor:pointer">${icon('upload', 18)} Wiederherstellen
            <input type="file" accept="application/json,.json" data-change="import" style="position:absolute;opacity:0;width:1px;height:1px"></label>
        </div>
      </section>

      <h2 class="section-title">Unterstützen</h2>
      <section class="card soft">
        <p class="small">${esc(APP.name)} ist kostenlos, ohne Werbung und ohne Tracking. Wenn dir die App hilft, kannst du die Entwicklung freiwillig unterstützen.</p>
        ${supportLinks.length ? `<div class="btn-row" style="margin-top:12px">${supportLinks.map(l => `<a class="btn primary" href="${esc(l.url)}" target="_blank" rel="noopener">${icon('heart', 18)} ${esc(l.label)}</a>`).join('')}</div>`
          : `<p class="small muted" style="margin-top:8px">Die Möglichkeit zur Unterstützung wird gerade eingerichtet.</p>`}
        <label class="row" style="padding:12px 0 0;border:0"><input type="checkbox" class="check" data-change="supportHidden" ${store.state.settings.supportHidden ? 'checked' : ''}><span class="grow small">Keine Hinweise auf der Startseite anzeigen</span></label>
      </section>

      <h2 class="section-title">Über die App</h2>
      <div class="list">
        <a class="row" href="#/datenschutz"><span class="lead">${icon('shield', 18)}</span><span class="grow"><span class="title">Datenschutzerklärung</span><span class="meta">Keine Anmeldung, kein Tracking. Alle Eingaben bleiben auf diesem Gerät.</span></span>${icon('chevron', 18)}</a>
        <a class="row" href="https://github.com/chrisdesigns-de/Wurzelwerk/blob/main/docs/NUTZUNGSBEDINGUNGEN.md" target="_blank" rel="noopener"><span class="lead">${icon('info', 18)}</span><span class="grow"><span class="title">Nutzungsbedingungen</span><span class="meta">Kein Ersatz für Notruf und amtliche Warnungen. Öffnet die Seite im Browser.</span></span>${icon('chevron', 18)}</a>
        <div class="row"><span class="lead">${icon('info', 18)}</span><span class="grow"><span class="title">Keine Behörden-App</span><span class="meta">Wurzelwerk ist ein privates Projekt und kein Angebot einer Behörde. Warnungen stammen vom Bundesamt für Bevölkerungsschutz und Katastrophenhilfe (<a href="https://warnung.bund.de" target="_blank" rel="noopener" style="color:var(--primary)">warnung.bund.de</a>), Wetterdaten vom Deutschen Wetterdienst (<a href="https://www.dwd.de" target="_blank" rel="noopener" style="color:var(--primary)">dwd.de</a>), Ratgeber-Themen orientieren sich am BBK (<a href="https://www.bbk.bund.de" target="_blank" rel="noopener" style="color:var(--primary)">bbk.bund.de</a>).</span></span></div>
        <div class="row"><span class="lead">${icon('info', 18)}</span><span class="grow"><span class="title">Hinweis</span><span class="meta">Die App ersetzt keine amtlichen Warnungen und Anweisungen. Mengen und Listen sind vereinfachte Vorschläge ohne Gewähr.</span></span></div>
        <div class="row"><span class="lead">${icon('home', 18)}</span><span class="grow"><span class="title">Impressum</span><span class="meta" style="white-space:pre-line">${esc(APP.impressum)}</span><a class="meta" href="mailto:${esc(APP.email)}" style="color:var(--primary)">${esc(APP.email)}</a></span></div>
        <div class="row"><span class="lead">${icon('list', 18)}</span><span class="grow"><span class="title">Version</span><span class="meta">${esc(APP.version)}${isNative ? ' · Android-App ' + esc(native.appVersion()) : ''} · Lizenz: MIT</span></span></div>
      </div>

      ${isNative ? '' : `<h2 class="section-title">App aktualisieren</h2>
      <section class="card">
        <p class="small">Installierte Version: <strong>${esc(APP.version)}</strong>. Neue Versionen werden beim Öffnen automatisch geladen. Falls nicht, hilft dieser Knopf. Deine Daten bleiben dabei erhalten.</p>
        <div class="btn-row" style="margin-top:12px">
          <button class="btn primary" data-act="checkUpdate">${icon('download', 18)} Nach Updates suchen</button>
          <button class="btn ghost" data-act="hardReload">Cache leeren &amp; neu laden</button>
        </div>
      </section>`}

      <h2 class="section-title">Zurücksetzen</h2>
      <div class="btn-row">
        <button class="btn ghost" data-act="onboarding">Einrichtung wiederholen</button>
        <button class="btn ghost" data-act="reset">${icon('trash', 18)} Alle Daten löschen</button>
      </div>
    `;
  },

  actions: {
    hh({ key, d, min, max }) {
      store.update(s => { s.household[key] = Math.max(+min, Math.min(+max, (s.household[key] || 0) + +d)); });
    },
    export() {
      saveFile(`wurzelwerk-sicherung-${new Date().toISOString().slice(0, 10)}.json`, 'application/json', store.exportJSON());
      toast(isNative ? 'Wähle aus, wo die Sicherung gespeichert werden soll' : 'Sicherung wird heruntergeladen');
    },
    async import(_, el) {
      const file = el.files && el.files[0];
      if (!file) return;
      const text = await file.text();
      el.value = '';
      if (!(await confirmDialog('Sicherung wiederherstellen?', 'Deine aktuellen Daten werden durch die Sicherung ersetzt.', 'Wiederherstellen'))) return;
      try {
        store.importJSON(text);
        toast('Daten wiederhergestellt');
      } catch (e) {
        toast(e.message || 'Die Datei konnte nicht gelesen werden');
      }
    },
    async notify(_, el) {
      if (el.checked) {
        const res = await enableNotifications();
        if (res !== 'granted') {
          el.checked = false;
          toast(res === 'denied' ? 'Benachrichtigungen wurden nicht erlaubt' : 'Benachrichtigungen sind hier nicht verfügbar');
          store.update(s => { s.settings.notify = false; });
          return;
        }
      }
      store.update(s => { s.settings.notify = el.checked; });
      if (el.checked) toast('Erinnerungen eingeschaltet');
    },
    productLookup(_, el) { store.update(s => { s.settings.productLookup = el.checked; }); },
    ics() {
      saveFile('wurzelwerk-termine.ics', 'text/calendar', buildICS(store.state));
      toast('Kalender-Datei wird heruntergeladen – öffne sie, um die Termine zu übernehmen');
    },
    async checkUpdate(_, el) {
      el.disabled = true;
      toast('Suche nach Updates …');
      const res = await checkForUpdate();
      el.disabled = false;
      if (res.status === 'offline') toast('Keine Verbindung – bitte später erneut versuchen');
      else if (res.status === 'current') toast(`Du hast die neueste Version (${res.current})`);
      else {
        toast(`Version ${res.latest} wird geladen …`);
        setTimeout(() => hardReload(), 800);
      }
    },
    async hardReload() {
      if (await confirmDialog('Cache leeren?', 'Die App lädt alle Dateien neu vom Server. Deine Daten bleiben erhalten.', 'Neu laden')) hardReload();
    },
    supportHidden(_, el) { store.update(s => { s.settings.supportHidden = el.checked; }); },
    onboarding() {
      store.update(s => { s.settings.onboarded = false; });
      location.hash = '#/start';
    },
    async reset() {
      if (await confirmDialog('Alle Daten löschen?', 'Vorrat, Rucksäcke, Reisen und Notfallplan werden unwiderruflich gelöscht. Sichere die Daten vorher, wenn du sie behalten willst.')) {
        store.reset();
        location.hash = '#/start';
        toast('Alle Daten gelöscht');
      }
    },
  },
};
