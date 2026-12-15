// Wetter und Warnungen des Deutschen Wetterdienstes (DWD), bereitgestellt über die Bright-Sky-API.
// Ortssuche über den Geocoding-Dienst von Open-Meteo. Ergebnisse werden für den Offline-Fall gespeichert.

const API = 'https://api.brightsky.dev';
const GEO = 'https://geocoding-api.open-meteo.com/v1/search';
const MAX_AGE = 30 * 60 * 1000;

async function getJSON(url, ms = 10000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

export async function geocode(name) {
  const data = await getJSON(`${GEO}?name=${encodeURIComponent(name)}&count=6&language=de&format=json`);
  return (data.results || []).map(r => ({
    name: r.name, region: [r.admin1, r.country].filter(Boolean).join(', '),
    lat: +r.latitude.toFixed(4), lon: +r.longitude.toFixed(4),
  }));
}

const key = (lat, lon) => `ww-weather:${(+lat).toFixed(2)},${(+lon).toFixed(2)}`;

export function cached(lat, lon) {
  try { return JSON.parse(localStorage.getItem(key(lat, lon))); } catch { return null; }
}

export function isStale(c) {
  return !c || Date.now() - c.at > MAX_AGE;
}

const isoDate = d => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};

const ICON_RANK = ['thunderstorm', 'hail', 'snow', 'sleet', 'rain', 'wind', 'fog', 'cloudy', 'partly-cloudy-day', 'clear-day'];

function aggregateDays(hours) {
  const days = {};
  for (const h of hours) {
    const d = h.timestamp.slice(0, 10);
    const hour = +h.timestamp.slice(11, 13);
    const x = days[d] || (days[d] = { date: d, min: Infinity, max: -Infinity, rain: 0, prob: 0, gust: 0, icons: {} });
    if (h.temperature != null) { x.min = Math.min(x.min, h.temperature); x.max = Math.max(x.max, h.temperature); }
    x.rain += h.precipitation || 0;
    x.prob = Math.max(x.prob, h.precipitation_probability || 0);
    x.gust = Math.max(x.gust, h.wind_gust_speed || 0);
    if (hour >= 7 && hour <= 20 && h.icon) {
      const ic = h.icon.replace('-night', '-day').replace('clear-night', 'clear-day');
      x.icons[ic] = (x.icons[ic] || 0) + 1;
    }
  }
  return Object.values(days).filter(d => d.min !== Infinity).map(d => {
    const list = Object.entries(d.icons);
    // auffälliges Wetter (Gewitter, Schnee, Regen) hat Vorrang, wenn es mindestens 2 Stunden auftritt
    const strong = ICON_RANK.find(ic => (d.icons[ic] || 0) >= 2 && ICON_RANK.indexOf(ic) < 5);
    const common = list.sort((a, b) => b[1] - a[1])[0];
    return { date: d.date, min: d.min, max: d.max, rain: Math.round(d.rain * 10) / 10, prob: d.prob, gust: Math.round(d.gust), icon: strong || (common ? common[0] : 'cloudy') };
  });
}

export async function loadWeather(lat, lon) {
  // Für die Vorhersage reicht etwa 1 km Genauigkeit – der genaue Standort verlässt das Gerät nicht
  lat = Math.round(lat * 100) / 100;
  lon = Math.round(lon * 100) / 100;
  const today = new Date();
  const end = new Date(today.getTime() + 5 * 86400000);
  const q = `lat=${lat}&lon=${lon}&tz=Europe/Berlin`;
  const [cur, fc, al] = await Promise.allSettled([
    getJSON(`${API}/current_weather?${q}`),
    getJSON(`${API}/weather?${q}&date=${isoDate(today)}&last_date=${isoDate(end)}`),
    getJSON(`${API}/alerts?${q}`),
  ]);
  if (cur.status === 'rejected' && fc.status === 'rejected' && al.status === 'rejected') throw new Error('offline');
  const prev = cached(lat, lon) || {};
  const data = {
    at: Date.now(),
    current: cur.status === 'fulfilled' ? cur.value.weather : prev.current || null,
    station: cur.status === 'fulfilled' && cur.value.sources && cur.value.sources[0] ? cur.value.sources[0].station_name : prev.station || '',
    days: fc.status === 'fulfilled' ? aggregateDays(fc.value.weather || []) : prev.days || [],
    alerts: al.status === 'fulfilled' ? (al.value.alerts || []) : prev.alerts || [],
    location: al.status === 'fulfilled' ? al.value.location : prev.location || null,
  };
  try { localStorage.setItem(key(lat, lon), JSON.stringify(data)); } catch { /* Speicher voll */ }
  return data;
}

export function activeAlerts(data) {
  if (!data || !data.alerts) return [];
  const now = Date.now();
  return data.alerts.filter(a => !a.expires || new Date(a.expires).getTime() > now);
}

export const SEVERITY = {
  minor: { label: 'Wetterwarnung', color: '#E8C547' },
  moderate: { label: 'Markantes Wetter', color: '#F08A3C' },
  severe: { label: 'Unwetterwarnung', color: '#E5533D' },
  extreme: { label: 'Extremes Unwetter', color: '#B061D9' },
};

export function ratgeberFor(alert) {
  const e = `${alert.event_de || ''} ${alert.headline_de || ''}`.toUpperCase();
  if (/GEWITTER|STURM|ORKAN|WIND|BÖEN|HAGEL|TORNADO/.test(e)) return 'unwetter';
  if (/HITZE/.test(e)) return 'hitze';
  if (/REGEN|HOCHWASSER|TAUWETTER/.test(e)) return 'hochwasser';
  return null;
}

export const CONDITION = {
  'clear-day': 'Sonnig', 'clear-night': 'Klar', 'partly-cloudy-day': 'Teils bewölkt', 'partly-cloudy-night': 'Teils bewölkt',
  cloudy: 'Bewölkt', fog: 'Nebel', wind: 'Windig', rain: 'Regen', sleet: 'Schneeregen', snow: 'Schnee', hail: 'Hagel', thunderstorm: 'Gewitter',
};

export const WEATHER_ICON = {
  'clear-day': 'sun', 'clear-night': 'moon', 'partly-cloudy-day': 'cloudsun', 'partly-cloudy-night': 'cloud', cloudy: 'cloud',
  fog: 'fog', wind: 'wind', rain: 'rain', sleet: 'snow', snow: 'snow', hail: 'rain', thunderstorm: 'bolt',
};
