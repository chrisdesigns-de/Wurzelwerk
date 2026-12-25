// Bereich „Lage“: Warnungen, Pegel, Wetter und Radio an einem Ort
import { store } from '../store.js';
import { icon, esc, header, hubTile } from '../ui.js';
import { currentWarnings } from '../nina.js';
import { ninaNote } from '../web.js';
import { warnRow, refreshWarnings } from './warnungen.js';
import { pegelRow, refreshPegel } from './pegel.js';
import { cached as wxCached, activeAlerts, CONDITION } from '../weather.js';

export default {
  render() {
    const s = store.state;
    const regions = s.settings.warnRegions || [];
    const ws = currentWarnings(s).filter(w => !/cancel/i.test(w.msgType));
    const pegel = s.settings.pegel || [];
    const o = s.settings.wetterOrt;
    const wx = o ? wxCached(o.lat, o.lon) : null;
    const cur = wx && wx.current;
    const al = o ? activeAlerts(wx) : [];
    return `
      ${header('Lage', { back: '#/start', sub: 'Was gerade draußen passiert' })}
      ${ninaNote()}

      <div class="card-head" style="margin:6px 4px 8px"><h2 class="section-title" style="margin:0">Amtliche Warnungen</h2><a class="btn small" href="#/warnungen">${regions.length ? 'Alle' : 'Einrichten'}</a></div>
      ${!regions.length ? `<p class="small muted" style="padding:0 4px">Wähle deinen Kreis, dann erscheinen hier die Warnungen aus NINA.</p>`
        : ws.length ? `<div class="list">${ws.slice(0, 4).map(w => warnRow(w, regions.length > 1)).join('')}</div>`
        : `<section class="card soft"><p class="small">Für deine Regionen liegen gerade keine Warnungen vor.</p></section>`}

      <div class="card-head" style="margin:18px 4px 8px"><h2 class="section-title" style="margin:0">Hochwasser-Pegel</h2><a class="btn small" href="#/pegel">${pegel.length ? 'Alle' : 'Einrichten'}</a></div>
      ${pegel.length ? `<div class="list">${pegel.map(pegelRow).join('')}</div>` : `<p class="small muted" style="padding:0 4px">Merke dir Pegel an Flüssen in deiner Nähe.</p>`}

      <h2 class="section-title">Wetter</h2>
      <a class="row card" style="text-decoration:none" href="#/wetter"><span class="lead">${icon('cloudsun')}</span><span class="grow">
        <span class="title">${cur && Number.isFinite(cur.temperature) ? Math.round(cur.temperature) + ' °C' + (CONDITION[cur.icon] ? ', ' + esc(CONDITION[cur.icon]) : '') : o ? esc(o.name || 'Wetter') : 'Wetter einrichten'}</span>
        <span class="meta">${al.length ? esc(al.length + ' Unwetterwarnung' + (al.length > 1 ? 'en' : '') + ' des DWD') : o ? esc(o.name || '') + ' · Vorhersage des DWD' : 'Ort wählen für Vorhersage und Unwetterwarnungen'}</span></span>${icon('chevron', 18)}</a>

      <h2 class="section-title">Bei Stromausfall</h2>
      <div class="hub-grid">
        ${hubTile({ href: '#/radio/lage', icon: 'radio', tone: 'teal', title: 'Notfallradio', meta: 'Sender und Frequenzen' })}
        ${hubTile({ href: '#/blackout', icon: 'bolt', tone: 'amber', title: 'Blackout-Modus', meta: 'Checkliste, Akku sparen' })}
      </div>
      <p class="small muted" style="margin-top:12px">Warnungen: NINA (BBK) · Pegel: PEGELONLINE (WSV) · Wetter: DWD. Wurzelwerk ist kein Angebot einer Behörde.</p>`;
  },
  mounted() { refreshWarnings(); refreshPegel(); },
};
