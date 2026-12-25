// Bereich „Draußen“: Karte, Punkte, Kompass, Routen, Tour – ohne Internet
import { store } from '../store.js';
import { header, hubTile, toast, banner, icon } from '../ui.js';
import { native } from '../native.js';
import { isIOS } from '../web.js';

const call = (fn, ...a) => { if (native && native[fn]) native[fn](...a); else toast('Diese Funktion gibt es in der Android-App'); };

// Web-App: nur zeigen, was dort funktioniert, und offen sagen, was fehlt
function webView() {
  const no = (ic, title, meta) => `<div class="row"><span class="lead">${icon(ic, 18)}</span><span class="grow"><span class="title">${title}</span><span class="meta">${meta}</span></span></div>`;
  return `
    ${header('Draußen', { sub: 'Unterwegs im Wald und auf Tour – auch ohne Netz' })}
    ${banner('draussen')}
    <div class="hub-grid">
      ${hubTile({ href: '#/sos', icon: 'pin', tone: 'red', title: 'Mein Standort', meta: 'Koordinaten für den Notruf' })}
      ${hubTile({ href: '#/kompass', icon: 'compass', tone: 'blue', title: 'Kompass', meta: 'Mit Peilung' })}
      ${hubTile({ href: '#/sos', icon: 'cross', tone: 'orange', title: 'Rettungspunkte', meta: 'Treffpunkte im Wald' })}
      ${hubTile({ href: '#/wetter', icon: 'cloudsun', tone: 'amber', title: 'Wetter', meta: 'Für die Tour' })}
      ${hubTile({ href: '#/reisen', icon: 'backpack', tone: 'teal', title: 'Packlisten', meta: 'Für Tour, Camping und Hütte' })}
      ${hubTile({ href: '#/wissen', icon: 'book', tone: 'green', title: 'Wissen', meta: 'Orientierung, Feuer, Knoten' })}
    </div>
    <h2 class="section-title">${isIOS ? 'Auf dem iPhone noch nicht verfügbar' : 'Nur in der Android-App'}</h2>
    <div class="list">
      ${no('map', 'Offline-Karte und Routen', 'Nutze solange eine Karten-App mit Offline-Karten.')}
      ${no('mountain', 'Tour-Tracker', 'Sag jemandem Bescheid, wohin du gehst und wann du zurück bist.')}
    </div>`;
}

export default {
  render() {
    if (!native) return webView();
    return `
      ${header('Draußen', { sub: 'Unterwegs im Wald und auf Tour – auch ohne Netz' })}
      ${banner('draussen')}
      <div class="hub-grid">
        ${hubTile({ act: 'map', icon: 'map', tone: 'green', title: 'Offline-Karte', meta: 'Karten laden, Standort, Rettungspunkte', wide: true })}
        ${hubTile({ act: 'points', icon: 'flag', tone: 'orange', title: 'Punkte', meta: 'Merken und hinführen lassen' })}
        ${hubTile({ act: 'compass', icon: 'compass', tone: 'blue', title: 'Kompass', meta: 'Mit Peilung' })}
        ${hubTile({ act: 'routes', icon: 'route', tone: 'teal', title: 'Routen', meta: 'Planen, GPX, Navigation' })}
        ${hubTile({ act: 'tour', icon: 'mountain', tone: 'purple', title: 'Tour-Tracker', meta: 'Tour anmelden, Rückkehr' })}
        ${hubTile({ act: 'rescue', icon: 'cross', tone: 'red', title: 'Rettungspunkte', meta: 'Treffpunkte im Wald' })}
        ${hubTile({ href: '#/wetter', icon: 'cloudsun', tone: 'amber', title: 'Wetter', meta: 'Für die Tour' })}
      </div>`;
  },
  actions: {
    map() { call('openMap'); },
    points() { call('openPoints'); },
    compass() { call('openCompass'); },
    routes() { call('openRoutes'); },
    rescue() { call('openRescue'); },
    tour() {
      const k = store.state.plan.kontakte.filter(x => x.tel).map(x => ({ name: x.name, tel: x.tel }));
      call('openTour', JSON.stringify(k));
    },
  },
};
