// Amtliche Warnungen (NINA) für die gewählten Kreise
import { store } from '../store.js';
import { icon, esc, header, openDialog, toast, empty } from '../ui.js';
import { isNative } from '../native.js';
import { ninaNote } from '../web.js';
import { pegelRow, refreshPegel } from './pegel.js';
import { LOCALE, LANG } from '../i18n.js';
import {
  SEVERITY, PROVIDER, sev, searchKreise, kreisName, cachedDashboard, cachedWarning,
  isStale, loadDashboard, loadWarning, currentWarnings, fmtTime,
} from '../nina.js';

let loading = false;
let error = '';
let detailLoading = false;
let detailError = '';
const refresh = () => window.dispatchEvent(new HashChangeEvent('hashchange'));

export function ratgeberForText(text) {
  const e = String(text || '').toUpperCase();
  if (/STROM|BLACKOUT/.test(e)) return 'stromausfall';
  if (/WALDBRAND/.test(e)) return 'waldbrand';
  if (/BRAND|FEUER|RAUCH/.test(e)) return 'brand';
  if (/GEFAHRSTOFF|CHEMIKAL|GAS|AUSTRITT|STOFF/.test(e)) return 'gefahrstoffe';
  if (/HOCHWASSER|STARKREGEN|ÜBERFLUT|PEGEL|DAUERREGEN/.test(e)) return 'hochwasser';
  if (/HITZE/.test(e)) return 'hitze';
  if (/GEWITTER|STURM|ORKAN|WIND|BÖEN|HAGEL|TORNADO|GLÄTTE|SCHNEE|FROST/.test(e)) return 'unwetter';
  return null;
}

export function warnRow(w, withRegion = false) {
  const sv = sev(w.severity);
  const cancel = /cancel/i.test(w.msgType);
  return `<a class="row" href="#/warnungen/${encodeURIComponent(w.id)}">
    <span class="lead sev-${cancel ? 'ok' : sv.cls}">${icon(cancel ? 'check' : 'alert')}</span>
    <span class="grow"><span class="title">${esc(w.headline)}</span>
    <span class="meta">${esc([cancel ? 'Entwarnung' : sv.label, PROVIDER[w.provider] || w.provider, fmtTime(w.sent), withRegion ? kreisName(w.region) : ''].filter(Boolean).join(' · '))}</span></span>
    ${icon('chevron', 18)}</a>`;
}

function regionsCard(s) {
  const regions = s.settings.warnRegions || [];
  return `<section class="card">
    <div class="card-head"><h2>Meine Regionen</h2><button class="btn small" data-act="addRegion">${icon('plus', 16)} Hinzufügen</button></div>
    ${regions.length ? `<div class="chips" style="margin-top:10px">${regions.map(r => `<button class="chip" data-act="removeRegion" data-kgs="${r}" aria-label="${esc(kreisName(r))} entfernen">${esc(kreisName(r))} ${icon('x', 14)}</button>`).join('')}</div>`
      : `<p class="small muted" style="margin-top:6px">Wähle deinen Kreis – und gern auch den von Familie, Arbeit oder Urlaubsort.</p>`}
  </section>`;
}

function pegelCard(s) {
  const list = s.settings.pegel || [];
  return `<section class="card">
    <div class="card-head"><h2>Hochwasser-Pegel</h2><a class="btn small" href="#/pegel">${list.length ? 'Verwalten' : icon('plus', 16) + ' Hinzufügen'}</a></div>
    ${list.length ? `<div class="list" style="margin-top:10px">${list.map(pegelRow).join('')}</div>`
      : `<p class="small muted" style="margin-top:6px">${isNative ? 'Wasserstände von Flüssen in deiner Nähe, mit Meldung bei Hochwasser.' : 'Wasserstände von Flüssen in deiner Nähe.'}</p>`}
  </section>`;
}

function notifyCard(s) {
  const lvl = s.settings.warnLevel || 'Moderate';
  if (!isNative) return '';
  const opt = (v, l) => `<button class="chip ${lvl === v ? 'on' : ''}" data-act="warnLevel" data-v="${v}">${l}</button>`;
  return `<section class="card">
    <h2>Benachrichtigen bei</h2>
    <div class="chips" style="margin-top:10px">${opt('Minor', 'Allen Meldungen')}${opt('Moderate', 'Warnungen')}${opt('Severe', 'Nur Gefahr')}${opt('off', 'Aus')}</div>
    <p class="small muted" style="margin-top:8px">Die App fragt etwa alle 15 Minuten neue Meldungen ab, solange Internet verfügbar ist.</p>
  </section>`;
}

function list(s) {
  const regions = s.settings.warnRegions || [];
  const items = currentWarnings(s);
  const ages = regions.map(r => cachedDashboard(r)).filter(Boolean).map(c => c.at);
  const at = ages.length ? Math.min(...ages) : 0;
  return `
    ${header('Warnungen', { back: '#/lage', sub: 'Quelle: warnung.bund.de', actions: regions.length ? `<button class="icon-btn" data-act="reload" aria-label="Aktualisieren" ${loading ? 'disabled' : ''}>${icon('refresh')}</button>` : '' })}
    ${LANG === 'en' ? GERMAN_NOTE : ''}
    ${ninaNote()}
    ${regionsCard(s)}
    ${pegelCard(s)}
    <a class="card row" style="text-decoration:none" href="#/radio/warnungen"><span class="lead">${icon('radio', 18)}</span><span class="grow"><span class="title">Notfallradio</span><span class="meta">Durchsagen bei Stromausfall – Sender und Frequenzen</span></span>${icon('chevron', 18)}</a>
    ${regions.length ? `
      ${loading ? `<p class="small muted">Warnungen werden geladen …</p>` : ''}
      ${error ? `<section class="card warn"><p class="small">${esc(error)}</p></section>` : ''}
      ${items.length ? `<div class="list">${items.map(w => warnRow(w, regions.length > 1)).join('')}</div>`
        : (at ? `<section class="card soft"><h2>Keine Warnungen</h2><p class="small" style="margin-top:4px">Für deine Regionen liegen gerade keine Meldungen vor.</p></section>` : '')}
      ${at ? `<p class="small muted" style="margin-top:8px">Stand: ${new Date(at).toLocaleString(LOCALE, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} Uhr</p>` : ''}
      ${notifyCard(s)}` : empty('alert', 'Noch keine Region', 'Füge deinen Kreis hinzu, um amtliche Warnungen zu sehen.', `<button class="btn primary" data-act="addRegion">${icon('plus', 18)} Region hinzufügen</button>`)}
    <section class="card">
      <p class="small muted">Quelle: Bundesamt für Bevölkerungsschutz und Katastrophenhilfe (NINA, <a href="https://warnung.bund.de" target="_blank" rel="noopener">warnung.bund.de</a>). Meldungen werden unverändert angezeigt. Wurzelwerk ist kein Angebot einer Behörde. Verlass dich im Ernstfall zusätzlich auf Cell Broadcast, Radio und Sirenen.</p>
    </section>`;
}

function detail(id) {
  const d = cachedWarning(id);
  const sv = sev(d ? d.severity : 'Unknown');
  if (!d) {
    return `${header('Warnung', { back: '#/warnungen', sub: 'Quelle: warnung.bund.de' })}
      ${detailError ? `<section class="card warn"><p class="small">${esc(detailError)}</p></section>` : `<p class="small muted">Meldung wird geladen …</p>`}`;
  }
  const rg = ratgeberForText(d.event + ' ' + d.headline);
  const cancel = /cancel/i.test(d.msgType);
  const src = (currentWarnings(store.state).find(w => w.id === id) || {}).provider;
  const via = PROVIDER[src] || src || '';
  return `
    ${header('Warnung', { back: '#/warnungen', sub: cancel ? 'Entwarnung' : sv.label })}
    ${LANG === 'en' ? GERMAN_NOTE : ''}
    <section class="card alert-card sev-border-${cancel ? 'ok' : sv.cls}">
      <p class="eyebrow">${esc(cancel ? 'Entwarnung' : sv.label)}${d.event ? ' · ' + esc(d.event) : ''}</p>
      <h2 style="margin-top:4px">${esc(d.headline)}</h2>
      <p class="small muted" style="margin-top:4px">${esc([d.onset ? 'Ab ' + fmtTime(d.onset) : '', d.expires ? 'bis ' + fmtTime(d.expires) : ''].filter(Boolean).join(' '))}</p>
      ${d.description ? `<p style="margin-top:10px;white-space:pre-line">${esc(d.description)}</p>` : ''}
    </section>
    ${d.instruction ? `<section class="card warn"><p class="eyebrow" style="color:inherit">Handlungsempfehlungen</p><p style="margin-top:6px;white-space:pre-line">${esc(d.instruction)}</p></section>` : ''}
    ${rg ? `<a class="btn block" href="#/wissen/${rg}">${icon('book', 18)} Was tun? Zum Ratgeber</a>` : ''}
    <section class="card">
      ${d.sender ? `<p class="small"><strong>Absender:</strong> ${esc(d.sender)}</p>` : ''}
      ${via ? `<p class="small" style="margin-top:4px"><strong>Herausgegeben über:</strong> ${esc(via)}</p>` : ''}
      ${d.areas ? `<p class="small" style="margin-top:4px"><strong>Gebiet:</strong> ${esc(d.areas)}</p>` : ''}
      <p class="small muted" style="margin-top:8px">Quelle: warnung.bund.de (BBK). Prüfe die Echtheit einer Meldung im Zweifel auf <a href="https://warnung.bund.de" target="_blank" rel="noopener">warnung.bund.de</a>.</p>
    </section>`;
}

export async function refreshWarnings(force = false) {
  const regions = store.state.settings.warnRegions || [];
  if (!regions.length || loading || !navigator.onLine) return;
  if (!force && !regions.some(r => isStale(cachedDashboard(r)))) return;
  loading = true; error = '';
  refresh();
  let failed = 0;
  await Promise.all(regions.map(r => loadDashboard(r).catch(() => { failed++; })));
  loading = false;
  if (failed) error = failed === regions.length
    ? 'Die Warnungen konnten nicht geladen werden. Angezeigt wird der zuletzt gespeicherte Stand.'
    : 'Einige Regionen konnten nicht aktualisiert werden.';
  refresh();
}

// Amtliche Texte gibt es nur auf Deutsch; in der englischen Fassung kurz darauf hinweisen
const GERMAN_NOTE = `<p class="small muted" style="margin:0 0 12px">Official alerts are published by the German authorities in German and are shown unchanged.</p>`;

export default {
  render(param) {
    return param ? detail(decodeURIComponent(param)) : list(store.state);
  },

  async mounted(el, param) {
    if (!param) { refreshWarnings(); refreshPegel(); return; }
    const id = decodeURIComponent(param);
    const c = cachedWarning(id);
    if ((c && Date.now() - c.at < 5 * 60 * 1000) || detailLoading || !navigator.onLine) {
      if (!c && !navigator.onLine && !detailError) { detailError = 'Ohne Internet ist diese Meldung nicht verfügbar.'; refresh(); }
      return;
    }
    detailLoading = true; detailError = '';
    try { await loadWarning(id); } catch { if (!c) detailError = 'Die Meldung konnte nicht geladen werden.'; }
    detailLoading = false;
    refresh();
  },

  actions: {
    reload() { refreshWarnings(true); },
    addRegion() {
      openDialog({
        title: 'Region hinzufügen',
        submit: '',
        body: `<label class="field"><span class="label">Kreis oder Stadt</span>
          <input class="input" id="kreisSuche" type="search" autocomplete="off" placeholder="z. B. Vogelsberg, Gießen, München"></label>
          <div class="list" id="kreisTreffer" style="margin-top:10px"></div>
          <p class="small muted" style="margin-top:8px">Warnungen gibt es auf Ebene der Landkreise und kreisfreien Städte.</p>`,
        onOpen(dlg) {
          const inp = dlg.querySelector('#kreisSuche');
          const out = dlg.querySelector('#kreisTreffer');
          const show = () => {
            const hits = searchKreise(inp.value);
            out.innerHTML = hits.map(k => `<button type="button" class="row" data-kgs="${k[0]}" style="width:100%;text-align:left;background:none;border:0;border-top:1px solid var(--line);color:inherit;font:inherit;cursor:pointer">
              <span class="grow"><span class="title">${esc(k[1])}</span><span class="meta">${esc(k[2])}</span></span>${icon('plus', 18)}</button>`).join('')
              || (inp.value.trim().length >= 2 ? '<p class="small muted">Nichts gefunden.</p>' : '');
          };
          inp.addEventListener('input', show);
          out.addEventListener('click', e => {
            const b = e.target.closest('[data-kgs]');
            if (!b) return;
            const kgs = b.dataset.kgs;
            store.update(s => {
              const list = s.settings.warnRegions || (s.settings.warnRegions = []);
              if (!list.includes(kgs)) list.push(kgs);
            });
            dlg.close();
            toast(kreisName(kgs) + ' hinzugefügt');
            refreshWarnings(true);
          });
        },
      });
    },
    removeRegion({ kgs }) {
      store.update(s => { s.settings.warnRegions = (s.settings.warnRegions || []).filter(r => r !== kgs); });
      try { localStorage.removeItem('ww-nina:' + kgs); } catch { /* egal */ }
    },
    warnLevel({ v }) {
      store.update(s => { s.settings.warnLevel = v; });
    },
  },
};

export { SEVERITY };
