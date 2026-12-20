// Hochwasser-Pegel an Bundeswasserstraßen (PEGELONLINE der Wasserstraßen- und Schifffahrtsverwaltung des Bundes).
// Daten: Datenlizenz Deutschland – Zero – 2.0. Rohwerte ohne Gewähr.
import { isNative } from './native.js';
import { nativeGet, fetchText } from './nina.js';
import { LOCALE } from './i18n.js';

export const API = 'https://www.pegelonline.wsv.de/webservices/rest-api/v2';
const MAX_AGE = 15 * 60 * 1000;
const UUID = /^[0-9a-f-]{36}$/;

async function getJSON(url) {
  return JSON.parse(isNative ? await nativeGet(url) : await fetchText(url));
}

function station(s) {
  return {
    uuid: String(s.uuid || ''),
    name: String(s.longname || s.shortname || '').slice(0, 80),
    water: String((s.water && (s.water.longname || s.water.shortname)) || '').slice(0, 80),
    km: Number.isFinite(s.km) ? s.km : null,
    lat: Number.isFinite(s.latitude) ? s.latitude : null,
    lon: Number.isFinite(s.longitude) ? s.longitude : null,
  };
}

const hasW = s => Array.isArray(s.timeseries) && s.timeseries.some(t => t.shortname === 'W');

/** Pegel nach Name oder Gewässer suchen */
export async function searchStations(q) {
  const n = q.trim();
  if (n.length < 2) return [];
  const enc = encodeURIComponent(n);
  const [byName, byWater] = await Promise.all([
    getJSON(`${API}/stations.json?fuzzyId=${enc}&includeTimeseries=true`).catch(() => []),
    getJSON(`${API}/stations.json?waters=${encodeURIComponent(n.toUpperCase())}&includeTimeseries=true`).catch(() => []),
  ]);
  const seen = new Set();
  return [...byName, ...byWater].filter(hasW).map(station)
    .filter(s => UUID.test(s.uuid) && !seen.has(s.uuid) && seen.add(s.uuid)).slice(0, 40);
}

/** Pegel im Umkreis (km) */
export async function nearStations(lat, lon, radius = 40) {
  const list = await getJSON(`${API}/stations.json?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&radius=${radius}&includeTimeseries=true`);
  return list.filter(hasW).map(station).filter(s => UUID.test(s.uuid))
    .map(s => ({ ...s, dist: s.lat == null ? null : distKm(lat, lon, s.lat, s.lon) }))
    .sort((a, b) => (a.dist ?? 999) - (b.dist ?? 999)).slice(0, 30);
}

function distKm(a, b, c, d) {
  const r = Math.PI / 180, x = (d - b) * r * Math.cos((a + c) / 2 * r), y = (c - a) * r;
  return Math.sqrt(x * x + y * y) * 6371;
}

// ---------- aktueller Wasserstand ----------
const key = uuid => 'ww-pegel:' + uuid;

export function cached(uuid) {
  try { return JSON.parse(localStorage.getItem(key(uuid))); } catch { return null; }
}
export const isStale = c => !c || Date.now() - c.at > MAX_AGE;

export async function loadCurrent(uuid) {
  if (!UUID.test(uuid)) throw new Error('Ungültiger Pegel');
  const ts = await getJSON(`${API}/stations/${uuid}/W.json?includeCurrentMeasurement=true&includeCharacteristicValues=true`);
  const m = ts.currentMeasurement || {};
  const cv = {};
  for (const c of ts.characteristicValues || []) {
    if (['MNW', 'MW', 'MHW', 'HSW', 'HHW'].includes(c.shortname) && Number.isFinite(c.value)) cv[c.shortname] = c.value;
  }
  const data = {
    at: Date.now(),
    unit: String(ts.unit || 'cm').slice(0, 10),
    value: Number.isFinite(m.value) ? m.value : null,
    time: typeof m.timestamp === 'string' ? m.timestamp.slice(0, 30) : null,
    trend: Number.isFinite(m.trend) ? m.trend : null,
    state: typeof m.stateMnwMhw === 'string' ? m.stateMnwMhw : 'unknown',
    stateHsw: typeof m.stateNswHsw === 'string' ? m.stateNswHsw : 'unknown',
    cv,
  };
  try { localStorage.setItem(key(uuid), JSON.stringify(data)); } catch { /* voll */ }
  return data;
}

/** Bewertung eines Messwerts (mit eigener Warnmarke) */
export function level(c, limit) {
  if (!c || c.value == null) return { cls: 'info', label: 'Kein aktueller Wert' };
  if (c.state === 'out-dated') return { cls: 'info', label: 'Wert veraltet' };
  if (c.state === 'commented') return { cls: 'info', label: 'Störung am Pegel' };
  if (limit && c.value >= limit) return { cls: 'danger', label: 'Über deiner Warnmarke' };
  if (c.state === 'high') return { cls: 'danger', label: 'Hochwasser (über MHW)' };
  if (c.stateHsw === 'high') return { cls: 'warn', label: 'Über höchstem Schifffahrtswasserstand' };
  if (c.state === 'low') return { cls: 'info', label: 'Niedrigwasser' };
  if (c.state === 'normal') return { cls: 'ok', label: 'Normal' };
  return { cls: 'info', label: 'Ohne Bewertung' };
}

export const trendText = t => t > 0 ? '↑ steigend' : t < 0 ? '↓ fallend' : t === 0 ? '→ gleichbleibend' : '';

export function fmtTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d)) return '';
  return d.toLocaleString(LOCALE, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' Uhr';
}
