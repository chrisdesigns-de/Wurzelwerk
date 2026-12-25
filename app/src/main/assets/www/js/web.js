// Besonderheiten der Web-App (app.wurzelwerk-app.de), vor allem auf dem iPhone.
// In der Android-App ist davon nichts aktiv.
import { isNative } from './native.js';
import { icon } from './ui.js';

export const isIOS = !isNative && (/iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)); // iPad meldet sich als Mac
const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

/** iPhone/iPad, aber noch nicht über das Symbol auf dem Home-Bildschirm geöffnet */
export const needsInstall = isIOS && !standalone;

export function installSteps() {
  const li = (ic, t, m) => `<li><span class="welcome-ic">${icon(ic, 20)}</span><span><strong>${t}</strong><br><span class="small muted">${m}</span></span></li>`;
  return `<ul class="welcome-list">
    ${li('compass', 'In Safari öffnen', 'Aus Instagram oder WhatsApp heraus klappt die Installation nicht. Öffne die Seite dann zuerst in Safari.')}
    ${li('share', 'Auf „Teilen“ tippen', 'Das Quadrat mit dem Pfeil nach oben. Siehst du es nicht, tippe zuerst auf die drei Punkte.')}
    ${li('plus', '„Zum Home-Bildschirm“ wählen', 'Eventuell musst du nach unten scrollen. Lass „Als Web-App öffnen“ eingeschaltet, falls es angezeigt wird.')}
    ${li('check', 'Wurzelwerk über das neue Symbol starten', 'Einmal mit Internet öffnen. Danach funktioniert die App auch ohne Netz.')}
  </ul>`;
}

/** Deutlicher Hinweis: keine Warnungen im Hintergrund */
export function ninaNote() {
  if (isNative) return '';
  const url = isIOS ? 'https://apps.apple.com/de/app/id949360949' : 'https://www.bbk.bund.de/DE/Warnung-Vorsorge/Warn-App-NINA/warn-app-nina_node.html';
  return `<section class="card warn">
    <h2>Keine Warnung im Hintergrund</h2>
    <p class="small" style="margin-top:6px">Diese Web-App zeigt Warnungen nur, solange du sie geöffnet hast. Installiere zusätzlich die kostenlose Warn-App NINA des Bundes, damit dich Warnungen immer erreichen.</p>
    <a class="btn small" style="margin-top:10px" href="${url}" target="_blank" rel="noopener">${icon('download', 16)} Warn-App NINA laden</a>
  </section>`;
}
