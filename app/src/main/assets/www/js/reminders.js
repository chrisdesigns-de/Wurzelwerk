// Erinnerungen: Benachrichtigungen und Kalender-Export (.ics)
import { today } from './store.js';
import { addDays, fmtDate, daysUntil } from './ui.js';
import { pruefStatus } from './calc.js';
import { native, waitForNative } from './native.js';
import { isIOS } from './web.js';
import { tr } from './i18n.js';

// ---------- kleiner IndexedDB-Speicher, den auch der Service Worker lesen kann ----------
function idb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('wurzelwerk', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function kvSet(key, val) {
  const db = await idb();
  return new Promise((res, rej) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put(val, key);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}
export async function kvGet(key) {
  const db = await idb();
  return new Promise((res, rej) => {
    const r = db.transaction('kv').objectStore('kv').get(key);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

// ---------- Was steht wann an? ----------
export function schedule(s) {
  const out = [];
  for (const p of pruefStatus(s).list) {
    out.push({ key: `p:${p.id}:${p.due}`, date: p.due, title: tr(p.name), body: tr(p.last ? `Fällig seit ${fmtDate(p.due)}` : 'Noch nie erledigt') });
  }
  for (const v of s.vorrat) {
    if (!v.mhd) continue;
    out.push({ key: `v:${v.id}:${v.mhd}`, date: addDays(v.mhd, -7), title: tr(`${v.name} läuft bald ab`), body: tr(`Haltbar bis ${fmtDate(v.mhd)} – verbrauchen und nachkaufen`) });
  }
  for (const r of s.reisen) {
    if (!r.start || !r.items.some(i => !i.done)) continue;
    const open = r.items.filter(i => !i.done).length;
    out.push({ key: `r:${r.id}:${r.start}`, date: addDays(r.start, -3), title: tr(`Reise „${r.name}“ beginnt bald`), body: tr(`Noch ${open} Dinge zu packen`) });
  }
  return out;
}

// Nur die Arten, die in den Einstellungen eingeschaltet sind
export function notifySchedule(s) {
  const st = s.settings;
  const on = { p: st.notifyPruef !== false, v: st.notifyVorrat !== false, r: st.notifyReise !== false };
  return schedule(s).filter(e => on[e.key[0]]);
}

export function dueNow(s) {
  const t = today();
  return notifySchedule(s).filter(e => e.date <= t);
}

// ---------- Benachrichtigungen ----------
export function notifySupport() {
  if (native) return native.notificationStatus();
  if (isIOS) return 'none'; // iPhone: ohne Push-Server keine verlässlichen Erinnerungen
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return 'none';
  return Notification.permission; // 'default' | 'granted' | 'denied'
}

export async function enableNotifications() {
  if (native) {
    const st = native.notificationStatus();
    if (st === 'granted') return 'granted';
    native.requestNotifications();
    const res = await waitForNative('notify');
    return res ? res.status : 'default';
  }
  if (notifySupport() === 'none') return 'none';
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return perm;
  try {
    const reg = await navigator.serviceWorker.ready;
    if ('periodicSync' in reg) {
      const st = await navigator.permissions.query({ name: 'periodic-background-sync' }).catch(() => ({ state: 'denied' }));
      if (st.state === 'granted') await reg.periodicSync.register('ww-reminders', { minInterval: 12 * 60 * 60 * 1000 });
    }
  } catch { /* Hintergrund-Abfrage ist optional */ }
  return 'granted';
}

let syncTimer;
export function syncReminders(s) {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    if (native) {
      // Die Android-App prüft die Termine selbst im Hintergrund
      try { native.setSchedule(JSON.stringify({ enabled: !!s.settings.notify, items: notifySchedule(s) })); } catch { /* ältere App-Version */ }
      return;
    }
    try {
      await kvSet('schedule', notifySchedule(s));
      await kvSet('enabled', !!s.settings.notify);
      if (s.settings.notify) await notifyDue();
    } catch { /* ohne IndexedDB keine Benachrichtigungen */ }
  }, 800);
}

// Zeigt fällige Erinnerungen, die noch nicht gemeldet wurden. Wird auch vom Service Worker genutzt.
export async function notifyDue() {
  if (notifySupport() !== 'granted') return;
  const reg = await navigator.serviceWorker.ready;
  const sched = (await kvGet('schedule')) || [];
  const sent = (await kvGet('sent')) || {};
  const t = today();
  const fresh = sched.filter(e => e.date <= t && !sent[e.key]);
  if (!fresh.length) return;
  if (fresh.length > 3) {
    await reg.showNotification('Wurzelwerk', { body: tr(`${fresh.length} Dinge stehen an: ${fresh.slice(0, 3).map(e => e.title).join(', ')} …`), icon: 'icons/icon-192.png', tag: 'ww-sammel', data: { url: './#/start' } });
  } else {
    for (const e of fresh) {
      await reg.showNotification(e.title, { body: e.body, icon: 'icons/icon-192.png', tag: e.key, data: { url: './#/start' } });
    }
  }
  fresh.forEach(e => { sent[e.key] = t; });
  await kvSet('sent', sent);
}

// ---------- Kalender-Export ----------
const icsEsc = v => String(v).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const icsDate = iso => iso.replace(/-/g, '');

function fold(line) {
  const out = [];
  let rest = line;
  while (rest.length > 74) { out.push(rest.slice(0, 74)); rest = ' ' + rest.slice(74); }
  out.push(rest);
  return out.join('\r\n');
}

export function buildICS(s) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const ev = [];
  const add = ({ uid, date, title, desc, rrule }) => {
    const end = addDays(date, 1);
    ev.push([
      'BEGIN:VEVENT',
      `UID:${uid}@wurzelwerk`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${icsDate(date)}`,
      `DTEND;VALUE=DATE:${icsDate(end)}`,
      `SUMMARY:${icsEsc(title)}`,
      desc ? `DESCRIPTION:${icsEsc(desc)}` : null,
      rrule ? `RRULE:${rrule}` : null,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(title)}`, 'TRIGGER:PT9H', 'END:VALARM',
      'END:VEVENT',
    ].filter(Boolean).map(fold).join('\r\n'));
  };
  const t = today();
  for (const p of pruefStatus(s).list) {
    add({ uid: 'p-' + p.id, date: p.due < t ? t : p.due, title: tr(`Vorsorge: ${p.name}`), desc: tr(`Wiederholt sich alle ${p.days} Tage.`), rrule: `FREQ=DAILY;INTERVAL=${p.days}` });
  }
  for (const v of s.vorrat) {
    if (!v.mhd || daysUntil(v.mhd) < 0) continue;
    const d = addDays(v.mhd, -7);
    add({ uid: 'v-' + v.id, date: d < t ? t : d, title: tr(`Notvorrat: ${v.name} läuft ab`), desc: tr(`Haltbar bis ${fmtDate(v.mhd)}. Verbrauchen und nachkaufen.`) });
  }
  for (const r of s.reisen) {
    if (!r.start || daysUntil(r.start) < 0) continue;
    const d = addDays(r.start, -3);
    add({ uid: 'r-' + r.id, date: d < t ? t : d, title: tr(`Packliste prüfen: ${r.name}`), desc: tr(`Die Reise beginnt am ${fmtDate(r.start)}.`) });
  }
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//chrisdesigns//Wurzelwerk//DE', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Wurzelwerk Vorsorge', ...ev, 'END:VCALENDAR'].join('\r\n') + '\r\n';
}
