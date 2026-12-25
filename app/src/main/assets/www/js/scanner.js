// Barcode-Scanner über die Kamera: mit dem BarcodeDetector des Browsers (Chrome, Android),
// sonst mit dem eigenen Leser in ean.js (iPhone).
import { esc, icon } from './ui.js';
import { decodeImage } from './ean.js';

const WANTED = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'];

export function scannerSupported() {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}

async function makeReader() {
  if ('BarcodeDetector' in window) {
    try {
      const formats = (await BarcodeDetector.getSupportedFormats()).filter(f => WANTED.includes(f));
      if (formats.includes('ean_13')) {
        const detector = new BarcodeDetector({ formats });
        return async video => ((await detector.detect(video))[0] || {}).rawValue;
      }
    } catch { /* eigener Leser */ }
  }
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d', { willReadFrequently: true });
  let before = '';
  return async video => {
    const vw = video.videoWidth, vh = video.videoHeight;
    if (!vw) return null;
    // Nur der sichtbare Ausschnitt rund um den Rahmen (object-fit: cover)
    const k = Math.max(video.clientWidth / vw, video.clientHeight / vh);
    const w = Math.min(vw, video.clientWidth / k * 0.92), h = Math.min(vh, video.clientHeight / k * 0.34);
    const s = Math.min(1, 1280 / w);
    cv.width = Math.round(w * s); cv.height = Math.round(h * s);
    ctx.drawImage(video, (vw - w) / 2, (vh - h) / 2, w, h, 0, 0, cv.width, cv.height);
    const code = decodeImage(ctx.getImageData(0, 0, cv.width, cv.height));
    // Erst in zwei Bildern hintereinander gleich gelesen gilt der Code
    const ok = code && code === before;
    before = code || before;
    return ok ? code : null;
  };
}

export function scanBarcode() {
  return new Promise(async resolve => {
    let stream = null, done = false, timer = null;
    const box = document.createElement('div');
    box.className = 'scanner';
    box.innerHTML = `
      <video playsinline muted></video>
      <div class="scanner-frame" aria-hidden="true"></div>
      <p class="scanner-hint">Barcode in den Rahmen halten, etwa 15 bis 20 cm Abstand</p>
      <button type="button" class="btn light scanner-close">${icon('x', 18)} Abbrechen</button>`;
    // Im offenen Dialog anhängen, damit der Scanner über dem Dialog liegt
    (document.querySelector('dialog[open]') || document.body).appendChild(box);
    const video = box.querySelector('video');

    const finish = code => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (stream) stream.getTracks().forEach(t => t.stop());
      box.remove();
      resolve(code);
    };
    box.querySelector('.scanner-close').addEventListener('click', () => finish(null));

    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
      if (done) { stream.getTracks().forEach(t => t.stop()); return; }
      const read = await makeReader();
      video.srcObject = stream;
      await video.play();
      const tick = async () => {
        if (done) return;
        try {
          const code = await read(video);
          if (code) { if (navigator.vibrate) navigator.vibrate(80); finish(code); return; }
        } catch { /* nächster Versuch */ }
        timer = setTimeout(tick, 150);
      };
      tick();
    } catch (e) {
      box.querySelector('.scanner-hint').textContent = 'Die Kamera konnte nicht gestartet werden. Erlaube den Kamerazugriff oder gib den Code von Hand ein.';
    }
  });
}

// Optional: Produktname bei Open Food Facts nachschlagen (nur mit Zustimmung in den Einstellungen)
export async function lookupProduct(code) {
  if (!navigator.onLine) return null;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 6000);
  try {
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_de,brands,quantity`, { signal: ctrl.signal });
    if (!res.ok) return null;
    const data = await res.json();
    const p = data && data.product;
    if (!p) return null;
    const name = (p.product_name_de || p.product_name || '').trim();
    if (!name) return null;
    const brand = (p.brands || '').split(',')[0].trim();
    return { name: brand && !name.includes(brand) ? `${name} (${brand})` : name, note: (p.quantity || '').trim() };
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

export function scannerNote() {
  return scannerSupported() ? '' : `<p class="small muted">${esc('Der Kamera-Scanner wird von diesem Browser nicht unterstützt. Du kannst den Barcode von Hand eingeben.')}</p>`;
}
