// Bereinigt Daten aus Datensicherungen, geteilten Links und dem Speicher, bevor die App sie nutzt.
// Schützt vor manipulierten Dateien/Links (z. B. Schadcode in IDs) und kaputten Datentypen.

const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;
const DATE = /^\d{4}-\d{2}-\d{2}([T ][0-9:.+\-Z]{0,30})?$/;
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const NUMERIC = new Set(['adults', 'kids', 'days', 'g', 'qty', 'menge', 'amount', 'sterne', 'quizBest', 'spielBest', 'lat', 'lon', 'supportShownAt', 'personen', 'limit']);
const DATES = new Set(['mhd', 'last', 'start', 'end', 'date', 'datum', 'since']);
const MAX_STR = 20000;
const MAX_ARR = 5000;
const MAX_DEPTH = 8;

function newId() {
  if (globalThis.crypto && crypto.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

const isIdKey = k => k === 'id' || /^[a-z]{0,3}id$/i.test(k);

function clean(v, key, depth) {
  if (depth > MAX_DEPTH) return null;
  if (isIdKey(key)) return typeof v === 'string' && SAFE_ID.test(v) ? v : (v == null ? v : newId());
  if (NUMERIC.has(key)) {
    if (v === null || v === undefined || v === '') return v === '' ? null : v;
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }
  if (DATES.has(key)) {
    if (v === null || v === undefined || v === '') return v ?? null;
    return typeof v === 'string' && DATE.test(v) ? v : null;
  }
  if (v === null || typeof v === 'boolean') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'string') return v.length > MAX_STR ? v.slice(0, MAX_STR) : v;
  if (Array.isArray(v)) return v.slice(0, MAX_ARR).map(x => clean(x, '', depth + 1)).filter(x => x !== undefined);
  if (typeof v === 'object') {
    const out = {};
    for (const [k, x] of Object.entries(v)) {
      if (BAD_KEYS.has(k) || k.length > 200) continue;
      const c = clean(x, k, depth + 1);
      if (c !== undefined) out[k] = c;
    }
    return out;
  }
  return undefined; // Funktionen o. Ä. verwerfen
}

/** Bereinigt einen beliebigen Datenbaum (z. B. geteilte Liste). */
export function sanitizeValue(v) {
  return clean(v, '', 0);
}

/** Bereinigt den kompletten App-Zustand. */
export function sanitizeState(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return {};
  const out = clean(s, '', 0);
  // Listen müssen Listen sein
  for (const k of ['vorrat', 'rucksaecke', 'pruefungen', 'reisen']) {
    if (out[k] !== undefined && !Array.isArray(out[k])) delete out[k];
    if (Array.isArray(out[k])) out[k] = out[k].filter(x => x && typeof x === 'object' && !Array.isArray(x));
  }
  for (const k of ['household', 'plan', 'kinder', 'settings', 'produkte']) {
    if (out[k] !== undefined && (typeof out[k] !== 'object' || out[k] === null || Array.isArray(out[k]))) delete out[k];
  }
  for (const list of ['rucksaecke', 'reisen']) {
    for (const x of out[list] || []) if (!Array.isArray(x.items)) x.items = [];
  }
  if (out.household) {
    const h = out.household, clamp = (v, a, b, d) => (Number.isFinite(v) ? Math.min(b, Math.max(a, Math.round(v))) : d);
    h.adults = clamp(h.adults, 1, 30, 2); h.kids = clamp(h.kids, 0, 30, 0); h.days = clamp(h.days, 1, 365, 10);
  }
  if (out.plan) {
    for (const k of ['kontakte', 'aufgaben']) if (!Array.isArray(out.plan[k])) out.plan[k] = [];
    if (!out.plan.felder || typeof out.plan.felder !== 'object' || Array.isArray(out.plan.felder)) out.plan.felder = {};
  }
  if (out.kinder && (typeof out.kinder.missionen !== 'object' || out.kinder.missionen === null)) out.kinder.missionen = {};
  if (out.kinder) {
    const r = out.kinder.quizRekorde, ok = {};
    if (r && typeof r === 'object' && !Array.isArray(r)) for (const [k, v] of Object.entries(r)) if (/^[a-z]{2,20}$/.test(k) && Number.isFinite(v) && v >= 0 && v <= 50) ok[k] = Math.floor(v);
    out.kinder.quizRekorde = ok;
  }
  if (out.settings) {
    const st = out.settings;
    st.warnRegions = Array.isArray(st.warnRegions) ? st.warnRegions.filter(r => typeof r === 'string' && /^\d{5}$/.test(r)).slice(0, 20) : [];
    if (!['Minor', 'Moderate', 'Severe', 'off'].includes(st.warnLevel)) st.warnLevel = 'Moderate';
    if (st.lang !== undefined && st.lang !== 'de' && st.lang !== 'en') st.lang = 'de';
    if (st.recommendDone !== undefined && typeof st.recommendDone !== 'boolean') st.recommendDone = false;
    for (const k of ['notifyVorrat', 'notifyPruef', 'notifyReise', 'notifyPegel', 'notifyTourRoute']) if (st[k] !== undefined && typeof st[k] !== 'boolean') st[k] = true;
    st.pegel = Array.isArray(st.pegel) ? st.pegel.filter(p => p && typeof p === 'object' && typeof p.uuid === 'string' && /^[0-9a-f-]{36}$/.test(p.uuid)).slice(0, 10)
      .map(p => ({ uuid: p.uuid, name: String(p.name || '').slice(0, 80), water: String(p.water || '').slice(0, 80), limit: Number.isFinite(p.limit) && p.limit > 0 && p.limit < 5000 ? Math.round(p.limit) : null })) : [];
    st.radioEigene = Array.isArray(st.radioEigene) ? st.radioEigene.filter(e => e && typeof e === 'object' && /^\d{2,3},\d$/.test(String(e.freq))).slice(0, 20)
      .map(e => ({ name: String(e.name || 'Sender').slice(0, 40), freq: String(e.freq), note: String(e.note || '').slice(0, 60) })) : [];
    if (st.radioLand != null && !/^(0[1-9]|1[0-6])$/.test(String(st.radioLand))) st.radioLand = null;
    if (st.wetterOrt && (typeof st.wetterOrt !== 'object' || !Number.isFinite(st.wetterOrt.lat) || !Number.isFinite(st.wetterOrt.lon))) st.wetterOrt = null;
  }
  return out;
}
