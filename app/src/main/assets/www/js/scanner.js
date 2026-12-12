// Barcode-Scanner über die Kamera (BarcodeDetector, z. B. Chrome auf Android).
import { esc, icon } from './ui.js';

const WANTED = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'];

export function scannerSupported() {
  return 'BarcodeDetector' in window && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}

export function scanBarcode() {
  return new Promise(async resolve => {
    let stream = null, done = false, timer = null;
    const box = document.createElement('div');
    box.className = 'scanner';
    box.innerHTML = `
      <video playsinline muted></video>
      <div class="scanner-frame" aria-hidden="true"></div>
      <p class="scanner-hint">Barcode in den Rahmen halten</p>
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
      const formats = (await BarcodeDetector.getSupportedFormats()).filter(f => WANTED.includes(f));
      const detector = new BarcodeDetector({ formats: formats.length ? formats : WANTED });
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } });
      video.srcObject = stream;
      await video.play();
      const tick = async () => {
        if (done) return;
        try {
          const found = await detector.detect(video);
          if (found.length) { if (navigator.vibrate) navigator.vibrate(80); finish(found[0].rawValue); return; }
        } catch { /* nächster Versuch */ }
        timer = setTimeout(tick, 250);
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
  return scannerSupported() ? '' : `<p class="small muted">${esc('Der Kamera-Scanner wird von diesem Browser nicht unterstützt (z. B. auf dem iPhone). Du kannst den Barcode von Hand eingeben.')}</p>`;
}
