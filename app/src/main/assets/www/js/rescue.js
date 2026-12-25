// Forstliche Rettungspunkte (KWF) für die Web-App. Lizenz CC BY-ND 4.0: Bezeichnung und Koordinaten
// werden unverändert gezeigt. Die Originaldatei kommt über api/rettungspunkte.php vom KWF und wird
// erst auf dem Gerät entpackt.
import { kvGet, kvSet } from './reminders.js';

const URL_ = './api/rettungspunkte.php';
const MAX_ZIP = 40e6, MAX_POINTS = 500000;
export const KWF_PAGE = 'https://kwf2020.kwf-online.de/rettungspunkte-download/';
export const KWF_META = 'https://kwf2020.kwf-online.de/wp-content/uploads/2025/01/Metadaten_KWF_Rettungspunkte_V2_18.pdf';

let points = null;  // [[lat, lon, name, desc], …] nach Breite sortiert
let meta = null;    // { version, count, at, checked }
let loaded = null;

export const status = () => meta;

/** Gespeicherte Punkte einmalig in den Speicher holen */
export function load() {
  loaded = loaded || (async () => {
    try {
      const d = await kvGet('rescue');
      if (d && d.text) { points = parseTsv(d.text); meta = d.meta; }
    } catch { /* ohne IndexedDB keine Rettungspunkte */ }
    return meta;
  })();
  return loaded;
}

const parseTsv = t => t.split('\n').map(l => { const a = l.split('\t'); return [+a[0], +a[1], a[2], a[3] || '']; });

export async function remove() {
  points = meta = null;
  loaded = Promise.resolve(null);
  await kvSet('rescue', null);
}

/** Gibt es beim KWF eine neuere Ausgabe? Höchstens einmal im Monat fragen. */
export async function newerVersion() {
  if (!meta || !navigator.onLine || Date.now() - (meta.checked || 0) < 30 * 864e5) return meta && meta.newer;
  try {
    const v = (await (await fetch(URL_ + '?info=1', { cache: 'no-store' })).json()).version;
    if (!/^\d+\.\d+$/.test(v)) return null;
    meta.checked = Date.now();
    meta.newer = v !== meta.version ? v : null;
    const d = await kvGet('rescue');
    await kvSet('rescue', { ...d, meta });
    return meta.newer;
  } catch { return null; }
}

export async function download(progress) {
  const res = await fetch(URL_, { cache: 'no-store' });
  const version = res.headers.get('X-Version') || '';
  if (!res.ok || !/^\d+\.\d+$/.test(version)) throw new Error('Die Rettungspunkte konnten nicht geladen werden.');
  const zip = new Uint8Array(await res.arrayBuffer());
  if (zip.length > MAX_ZIP) throw new Error('Die Rettungspunkte konnten nicht geladen werden.');
  progress('Daten werden aufbereitet …');
  const list = [];
  for (const part of gpxFiles(zip)) await readGpx(part, list);
  if (!list.length) throw new Error('In der Datei wurden keine Rettungspunkte gefunden.');
  list.sort((a, b) => a[0] - b[0]);
  const m = { version, count: list.length, at: Date.now(), checked: Date.now(), newer: null };
  await kvSet('rescue', { meta: m, text: list.map(p => p.join('\t')).join('\n') });
  points = list; meta = m; loaded = Promise.resolve(m);
}

// ---------- ZIP und GPX lesen ----------
function* gpxFiles(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let e = b.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Die Datei ist beschädigt.');
  let p = v.getUint32(e + 16, true);
  for (let n = v.getUint16(e + 10, true); n > 0; n--) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('Die Datei ist beschädigt.');
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true);
    const nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), at = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl));
    if (/\.gpx$/i.test(name) && !name.startsWith('__MACOSX')) {
      const start = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true);
      yield { method, data: b.subarray(start, start + size) };
    }
    p += 46 + nl + xl + cl;
  }
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const clean = s => (s || '').replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, '$1')
  .replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (m, d, x, n) => (d || x ? String.fromCodePoint(Math.min(0x10FFFF, parseInt(d || x, d ? 10 : 16))) : ENT[n] || m))
  .replace(/\s+/g, ' ').trim();
const tag = (s, n) => clean((s.match(new RegExp(`<(?:\\w+:)?${n}\\b[^>]*>([\\s\\S]*?)</(?:\\w+:)?${n}>`)) || [])[1]);

// Stückweise lesen, damit nie die ganze entpackte Datei im Speicher liegt
async function readGpx({ method, data }, out) {
  let s = new Blob([data]).stream();
  if (method === 8) s = s.pipeThrough(new DecompressionStream('deflate-raw'));
  else if (method !== 0) throw new Error('Die Datei ist beschädigt.');
  const rd = s.getReader(), dec = new TextDecoder();
  let buf = '', total = 0;
  for (;;) {
    const { done, value } = await rd.read();
    if (value) { total += value.length; buf += dec.decode(value, { stream: true }); }
    if (total > 300e6 || out.length > MAX_POINTS) throw new Error('Die Datei ist beschädigt.');
    if (!done && buf.length < 200000) continue;
    const end = buf.lastIndexOf('</wpt>');
    if (end >= 0) {
      for (const m of buf.slice(0, end + 6).matchAll(/<wpt\b([^>]*)>([\s\S]*?)<\/wpt>/g)) {
        const lat = parseFloat((m[1].match(/\blat=["']([^"']+)/) || [])[1]), lon = parseFloat((m[1].match(/\blon=["']([^"']+)/) || [])[1]);
        const name = tag(m[2], 'name').slice(0, 40);
        if (name && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) out.push([lat, lon, name, (tag(m[2], 'desc') || tag(m[2], 'cmt')).slice(0, 300)]);
      }
      buf = buf.slice(end + 6);
    }
    if (done) return;
  }
}

// ---------- Nächste Punkte ----------
const RAD = Math.PI / 180;
export function distance(a, b, c, d) {
  const h = Math.sin((c - a) * RAD / 2) ** 2 + Math.cos(a * RAD) * Math.cos(c * RAD) * Math.sin((d - b) * RAD / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}
export function bearing(a, b, c, d) {
  const l = (d - b) * RAD;
  return (Math.atan2(Math.sin(l) * Math.cos(c * RAD), Math.cos(a * RAD) * Math.sin(c * RAD) - Math.sin(a * RAD) * Math.cos(c * RAD) * Math.cos(l)) / RAD + 360) % 360;
}

export function nearest(lat, lon, n = 3, km = 30) {
  if (!points) return [];
  const dLat = km / 111;
  let lo = 0, hi = points.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (points[m][0] < lat - dLat) lo = m + 1; else hi = m; }
  const out = [];
  for (; lo < points.length && points[lo][0] <= lat + dLat; lo++) {
    const p = points[lo], dist = distance(lat, lon, p[0], p[1]);
    if (dist <= km * 1000) out.push({ lat: p[0], lon: p[1], name: p[2], desc: p[3], dist, bearing: bearing(lat, lon, p[0], p[1]) });
  }
  return out.sort((x, y) => x.dist - y.dist).slice(0, n);
}
