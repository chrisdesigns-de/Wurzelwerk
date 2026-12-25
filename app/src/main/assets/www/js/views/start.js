import { welcome, welcomeActions, welcomeMounted } from './willkommen.js';
import { store, today } from '../store.js';
import { icon, ring, esc, header, banner, fmtDate, daysUntil, fmtNum, toast, hubTile, shareText, recommendText } from '../ui.js';
import { APP } from '../config.js';
import { overall, vorratStatus, rucksackStatus, planStatus, pruefStatus, nextTrip } from '../calc.js';
import { cached, isStale, loadWeather, activeAlerts } from '../weather.js';
import { alertCard } from './wetter.js';
import { isNative } from '../native.js';
import { needsInstall } from '../web.js';
import { currentWarnings } from '../nina.js';
import { refreshWarnings } from './warnungen.js';
import { refreshPegel } from './pegel.js';
import { cached as pegelCached, level as pegelLevel, trendText } from '../pegel.js';
import { CONDITION } from '../weather.js';

let wxLoading = false;

// Ein Band ganz oben: Warnungen, Pegel und Wetter auf einen Blick, führt zur „Lage“
function lageBand(s) {
  const ws = currentWarnings(s).filter(w => !/cancel/i.test(w.msgType));
  const o = s.settings.wetterOrt;
  const wx = o ? cached(o.lat, o.lon) : null;
  const al = o ? activeAlerts(wx) : [];
  const parts = [];
  let tone = '';
  if (ws.length) { parts.push(ws.length === 1 ? '1 Warnung' : ws.length + ' Warnungen'); tone = ws.some(w => /Severe|Extreme/.test(w.severity)) ? 'danger' : 'warn'; }
  if (al.length) { parts.push(al.length === 1 ? '1 Unwetterwarnung' : al.length + ' Unwetterwarnungen'); tone = tone || 'warn'; }
  for (const p of s.settings.pegel || []) {
    const c = pegelCached(p.uuid), lv = pegelLevel(c, p.limit);
    if (lv.cls === 'danger') { parts.push(p.name + ' ' + Math.round(c.value) + ' cm ' + (trendText(c.trend).split(' ')[0] || '')); tone = 'danger'; }
  }
  const title = parts.length ? parts.join(' · ') : 'Keine Warnungen';
  const meta = [];
  if (ws[0]) meta.push(ws[0].headline);
  const cur = wx && wx.current;
  if (cur && Number.isFinite(cur.temperature)) meta.push(Math.round(cur.temperature) + ' °C' + (CONDITION[cur.icon] ? ' ' + CONDITION[cur.icon] : '') + (o.name ? ' in ' + o.name : ''));
  if (!meta.length) meta.push((s.settings.warnRegions || []).length ? 'Warnungen, Pegel, Wetter und Radio' : 'Region wählen für Warnungen aus NINA');
  return `<a class="lage-band ${tone}" href="#/lage"><span class="lead">${icon(tone ? 'alert' : 'shield', 22)}</span>
    <span class="grow"><span class="title" style="display:block;font-weight:700">Lage: ${esc(title)}</span><span class="meta">${esc(meta.join(' · '))}</span></span>${icon('chevron', 18)}</a>`;
}

function radioMeta(s) {
  const e = (s.settings.radioEigene || [])[0];
  return e ? `${e.name} · ${e.freq} MHz` : 'Sender und Frequenzen';
}

export default {
  render() {
    const s = store.state;
    if (!s.settings.onboarded) return welcome(s);

    const total = overall(s);
    const v = vorratStatus(s);
    const r = rucksackStatus(s);
    const p = planStatus(s);
    const c = pruefStatus(s);
    const trip = nextTrip(s);

    const todos = [];
    if (!s.rucksaecke.length) todos.push(`<a class="row" href="#/rucksack"><span class="lead">${icon('backpack')}</span><span class="grow"><span class="title">Notfallrucksack anlegen</span><span class="meta">Mit Vorlage in einer Minute erledigt</span></span>${icon('chevron', 18)}</a>`);
    for (const item of c.overdue.slice(0, 3)) {
      todos.push(`<div class="row"><span class="lead">${icon('clock')}</span><span class="grow"><span class="title">${esc(item.name)}</span><span class="meta">${item.last ? 'Fällig seit ' + fmtDate(item.due) : 'Noch nie erledigt'}</span></span><button class="btn small" data-act="pruefDone" data-id="${item.id}">Erledigt</button></div>`);
    }
    for (const item of v.expiring.slice(0, 3)) {
      const d = daysUntil(item.mhd);
      todos.push(`<a class="row" href="#/vorrat"><span class="lead">${icon('alert')}</span><span class="grow"><span class="title">${esc(item.name)}</span><span class="meta">${d < 0 ? 'Abgelaufen am ' : 'Haltbar bis '}${fmtDate(item.mhd)}</span></span><span class="badge ${d < 0 ? 'danger' : 'warn'}">${d < 0 ? 'abgelaufen' : d === 0 ? 'heute' : 'in ' + d + ' T.'}</span></a>`);
    }
    if (p.done < p.total) todos.push(`<a class="row" href="#/familie"><span class="lead">${icon('family')}</span><span class="grow"><span class="title">Familien-Notfallplan vervollständigen</span><span class="meta">${p.done} von ${p.total} Punkten erledigt</span></span>${icon('chevron', 18)}</a>`);

    // Nach erledigtem Familien-Notfallplan einmal um eine Weiterempfehlung bitten
    const showRecommend = !s.settings.supportHidden && !s.settings.recommendDone && p.total > 0 && p.done >= p.total;
    const showSupport = !showRecommend && !s.settings.supportHidden && total >= 50 &&
      (!s.settings.supportShownAt || daysUntil(s.settings.supportShownAt) <= -365);

    return `
      ${header('Gut vorbereitet', { sub: 'Dein Vorsorge-Überblick', actions: `<a class="icon-btn" href="#/einstellungen" aria-label="Einstellungen">${icon('gear')}</a>` })}

      ${s.settings.blackout && s.settings.blackout.active ? `<a class="card dark row" style="text-decoration:none" href="#/blackout"><span class="lead accent">${icon('bolt')}</span><span class="grow"><span class="title">Blackout-Modus aktiv</span><span class="meta on-dark-muted">Zur Checkliste für den Stromausfall</span></span>${icon('chevron', 18)}</a>` : banner('start')}
      ${needsInstall ? `<a class="card warn row" style="text-decoration:none" href="#/einstellungen"><span class="lead">${icon('download', 18)}</span><span class="grow"><span class="title">Wurzelwerk installieren</span><span class="meta">Leg die App auf den Home-Bildschirm, damit deine Daten sicher erhalten bleiben. So geht es: Einstellungen.</span></span>${icon('chevron', 18)}</a>` : ''}
      ${lageBand(s)}

      <section class="card status">
        ${ring(total, 96, 'Vorsorge-Status ' + Math.round(total) + ' Prozent')}
        <div>
          <h2>Vorsorge-Status</h2>
          <ul style="margin-top:6px">
            <li>Wasser reicht ${fmtNum(v.waterDays)} von ${v.days} Tagen</li>
            <li>Rucksack: ${r.done} von ${r.total} Teilen</li>
            <li>Notfallplan: ${p.done} von ${p.total} Punkten</li>
          </ul>
        </div>
      </section>

      ${todos.length ? `<h2 class="section-title">Als Nächstes</h2><div class="list">${todos.join('')}</div>` : `
        <section class="card soft"><h2>Alles erledigt</h2><p class="small" style="margin-top:4px">Gerade steht nichts an. Schau in ein paar Wochen wieder vorbei.</p></section>`}

      ${trip ? `<a class="card dark row" style="border:0;text-decoration:none" href="#/reisen/${trip.id}">
          <span class="lead accent">${icon('compass')}</span>
          <span class="grow"><span class="eyebrow">Nächste Reise</span><span class="title" style="font-size:17px">${esc(trip.name)}</span>
          <span class="meta on-dark-muted">${trip.start ? fmtDate(trip.start) : 'ohne Datum'} · ${trip.items.filter(i => i.done).length} von ${trip.items.length} gepackt</span></span>
          ${icon('chevron', 18)}</a>` : ''}

      <h2 class="section-title">Schnellzugriff</h2>
      <div class="hub-grid">
        ${hubTile({ href: '#/radio/lage', icon: 'radio', tone: 'teal', title: 'Notfallradio', meta: radioMeta(s) })}
        ${isNative ? hubTile({ act: 'openMap', icon: 'map', tone: 'green', title: 'Offline-Karte', meta: 'Standort, Punkte, Routen' }) : hubTile({ href: '#/wetter', icon: 'cloudsun', tone: 'blue', title: 'Wetter', meta: 'Vorhersage des DWD' })}
      </div>

      ${showRecommend ? `<section class="card soft">
        <div class="card-head"><h2>Notfallplan steht!</h2><button class="icon-btn small" data-act="hideRecommend" aria-label="Hinweis schließen">${icon('x', 18)}</button></div>
        <p class="small">Kennst du jemanden, dem Wurzelwerk auch helfen würde? Familie, Nachbarn, Freunde: Vorsorge wirkt am besten gemeinsam.</p>
        <div class="btn-row" style="margin-top:12px"><button class="btn primary" data-act="recommend">${icon('share', 18)} App weiterempfehlen</button></div>
      </section>` : ''}

      ${showSupport ? `<section class="card soft">
        <div class="card-head"><h2>Gefällt dir die App?</h2><button class="icon-btn small" data-act="hideSupport" aria-label="Hinweis schließen">${icon('x', 18)}</button></div>
        <p class="small">Sie ist kostenlos und ohne Werbung. Wenn du magst, kannst du die Entwicklung freiwillig unterstützen.</p>
        <div class="btn-row" style="margin-top:12px"><a class="btn primary" href="#/einstellungen">${icon('heart', 18)} Unterstützen</a></div>
      </section>` : ''}

      <section class="card">
        <p class="small muted">${icon('info', 16)} Die Warnungen in Wurzelwerk stammen von NINA (warnung.bund.de). Verlass dich im Ernstfall zusätzlich auf Cell Broadcast, Radio und Sirenen.</p>${isNative ? '' : `<p class="small" style="margin-top:8px">Die Web-App kann nicht im Hintergrund warnen. <a href="#/warnungen">Mehr dazu</a></p>`}
      </section>
    `;
  },

  async mounted(el) {
    if (!store.state.settings.onboarded) { welcomeMounted(el); return; }
    refreshWarnings();
    refreshPegel();
    const o = store.state.settings.wetterOrt;
    if (!o || wxLoading || !navigator.onLine || !isStale(cached(o.lat, o.lon))) return;
    wxLoading = true;
    try { await loadWeather(o.lat, o.lon); window.dispatchEvent(new HashChangeEvent('hashchange')); } catch { /* offline */ }
    wxLoading = false;
  },

  actions: {
    openMap() { window.WurzelwerkNative.openMap(); },
    openTour() {
      const k = store.state.plan.kontakte.filter(x => x.tel).map(x => ({ name: x.name, tel: x.tel }));
      window.WurzelwerkNative.openTour(JSON.stringify(k));
    },
    hh({ key, d, min, max }) {
      store.update(s => {
        s.household[key] = Math.max(+min, Math.min(+max, (s.household[key] || 0) + +d));
      });
    },
    ...welcomeActions,
    pruefDone({ id }) {
      store.update(s => {
        const p = s.pruefungen.find(x => x.id === id);
        if (p) p.last = today();
      });
      toast('Als erledigt markiert');
    },
    recommend() {
      shareText(APP.name, recommendText(APP));
      store.update(s => { s.settings.recommendDone = true; });
    },
    hideRecommend() {
      store.update(s => { s.settings.recommendDone = true; });
    },
    hideSupport() {
      store.update(s => { s.settings.supportShownAt = today(); });
    },
  },
};
