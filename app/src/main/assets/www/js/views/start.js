import { store, today } from '../store.js';
import { icon, ring, esc, header, banner, fmtDate, daysUntil, fmtNum, toast } from '../ui.js';
import { overall, vorratStatus, rucksackStatus, planStatus, pruefStatus, nextTrip } from '../calc.js';
import { cached, isStale, loadWeather, activeAlerts } from '../weather.js';
import { alertCard } from './wetter.js';
import { isNative } from '../native.js';

let wxLoading = false;

function onboarding(s) {
  const h = s.household;
  const step = (key, label, val, min, max) => `
    <div class="stepper-row">
      <span>${label}</span>
      <div class="stepper">
        <button type="button" aria-label="${label} verringern" data-act="hh" data-key="${key}" data-d="-1" data-min="${min}" data-max="${max}">${icon('minus', 18)}</button>
        <output>${val}</output>
        <button type="button" class="plus" aria-label="${label} erhöhen" data-act="hh" data-key="${key}" data-d="1" data-min="${min}" data-max="${max}">${icon('plus', 18)}</button>
      </div>
    </div>`;
  return `
    ${header('Willkommen', { sub: 'Wurzelwerk' })}
    ${banner('start', 'Vorsorge für dich und deine Familie', 'In zwei Minuten startklar')}
    <section class="card dark">
      <p class="on-dark-muted" style="margin-top:8px">Plane Notvorrat, Notfallrucksack, Reisen und euren Familien-Notfallplan. Alles bleibt auf diesem Gerät und funktioniert auch ohne Internet.</p>
    </section>
    <section class="card">
      <h2>Wer gehört zum Haushalt?</h2>
      <p class="small muted" style="margin:4px 0 6px">Danach richten sich die Mengen für den Notvorrat.</p>
      ${step('adults', 'Erwachsene', h.adults, 1, 12)}
      ${step('kids', 'Kinder', h.kids, 0, 12)}
      ${step('days', 'Vorrat für Tage', h.days, 3, 30)}
    </section>
    <button class="btn primary block big-btn" data-act="finishOnboarding">Los geht's</button>
  `;
}

export default {
  render() {
    const s = store.state;
    if (!s.settings.onboarded) return onboarding(s);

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

    const showSupport = !s.settings.supportHidden && total >= 50 &&
      (!s.settings.supportShownAt || daysUntil(s.settings.supportShownAt) <= -365);

    return `
      ${header('Gut vorbereitet', { sub: 'Dein Vorsorge-Überblick', actions: `<a class="icon-btn sos-btn" href="#/sos" aria-label="Notfall – SOS">SOS</a><a class="icon-btn" href="#/einstellungen" aria-label="Einstellungen">${icon('gear')}</a>` })}

      ${s.settings.blackout && s.settings.blackout.active ? `<a class="card dark row" style="text-decoration:none" href="#/blackout"><span class="lead accent">${icon('bolt')}</span><span class="grow"><span class="title">Blackout-Modus aktiv</span><span class="meta on-dark-muted">Zur Checkliste für den Stromausfall</span></span>${icon('chevron', 18)}</a>` : banner('start')}
      ${(() => {
        const o = s.settings.wetterOrt;
        const al = o ? activeAlerts(cached(o.lat, o.lon)) : [];
        return al.length ? al.slice(0, 2).map(a => alertCard(a, true)).join('') + `<a class="btn block" href="#/wetter">${icon('cloud', 18)} Alle Warnungen und Wetter</a>` : '';
      })()}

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

      <div class="tiles">
        <a class="tile" href="#/vorrat"><span class="ic-wrap">${icon('box')}</span>Notvorrat</a>
        <a class="tile" href="#/rucksack"><span class="ic-wrap">${icon('backpack')}</span>Rucksack</a>
        <a class="tile" href="#/reisen"><span class="ic-wrap">${icon('compass')}</span>Reisen</a>
        <a class="tile" href="#/wissen"><span class="ic-wrap">${icon('book')}</span>Ratgeber</a>
        <a class="tile" href="#/familie"><span class="ic-wrap">${icon('family')}</span>Notfallplan</a>
        <a class="tile" href="#/kinder"><span class="ic-wrap">${icon('star')}</span>Kinder</a>
        <a class="tile" href="#/wetter"><span class="ic-wrap">${icon('cloudsun')}</span>Wetter</a>
        <a class="tile" href="#/kueche"><span class="ic-wrap">${icon('cup')}</span>Notfallküche</a>
        <a class="tile" href="#/blackout"><span class="ic-wrap">${icon('bolt')}</span>Stromausfall</a>
        ${isNative ? `<button class="tile" data-act="openMap" style="color:inherit;font:inherit;text-align:left;cursor:pointer"><span class="ic-wrap">${icon('pin')}</span>Offline-Karte</button>
        <button class="tile" data-act="openTour" style="color:inherit;font:inherit;text-align:left;cursor:pointer"><span class="ic-wrap">${icon('mountain')}</span>Tour-Tracker</button>` : ''}
      </div>

      ${showSupport ? `<section class="card soft">
        <div class="card-head"><h2>Gefällt dir die App?</h2><button class="icon-btn small" data-act="hideSupport" aria-label="Hinweis schließen">${icon('x', 18)}</button></div>
        <p class="small">Sie ist kostenlos und ohne Werbung. Wenn du magst, kannst du die Entwicklung freiwillig unterstützen.</p>
        <div class="btn-row" style="margin-top:12px"><a class="btn primary" href="#/einstellungen">${icon('heart', 18)} Unterstützen</a></div>
      </section>` : ''}

      <section class="card">
        <p class="small muted">${icon('info', 16)} Diese App ersetzt keine amtlichen Warnungen. Für Warnmeldungen nutze die Warn-App NINA, Cell Broadcast und das Radio.</p>
      </section>
    `;
  },

  async mounted() {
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
    finishOnboarding() {
      store.update(s => { s.settings.onboarded = true; });
      toast('Los geht’s! Leg als Erstes deinen Notfallrucksack an.');
    },
    pruefDone({ id }) {
      store.update(s => {
        const p = s.pruefungen.find(x => x.id === id);
        if (p) p.last = today();
      });
      toast('Als erledigt markiert');
    },
    hideSupport() {
      store.update(s => { s.settings.supportShownAt = today(); });
    },
  },
};
