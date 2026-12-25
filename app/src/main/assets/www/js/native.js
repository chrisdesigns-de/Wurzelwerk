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

// Datei speichern: im Browser als Download, in der Android-App und auf dem iPhone über das
// Teilen-Menü (Downloads funktionieren in iPhone-Web-Apps nicht zuverlässig).
export async function saveFile(name, mime, content) {
  if (native) { native.saveFile(name, mime, content); return; }
  const blob = new Blob([content], { type: mime });
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
    const file = new File([blob], name, { type: mime });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if (e.name === 'AbortError') return;
        // Nach längerem Rechnen verlangt Safari einen neuen Fingertipp
        if (e.name === 'NotAllowedError' && await askShare(file)) return;
      }
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

async function askShare(file) {
  const { openDialog } = await import('./ui.js');
  return new Promise(resolve => {
    openDialog({
      title: 'Datei ist fertig', submit: 'Datei speichern',
      body: '<p>Tippe auf „Datei speichern“ und wähle dann „In Dateien sichern“.</p>',
      onSubmit: () => { navigator.share({ files: [file] }).then(() => resolve(true), e => resolve(e.name === 'AbortError')); },
      onOpen: dlg => dlg.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => resolve(true))),
    });
  });
}
