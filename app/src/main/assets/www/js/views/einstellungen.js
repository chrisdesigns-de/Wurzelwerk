import { store } from '../store.js';
import { icon, esc, header, confirmDialog, openDialog, field, toast, shareText, recommendText } from '../ui.js';
import { APP } from '../config.js';
import { LANG, LANGS, setLanguage } from '../i18n.js';
import { checkForUpdate, hardReload } from '../update.js';
import { isNative, native, saveFile } from '../native.js';
import { isIOS, needsInstall, installSteps } from '../web.js';
import { remove as removeRescue } from '../rescue.js';
import { openPasteDialog } from '../share.js';
import { encryptBackup, decryptBackup, readEncrypted, MIN_PASSWORD } from '../krypto.js';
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

function pwField(name, label, autocomplete, hint = '') {
  return field(label, `<input class="input" type="password" name="${name}" autocomplete="${autocomplete}" autocapitalize="off" spellcheck="false">`, hint);
}

const PW_SHOW = `<label class="row" style="padding:0;border:0;min-height:44px"><input type="checkbox" class="check" data-pw-show><span class="grow"><span class="title">Passwort anzeigen</span></span></label>
  <p class="small" role="alert" data-pw-error style="color:var(--danger);margin-bottom:8px" hidden></p>`;

function bindPassword(dlg) {
  dlg.querySelector('[data-pw-show]').addEventListener('change', e => {
    dlg.querySelectorAll('input[name^="pw"]').forEach(i => { i.type = e.target.checked ? 'text' : 'password'; });
  });
}

// Fehler im Dialog zeigen: Ein Toast läge hinter dem geöffneten Dialog
function pwError(form, text) {
  const el = form.querySelector('[data-pw-error]');
  el.textContent = text;
  el.hidden = !text;
}

// Knopf sperren, solange gerechnet wird (dauert je nach Gerät einen Moment)
async function whileBusy(form, fn) {
  const btn = form.querySelector('button[type=submit]');
  if (btn.disabled) return;
  btn.disabled = true;
  pwError(form, '');
  try {
    await fn();
  } catch (e) {
    pwError(form, e.message || 'Die Datei konnte nicht gelesen werden');
  }
  btn.disabled = false;
}

function saveBackup(content, encrypted) {
  saveFile(`wurzelwerk-sicherung-${new Date().toISOString().slice(0, 10)}${encrypted ? '-verschluesselt' : ''}.json`, 'application/json', content);
  toast(isNative || isIOS ? 'Wähle aus, wo die Sicherung gespeichert werden soll' : 'Sicherung wird heruntergeladen');
}

function exportDialog() {
  openDialog({
    title: 'Daten sichern', submit: 'Sichern',
    body: `<p class="small">Die Datei enthält alle deine Eingaben, auch Kontakte und Gesundheitsangaben aus dem Notfallplan.</p>
      <label class="row" style="padding:0;border:0;min-height:44px;margin-top:12px"><input type="checkbox" class="check" name="enc"><span class="grow"><span class="title">Mit Passwort verschlüsseln</span><span class="meta">Ohne das Passwort kann niemand die Datei lesen.</span></span></label>
      <div data-pw-box style="margin-top:12px" hidden>
        ${pwField('pw', 'Passwort', 'new-password', 'Mindestens 8 Zeichen, am besten mehrere Wörter.')}
        ${pwField('pw2', 'Passwort wiederholen', 'new-password')}
        ${PW_SHOW}
        <p class="small muted">Merke dir das Passwort gut. Ohne Passwort lässt sich die Sicherung nicht wiederherstellen, auch nicht durch den Entwickler.</p>
      </div>`,
    onOpen(dlg) {
      bindPassword(dlg);
      dlg.querySelector('[name=enc]').addEventListener('change', e => {
        dlg.querySelector('[data-pw-box]').hidden = !e.target.checked;
        if (e.target.checked) dlg.querySelector('[name=pw]').focus();
      });
    },
    onSubmit(fd, form) {
      if (!fd.get('enc')) { saveBackup(store.exportJSON(), false); return true; }
      const pw = fd.get('pw');
      if (pw.length < MIN_PASSWORD) { pwError(form, 'Das Passwort braucht mindestens 8 Zeichen.'); return false; }
      if (pw !== fd.get('pw2')) { pwError(form, 'Die Passwörter stimmen nicht überein.'); return false; }
      whileBusy(form, async () => {
        const content = await encryptBackup(store.exportJSON(), pw);
        if (!form.isConnected || !form.closest('dialog').open) return; // inzwischen abgebrochen
        form.closest('dialog').close();
        saveBackup(content, true);
      });
      return false;
    },
  });
}

function restoreDialog(enc) {
  openDialog({
    title: 'Sicherung wiederherstellen?', submit: 'Wiederherstellen', danger: true,
    body: `<p>Diese Sicherung ist mit einem Passwort geschützt. Deine aktuellen Daten werden durch die Sicherung ersetzt.</p>
      <div style="margin-top:12px">${pwField('pw', 'Passwort', 'current-password')}${PW_SHOW}</div>`,
    onOpen: bindPassword,
    onSubmit(fd, form) {
      const pw = fd.get('pw');
      if (!pw) { pwError(form, 'Bitte gib das Passwort ein.'); return false; }
      whileBusy(form, async () => {
        const text = await decryptBackup(enc, pw);
        if (!form.isConnected || !form.closest('dialog').open) return;
        store.importJSON(text);
        form.closest('dialog').close();
        toast('Daten wiederhergestellt');
      });
      return false;
    },
  });
}

function toggle(key, title, meta, on, disabled = false) {
  return `<label class="row" style="padding:0;border:0;min-height:44px${disabled ? ';opacity:.5' : ''}"><input type="checkbox" class="check" data-change="notifyKind" data-key="${key}" ${on ? 'checked' : ''} ${disabled ? 'disabled' : ''}><span class="grow"><span class="title">${title}</span>${meta ? `<span class="meta">${meta}</span>` : ''}</span></label>`;
}

function notifySection() {
  const st = store.state.settings;
  const sup = notifySupport();
  if (isIOS) return `<section class="card"><h2>Erinnerungen</h2>
    <p class="small" style="margin-top:6px">Auf dem iPhone erinnert dich dein Kalender: Übernimm die Termine für ablaufende Vorräte, Prüfungen und Reisen als Datei. Ändert sich etwas, exportiere sie neu.</p>
    <button class="btn block" style="margin-top:12px" data-act="ics">${icon('calendar', 18)} Termine in den Kalender übernehmen</button></section>`;
  if (sup === 'none') return `<section class="card"><p class="small">Dieser Browser unterstützt keine Benachrichtigungen. Nutze stattdessen die Kalender-Datei.</p>
    <button class="btn block" style="margin-top:12px" data-act="ics">${icon('calendar', 18)} Termine in den Kalender übernehmen</button></section>`;
  const blocked = sup === 'denied' || (isNative && sup !== 'granted' && st.notify);
  const on = st.notify && sup === 'granted';
  const due = dueNow(store.state).length;
  const lvl = st.warnLevel || 'Moderate';
  const opt = (v, l) => `<button class="chip ${lvl === v ? 'on' : ''}" data-act="warnLevel" data-v="${v}">${l}</button>`;
  const regions = (st.warnRegions || []).length;
  const pegel = (st.pegel || []).length;
  return `
    <section class="card">
      <h2>Erinnerungen</h2>
      ${blocked ? `<p class="small" style="margin-top:6px">Benachrichtigungen sind ${isNative ? 'für Wurzelwerk' : 'für diese Seite'} blockiert. Erlaube sie in den ${isNative ? 'Android-' : 'Browser-'}Einstellungen.</p>` : ''}
      <label class="row" style="padding:0;border:0;min-height:44px;margin-top:6px"><input type="checkbox" class="check" data-change="notify" ${on ? 'checked' : ''}><span class="grow"><span class="title">Erinnerungen einschalten</span><span class="meta">${on && due ? 'Gerade ' + due + ' fällig' : 'Die App prüft mehrmals täglich, ob etwas ansteht'}</span></span></label>
      <div style="padding-left:12px;margin-top:4px">
        ${toggle('notifyVorrat', 'Vorräte laufen ab', 'Eine Woche vor dem Haltbarkeitsdatum', st.notifyVorrat !== false, !on)}
        ${toggle('notifyPruef', 'Fällige Prüfungen', 'z. B. Batterien, Wasser tauschen, Rucksack prüfen', st.notifyPruef !== false, !on)}
        ${toggle('notifyReise', 'Anstehende Reisen', 'Drei Tage vorher, wenn noch etwas zu packen ist', st.notifyReise !== false, !on)}
      </div>
      <button class="btn block" style="margin-top:12px" data-act="ics">${icon('calendar', 18)} Termine in den Kalender übernehmen</button>
      ${isNative ? '' : '<p class="small muted" style="margin-top:10px">Web-Apps melden sich zuverlässig, wenn du sie öffnest. Im Hintergrund klappt es nur bei installierter App und je nach Gerät. Für feste Termine ist die Kalender-Datei die sichere Wahl.</p>'}
    </section>
    ${isNative ? `
    <section class="card">
      <h2>Amtliche Warnungen</h2>
      ${regions ? `<div class="chips" style="margin-top:10px">${opt('Minor', 'Alle Meldungen')}${opt('Moderate', 'Warnungen')}${opt('Severe', 'Nur Gefahr')}${opt('off', 'Aus')}</div>`
        : `<p class="small muted" style="margin-top:6px">Noch keine Region gewählt.</p>`}
      <a class="btn small" style="margin-top:10px" href="#/warnungen">${icon('alert', 16)} Regionen verwalten</a>
    </section>
    <section class="card">
      <h2>Hochwasser-Pegel</h2>
      ${toggle('notifyPegel', 'Bei Hochwasser melden', pegel ? 'Wenn ein gemerkter Pegel deine Warnmarke oder das mittlere Hochwasser erreicht' : 'Noch kein Pegel gemerkt', st.notifyPegel !== false)}
      <a class="btn small" style="margin-top:10px" href="#/pegel">${icon('drop', 16)} Pegel verwalten</a>
    </section>
    <section class="card">
      <h2>Tour-Tracker</h2>
      ${toggle('notifyTourRoute', 'Abseits der Route', 'Hinweis, wenn du während einer Tour mehr als 100 m von der geplanten Route abweichst', st.notifyTourRoute !== false)}
      <p class="small muted" style="margin-top:8px">Die Erinnerung zur Rückmeldung und die Anzeige „Tour läuft“ bleiben immer an. Sie sind die Sicherheitsfunktion des Tour-Trackers.</p>
    </section>
    <button class="btn ghost block" data-act="systemNotify">${icon('gear', 18)} Android-Einstellungen für Töne und Vibration</button>` : ''}`;
}

export default {
  render() {
    const h = store.state.household;
    const supportLinks = APP.support.filter(l => l.url);
    return `
      ${header('Einstellungen', { back: '#/start', sub: 'App, Haushalt und Daten' })}

      <h2 class="section-title">Sprache · Language</h2>
      <section class="card">
        <div class="chips" role="radiogroup" aria-label="Sprache · Language" data-no-tr>
          ${LANGS.map(l => `<button type="button" class="chip ${l.id === LANG ? 'on' : ''}" role="radio" aria-checked="${l.id === LANG}" data-act="setLang" data-lang="${l.id}">${esc(l.label)}</button>`).join('')}
        </div>
      </section>

      ${needsInstall ? `<h2 class="section-title">Auf dem iPhone installieren</h2>
      <section class="card">${installSteps()}
        <p class="small muted">Was du hier in Safari eingetragen hast, wird dabei nicht übernommen. Sichere es vorher als Datei und stelle es in der installierten App wieder her.</p>
      </section>` : ''}

      <h2 class="section-title">Haushalt</h2>
      <section class="card">
        ${stepper('adults', 'Erwachsene', h.adults, 1, 12)}
        ${stepper('kids', 'Kinder', h.kids, 0, 12)}
        ${stepper('days', 'Vorrat für Tage', h.days, 3, 30)}
      </section>

      <h2 class="section-title">Benachrichtigungen</h2>
      ${notifySection()}

      <h2 class="section-title">Barcode-Scanner</h2>
      <section class="card">
        <label class="row" style="padding:0;border:0;min-height:44px"><input type="checkbox" class="check" data-change="productLookup" ${store.state.settings.productLookup ? 'checked' : ''}><span class="grow"><span class="title">Produktnamen online nachschlagen</span><span class="meta">Unbekannte Barcodes werden an Open Food Facts gesendet. Produktdaten: Open Food Facts, Lizenz ODbL.</span></span></label>
        <p class="small muted" style="margin-top:10px">Ausgeschaltet merkt sich die App nur die Produkte, die du selbst einmal eingetragen hast.</p>
      </section>

      <h2 class="section-title">Datensicherung</h2>
      <section class="card">
        <p class="small">Alle Daten liegen nur auf diesem Gerät. Sichere sie regelmäßig als Datei, z. B. vor einem Handywechsel. Auf Wunsch schützt du die Datei mit einem Passwort.</p>
        <div class="btn-row" style="margin-top:12px">
          <button class="btn primary" data-act="export">${icon('download', 18)} Sichern</button>
          <label class="btn" style="cursor:pointer">${icon('upload', 18)} Wiederherstellen
            <input type="file" accept="application/json,.json" data-change="import" style="position:absolute;opacity:0;width:1px;height:1px"></label>
        </div>
        ${isIOS ? '<p class="small" style="margin-top:12px"><strong>Wichtig:</strong> Entfernst du Wurzelwerk vom Home-Bildschirm, löscht das iPhone alle Eingaben. Sichere sie vorher.</p>' : ''}
        <button class="btn ghost block" style="margin-top:12px" data-act="paste">${icon('download', 18)} Geteilte Liste übernehmen</button>
      </section>

      <h2 class="section-title">Unterstützen</h2>
      <section class="card soft">
        <p class="small">Am meisten hilft es, wenn du Wurzelwerk weitersagst und mir schreibst, was dir fehlt.</p>
        <button class="btn block" style="margin:12px 0 8px" data-act="recommend">${icon('share', 18)} App weiterempfehlen</button>
        <div class="btn-row" style="margin-bottom:12px">
          <a class="btn" href="#/feedback/idee">${icon('star', 18)} Feature wünschen</a>
          <a class="btn" href="#/feedback/lob">${icon('heart', 18)} Feedback geben</a>
        </div>
        <p class="small">${esc(APP.name)} ist kostenlos, ohne Werbung und ohne Tracking. Wenn dir die App hilft, kannst du die Entwicklung freiwillig unterstützen.</p>
        ${supportLinks.length ? `<div class="btn-row" style="margin-top:12px">${supportLinks.map(l => `<a class="btn primary" href="${esc(l.url)}" target="_blank" rel="noopener">${icon('heart', 18)} ${esc(l.label)}</a>`).join('')}</div>`
          : `<p class="small muted" style="margin-top:8px">Die Möglichkeit zur Unterstützung wird gerade eingerichtet.</p>`}
        <label class="row" style="padding:12px 0 0;border:0"><input type="checkbox" class="check" data-change="supportHidden" ${store.state.settings.supportHidden ? 'checked' : ''}><span class="grow small">Keine Hinweise auf der Startseite anzeigen</span></label>
      </section>

      <h2 class="section-title">Über die App</h2>
      <div class="list">
        <a class="row" href="${esc(APP.website)}" target="_blank" rel="noopener"><span class="lead">${icon('share', 18)}</span><span class="grow"><span class="title">Website</span><span class="meta">wurzelwerk-app.de – Infos, Download und Neuigkeiten</span></span>${icon('chevron', 18)}</a>
        <a class="row" href="#/datenschutz"><span class="lead">${icon('shield', 18)}</span><span class="grow"><span class="title">Datenschutzerklärung</span><span class="meta">Keine Anmeldung, kein Tracking. Alle Eingaben bleiben auf diesem Gerät.</span></span>${icon('chevron', 18)}</a>
        <a class="row" href="https://github.com/chrisdesigns-de/Wurzelwerk/blob/main/docs/NUTZUNGSBEDINGUNGEN.md" target="_blank" rel="noopener"><span class="lead">${icon('info', 18)}</span><span class="grow"><span class="title">Nutzungsbedingungen</span><span class="meta">Kein Ersatz für Notruf und amtliche Warnungen. Öffnet die Seite im Browser.</span></span>${icon('chevron', 18)}</a>
        <div class="row"><span class="lead">${icon('info', 18)}</span><span class="grow"><span class="title">Keine Behörden-App</span><span class="meta">Wurzelwerk ist ein privates Projekt und kein Angebot einer Behörde. Warnungen stammen vom Bundesamt für Bevölkerungsschutz und Katastrophenhilfe (<a href="https://warnung.bund.de" target="_blank" rel="noopener" style="color:var(--primary)">warnung.bund.de</a>), Wetterdaten vom Deutschen Wetterdienst (<a href="https://www.dwd.de" target="_blank" rel="noopener" style="color:var(--primary)">dwd.de</a>), Ratgeber-Themen orientieren sich am BBK (<a href="https://www.bbk.bund.de" target="_blank" rel="noopener" style="color:var(--primary)">bbk.bund.de</a>).</span></span></div>
        <div class="row"><span class="lead">${icon('info', 18)}</span><span class="grow"><span class="title">Hinweis</span><span class="meta">Die App ersetzt keine amtlichen Warnungen und Anweisungen. Mengen und Listen sind vereinfachte Vorschläge ohne Gewähr.</span></span></div>
        <div class="row"><span class="lead">${icon('home', 18)}</span><span class="grow"><span class="title">Impressum</span><span class="meta" style="white-space:pre-line">${esc(APP.impressum)}</span><a class="meta" href="mailto:${esc(APP.email)}" style="color:var(--primary)">${esc(APP.email)}</a></span></div>
        <div class="row"><span class="lead">${icon('list', 18)}</span><span class="grow"><span class="title">Version</span><span class="meta">${esc(isNative ? native.appVersion() : APP.version)} · Lizenz: MIT</span></span></div>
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
    export() { exportDialog(); },
    async import(_, el) {
      const file = el.files && el.files[0];
      if (!file) return;
      const text = await file.text();
      el.value = '';
      const enc = readEncrypted(text);
      if (enc) { restoreDialog(enc); return; }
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
    notifyKind({ key }, el) { store.update(s => { s.settings[key] = el.checked; }); },
    warnLevel({ v }) { store.update(s => { s.settings.warnLevel = v; }); },
    systemNotify() { try { native.openNotificationSettings(); } catch { toast('Bitte öffne die Android-Einstellungen von Wurzelwerk'); } },
    productLookup(_, el) { store.update(s => { s.settings.productLookup = el.checked; }); },
    ics() {
      saveFile('wurzelwerk-termine.ics', 'text/calendar', buildICS(store.state));
      toast(isIOS ? 'Wähle „In Dateien sichern“ und öffne die Datei dort' : 'Kalender-Datei wird heruntergeladen – öffne sie, um die Termine zu übernehmen');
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
    paste() { openPasteDialog(); },
    setLang({ lang }) { setLanguage(lang); },
    recommend() { shareText(APP.name, recommendText(APP)); },
    supportHidden(_, el) { store.update(s => { s.settings.supportHidden = el.checked; }); },
    onboarding() {
      store.update(s => { s.settings.onboarded = false; });
      location.hash = '#/start';
    },
    async reset() {
      if (await confirmDialog('Alle Daten löschen?', 'Vorrat, Rucksäcke, Reisen und Notfallplan werden unwiderruflich gelöscht. Sichere die Daten vorher, wenn du sie behalten willst.')) {
        store.reset();
        if (!isNative) removeRescue().catch(() => {});
        location.hash = '#/start';
        toast('Alle Daten gelöscht');
      }
    },
  },
};
