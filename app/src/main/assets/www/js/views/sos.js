import { store } from '../store.js';
import { icon, esc, header, shareText, toast, hubTile, openDialog } from '../ui.js';
import { fmtUTM, fmtMGRS } from '../utm.js';
import { native } from '../native.js';
import { isIOS } from '../web.js';
import * as rescue from '../rescue.js';
import { setTarget, dirText, distText } from './kompass.js';
import { LOCALE } from '../i18n.js';

function rescuePoints() {
  if (!pos) return null;
  if (!native) return rescue.nearest(pos.lat, pos.lon);
  if (!native.nearestRescue) return null;
  try { return JSON.parse(native.nearestRescue(pos.lat, pos.lon) || 'null'); } catch { return null; }
}

function rescueCard() {
  if (native && !native.rescueStatus) return '';
  let st = {};
  if (native) { try { st = JSON.parse(native.rescueStatus()); } catch { /* alt */ } }
  else if (rescue.status()) st = { ...rescue.status(), installed: true };
  if (!st.installed) {
    return `<section class="card">
      <h2>Rettungspunkte im Wald</h2>
      <p class="small muted" style="margin-top:6px">Rettungspunkte sind nummerierte Schilder an Waldwegen, die der Rettungsdienst kennt. Lade sie einmal herunter (ca. 6 MB), dann zeigt die App hier offline den nächsten Punkt.</p>
      <button class="btn block" style="margin-top:10px" data-act="rescueDownload" ${rescueBusy ? 'disabled' : ''}>${icon('download', 18)} ${rescueBusy || 'Rettungspunkte laden'}</button>
    </section>`;
  }
  if (!pos) {
    return `<section class="card"><h2>Rettungspunkte im Wald</h2><p class="small muted" style="margin-top:6px">Ermittle deinen Standort, dann erscheint hier der nächste Rettungspunkt.</p></section>`;
  }
  const list = rescuePoints() || [];
  if (!list.length) return `<section class="card"><h2>Rettungspunkte im Wald</h2><p class="small muted" style="margin-top:6px">Im Umkreis von 30 km gibt es keinen Rettungspunkt.</p></section>`;
  const [n, ...more] = list;
  return `<section class="card">
    <h2>Nächster Rettungspunkt</h2>
    <div class="rp-box" style="margin-top:10px">
      <span class="rp-sign">${esc(n.name)}</span>
      <span class="grow"><span class="title" style="font-size:18px;font-weight:700">${distText(n.dist)} Richtung ${dirText(n.bearing)}</span><br>
      <span class="small muted">${esc(n.desc || '')}</span></span>
    </div>
    <p class="small" style="margin-top:10px">Am Notruf sagen: <strong>„Ich bin am Rettungspunkt ${esc(n.name)}“</strong> – oder wie weit du davon entfernt bist.</p>
    ${more.length ? `<p class="small muted" style="margin-top:8px">Weitere: ${more.map(m => `${esc(m.name)} (${distText(m.dist)} ${dirText(m.bearing)})`).join(' · ')}</p>` : ''}
    <div class="btn-row" style="margin-top:10px">${native ? `<button class="btn small" data-act="rescueMap">${icon('pin', 16)} Auf der Karte</button>`
      : `<button class="btn small" data-act="rescueGuide">${icon('compass', 16)} Hinführen</button><a class="btn small" href="${esc(mapLink(n))}" target="_blank" rel="noopener">${icon('pin', 16)} Karten-App</a>`}</div>
    ${rescueNewer ? `<button class="btn small" style="margin-top:8px" data-act="rescueDownload" ${rescueBusy ? 'disabled' : ''}>${icon('refresh', 16)} ${rescueBusy || 'Neue Ausgabe laden'}</button>` : ''}
    ${kwfCredit(st.version)}
  </section>`;
}

// Quellenvermerk mit den Links, die das KWF vorgibt
const kwfCredit = v => `<p class="small muted" style="margin-top:8px" data-no-tr>© <a href="${rescue.KWF_PAGE}" target="_blank" rel="noopener">KWF-Rettungspunkte ${esc(v || '')}</a>, <a href="${rescue.KWF_META}" target="_blank" rel="noopener">Datenurheber</a>, <a href="https://www.rettungspunkte-forst.de" target="_blank" rel="noopener">www.rettungspunkte-forst.de</a></p>`;

const mapLink = p => (isIOS ? `https://maps.apple.com/?ll=${p.lat},${p.lon}&q=${encodeURIComponent('Rettungspunkt ' + p.name)}`
  : `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=16/${p.lat}/${p.lon}`);

// Zustand nur im Speicher
let rescueBusy = '';   // Fortschrittstext beim Laden (Web-App)
let rescueNewer = null;
let pos = null;       // { lat, lon, acc, time }
let posError = '';
let locating = false;
let torch = null;     // MediaStreamTrack
let audio = null;     // { ctx, stop }
let overlay = null;

const refresh = () => window.dispatchEvent(new HashChangeEvent('hashchange'));

function fmtCoord(v, pos, neg) {
  return `${Math.abs(v).toFixed(5)}° ${v >= 0 ? pos : neg}`;
}

function posText() {
  if (!pos) return '';
  const osm = `https://www.openstreetmap.org/?mlat=${pos.lat.toFixed(5)}&mlon=${pos.lon.toFixed(5)}#map=17/${pos.lat.toFixed(5)}/${pos.lon.toFixed(5)}`;
  const rp = (rescuePoints() || [])[0];
  return `Mein Standort: ${pos.lat.toFixed(5)}, ${pos.lon.toFixed(5)} (Genauigkeit ca. ${Math.round(pos.acc)} m, ${pos.time})\nUTM: ${fmtUTM(pos.lat, pos.lon)}\nMGRS: ${fmtMGRS(pos.lat, pos.lon)}`
    + (rp ? `\nNächster Rettungspunkt: ${rp.name} (${distText(rp.dist)} ${dirText(rp.bearing)})` : '') + `\n${osm}`;
}

// --- Morse-SOS: ··· ––– ··· ---
const UNIT = 180;
function sosPattern() {
  const dot = [1, 1], dash = [3, 1];
  const seq = [dot, dot, dot, dash, dash, dash, dot, dot, dot];
  const out = [];
  seq.forEach((s, i) => {
    out.push([true, s[0] * UNIT]);
    out.push([false, (i === 2 || i === 5 ? 3 : i === 8 ? 7 : 1) * UNIT]);
  });
  return out;
}

function startSignal({ sound, light }) {
  stopSignal();
  const pattern = sosPattern();
  let ctx = null, osc = null, gain = null;
  if (sound) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      ctx = new AC();
      osc = ctx.createOscillator();
      gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 2200;
      gain.gain.value = 0;
      osc.connect(gain).connect(ctx.destination);
      osc.start();
    }
  }
  if (light) showOverlay('#000', 'Lichtsignal läuft – zum Beenden tippen');
  let i = 0, timer = null, running = true;
  const step = () => {
    if (!running) return;
    const [on, ms] = pattern[i % pattern.length];
    if (gain && ctx) gain.gain.setValueAtTime(on ? 0.6 : 0, ctx.currentTime);
    if (light && overlay) overlay.style.background = on ? '#fff' : '#000';
    i++;
    timer = setTimeout(step, ms);
  };
  step();
  audio = {
    stop() {
      running = false;
      clearTimeout(timer);
      if (osc) { try { osc.stop(); } catch {} }
      if (ctx) ctx.close();
    },
  };
}

function stopSignal() {
  if (audio) { audio.stop(); audio = null; }
  hideOverlay();
}

let wakeLock = null;
function showOverlay(bg, hint) {
  hideOverlay();
  overlay = document.createElement('button');
  overlay.className = 'sos-overlay';
  overlay.style.background = bg;
  overlay.setAttribute('aria-label', hint);
  overlay.innerHTML = `<span>${esc(hint)}</span>`;
  overlay.addEventListener('click', () => { stopSignal(); refresh(); });
  document.body.appendChild(overlay);
  if (navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { wakeLock = l; }).catch(() => {});
}

function hideOverlay() {
  if (overlay) { overlay.remove(); overlay = null; }
  if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
}

async function torchOn() {
  if (window.WurzelwerkNative) { const ok = window.WurzelwerkNative.torch(true); if (ok) torch = { stop: () => window.WurzelwerkNative.torch(false) }; return ok; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return false;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } });
    const track = stream.getVideoTracks()[0];
    const caps = track.getCapabilities ? track.getCapabilities() : {};
    if (!caps.torch) { track.stop(); return false; }
    await track.applyConstraints({ advanced: [{ torch: true }] });
    torch = track;
    return true;
  } catch {
    return false;
  }
}

function torchOff() {
  if (torch) { torch.stop(); torch = null; }
}

async function loadRescue() {
  if (rescueBusy) return;
  const show = t => { rescueBusy = t; refresh(); };
  show('Wird geladen …');
  try {
    await rescue.download(show);
    rescueNewer = null;
    toast('Rettungspunkte gespeichert');
  } catch (e) {
    toast(/^(Die|In) /.test(e.message || '') ? e.message : 'Die Rettungspunkte konnten nicht geladen werden.');
  }
  show('');
}

let rescueReady = false;
export default {
  mounted() {
    if (native || rescueReady) return;
    rescueReady = true;
    rescue.load().then(async m => {
      if (!m) return;
      if (location.hash === '#/sos') refresh();
      rescueNewer = await rescue.newerVersion();
      if (rescueNewer && location.hash === '#/sos') refresh();
    });
  },

  render() {
    const p = store.state.plan;
    const kontakte = p.kontakte.filter(k => k.tel);
    return `
      ${header('Notfall', { back: '#/start', sub: 'SOS' })}

      <a class="sos-call" href="tel:112">${icon('phone', 28)}<span><strong>112 anrufen</strong><small>Feuerwehr und Rettungsdienst</small></span></a>
      <a class="btn block" href="tel:110" style="margin-top:10px">${icon('phone', 18)} Polizei 110</a>

      <section class="card">
        <div class="card-head"><h2>Mein Standort</h2>
          <button class="btn small" data-act="locate" ${locating ? 'disabled' : ''}>${icon('pin', 16)} ${pos ? 'Aktualisieren' : 'Ermitteln'}</button></div>
        ${locating ? `<p class="small muted">Standort wird ermittelt … Das kann draußen bis zu einer Minute dauern.</p>` : ''}
        ${pos ? `
          <p class="coords">${fmtCoord(pos.lat, 'N', 'S')}<br>${fmtCoord(pos.lon, 'O', 'W')}</p>
          <p class="small muted">Dezimal: ${pos.lat.toFixed(5)}, ${pos.lon.toFixed(5)} · Genauigkeit ca. ${Math.round(pos.acc)} m · ${esc(pos.time)}</p>
          <p class="small" style="margin-top:8px">UTM: <span class="utm">${fmtUTM(pos.lat, pos.lon)}</span><br>MGRS: <span class="utm">${fmtMGRS(pos.lat, pos.lon)}</span></p>
          <p class="small muted">Rettungsdienst, Bergwacht und Feuerwehr arbeiten oft mit UTM bzw. MGRS (UTMREF).</p>
          <div class="btn-row" style="margin-top:12px">
            <button class="btn primary" data-act="sharePos">${icon('share', 18)} Senden</button>
            <button class="btn" data-act="copyPos">Kopieren</button>
          </div>` : (!locating ? `<p class="small muted">${esc(posError || 'GPS funktioniert auch ohne Internet. Lies die Koordinaten am Notruf vor, wenn du nicht weißt, wo du bist.')}</p>` : '')}
      </section>

      ${rescueCard()}

      <div class="hub-grid" style="margin-bottom:12px">
        ${hubTile({ href: '#/radio/sos', icon: 'radio', tone: 'teal', title: 'Notfallradio', meta: 'Durchsagen bei Stromausfall' })}
        ${hubTile({ href: '#/blackout', icon: 'bolt', tone: 'amber', title: 'Blackout-Modus', meta: 'Stromausfall-Checkliste' })}
        ${hubTile({ href: '#/lage', icon: 'alert', tone: 'orange', title: 'Lage', meta: 'Warnungen, Pegel, Wetter' })}
        ${hubTile({ href: '#/wissen', icon: 'book', tone: 'green', title: 'Was tun?', meta: 'Ratgeber für Notfälle' })}
      </div>

      ${native && native.openCompass ? `<section class="card">
        <h2>Orientierung</h2>
        <div class="grid-2" style="margin-top:12px">
          <button class="btn" data-act="compass">${icon('compass', 18)} Kompass</button>
          <button class="btn" data-act="points">${icon('pin', 18)} Punkte &amp; Hinführen</button>
        </div>
        <p class="small muted" style="margin-top:10px">Kompass mit Peilung und Navigation zu gemerkten Punkten – funktioniert ohne Internet.</p>
      </section>` : ''}

      <section class="card">
        <h2>Licht & Signal</h2>
        <div class="grid-2" style="margin-top:12px">
          <button class="btn ${torch ? 'primary' : ''}" data-act="torch">${icon('light', 18)} ${torch ? 'Lampe aus' : 'Taschenlampe'}</button>
          <button class="btn" data-act="screenLight">${icon('sun', 18)} Bildschirmlicht</button>
          <button class="btn" data-act="sosSound">${icon('speaker', 18)} SOS-Ton</button>
          <button class="btn" data-act="sosLight">${icon('bolt', 18)} SOS-Lichtsignal</button>
        </div>
        <p class="small muted" style="margin-top:10px">Das SOS-Signal (··· ––– ···) wiederholt sich, bis du auf den Bildschirm tippst. In den Bergen gilt außerdem das alpine Notsignal: sechs Zeichen pro Minute.</p>
      </section>

      <section class="card">
        <h2>Was sage ich am Notruf?</h2>
        <ol class="tips" style="margin-top:8px">
          <li><strong>Wo</strong> ist es passiert? Adresse oder Koordinaten</li>
          <li><strong>Was</strong> ist passiert?</li>
          <li><strong>Wie viele</strong> Menschen sind betroffen?</li>
          <li><strong>Welche</strong> Verletzungen gibt es?</li>
          <li><strong>Warten</strong> auf Rückfragen – nicht selbst auflegen</li>
        </ol>
      </section>

      ${kontakte.length ? `<h2 class="section-title">Notfallkontakte</h2>
        <div class="list">${kontakte.map(k => `<a class="row" href="tel:${esc(k.tel.replace(/[^\d+]/g, ''))}">
          <span class="lead">${icon('phone', 18)}</span><span class="grow"><span class="title">${esc(k.name)}</span><span class="meta">${esc([k.rolle, k.tel].filter(Boolean).join(' · '))}</span></span></a>`).join('')}</div>` :
        `<a class="card row" style="text-decoration:none" href="#/familie"><span class="lead">${icon('family', 18)}</span><span class="grow"><span class="title">Notfallkontakte eintragen</span><span class="meta">Dann erscheinen sie hier</span></span>${icon('chevron', 18)}</a>`}

      ${p.gesundheit.trim() ? `<section class="card warn"><p class="eyebrow" style="color:inherit">Gesundheit</p><p style="margin-top:6px;white-space:pre-line">${esc(p.gesundheit)}</p></section>` : ''}
    `;
  },

  actions: {
    locate() {
      if (!navigator.geolocation) { posError = 'Dieses Gerät kann den Standort nicht ermitteln.'; refresh(); return; }
      locating = true;
      posError = '';
      refresh();
      navigator.geolocation.getCurrentPosition(
        p => {
          locating = false;
          pos = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, time: new Date().toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' }) + ' Uhr' };
          refresh();
        },
        err => {
          locating = false;
          posError = err.code === 1 ? 'Der Zugriff auf den Standort wurde nicht erlaubt. Du kannst ihn in den Browser-Einstellungen freigeben.' : 'Der Standort konnte nicht ermittelt werden. Geh nach draußen oder an ein Fenster und versuch es erneut.';
          refresh();
        },
        { enableHighAccuracy: true, timeout: 60000, maximumAge: 30000 }
      );
    },
    sharePos() { shareText('Mein Standort', posText()); },
    rescueDownload() {
      if (native) { native.openRescue(); return; }
      openDialog({
        title: 'Rettungspunkte laden?', submit: 'Laden',
        body: `<p class="small">Geladen werden die forstlichen Rettungspunkte des KWF (ca. 6 MB, am besten im WLAN). Danach funktionieren sie ohne Netz.</p>
          <p class="small" style="margin-top:8px">Die Punkte werden unverändert angezeigt (Lizenz CC BY-ND 4.0). KWF und Datenurheber haften nicht für Richtigkeit, Vollständigkeit oder Erreichbarkeit.</p>${kwfCredit('')}`,
        onSubmit() { loadRescue(); return true; },
      });
    },
    rescueGuide() {
      const n = (rescuePoints() || [])[0];
      if (n) { setTarget({ name: n.name, lat: n.lat, lon: n.lon }); location.hash = '#/kompass'; }
    },
    rescueMap() { native.openRescue(); },
    compass() { native.openCompass(); },
    points() { native.openPoints(); },
    copyPos() { navigator.clipboard.writeText(posText()).then(() => toast('Standort kopiert'), () => toast('Kopieren nicht möglich')); },
    async torch() {
      if (torch) { torchOff(); refresh(); return; }
      const ok = await torchOn();
      if (!ok) {
        toast('Die Taschenlampe lässt sich hier nicht steuern – Bildschirmlicht wird genutzt');
        showOverlay('#fff', 'Bildschirmlicht – zum Beenden tippen');
      }
      refresh();
    },
    screenLight() { showOverlay('#fff', 'Bildschirmlicht – zum Beenden tippen'); },
    sosSound() { startSignal({ sound: true, light: true }); },
    sosLight() { startSignal({ sound: false, light: true }); },
  },

  leave() {
    stopSignal();
    torchOff();
  },
};
