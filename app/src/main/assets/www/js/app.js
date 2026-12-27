import { store } from './store.js';
import { initLang } from './i18n.js';
import { icon } from './ui.js';
import { syncReminders } from './reminders.js';
import start from './views/start.js';
import vorrat from './views/vorrat.js';
import rucksack from './views/rucksack.js';
import reisen from './views/reisen.js';
import familie from './views/familie.js';
import kinder from './views/kinder.js';
import einstellungen from './views/einstellungen.js';
import wissen from './views/wissen.js';
import sos from './views/sos.js';
import importView from './views/import.js';
import kueche from './views/kueche.js';
import blackout from './views/blackout.js';
import wetter from './views/wetter.js';
import warnungen from './views/warnungen.js';
import datenschutz from './views/datenschutz.js';
import pegel from './views/pegel.js';
import radio from './views/radio.js';
import vorsorge from './views/vorsorge.js';
import lage from './views/lage.js';
import draussen from './views/draussen.js';
import feedback from './views/feedback.js';
import kompass from './views/kompass.js';
import { initNav, track, tabTapped, backTarget, goBack, activeTab } from './nav.js';
import { syncNative } from './nativesync.js';

const VIEWS = { start, vorrat, rucksack, reisen, familie, kinder, einstellungen, wissen, sos, import: importView, kueche, blackout, wetter, warnungen, datenschutz, pegel, radio, vorsorge, lage, draussen, feedback, kompass };

// Fünf Bereiche nach Situation, SOS immer in der Mitte
const NAV = [
  ['start', 'Start', 'home', ['start', 'lage', 'warnungen', 'pegel', 'wetter', 'radio', 'einstellungen', 'datenschutz', 'feedback']],
  ['vorsorge', 'Vorsorge', 'box', ['vorsorge', 'vorrat', 'rucksack', 'reisen', 'familie', 'kinder']],
  ['sos', 'Notfall', 'sos', ['sos', 'blackout']],
  ['draussen', 'Draußen', 'mountain', ['draussen', 'kompass']],
  ['wissen', 'Wissen', 'book', ['wissen', 'kueche']],
];

const viewEl = document.getElementById('view');
const navEl = document.getElementById('nav');
let current = { name: 'start', param: '' };

function parseRoute() {
  const hash = location.hash.replace(/^#\/?/, '');
  const [name, ...rest] = hash.split('/');
  return { name: VIEWS[name] ? name : 'start', param: rest.join('/') };
}

function renderNav() {
  const tab = activeTab(NAV.map(n => n[0]).filter(id => id !== 'start'));
  navEl.innerHTML = NAV.map(([id, label, ic, group]) => {
    const active = tab ? id === tab : group.includes(current.name);
    if (id === 'sos') return `<a href="#/sos" class="nav-sos ${active ? 'active' : ''}" ${active ? 'aria-current="page"' : ''} aria-label="Notfall – SOS"><span class="sos-dot"><b>SOS</b></span><span>${label}</span></a>`;
    return `<a href="#/${id}" class="${active ? 'active' : ''}" ${active ? 'aria-current="page"' : ''} aria-label="${label}">${icon(ic, 22)}<span>${label}</span></a>`;
  }).join('');
  fitNav();
}

// Passen die Beschriftungen bei großer Schrift nicht mehr, nur Symbole zeigen
function fitNav() {
  navEl.classList.remove('compact');
  const tooWide = [...navEl.querySelectorAll('a > span:last-child')].some(s => s.scrollWidth > s.clientWidth + 1);
  navEl.classList.toggle('compact', tooWide);
  // „SOS“ im Kreis bei großer Schrift verkleinern, damit es nicht abgeschnitten wird
  const dot = navEl.querySelector('.sos-dot'), b = dot && dot.firstElementChild;
  if (b) {
    b.style.transform = '';
    const k = (dot.clientWidth - 10) / b.offsetWidth;
    if (k < 1) b.style.transform = `scale(${k.toFixed(2)})`;
  }
}
window.addEventListener('resize', fitNav);

function render({ keepScroll = false } = {}) {
  const view = VIEWS[current.name];
  const y = window.scrollY;
  const focusId = document.activeElement && document.activeElement.id;
  viewEl.innerHTML = view.render(current.param);
  const back = viewEl.querySelector('.top [data-back]');
  if (back) back.setAttribute('href', backTarget(back.getAttribute('href')));
  document.body.classList.toggle('kids', current.name === 'kinder');
  document.body.classList.toggle('onboarding', current.name === 'start' && !store.state.settings.onboarded);
  document.body.classList.toggle('blackout', !!(store.state.settings.blackout && store.state.settings.blackout.active));
  renderNav();
  if (keepScroll) window.scrollTo(0, y);
  else window.scrollTo(0, 0);
  if (focusId) {
    const f = document.getElementById(focusId);
    if (f) f.focus();
  }
  if (view.mounted) view.mounted(viewEl, current.param);
}

navEl.addEventListener('click', e => { const a = e.target.closest('a'); if (a && a.getAttribute('href') !== location.hash) tabTapped(); });

viewEl.addEventListener('click', e => {
  const el = e.target.closest('[data-back]');
  if (!el) return;
  e.preventDefault();
  goBack(el.getAttribute('href'));
});

// Zurück-Geste der Android-App: erst offene Fenster schließen, dann wie der Pfeil.
// Liefert false, wenn die App geschlossen werden soll (auf der Startseite).
window.wwBack = () => {
  const layer = document.querySelector('.scanner-close') || document.querySelector('.sos-overlay');
  if (layer) { layer.click(); return true; }
  const dlg = document.querySelector('dialog[open]');
  if (dlg) { dlg.close(); return true; }
  const back = viewEl.querySelector('.top [data-back]');
  if (!back) return false;
  goBack(back.getAttribute('href'));
  return true;
};

window.addEventListener('hashchange', () => {
  track();
  const next = parseRoute();
  if (next.name !== current.name && VIEWS[current.name].leave) VIEWS[current.name].leave();
  current = next;
  render();
});

store.subscribe(s => { render({ keepScroll: true }); syncReminders(s); syncNative(s); });

// Ereignisse zentral verteilen: data-act (Klick), data-change (Eingabe)
viewEl.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || !viewEl.contains(el)) return;
  const fn = VIEWS[current.name].actions?.[el.dataset.act];
  if (fn) {
    e.preventDefault();
    fn(el.dataset, el, e);
  }
});

viewEl.addEventListener('change', e => {
  const el = e.target.closest('[data-change]');
  if (!el) return;
  const fn = VIEWS[current.name].actions?.[el.dataset.change];
  if (fn) fn(el.dataset, el, e);
});

viewEl.addEventListener('submit', e => {
  const el = e.target.closest('form[data-submit]');
  if (!el) return;
  e.preventDefault();
  const fn = VIEWS[current.name].actions?.[el.dataset.submit];
  if (fn) fn(el.dataset, el, e);
});

// Sprache vor dem ersten Anzeigen laden
await initLang();
initNav();
current = parseRoute();
render();
syncReminders(store.state);
syncNative(store.state);

// Offline-Unterstützung und Updates
if ('serviceWorker' in navigator && location.protocol !== 'file:' && !window.WurzelwerkNative) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
    .then(reg => {
      // bei jedem Start und jede Stunde nach einer neuen Version fragen
      reg.update().catch(() => {});
      setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
    })
    .catch(err => console.warn('Service Worker nicht registriert', err));

  // Neue Version aktiv: neu laden, außer jemand tippt gerade in einem Dialog
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    if (document.querySelector('dialog[open]')) {
      showUpdateBanner();
    } else {
      reloading = true;
      location.reload();
    }
  });
}

function showUpdateBanner() {
  if (document.getElementById('updateBanner')) return;
  const el = document.createElement('div');
  el.id = 'updateBanner';
  el.className = 'update-banner';
  el.setAttribute('role', 'status');
  el.innerHTML = '<span>Eine neue Version ist bereit.</span><button class="btn small light" type="button">Neu laden</button>';
  el.querySelector('button').addEventListener('click', () => location.reload());
  document.body.appendChild(el);
}
