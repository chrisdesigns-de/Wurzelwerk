// Bereich „Draußen“: Karte, Punkte, Kompass, Routen, Tour – ohne Internet
import { store } from '../store.js';
import { header, hubTile, toast, banner } from '../ui.js';
import { native } from '../native.js';

const call = (fn, ...a) => { if (native && native[fn]) native[fn](...a); else toast('Diese Funktion gibt es in der Android-App'); };

export default {
  render() {
    const app = !!native;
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
      </div>
      ${app ? '' : '<p class="small muted" style="margin-top:12px">Karte, Kompass, Punkte und Tour-Tracker gibt es in der Android-App.</p>'}`;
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
