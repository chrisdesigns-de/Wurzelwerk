// Umrechnung WGS84 → UTM und MGRS (UTMREF), wie sie Rettungsdienste und Bergwacht nutzen.

const a = 6378137;
const f = 1 / 298.257223563;
const k0 = 0.9996;
const e2 = f * (2 - f);
const ep2 = e2 / (1 - e2);
const rad = d => d * Math.PI / 180;

function zoneOf(lat, lon) {
  let zone = Math.floor((lon + 180) / 6) + 1;
  if (lat >= 56 && lat < 64 && lon >= 3 && lon < 12) zone = 32; // Norwegen
  if (lat >= 72 && lat < 84) { // Spitzbergen
    if (lon >= 0 && lon < 9) zone = 31;
    else if (lon >= 9 && lon < 21) zone = 33;
    else if (lon >= 21 && lon < 33) zone = 35;
    else if (lon >= 33 && lon < 42) zone = 37;
  }
  return zone;
}

export function toUTM(lat, lon) {
  if (!(lat >= -80 && lat <= 84)) return null;
  const zone = zoneOf(lat, lon);
  const lon0 = rad((zone - 1) * 6 - 180 + 3);
  const phi = rad(lat);
  const sin = Math.sin(phi), cos = Math.cos(phi), tan = Math.tan(phi);
  const N = a / Math.sqrt(1 - e2 * sin * sin);
  const T = tan * tan;
  const C = ep2 * cos * cos;
  const A = cos * (rad(lon) - lon0);
  const M = a * ((1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 ** 3 / 256) * phi
    - (3 * e2 / 8 + 3 * e2 * e2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * phi)
    + (15 * e2 * e2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * phi)
    - (35 * e2 ** 3 / 3072) * Math.sin(6 * phi));
  const easting = k0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep2) * A ** 5 / 120) + 500000;
  let northing = k0 * (M + N * tan * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24
    + (61 - 58 * T + T * T + 600 * C - 330 * ep2) * A ** 6 / 720));
  if (lat < 0) northing += 10000000;
  const band = 'CDEFGHJKLMNPQRSTUVWXX'[Math.floor((lat + 80) / 8)];
  return { zone, band, easting, northing };
}

export function fmtUTM(lat, lon) {
  const u = toUTM(lat, lon);
  if (!u) return '';
  return `${u.zone}${u.band} ${Math.floor(u.easting)} ${Math.floor(u.northing)}`;
}

// MGRS / UTMREF mit 1-Meter-Genauigkeit, z. B. „32U NB 12345 67890“
export function fmtMGRS(lat, lon) {
  const u = toUTM(lat, lon);
  if (!u) return '';
  const set = u.zone % 6 || 6;
  const cols = ['ABCDEFGH', 'JKLMNPQR', 'STUVWXYZ'][(set - 1) % 3];
  const col = cols[Math.floor(u.easting / 100000) - 1];
  const rows = 'ABCDEFGHJKLMNPQRSTUV';
  const row = rows[(Math.floor(u.northing / 100000) + (u.zone % 2 === 0 ? 5 : 0)) % 20];
  const e = String(Math.floor(u.easting % 100000)).padStart(5, '0');
  const n = String(Math.floor(u.northing % 100000)).padStart(5, '0');
  return `${u.zone}${u.band} ${col}${row} ${e} ${n}`;
}
