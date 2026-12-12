// Brücke zur Android-App. In der Android-App stellt die App das Objekt
// window.WurzelwerkNative bereit; im Browser ist es nicht vorhanden.
export const native = typeof window !== 'undefined' && window.WurzelwerkNative ? window.WurzelwerkNative : null;
export const isNative = !!native;

// Antworten der App (z. B. auf Berechtigungsanfragen) kommen als Ereignis
export function waitForNative(type, ms = 60000) {
  return new Promise(resolve => {
    const t = setTimeout(() => { window.removeEventListener('wurzelwerk-native', fn); resolve(null); }, ms);
    function fn(e) {
      if (!e.detail || e.detail.type !== type) return;
      clearTimeout(t);
      window.removeEventListener('wurzelwerk-native', fn);
      resolve(e.detail);
    }
    window.addEventListener('wurzelwerk-native', fn);
  });
}

// Datei speichern: im Browser als Download, in der App über das Teilen-Menü
export function saveFile(name, mime, content) {
  if (native) { native.saveFile(name, mime, content); return; }
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
