import { LOCALE, tr } from './i18n.js';
// Kleine UI-Helfer ohne externe Bibliotheken

export function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const P = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  box: '<rect x="4" y="7" width="16" height="13" rx="2"/><path d="M4 11h16M9 3h6v4H9z"/>',
  backpack: '<path d="M7 9a5 5 0 0 1 10 0v11a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1z"/><path d="M9 14h6M10 3h4M9 18h6"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  family: '<circle cx="9" cy="7" r="3"/><circle cx="17" cy="10" r="2"/><path d="M3 20a6 6 0 0 1 12 0M14 20a3.5 3.5 0 0 1 7 0"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  back: '<path d="M15 6l-6 6 6 6"/>',
  chevron: '<path d="M9 6l6 6-6 6"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>',
  alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  print: '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M6 14h12v7H6z"/>',
  heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  wheat: '<path d="M12 21V8M12 8c-2-1-3-3-3-5 2 0 3 1 3 3 0-2 1-3 3-3 0 2-1 4-3 5zM12 13c-2-1-4-1-5-3 2-1 4 0 5 1M12 13c2-1 4-1 5-3-2-1-4 0-5 1M12 18c-2-1-4-1-5-3 2-1 4 0 5 1M12 18c2-1 4-1 5-3-2-1-4 0-5 1"/>',
  leaf: '<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15zM5 19l8-8"/>',
  apple: '<path d="M12 7c-1.5-1-5-1.5-6.5 1.5S5 17 8 19.5c1.5 1.2 2.5.5 4 .5s2.5.7 4-.5c3-2.5 4-8 2.5-11S13.5 6 12 7zM12 7c0-2 1-3.5 3-4"/>',
  cup: '<path d="M6 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M9 3v2M12 3v2"/>',
  fish: '<path d="M3 12c3-4 7-6 11-6 3 0 5 2 7 6-2 4-4 6-7 6-4 0-8-2-11-6zM3 12l-1-3M3 12l-1 3M16 10h.01"/>',
  bottle: '<path d="M10 3h4v3l2 3v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9l2-3z"/><path d="M8 13h8"/>',
  soap: '<rect x="4" y="10" width="16" height="10" rx="3"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="5" r="1.5"/>',
  cross: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M12 10v6M9 13h6M9 6V4h6v2"/>',
  bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  mountain: '<path d="M3 20l6-10 4 6 3-4 5 8z"/>',
  tent: '<path d="M3 20L12 4l9 16zM12 4v16M9 20l3-6 3 6"/>',
  plane: '<path d="M10 14l-7-3 1-2 8 1 4-6a1.5 1.5 0 0 1 2.5 1.5L16 11l1 8-2 1-3-7-3 3v2l-1.5.8L7 16l-3-1.5L5 13z"/>',
  snow: '<path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10M9 4l3 2 3-2M9 20l3-2 3 2"/>',
  wave: '<path d="M2 12c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5-1M2 17c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5-1M2 7c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5-1"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/><path d="M3 4h2l2.5 11h11L21 7H6.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  flame: '<path d="M12 22c4 0 7-3 7-7 0-5-5-7-5-12-2 2-3 4-3 6-1-1-2-2-2-4-2 2-4 5-4 10 0 4 3 7 7 7z"/><path d="M12 22c-1.7 0-3-1.3-3-3 0-2 3-4 3-6 0 2 3 4 3 6 0 1.7-1.3 3-3 3z"/>',
  wind: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8"/>',
  speaker: '<path d="M11 5L6 9H3v6h3l5 4zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>',
  sos: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5h.01"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
  book: '<path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 0 2 2h13"/>',
  light: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
  camera: '<path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="4"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.9-3.5M4 4v4h4M4 13a8 8 0 0 0 14.9 3.5M20 20v-4h-4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  cloud: '<path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z"/>',
  cloudsun: '<path d="M8 4v1.5M3.5 6l1 1M2 10.5h1.5M12.5 6l-1 1"/><path d="M5.5 11a3.5 3.5 0 0 1 6.4-2"/><path d="M9 20h9a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.6 1.2A2.9 2.9 0 0 0 9 20z"/>',
  radio: '<rect x="3" y="9" width="18" height="12" rx="2"/><path d="M7 9l10-5M8 15h.01M16 13v4M13 15h6"/>',
  map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h7"/>',
  knot: '<path d="M4 12c0-4 4-6 8-2s8 2 8-2M4 12c0 4 4 6 8 2s8-2 8 2"/>',
  bug: '<ellipse cx="12" cy="14" rx="5" ry="6"/><path d="M12 8V5M9 5l1.5 3M15 5l-1.5 3M7 12H3M21 12h-4M7 17l-3 2M17 17l3 2"/>',
  thermo: '<path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z"/><path d="M12 10v7"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  fog: '<path d="M7 13h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5M4 17h16M6 21h12"/>',
  rain: '<path d="M7 15h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 15zM8 18l-1 3M12 18l-1 3M16 18l-1 3"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6"/>',
};

export function icon(name, size = 22, extra = '') {
  return `<svg class="ic ${extra}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || P.box}</svg>`;
}

export function ring(pct, size = 96, label = '') {
  const r = (size - 14) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, Math.round(pct)));
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(label || v + ' Prozent')}">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--ring-bg)" stroke-width="10"/>
    ${v > 0 ? `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--primary)" stroke-width="10" stroke-linecap="round"
      stroke-dasharray="${(c * v) / 100} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/>` : ''}
    <text x="50%" y="50%" dy=".35em" text-anchor="middle" font-size="${size / 4.4}" font-weight="700" fill="var(--text)">${v}%</text>
  </svg>`;
}

export function bar(pct, warn = false) {
  const v = Math.max(0, Math.min(100, Math.round(pct)));
  return `<div class="bar" role="progressbar" aria-valuenow="${v}" aria-valuemin="0" aria-valuemax="100"><div class="bar-fill ${warn ? 'warn' : ''}" style="width:${v}%"></div></div>`;
}

export function fmtNum(n, digits = 1) {
  return Number(n || 0).toLocaleString(LOCALE, { maximumFractionDigits: digits });
}

export function fmtDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

export function daysUntil(iso) {
  if (!iso) return null;
  const t = new Date(iso + 'T00:00:00');
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((t - now) / 86400000);
}

export function addDays(iso, days) {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function header(title, { back = null, sub = '', actions = '' } = {}) {
  return `<header class="top">
    ${back ? `<a class="icon-btn" href="${back}" data-back aria-label="Zurück">${icon('back')}</a>` : ''}
    <div class="top-title">
      ${sub ? `<p class="sub">${esc(sub)}</p>` : ''}
      <h1>${esc(title)}</h1>
    </div>
    <div class="top-actions">${actions}</div>
  </header>`;
}

// Titelbild aus img/ (eigene Illustrationen, dekorativ)
export function banner(name, title = '', text = '') {
  const img = `<img class="banner" src="img/${name}.svg" alt="" width="800" height="300" decoding="async">`;
  if (!title) return img;
  return `<div class="banner-wrap">${img}<div class="banner-text"><h2>${esc(title)}</h2>${text ? `<p class="small">${esc(text)}</p>` : ''}</div></div>`;
}

export function empty(iconName, title, text, action = '') {
  return `<div class="empty">${icon(iconName, 40)}<h2>${esc(title)}</h2><p>${esc(text)}</p>${action}</div>`;
}

// ---------- Dialog ----------
let dlg;
export function openDialog({ title, body, submit = 'Speichern', danger = false, onSubmit, onOpen }) {
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.className = 'sheet';
    document.body.appendChild(dlg);
  }
  dlg.innerHTML = `<form method="dialog" class="sheet-form" novalidate>
      <div class="sheet-head"><h2>${esc(title)}</h2>
      <button type="button" class="icon-btn" data-close aria-label="Schließen">${icon('x')}</button></div>
      <div class="sheet-body">${body}</div>
      <div class="sheet-foot">
        <button type="button" class="btn ghost" data-close>${submit ? 'Abbrechen' : 'Schließen'}</button>
        ${submit ? `<button type="submit" class="btn ${danger ? 'danger' : 'primary'}">${esc(submit)}</button>` : ''}
      </div>
    </form>`;
  const form = dlg.querySelector('form');
  dlg.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => dlg.close()));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const req = [...form.querySelectorAll('[required]')].find(i => !String(i.value).trim());
    if (req) { req.focus(); req.classList.add('invalid'); return; }
    const fd = new FormData(form);
    const res = onSubmit ? onSubmit(fd, form) : true;
    if (res !== false) dlg.close();
  });
  dlg.showModal();
  if (onOpen) onOpen(dlg);
  const first = form.querySelector('input:not([type=hidden]),select,textarea');
  if (first) setTimeout(() => first.focus(), 30);
}

export function confirmDialog(title, text, ok = 'Löschen') {
  return new Promise(resolve => {
    let done = false;
    openDialog({
      title, body: `<p>${esc(text)}</p>`, submit: ok, danger: true,
      onSubmit: () => { done = true; resolve(true); },
    });
    dlg.addEventListener('close', () => { if (!done) resolve(false); }, { once: true });
  });
}

// ---------- Toast ----------
let toastTimer;
export function toast(text) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

// Text zum Weiterempfehlen der App
export function recommendText(app) {
  return `${app.name}: kostenlose Notfallvorsorge-App ohne Werbung und ohne Tracking. Notvorrat, Notfallrucksack, Warnungen, Offline-Karte und Erste Hilfe an einem Ort.\n${app.shareUrl}`;
}

export async function shareText(title, text) {
  title = tr(title); text = tr(text);
  if (window.WurzelwerkNative) { window.WurzelwerkNative.shareText(title, text); return; }
  if (navigator.share) {
    try { await navigator.share({ title, text }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(text);
    toast('In die Zwischenablage kopiert');
  } catch {
    openDialog({ title, body: `<textarea class="input" rows="12" readonly>${esc(text)}</textarea>`, submit: '' });
  }
}

export function field(label, input, hint = '') {
  return `<label class="field"><span class="label">${esc(label)}</span>${input}${hint ? `<span class="hint">${esc(hint)}</span>` : ''}</label>`;
}

// Bereichs-Kachel mit farbigem Bild (großes Symbol) – für Vorsorge, Draußen, Wissen
export function hubTile({ href = '', act = '', icon: ic, tone = 'green', title, meta = '', wide = false, data = '' }) {
  const inner = `<span class="art">${icon(ic, 28)}</span><span><span class="t" style="display:block">${esc(title)}</span>${meta ? `<span class="m">${esc(meta)}</span>` : ''}</span><span class="deco" aria-hidden="true">${icon(ic, 92)}</span>`;
  const cls = `hub-tile tone-${tone}${wide ? ' wide' : ''}`;
  return act ? `<button type="button" class="${cls}" data-act="${act}" ${data}>${inner}</button>` : `<a class="${cls}" href="${href}">${inner}</a>`;
}
