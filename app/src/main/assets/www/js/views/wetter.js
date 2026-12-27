import { store } from '../store.js';
import { icon, esc, header, empty, fmtNum, toast } from '../ui.js';
import { geocode, cached, isStale, loadWeather, activeAlerts, SEVERITY, ratgeberFor, CONDITION, WEATHER_ICON } from '../weather.js';
import { LOCALE } from '../i18n.js';

let loading = false;
let error = '';
let results = null;     // Suchergebnisse
let searching = false;
let picking = false;
const refresh = () => window.dispatchEvent(new HashChangeEvent('hashchange'));

function target(param) {
  if (param && param.startsWith('reise-')) {
    const r = store.state.reisen.find(x => x.id === param.slice(6));
    if (!r) return null;
    return { kind: 'reise', trip: r, place: r.geo || null, back: '#/reisen/' + r.id, title: 'Wetter am Ziel', sub: r.name, query: r.ziel };
  }
  return { kind: 'home', place: store.state.settings.wetterOrt || null, back: '#/lage', title: 'Wetter', sub: 'Deutscher Wetterdienst', query: '' };
}

function setPlace(t, place) {
  store.update(s => {
    if (t.kind === 'reise') s.reisen.find(x => x.id === t.trip.id).geo = place;
    else s.settings.wetterOrt = place;
  });
}

const dayName = iso => {
  const d = new Date(iso + 'T12:00:00');
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const diff = Math.round((d - today) / 86400000);
  if (diff === 0) return 'Heute';
  if (diff === 1) return 'Morgen';
  return d.toLocaleDateString(LOCALE, { weekday: 'long' });
};
const time = iso => new Date(iso).toLocaleString(LOCALE, { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export function alertCard(a, compact = false) {
  const sev = SEVERITY[a.severity] || SEVERITY.minor;
  const rg = ratgeberFor(a);
  return `<section class="card alert-card" style="border-left:6px solid ${sev.color}">
    <p class="eyebrow" style="color:${sev.color}">${esc(sev.label)}</p>
    <h2 style="margin-top:4px">${esc(a.headline_de || a.event_de || 'Warnung')}</h2>
    <p class="small muted" style="margin-top:4px">${a.onset ? 'Ab ' + time(a.onset) : ''}${a.expires ? ' bis ' + time(a.expires) : ''}</p>
    ${compact ? '' : `${a.description_de ? `<p style="margin-top:8px">${esc(a.description_de)}</p>` : ''}
    ${a.instruction_de ? `<p class="small" style="margin-top:8px"><strong>Hinweise:</strong> ${esc(a.instruction_de)}</p>` : ''}`}
    ${rg ? `<a class="source-link" style="margin-top:8px" href="#/wissen/${rg}">${icon('book', 16)} Was tun? Zum Ratgeber</a>` : ''}
  </section>`;
}

function picker(t) {
  return `
    <section class="card">
      <h2>${t.kind === 'reise' ? 'Wo liegt das Reiseziel?' : 'Für welchen Ort?'}</h2>
      ${t.kind === 'home' ? `<button class="btn primary block" style="margin-top:12px" data-act="locate">${icon('pin', 18)} Meinen Standort verwenden</button>` : ''}
      <form data-submit="search" style="margin-top:12px;display:flex;gap:8px">
        <input class="input" name="q" id="wq" placeholder="Ort oder Postleitzahl" value="${esc(t.query || '')}" style="flex:1">
        <button class="btn" type="submit">Suchen</button>
      </form>
      ${searching ? '<p class="small muted" style="margin-top:10px">Suche …</p>' : ''}
      ${results ? (results.length ? `<div class="list" style="margin-top:12px">${results.map((r, i) => `<button class="row" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left;cursor:pointer" data-act="pick" data-i="${i}">
          <span class="lead">${icon('pin', 18)}</span><span class="grow"><span class="title">${esc(r.name)}</span><span class="meta">${esc(r.region)}</span></span></button>`).join('')}</div>`
        : '<p class="small muted" style="margin-top:10px">Kein Ort gefunden.</p>') : ''}
      ${error ? `<p class="small" style="margin-top:10px;color:var(--danger)">${esc(error)}</p>` : ''}
    </section>`;
}

export default {
  render(param) {
    const t = target(param);
    if (!t) return header('Wetter', { back: '#/reisen' }) + empty('compass', 'Reise nicht gefunden', 'Vielleicht wurde sie gelöscht.', '<a class="btn primary" href="#/reisen">Zur Übersicht</a>');
    const head = header(t.title, { back: t.back, sub: t.sub, actions: t.place ? `<button class="icon-btn" data-act="reload" aria-label="Aktualisieren">${icon('refresh')}</button>` : '' });
    if (!t.place || picking) return head + picker(t);

    const c = cached(t.place.lat, t.place.lon);
    const alerts = activeAlerts(c);
    const cur = c && c.current;
    return `${head}
      <section class="card row" style="padding:12px 16px">
        <span class="lead">${icon('pin', 18)}</span>
        <span class="grow"><span class="title">${esc(t.place.name)}</span><span class="meta">${esc(c && c.location ? 'Warngebiet: ' + c.location.name : t.place.region || '')}</span></span>
        <button class="btn small" data-act="change">Ändern</button>
      </section>
      ${loading && !c ? '<section class="card"><p>Wetter wird geladen …</p></section>' : ''}
      ${error && !c ? `<section class="card warn"><p class="small">${esc(error)}</p></section>` : ''}
      ${c ? `
        ${alerts.length ? alerts.map(a => alertCard(a)).join('') : `<section class="card soft row" style="padding:12px 16px"><span class="lead">${icon('shield', 18)}</span><span class="grow"><span class="title">Keine Warnungen</span><span class="meta">Derzeit liegen vom DWD keine Warnungen für diesen Ort vor.</span></span></section>`}
        ${cur ? `<section class="card weather-now">
          <div style="display:flex;align-items:center;gap:16px">
            <span class="wx-icon">${icon(WEATHER_ICON[cur.icon] || 'cloud', 52)}</span>
            <div><p class="wx-temp">${cur.temperature != null ? fmtNum(cur.temperature, 0) + ' °C' : '–'}</p>
            <p class="muted">${esc(CONDITION[cur.icon] || '')}</p></div>
          </div>
          <div class="grid-2 small" style="margin-top:12px">
            <span>Wind ${cur.wind_speed_10 != null ? fmtNum(cur.wind_speed_10, 0) + ' km/h' : '–'}${cur.wind_gust_speed_10 ? ', Böen ' + fmtNum(cur.wind_gust_speed_10, 0) : ''}</span>
            <span>Luftfeuchte ${cur.relative_humidity != null ? cur.relative_humidity + ' %' : '–'}</span>
          </div>
          ${c.station ? `<p class="small muted" style="margin-top:8px">Messstation: ${esc(c.station)}</p>` : ''}
        </section>` : ''}
        ${c.days && c.days.length ? `<h2 class="section-title">Die nächsten Tage</h2><div class="list">${c.days.map(d => `<div class="row">
          <span class="lead">${icon(WEATHER_ICON[d.icon] || 'cloud', 20)}</span>
          <span class="grow"><span class="title">${dayName(d.date)}</span><span class="meta">${esc(CONDITION[d.icon] || '')}${d.prob ? ' · Regen ' + d.prob + ' %' : ''}${d.rain >= 0.5 ? ' · ' + fmtNum(d.rain) + ' mm' : ''}${d.gust >= 50 ? ' · Böen ' + d.gust + ' km/h' : ''}</span></span>
          <span class="wx-range"><strong>${fmtNum(d.max, 0)}°</strong> <span class="muted">${fmtNum(d.min, 0)}°</span></span></div>`).join('')}</div>` : ''}
        <p class="small muted" style="padding:12px 4px 0">${loading ? 'Wird aktualisiert … · ' : ''}${error ? 'Offline – ' : ''}Stand: ${new Date(c.at).toLocaleString(LOCALE, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} Uhr.
          Daten: <a href="https://www.dwd.de" target="_blank" rel="noopener" style="color:var(--primary)">Deutscher Wetterdienst</a>, bereitgestellt über
          <a href="https://brightsky.dev" target="_blank" rel="noopener" style="color:var(--primary)">Bright Sky</a>. Wurzelwerk ist kein Angebot des DWD oder einer anderen Behörde. Amtliche Warnungen zusätzlich über NINA prüfen.</p>
      ` : ''}`;
  },

  async mounted(_, param) {
    const t = target(param);
    if (!t) return;
    if (!t.place && t.kind === 'reise' && t.query && results === null && !searching) {
      // Reiseziel automatisch suchen
      searching = true; refresh();
      try { results = await geocode(t.query); if (results.length === 1) { setPlace(t, results[0]); results = null; } else picking = true; }
      catch { results = null; error = 'Ortssuche nicht möglich – bist du offline?'; }
      searching = false; refresh();
      return;
    }
    if (!t.place || loading) return;
    const c = cached(t.place.lat, t.place.lon);
    if (!isStale(c)) return;
    loading = true; error = ''; refresh();
    try { await loadWeather(t.place.lat, t.place.lon); }
    catch { error = 'Keine Verbindung. Es werden die zuletzt geladenen Daten angezeigt.'; }
    loading = false; refresh();
  },

  leave() { results = null; error = ''; searching = false; picking = false; },

  actions: {
    async search(_, form) {
      const q = form.q.value.trim();
      if (!q) return;
      searching = true; error = ''; refresh();
      try { results = await geocode(q); } catch { results = []; error = 'Ortssuche nicht möglich – bist du offline?'; }
      searching = false; refresh();
    },
    pick({ i }) {
      const t = target(location.hash.replace(/^#\/wetter\/?/, ''));
      const place = results[+i];
      results = null; picking = false;
      setPlace(t, place);
    },
    change() { picking = true; results = null; error = ''; refresh(); },
    locate() {
      if (!navigator.geolocation) { error = 'Standort nicht verfügbar.'; refresh(); return; }
      navigator.geolocation.getCurrentPosition(p => {
        const t = target(location.hash.replace(/^#\/wetter\/?/, ''));
        results = null; picking = false;
        setPlace(t, { name: 'Mein Standort', region: '', lat: +p.coords.latitude.toFixed(4), lon: +p.coords.longitude.toFixed(4) });
      }, () => { error = 'Der Standort konnte nicht ermittelt werden. Such den Ort stattdessen.'; refresh(); }, { timeout: 30000, maximumAge: 600000 });
    },
    async reload() {
      const t = target(location.hash.replace(/^#\/wetter\/?/, ''));
      loading = true; error = ''; refresh();
      try { await loadWeather(t.place.lat, t.place.lon); toast('Aktualisiert'); } catch { error = 'Keine Verbindung.'; toast('Keine Verbindung'); }
      loading = false; refresh();
    },
  },
};
