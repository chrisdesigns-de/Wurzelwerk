import { PRUEF_VORLAGEN } from './data/templates.js';
import { sanitizeState } from './sanitize.js';

const KEY = 'vorsorge-app';
const VERSION = 1;

export function uid() {
  if (globalThis.crypto && crypto.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}

function defaults() {
  return {
    version: VERSION,
    household: { adults: 2, kids: 0, days: 10 },
    vorrat: [],
    rucksaecke: [],
    pruefungen: PRUEF_VORLAGEN.map(p => ({ id: uid(), name: p.name, days: p.days, last: null })),
    reisen: [],
    plan: { kontakte: [], felder: {}, aufgaben: [], gesundheit: '' },
    kinder: { sterne: 0, missionen: {}, quizBest: 0, quizRekorde: {}, spielBest: 0 },
    settings: { lang: 'de', onboarded: false, supportHidden: false, recommendDone: false, supportShownAt: null, notify: false, productLookup: false, warnRegions: [], warnLevel: 'Moderate',
      notifyVorrat: true, notifyPruef: true, notifyReise: true, notifyPegel: true, notifyTourRoute: true,
      pegel: [], radioLand: null, radioEigene: [] },
    produkte: {},
  };
}

function migrate(s) {
  const d = defaults();
  // fehlende Schlüssel ergänzen, ohne vorhandene Daten zu überschreiben
  for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k];
  for (const k of ['household', 'plan', 'kinder', 'settings']) {
    for (const kk of Object.keys(d[k])) if (s[k][kk] === undefined) s[k][kk] = d[k][kk];
  }
  s.version = VERSION;
  return s;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return migrate(sanitizeState(JSON.parse(raw)));
  } catch (e) {
    console.warn('Daten konnten nicht geladen werden', e);
  }
  return defaults();
}

const listeners = new Set();

export const store = {
  state: load(),
  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.state));
    } catch (e) {
      console.warn('Speichern fehlgeschlagen', e);
    }
    listeners.forEach(fn => fn(this.state));
  },
  update(fn) {
    fn(this.state);
    this.save();
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  exportJSON() {
    return JSON.stringify({ app: 'vorsorge-app', exportedAt: new Date().toISOString(), data: this.state }, null, 2);
  },
  importJSON(text) {
    const parsed = JSON.parse(text);
    const data = parsed && parsed.data ? parsed.data : parsed;
    if (!data || typeof data !== 'object' || !('household' in data)) {
      throw new Error('Die Datei enthält keine Daten dieser App.');
    }
    this.state = migrate(sanitizeState(data));
    this.save();
  },
  reset() {
    this.state = defaults();
    this.save();
  },
};

// Browser bitten, die Daten nicht automatisch zu löschen
if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist().catch(() => {});
}
