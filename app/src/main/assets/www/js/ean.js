// Eigener Leser für Strichcodes auf Lebensmitteln (EAN-13, EAN-8, UPC-A) aus Kamerabildern.
// Wird genutzt, wenn der Browser keinen eigenen Scanner hat (Safari auf dem iPhone).
const L = [[3, 2, 1, 1], [2, 2, 2, 1], [2, 1, 2, 2], [1, 4, 1, 1], [1, 1, 3, 2], [1, 2, 3, 1], [1, 1, 1, 4], [1, 3, 1, 2], [1, 2, 1, 3], [3, 1, 1, 2]];
const G = L.map(p => [...p].reverse());
// Muster der linken Hälfte (L = 0, G = 1) verschlüsselt die erste Ziffer der EAN-13
const FIRST = ['000000', '001011', '001101', '001110', '010011', '011001', '011100', '010101', '010110', '011010'];

export function validEan(code) {
  if (!/^(\d{8}|\d{12,13})$/.test(code)) return false;
  const d = [...code].map(Number), check = d.pop();
  const sum = d.reverse().reduce((s, x, i) => s + x * (i % 2 ? 1 : 3), 0);
  return (10 - sum % 10) % 10 === check;
}

// Helligkeitszeile in abwechselnde Streifenbreiten zerlegen (Kanten auf Bruchteile von Pixeln genau)
function runs(row) {
  const n = row.length, w = Math.max(8, n >> 5);
  const edges = [0];
  let black = false, prevD = 0;
  // gleitendes Minimum/Maximum in Blöcken: gleicht Schatten aus
  const blocks = Math.ceil(n / w), lo = new Float32Array(blocks).fill(255), hi = new Float32Array(blocks);
  for (let i = 0; i < n; i++) { const b = (i / w) | 0; if (row[i] < lo[b]) lo[b] = row[i]; if (row[i] > hi[b]) hi[b] = row[i]; }
  const thr = new Float32Array(blocks);
  for (let b = 0; b < blocks; b++) {
    let mn = 255, mx = 0;
    for (let k = Math.max(0, b - 2); k <= Math.min(blocks - 1, b + 2); k++) { if (lo[k] < mn) mn = lo[k]; if (hi[k] > mx) mx = hi[k]; }
    thr[b] = mx - mn < 24 ? -1 : (mn + mx) / 2;
  }
  for (let i = 0; i < n; i++) {
    const t = thr[(i / w) | 0], d = row[i] - (t < 0 ? -1 : t), isB = d < 0;
    if (isB !== black) {
      const f = i && d !== prevD ? Math.min(1, Math.max(0, prevD / (prevD - d))) : 0;
      edges.push(i ? i - 1 + f : 0);
      black = isB;
    }
    prevD = d;
  }
  edges.push(n);
  const out = [];
  for (let i = 1; i < edges.length; i++) out.push(edges[i] - edges[i - 1]);
  return out; // gerade Stellen hell, ungerade dunkel
}

function digit(r, i, sets) {
  const total = r[i] + r[i + 1] + r[i + 2] + r[i + 3];
  let best = 1.6, res = null, second = 9;
  sets.forEach((set, s) => set.forEach((p, d) => {
    let e = 0;
    for (let k = 0; k < 4; k++) e += Math.abs(r[i + k] * 7 / total - p[k]);
    if (e < best) { second = best; best = e; res = [d, s]; } else if (e < second) second = e;
  }));
  return res && second - best > 0.12 ? res : null;
}

function decodeAt(r, i, digits) {
  const half = digits === 13 ? 6 : 4, count = 11 + half * 8;
  if (i + count > r.length) return null;
  let total = 0;
  for (let k = 0; k < count; k++) total += r[i + k];
  const m = total / (11 + half * 14);
  const one = k => Math.abs(r[k] / m - 1) < 0.7;
  if (m < 0.9 || r[i - 1] < 4 * m || (i + count < r.length && r[i + count] < 4 * m)) return null;
  const mid = i + 3 + half * 4, end = mid + 5 + half * 4;
  if (![i, i + 1, i + 2, mid, mid + 1, mid + 2, mid + 3, mid + 4, end, end + 1, end + 2].every(one)) return null;
  let code = '', par = '';
  for (let k = 0; k < half; k++) {
    const d = digit(r, i + 3 + k * 4, digits === 13 ? [L, G] : [L]);
    if (!d) return null;
    code += d[0]; par += d[1];
  }
  for (let k = 0; k < half; k++) {
    const d = digit(r, mid + 5 + k * 4, [L]);
    if (!d) return null;
    code += d[0];
  }
  if (digits === 13) {
    const f = FIRST.indexOf(par);
    if (f < 0) return null;
    code = f + code;
  }
  return validEan(code) ? code : null;
}

export function decodeRow(row) {
  const r = runs(row);
  for (const list of [r, r.length % 2 ? [...r].reverse() : [0, ...r].reverse()]) { // auch kopfüber
    for (let i = 1; i < list.length; i += 2) {
      const c = decodeAt(list, i, 13) || decodeAt(list, i, 8);
      if (c) return c;
    }
  }
  return null;
}

// Mehrere Zeilen (und Spalten) prüfen. Erst wenn zwei denselben Code liefern, gilt er als gelesen.
export function decodeImage({ data, width, height }) {
  const seen = {};
  const lum = p => (data[p] * 77 + data[p + 1] * 150 + data[p + 2] * 29) >> 8;
  const test = (len, at) => {
    const row = new Float32Array(len);
    for (let i = 0; i < len; i++) row[i] = (lum(at(i, -1)) + lum(at(i, 0)) + lum(at(i, 1))) / 3;
    const c = decodeRow(row);
    if (c) seen[c] = (seen[c] || 0) + 1;
    return c && seen[c] >= 2 ? c : null;
  };
  for (let k = 0; k < 24; k++) {
    const f = 0.5 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.036;
    const y = Math.min(height - 2, Math.max(1, Math.round(height * f)));
    const c = test(width, (i, o) => ((y + o) * width + i) * 4);
    if (c) return c;
  }
  for (let k = 0; k < 12; k++) {
    const f = 0.5 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.07;
    const x = Math.min(width - 2, Math.max(1, Math.round(width * f)));
    const c = test(height, (i, o) => (i * width + x + o) * 4);
    if (c) return c;
  }
  return null;
}
