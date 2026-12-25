// Amtliche Warnungen des Bundes (NINA / warnung.bund.de) für ausgewählte Kreise.
// Quelle: Bundesamt für Bevölkerungsschutz und Katastrophenhilfe (BBK). Meldungen werden
// inhaltlich unverändert angezeigt und für den Offline-Fall gespeichert.
import { native, isNative } from './native.js';
import { KREISE } from './data/kreise.js';
import { LOCALE } from './i18n.js';

const API = 'https://warnung.bund.de/api31';
const MAX_AGE = 10 * 60 * 1000;

export const SEVERITY = {
  Extreme: { label: 'Extreme Gefahr', rank: 4, cls: 'danger' },
  Severe: { label: 'Gefahr', rank: 3, cls: 'danger' },
  Moderate: { label: 'Warnung', rank: 2, cls: 'warn' },
  Minor: { label: 'Information', rank: 1, cls: 'info' },
  Unknown: { label: 'Information', rank: 0, cls: 'info' },
};

export const PROVIDER = {
  MOWAS: 'Bevölkerungsschutz (MoWaS)', KATWARN: 'KATWARN', BIWAPP: 'BIWAPP',
  DWD: 'Deutscher Wetterdienst', LHP: 'Hochwasserzentralen', POLICE: 'Polizei',
};

export const sev = s => SEVERITY[s] || SEVERITY.Unknown;
export const arsOf = kgs => kgs + '0000000';
export const kreisName = kgs => (KREISE.find(k => k[0] === kgs) || [kgs, kgs])[1];

export function searchKreise(q) {
  const n = q.trim().toLowerCase();
  if (n.length < 2) return [];
  return KREISE.filter(k => (k[1] + ' ' + k[2]).toLowerCase().includes(n)).slice(0, 25);
}

// ---------- Abruf ----------
let reqId = 0;
export function nativeGet(url, ms = 20000) {
  return new Promise((resolve, reject) => {
    const id = 'h' + (++reqId);
    const t = setTimeout(() => { window.removeEventListener('wurzelwerk-native', fn); reject(new Error('Zeitüberschreitung')); }, ms);
    function fn(e) {
      const d = e.detail;
      if (!d || d.type !== 'http' || d.id !== id) return;
      clearTimeout(t);
      window.removeEventListener('wurzelwerk-native', fn);
      if (d.ok) resolve(d.body); else reject(new Error('HTTP ' + d.status));
    }
    window.addEventListener('wurzelwerk-native', fn);
    native.httpGet(id, url);
  });
}

export async function fetchText(url, ms = 12000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.text();
  } finally {
    clearTimeout(t);
  }
}

// Im Browser zuerst direkt bei der Behörde anfragen. Erlaubt deren Server das nicht (CORS), holt
// api/abruf.php auf dem eigenen Webspace die Antwort. Die Adresse steht im POST-Text statt in der
// URL, damit gewählte Kreise und Pegel nicht im Server-Protokoll landen.
const RELAY = './api/abruf.php';
const RELAY_DAYS = 7;

async function viaRelay(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(RELAY, { method: 'POST', body: new URLSearchParams({ url }), signal: ctrl.signal, cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.text();
  } finally {
    clearTimeout(t);
  }
}

export async function getText(url) {
  if (isNative) return nativeGet(url);
  const key = 'ww-relay:' + new URL(url).host;
  let since = 0;
  try { since = +localStorage.getItem(key) || 0; } catch { /* egal */ }
  if (Date.now() - since < RELAY_DAYS * 864e5) return viaRelay(url);
  try {
    return await fetchText(url);
  } catch (e) {
    if (!(e instanceof TypeError)) throw e; // TypeError = vom Browser blockiert oder kein Netz
    const text = await viaRelay(url);
    try { localStorage.setItem(key, Date.now()); } catch { /* voll */ }
    return text;
  }
}

async function getJSON(path) {
  return JSON.parse(await getText(API + path));
}

// ---------- Zwischenspeicher ----------
const dashKey = kgs => 'ww-nina:' + kgs;
const warnKey = id => 'ww-nina-w:' + id;

export function cachedDashboard(kgs) {
  try { return JSON.parse(localStorage.getItem(dashKey(kgs))); } catch { return null; }
}
export function cachedWarning(id) {
  try { return JSON.parse(localStorage.getItem(warnKey(id))); } catch { return null; }
}
export const isStale = c => !c || Date.now() - c.at > MAX_AGE;

function simplify(item) {
  const d = (item.payload && item.payload.data) || {};
  return {
    id: item.id,
    headline: (item.i18nTitle && item.i18nTitle.de) || d.headline || 'Warnung',
    severity: d.severity || 'Unknown',
    msgType: d.msgType || 'Alert',
    provider: d.provider || '',
    sent: item.sent || '',
  };
}

export async function loadDashboard(kgs) {
  const data = await getJSON(`/dashboard/${arsOf(kgs)}.json`);
  const items = (Array.isArray(data) ? data : []).map(simplify)
    .sort((a, b) => sev(b.severity).rank - sev(a.severity).rank || String(b.sent).localeCompare(String(a.sent)));
  const c = { at: Date.now(), items };
  try { localStorage.setItem(dashKey(kgs), JSON.stringify(c)); } catch { /* voll */ }
  return c;
}

const stripHtml = s => String(s || '')
  .replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n\n').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/\n{3,}/g, '\n\n').trim();

export async function loadWarning(id) {
  const w = await getJSON(`/warnings/${encodeURIComponent(id)}.json`);
  const info = (w.info && w.info[0]) || {};
  const param = k => ((info.parameter || []).find(p => p.valueName === k) || {}).value;
  const d = {
    id,
    at: Date.now(),
    headline: info.headline || '',
    event: info.event || '',
    severity: info.severity || 'Unknown',
    sender: info.senderName || param('sender_langname') || '',
    description: stripHtml(info.description),
    instruction: stripHtml(info.instruction || param('instructionText')),
    onset: info.onset || info.effective || w.sent || '',
    expires: info.expires || '',
    web: info.web || '',
    areas: (info.area || []).map(a => a.areaDesc).filter(Boolean).join(', '),
    msgType: w.msgType || '',
  };
  try { localStorage.setItem(warnKey(id), JSON.stringify(d)); } catch { /* voll */ }
  return d;
}

// Alle aktuell gespeicherten Warnungen der gewählten Regionen (ohne Doppelte)
export function currentWarnings(s) {
  const seen = new Set();
  const out = [];
  for (const r of (s.settings.warnRegions || [])) {
    const c = cachedDashboard(r);
    for (const w of (c ? c.items : [])) {
      if (seen.has(w.id)) continue;
      seen.add(w.id);
      out.push({ ...w, region: r });
    }
  }
  return out.sort((a, b) => sev(b.severity).rank - sev(a.severity).rank);
}

export function fmtTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d)) return '';
  return d.toLocaleString(LOCALE, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' Uhr';
}
