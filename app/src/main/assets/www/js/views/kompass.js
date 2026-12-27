// Kompass der Web-App: Richtung ablesen, Peilung festhalten, zu einem Rettungspunkt führen.
// (Die Android-App hat einen eigenen Kompass.)
import { header, icon, esc, openDialog, field } from '../ui.js';
import { isIOS } from '../web.js';
import { distance, bearing as bearingTo } from '../rescue.js';

const DIRS = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
const norm = d => ((d % 360) + 360) % 360;
export const dirText = b => DIRS[Math.round(norm(b) / 45) % 8];
export const distText = m => (m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km');

let state = 'aus';   // aus | wartet | an | verboten | fehlt
let sin = 0, cos = 0, turned = 0, last = null, accuracy = null;
let hold = null;     // festgehaltene Peilung in Grad
let target = null;   // { name, lat, lon }
let here = null, watch = null, timer = null, lock = null;

export function setTarget(t) { target = t; hold = null; }

const refresh = () => window.dispatchEvent(new HashChangeEvent('hashchange'));
const goal = () => (target ? (here ? bearingTo(here.lat, here.lon, target.lat, target.lon) : null) : hold);

function onOrient(e) {
  let h;
  if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) {
    if (e.webkitCompassAccuracy < 0) { accuracy = -1; paint(); return; }
    h = e.webkitCompassHeading; accuracy = e.webkitCompassAccuracy;
  } else if (e.absolute && e.alpha != null) {
    h = 360 - e.alpha;
  } else return;
  h = norm(h + ((screen.orientation && screen.orientation.angle) || 0)) * Math.PI / 180;
  const k = last == null ? 1 : 0.2; // glätten, ohne Sprung bei 0°/360°
  sin += k * (Math.sin(h) - sin); cos += k * (Math.cos(h) - cos);
  const now = norm(Math.atan2(sin, cos) * 180 / Math.PI);
  turned += last == null ? now : ((now - last + 540) % 360) - 180;
  last = now;
  if (state !== 'an') { state = 'an'; clearTimeout(timer); refresh(); } else paint();
}

const evName = () => ('ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation');

async function start() {
  if (state === 'an' || state === 'wartet') return;
  const D = window.DeviceOrientationEvent;
  if (!D) { state = 'fehlt'; refresh(); return; }
  state = 'wartet';
  try {
    if (D.requestPermission && await D.requestPermission() !== 'granted') { state = 'verboten'; refresh(); return; }
  } catch { state = 'aus'; refresh(); return; }
  window.addEventListener(evName(), onOrient);
  timer = setTimeout(() => { if (state === 'wartet') { stop(); state = 'fehlt'; refresh(); } }, 3000);
  if (target && navigator.geolocation) {
    watch = navigator.geolocation.watchPosition(p => {
      here = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy }; paint();
    }, () => {}, { enableHighAccuracy: true, maximumAge: 5000 });
  }
  if (navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { if (state === 'aus') l.release(); else lock = l; }).catch(() => {});
  refresh();
}

function stop() {
  window.removeEventListener(evName(), onOrient);
  clearTimeout(timer);
  if (watch != null) navigator.geolocation.clearWatch(watch);
  if (lock) lock.release().catch(() => {});
  watch = lock = last = accuracy = null; sin = cos = turned = 0; state = 'aus';
}

function rose() {
  const ticks = Array.from({ length: 72 }, (_, i) => `<line x1="150" y1="${i % 2 ? 26 : 20}" x2="150" y2="34" transform="rotate(${i * 5} 150 150)" stroke="var(${i % 6 ? '--border' : '--muted'})" stroke-width="2"/>`).join('');
  const label = (t, a) => `<text x="150" y="60" transform="rotate(${a} 150 150)" text-anchor="middle" font-size="${a % 90 ? 15 : 24}" font-weight="700" fill="var(${t === 'N' ? '--danger' : '--text'})">${t}</text>`;
  return `<svg viewBox="0 0 300 300" class="kompass" role="img" aria-label="Kompass">
    <circle cx="150" cy="150" r="134" fill="var(--card-2)" stroke="var(--border)" stroke-width="2"/>
    <g id="kRose">${ticks}${DIRS.map((t, i) => label(t, i * 45)).join('')}</g>
    <g id="kZiel" style="display:none"><path d="M150 74 L166 112 L150 103 L134 112 Z" fill="#E07A2E"/><line x1="150" y1="103" x2="150" y2="150" stroke="#E07A2E" stroke-width="5" stroke-linecap="round"/></g>
    <circle cx="150" cy="150" r="7" fill="var(--text)"/>
    <path d="M150 2 L160 20 L140 20 Z" fill="var(--primary)"/>
  </svg>`;
}

function guide() {
  const g = goal();
  if (target && !here) return 'Standort wird ermittelt …';
  if (g == null || last == null) return '';
  const d = ((g - last + 540) % 360) - 180;
  const way = Math.abs(d) < 6 ? 'Geradeaus' : `${Math.round(Math.abs(d))}° nach ${d > 0 ? 'rechts' : 'links'}`;
  return target ? `${way} · ${distText(distance(here.lat, here.lon, target.lat, target.lon))}` : way;
}

function paint() {
  const el = id => document.getElementById(id);
  if (!el('kRose')) return;
  const g = goal();
  if (last != null) el('kRose').setAttribute('transform', `rotate(${-turned} 150 150)`);
  el('kZiel').style.display = g == null || last == null ? 'none' : '';
  if (g != null && last != null) el('kZiel').setAttribute('transform', `rotate(${g - turned} 150 150)`);
  el('kGrad').textContent = last == null ? '–' : `${Math.round(last) % 360}° ${dirText(last)}`;
  el('kWeg').textContent = guide();
  el('kInfo').textContent = accuracy === -1 || accuracy > 25 ? 'Ungenau: Bewege das Handy in einer liegenden Acht.' : '';
  const b = el('kPeil');
  if (b) b.textContent = hold == null ? 'Peilung festhalten' : `Peilung ${Math.round(hold) % 360}° löschen`;
}

export default {
  render() {
    const on = state === 'an';
    const msg = {
      verboten: 'Der Zugriff auf den Bewegungssensor wurde nicht erlaubt. Schließe Wurzelwerk ganz, öffne es neu und tippe auf „Erlauben“.',
      fehlt: 'Dieses Gerät liefert keine Kompassdaten.',
    }[state];
    return `
      ${header(target ? 'Zum Rettungspunkt' : 'Kompass', { back: target ? '#/sos' : '#/draussen', sub: target ? esc(target.name) : 'Funktioniert ohne Netz' })}
      ${msg ? `<section class="card warn"><p class="small">${msg}</p></section>` : ''}
      <section class="card" style="text-align:center">
        ${rose()}
        <p id="kGrad" class="kompass-grad" data-no-tr>–</p>
        <p id="kWeg" class="kompass-weg"></p>
        <p id="kInfo" class="small" style="color:var(--warn-text)"></p>
        ${on ? '' : `<button class="btn primary block" style="margin-top:12px" data-act="start" ${state === 'wartet' ? 'disabled' : ''}>${icon('compass', 18)} Kompass starten</button>`}
        ${on && !target ? `<button class="btn primary block" style="margin-top:12px" data-act="hold" id="kPeil">Peilung festhalten</button>
        <div class="btn-row" style="margin-top:8px" data-no-tr>${[-10, -1, 1, 10].map(n => `<button class="btn small" data-act="adjust" data-n="${n}">${n > 0 ? '+' : '−'}${Math.abs(n)}°</button>`).join('')}</div>
        <button class="btn ghost block" style="margin-top:8px" data-act="enter">Richtung eingeben</button>` : ''}
      </section>
      <section class="card">
        <p class="small">${target ? 'Der orange Pfeil zeigt zum Rettungspunkt, die grüne Marke oben ist deine Blickrichtung. Dreh dich, bis beide übereinstimmen. Gezeigt wird die Luftlinie: Achte selbst auf Wege, Bäche und Hänge.'
          : 'Halte das Handy waagerecht, richte die Oberkante auf dein Ziel und tippe auf „Peilung festhalten“. Danach zeigt der orange Pfeil die gemerkte Richtung, auch wenn du dich drehst.'}</p>
        <p class="small muted" style="margin-top:8px">Metall, Autos und Magnethüllen stören den Kompass. Angezeigt wird magnetisch Nord; auf der Karte weicht das in Deutschland um wenige Grad ab.</p>
      </section>`;
  },
  mounted() { paint(); if (state === 'aus' && !isIOS && !(window.DeviceOrientationEvent || {}).requestPermission) start(); },
  leave() { stop(); target = here = hold = null; },
  actions: {
    start() { state = 'aus'; start(); },
    hold() { hold = hold == null ? last : null; paint(); },
    adjust({ n }) { hold = norm((hold == null ? last || 0 : hold) + +n); paint(); },
    enter() {
      openDialog({
        title: 'Richtung eingeben', submit: 'Übernehmen',
        body: field('Grad (0 bis 359)', '<input class="input" name="deg" type="number" inputmode="numeric" min="0" max="359" required>'),
        onSubmit(fd) { const v = parseFloat(fd.get('deg')); if (!(v >= 0 && v <= 360)) return false; hold = norm(v); paint(); return true; },
      });
    },
  },
};
