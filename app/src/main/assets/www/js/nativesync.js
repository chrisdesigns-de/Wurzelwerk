// Überträgt Daten an die Android-App: Widget-Übersicht und Einstellungen für NINA-Warnungen.
import { native } from './native.js';
import { overall, vorratStatus, rucksackStatus, pruefStatus, nextTrip } from './calc.js';
import { kreisName } from './nina.js';
import { tr, LANG } from './i18n.js';

let lastWidget = '';
let lastWarn = '';
let lastPrefs = '';
let lastPegel = '';

export function widgetData(s) {
  const v = vorratStatus(s);
  const r = rucksackStatus(s);
  const c = pruefStatus(s);
  const trip = nextTrip(s);
  const next = [];
  for (const p of c.list.slice(0, 2)) next.push({ title: tr(p.name), date: p.due, kind: 'pruef' });
  for (const i of v.expiring.slice(0, 2)) next.push({ title: tr(i.name + ' läuft ab'), date: i.mhd, kind: 'vorrat' });
  if (trip && trip.start) next.push({ title: tr('Reise: ') + trip.name, date: trip.start, kind: 'reise' });
  next.sort((a, b) => String(a.date).localeCompare(String(b.date)));
  return {
    total: Math.round(overall(s)),
    vorrat: Math.round(v.pct),
    waterDays: Math.round(v.waterDays * 10) / 10,
    days: v.days,
    rucksack: Math.round(r.pct),
    next: next.slice(0, 3),
    onboarded: !!s.settings.onboarded,
  };
}

let langSent = false;
export function syncNative(s) {
  if (!native) return;
  try {
    if (native.setLanguage && !langSent) { langSent = true; native.setLanguage(LANG); }
    if (native.setWidgetData) {
      const w = JSON.stringify(widgetData(s));
      if (w !== lastWidget) { lastWidget = w; native.setWidgetData(w); }
    }
    if (native.setNotifyPrefs) {
      const p = JSON.stringify({ tourRoute: s.settings.notifyTourRoute !== false, pegel: s.settings.notifyPegel !== false });
      if (p !== lastPrefs) { lastPrefs = p; native.setNotifyPrefs(p); }
    }
    if (native.setPegelConfig) {
      const p = JSON.stringify({ stations: (s.settings.pegel || []).map(x => ({ uuid: x.uuid, name: x.name, water: x.water, limit: x.limit })) });
      if (p !== lastPegel) { lastPegel = p; native.setPegelConfig(p); }
    }
    if (native.setWarnConfig) {
      const regions = (s.settings.warnRegions || []).map(k => ({ kgs: k, name: kreisName(k) }));
      const c = JSON.stringify({ regions, level: s.settings.warnLevel || 'Moderate' });
      if (c !== lastWarn) { lastWarn = c; native.setWarnConfig(c); }
    }
  } catch (e) {
    console.warn('Übertragung an die App fehlgeschlagen', e);
  }
}
