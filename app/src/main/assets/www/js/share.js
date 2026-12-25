// Teilen zwischen Geräten: Daten werden komprimiert in einen Link gepackt.
// Der Link enthält alles, es gibt keinen Server.
import { openDialog, esc, icon, toast } from './ui.js';
import { qrSVG } from './qr.js';
import { APP } from './config.js';

function toB64url(bytes) {
  let s = '';
  bytes.forEach(b => { s += String.fromCharCode(b); });
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(str) {
  const s = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, c => c.charCodeAt(0));
}

async function pipe(bytes, stream) {
  const res = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}

export async function encodePayload(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  if (typeof CompressionStream !== 'undefined') {
    return 'z' + toB64url(await pipe(bytes, new CompressionStream('deflate-raw')));
  }
  return 'j' + toB64url(bytes);
}

export async function decodePayload(str) {
  const kind = str[0];
  let bytes = fromB64url(str.slice(1));
  if (kind === 'z') {
    if (typeof DecompressionStream === 'undefined') throw new Error('Dieser Browser kann den Link nicht öffnen. Bitte aktualisiere ihn.');
    bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
  } else if (kind !== 'j') {
    throw new Error('Der Link ist unvollständig.');
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}

// In der Android-App gibt es keine öffentliche Adresse; Empfänger öffnen den Link in der Web-App.
// Die Daten stehen hinter dem „#“ und werden deshalb nie an den Server übertragen.
export function baseUrl() {
  return window.WurzelwerkNative ? APP.webUrl : location.href.split('#')[0];
}

/** Geteilten Link einfügen (z. B. aus WhatsApp) */
export function openPasteDialog() {
  openDialog({
    title: 'Geteilte Liste übernehmen', submit: 'Öffnen',
    body: `<label class="field"><span class="label">Link aus Wurzelwerk</span><textarea class="input" name="link" rows="4" autocapitalize="off" spellcheck="false" required></textarea></label>
      <p class="small" role="alert" style="color:var(--danger)" data-err hidden>Das ist kein Link aus Wurzelwerk.</p>`,
    onSubmit(fd, form) {
      const m = String(fd.get('link')).match(/#\/import\/([A-Za-z0-9_-]+)/);
      if (!m) { form.querySelector('[data-err]').hidden = false; return false; }
      location.hash = '#/import/' + m[1];
      return true;
    },
  });
}

// Kompakte Form: ohne interne IDs der Einträge, damit QR-Codes klein bleiben
function compact(p) {
  const d = p.d;
  if (p.t === 'rucksack') return { t: p.t, v: 2, d: { id: d.id, name: d.name, tpl: d.tpl, i: d.items.map(x => [x.name, x.cat, x.g || 0, x.done ? 1 : 0]) } };
  if (p.t === 'reise') {
    const { items, ...rest } = d;
    return { t: p.t, v: 2, d: { ...rest, i: items.map(x => [x.name, x.cat, x.done ? 1 : 0]) } };
  }
  if (p.t === 'plan') {
    return { t: p.t, v: 2, d: { ...d, kontakte: d.kontakte.map(k => [k.name, k.rolle, k.tel]), aufgaben: d.aufgaben.map(a => [a.wer, a.was]) } };
  }
  return p;
}

export function expand(p, newId) {
  if (p.v !== 2) return p;
  const d = p.d;
  if (p.t === 'rucksack') return { t: p.t, d: { id: d.id, name: d.name, tpl: d.tpl, items: d.i.map(([name, cat, g, done]) => ({ id: newId(), name, cat, g, done: !!done })) } };
  if (p.t === 'reise') {
    const { i, ...rest } = d;
    return { t: p.t, d: { ...rest, items: i.map(([name, cat, done]) => ({ id: newId(), name, cat, done: !!done })) } };
  }
  if (p.t === 'plan') {
    return { t: p.t, d: { ...d, kontakte: d.kontakte.map(([name, rolle, tel]) => ({ id: newId(), name, rolle, tel })), aufgaben: d.aufgaben.map(([wer, was]) => ({ id: newId(), wer, was })) } };
  }
  return p;
}

export async function shareLink(obj) {
  return `${baseUrl()}#/import/${await encodePayload(compact(obj))}`;
}

// Dialog mit QR-Code und Link
export async function openShareDialog(title, payload) {
  let link;
  try {
    link = await shareLink(payload);
  } catch (e) {
    toast('Teilen ist in diesem Browser nicht möglich');
    return;
  }
  let qr = '';
  try {
    qr = qrSVG(link, { level: 'L', label: 'QR-Code zum Teilen' });
  } catch {
    qr = `<p class="small muted">Für einen QR-Code sind es zu viele Daten. Teile stattdessen den Link.</p>`;
  }
  openDialog({
    title: 'Mit Familie teilen',
    submit: '',
    body: `
      <p class="small" style="margin-bottom:12px"><strong>${esc(title)}</strong> – den QR-Code mit dem anderen Handy scannen oder den Link verschicken. Beim Öffnen wird die Liste dort übernommen.</p>
      <button type="button" id="qrBig" aria-label="QR-Code groß anzeigen" style="display:block;max-width:300px;width:100%;margin:0 auto 6px;border:0;padding:0;background:none;cursor:zoom-in">${qr}</button>
      <p class="small muted" style="text-align:center;margin-bottom:14px">Antippen zum Vergrößern</p>
      <div class="btn-row">
        <button type="button" class="btn primary" id="shareLinkBtn">${icon('share', 18)} Link teilen</button>
        <button type="button" class="btn" id="copyLinkBtn">Link kopieren</button>
      </div>
      <p class="small muted" style="margin-top:12px">Der Link enthält die Daten selbst. Teile ihn nur mit Menschen, die sie sehen dürfen.</p>
    `,
    onOpen(dlg) {
      dlg.querySelector('#shareLinkBtn').addEventListener('click', async () => {
        if (window.WurzelwerkNative) { window.WurzelwerkNative.shareText('Wurzelwerk: ' + title, link); return; }
        if (navigator.share) {
          try { await navigator.share({ title: 'Wurzelwerk: ' + title, url: link }); return; } catch (e) { if (e.name === 'AbortError') return; }
        }
        await navigator.clipboard.writeText(link).then(() => toast('Link kopiert'), () => toast('Kopieren nicht möglich'));
      });
      dlg.querySelector('#qrBig').addEventListener('click', () => {
        const ov = document.createElement('button');
        ov.className = 'sos-overlay';
        ov.style.cssText = 'background:#fff;align-items:center;padding:16px';
        ov.setAttribute('aria-label', 'Schließen');
        ov.innerHTML = `<div style="width:min(96vw,96vh)">${qr}</div>`;
        ov.addEventListener('click', () => ov.remove());
        dlg.appendChild(ov);
      });
      dlg.querySelector('#copyLinkBtn').addEventListener('click', () => {
        navigator.clipboard.writeText(link).then(() => toast('Link kopiert'), () => toast('Kopieren nicht möglich'));
      });
    },
  });
}
