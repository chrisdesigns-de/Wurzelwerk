// Manuelle Update-Prüfung für die Einstellungen
import { APP } from './config.js';

// Fragt die aktuelle Versionsnummer direkt vom Server ab (am Cache vorbei)
async function serverVersion() {
  const res = await fetch(`./js/config.js?t=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error('offline');
  const m = (await res.text()).match(/version:\s*'([^']+)'/);
  return m ? m[1] : null;
}

// Leert alle Caches der App und lädt neu. Die Daten (Vorrat, Listen …) bleiben erhalten,
// weil sie nicht im Cache, sondern im Speicher der App liegen.
export async function hardReload() {
  if ('caches' in window) {
    const keys = await caches.keys();
    await Promise.all(keys.map(k => caches.delete(k)));
  }
  if ('serviceWorker' in navigator) {
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(regs.map(r => r.unregister()));
  }
  location.reload();
}

export async function checkForUpdate() {
  if (!navigator.onLine) return { status: 'offline' };
  let latest;
  try { latest = await serverVersion(); } catch { return { status: 'offline' }; }
  if ('serviceWorker' in navigator) {
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg) await reg.update().catch(() => {});
  }
  if (latest && latest !== APP.version) return { status: 'update', current: APP.version, latest };
  return { status: 'current', current: APP.version };
}
