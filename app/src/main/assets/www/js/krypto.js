// Verschlüsselte Sicherung: AES-256-GCM, Schlüssel per PBKDF2 aus dem Passwort.
// Nutzt nur die Web-Crypto-Funktionen des Geräts. Das Passwort wird nirgends gespeichert.
const ITERATIONS = 600000;
const MAX_ITERATIONS = 5000000; // Schutz vor präparierten Dateien, die das Gerät blockieren
export const MIN_PASSWORD = 8;

function toB64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}

function fromB64(str) {
  return Uint8Array.from(atob(str), c => c.charCodeAt(0));
}

async function deriveKey(password, salt, iterations, usage) {
  // NFC: „ü“ ergibt auf jedem Gerät denselben Schlüssel
  const raw = new TextEncoder().encode(password.normalize('NFC'));
  const base = await crypto.subtle.importKey('raw', raw, 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base,
    { name: 'AES-GCM', length: 256 }, false, [usage]);
}

export async function encryptBackup(text, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, ITERATIONS, 'encrypt');
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text));
  return JSON.stringify({
    app: 'vorsorge-app', encrypted: 1, cipher: 'AES-256-GCM', kdf: 'PBKDF2-SHA256', iterations: ITERATIONS,
    salt: toB64(salt), iv: toB64(iv), data: toB64(new Uint8Array(data)),
  }, null, 2);
}

// Liefert den Inhalt der Datei, wenn sie verschlüsselt ist, sonst null
export function readEncrypted(text) {
  let f;
  try { f = JSON.parse(text); } catch { return null; }
  return f && typeof f === 'object' && f.encrypted ? f : null;
}

export async function decryptBackup(f, password) {
  let salt, iv, data;
  try {
    if (f.encrypted !== 1 || !Number.isInteger(f.iterations) || f.iterations < 1 || f.iterations > MAX_ITERATIONS) throw 0;
    [salt, iv, data] = [f.salt, f.iv, f.data].map(fromB64);
    if (salt.length !== 16 || iv.length !== 12 || data.length < 16) throw 0;
  } catch {
    throw new Error('Die Datei ist beschädigt oder stammt aus einer neueren Version.');
  }
  const key = await deriveKey(password, salt, f.iterations, 'decrypt');
  try {
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data));
  } catch {
    throw new Error('Das Passwort stimmt nicht oder die Datei ist beschädigt.');
  }
}
