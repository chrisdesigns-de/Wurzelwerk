// Hochwasser-Pegel: gemerkte Pegel mit aktuellem Wasserstand und eigener Warnmarke
import { store } from '../store.js';
import { icon, esc, header, openDialog, toast, empty, confirmDialog, field } from '../ui.js';
import { isNative } from '../native.js';
import { searchStations, nearStations, cached, isStale, loadCurrent, level, trendText, fmtTime } from '../pegel.js';
import { LOCALE } from '../i18n.js';

let loading = false;
let error = '';
const refresh = () => window.dispatchEvent(new HashChangeEvent('hashchange'));

const fmtVal = (v, unit = 'cm') => v == null ? '–' : `${Math.round(v).toLocaleString(LOCALE)} ${esc(unit)}`;

/** Kompakte Zeile für die Warnungen-Übersicht */
export function pegelRow(p) {
  const c = cached(p.uuid);
  const lv = level(c, p.limit);
  return `<a class="row" href="#/pegel">
    <span class="lead sev-${lv.cls}">${icon('wave')}</span>
    <span class="grow"><span class="title">${esc(p.name)}${p.water ? ' · ' + esc(p.water) : ''}</span>
    <span class="meta">${c && c.value != null ? fmtVal(c.value, c.unit) + ' · ' : ''}${esc(lv.label)}${c && c.trend != null ? ' · ' + trendText(c.trend) : ''}</span></span>
    ${icon('chevron', 18)}</a>`;
}

function card(p) {
  const c = cached(p.uuid);
  const lv = level(c, p.limit);
  const cv = (c && c.cv) || {};
  const refs = [['MW', 'Mittelwasser'], ['MHW', 'Mittleres Hochwasser'], ['HSW', 'Höchster Schifffahrtswasserstand']]
    .filter(([k]) => cv[k] != null).map(([k, l]) => `${l}: ${fmtVal(cv[k], c.unit)}`);
  return `<section class="card alert-card sev-border-${lv.cls}">
    <div class="card-head"><div><h2>${esc(p.name)}</h2>${p.water ? `<p class="small muted">${esc(p.water)}</p>` : ''}</div>
      <button class="icon-btn" data-act="remove" data-uuid="${p.uuid}" aria-label="${esc(p.name)} entfernen">${icon('trash', 18)}</button></div>
    <p style="font-size:2rem;font-weight:700;margin-top:8px">${fmtVal(c && c.value, c && c.unit)}</p>
    <p class="small"><span class="sev-${lv.cls}" style="font-weight:600">${esc(lv.label)}</span>${c && c.trend != null ? ' · ' + trendText(c.trend) : ''}</p>
    ${c && c.time ? `<p class="small muted" style="margin-top:2px">Messung: ${fmtTime(c.time)}</p>` : ''}
    ${refs.length ? `<p class="small muted" style="margin-top:6px">${refs.map(esc).join('<br>')}</p>` : ''}
    <div class="btn-row" style="margin-top:10px">
      <button class="btn small" data-act="limit" data-uuid="${p.uuid}">${icon('bell', 16)} ${p.limit ? 'Warnmarke ' + p.limit + ' cm' : 'Warnmarke setzen'}</button>
    </div>
  </section>`;
}

export default {
  render() {
    const list = store.state.settings.pegel || [];
    const notifyOn = store.state.settings.notifyPegel !== false;
    return `
      ${header('Hochwasser-Pegel', { back: '#/lage', sub: 'PEGELONLINE · Bund', actions: list.length ? `<button class="icon-btn" data-act="reload" aria-label="Aktualisieren" ${loading ? 'disabled' : ''}>${icon('refresh')}</button>` : '' })}
      ${loading ? '<p class="small muted">Wasserstände werden geladen …</p>' : ''}
      ${error ? `<section class="card warn"><p class="small">${esc(error)}</p></section>` : ''}
      ${list.length ? list.map(card).join('') + `<button class="btn block" data-act="add">${icon('plus', 18)} Weiteren Pegel hinzufügen</button>`
        : empty('wave', 'Noch kein Pegel', isNative ? 'Merke dir Pegel an Flüssen in deiner Nähe. Die App zeigt den Wasserstand und meldet Hochwasser.' : 'Merke dir Pegel an Flüssen in deiner Nähe. Die App zeigt dir den Wasserstand.', `<button class="btn primary" data-act="add">${icon('plus', 18)} Pegel hinzufügen</button>`)}
      ${isNative && list.length ? `<p class="small muted" style="margin-top:10px">${notifyOn ? 'Die App prüft die Pegel etwa alle 30 Minuten und meldet sich, wenn ein Pegel deine Warnmarke oder das mittlere Hochwasser (MHW) erreicht.' : 'Benachrichtigungen für Pegel sind ausgeschaltet.'} <a href="#/einstellungen">Einstellungen</a></p>` : ''}
      <section class="card soft">
        <p class="small"><strong>Nur Bundeswasserstraßen:</strong> PEGELONLINE enthält Pegel an Flüssen wie Rhein, Main, Lahn, Elbe oder Donau. Für kleinere Flüsse und Bäche gibt es die Hochwasserportale der Länder: <a href="https://www.hochwasserzentralen.de" target="_blank" rel="noopener">hochwasserzentralen.de</a>.</p>
        <p class="small muted" style="margin-top:8px">Daten: Wasserstraßen- und Schifffahrtsverwaltung des Bundes, <a href="https://www.pegelonline.wsv.de" target="_blank" rel="noopener">pegelonline.wsv.de</a>, Datenlizenz Deutschland – Zero – 2.0. Rohwerte ohne Gewähr. Wurzelwerk ist kein Angebot einer Behörde; amtliche Hochwasserwarnungen kommen über NINA.</p>
      </section>`;
  },

  mounted() { refreshPegel(); },

  actions: {
    reload() { refreshPegel(true); },
    add() {
      openDialog({
        title: 'Pegel hinzufügen',
        submit: '',
        body: `<label class="field"><span class="label">Ort, Pegel oder Fluss</span>
          <input class="input" id="pegelSuche" type="search" autocomplete="off" placeholder="z. B. Gießen, Frankfurt, Lahn, Main"></label>
          <button type="button" class="btn small" id="pegelNah" style="margin-top:8px">${icon('pin', 16)} Pegel in meiner Nähe</button>
          <div class="list" id="pegelTreffer" style="margin-top:10px"></div>`,
        onOpen(dlg) {
          const inp = dlg.querySelector('#pegelSuche');
          const out = dlg.querySelector('#pegelTreffer');
          let timer, seq = 0;
          const show = (hits, note = '') => {
            out.innerHTML = hits.map(s => `<button type="button" class="row" data-uuid="${esc(s.uuid)}" data-name="${esc(s.name)}" data-water="${esc(s.water)}" style="width:100%;text-align:left;background:none;border:0;border-top:1px solid var(--line);color:inherit;font:inherit;cursor:pointer">
              <span class="grow"><span class="title">${esc(s.name)}</span><span class="meta">${esc([s.water, s.dist != null ? Math.round(s.dist) + ' km entfernt' : ''].filter(Boolean).join(' · '))}</span></span>${icon('plus', 18)}</button>`).join('')
              || `<p class="small muted">${esc(note)}</p>`;
          };
          const run = async (fn, note) => {
            const my = ++seq;
            out.innerHTML = '<p class="small muted">Suche …</p>';
            try { const hits = await fn(); if (my === seq) show(hits, note); }
            catch { if (my === seq) show([], 'Die Suche hat nicht geklappt. Prüfe die Internetverbindung.'); }
          };
          inp.addEventListener('input', () => {
            clearTimeout(timer);
            const q = inp.value.trim();
            if (q.length < 2) { out.innerHTML = ''; return; }
            timer = setTimeout(() => run(() => searchStations(q), 'Kein Pegel gefunden. PEGELONLINE kennt nur Pegel an Bundeswasserstraßen.'), 400);
          });
          dlg.querySelector('#pegelNah').addEventListener('click', () => {
            const ort = store.state.settings.wetterOrt;
            const near = (lat, lon) => run(() => nearStations(lat, lon), 'Im Umkreis von 40 km gibt es keinen Pegel an einer Bundeswasserstraße.');
            if (!navigator.geolocation) { if (ort) near(ort.lat, ort.lon); return; }
            out.innerHTML = '<p class="small muted">Standort wird ermittelt …</p>';
            navigator.geolocation.getCurrentPosition(
              p => near(p.coords.latitude, p.coords.longitude),
              () => { if (ort) near(ort.lat, ort.lon); else show([], 'Der Standort konnte nicht ermittelt werden. Such stattdessen nach einem Ort oder Fluss.'); },
              { timeout: 20000, maximumAge: 600000 });
          });
          out.addEventListener('click', e => {
            const b = e.target.closest('[data-uuid]');
            if (!b) return;
            const { uuid, name, water } = b.dataset;
            store.update(s => {
              const list = s.settings.pegel || (s.settings.pegel = []);
              if (!list.some(p => p.uuid === uuid) && list.length < 10) list.push({ uuid, name, water, limit: null });
            });
            dlg.close();
            toast(name + ' hinzugefügt');
            refreshPegel(true);
          });
        },
      });
    },
    limit({ uuid }) {
      const p = (store.state.settings.pegel || []).find(x => x.uuid === uuid);
      if (!p) return;
      const c = cached(uuid);
      const mhw = c && c.cv && c.cv.MHW;
      openDialog({
        title: 'Warnmarke für ' + p.name,
        body: field('Wasserstand in cm', `<input class="input" name="limit" type="number" inputmode="numeric" min="1" max="4999" value="${p.limit || ''}" placeholder="${mhw ? Math.round(mhw) : 'z. B. 400'}">`,
          'Die App meldet sich, wenn der Pegel diesen Wert erreicht. Leer lassen: Meldung erst ab mittlerem Hochwasser (MHW).') +
          (mhw ? `<p class="small muted" style="margin-top:8px">Mittleres Hochwasser an diesem Pegel: ${Math.round(mhw)} cm. Frag im Zweifel bei der Gemeinde nach, ab welchem Stand es bei dir kritisch wird.</p>` : ''),
        onSubmit(fd) {
          const v = parseInt(fd.get('limit'), 10);
          store.update(s => {
            const x = (s.settings.pegel || []).find(y => y.uuid === uuid);
            if (x) x.limit = Number.isFinite(v) && v > 0 && v < 5000 ? v : null;
          });
        },
      });
    },
    async remove({ uuid }) {
      const p = (store.state.settings.pegel || []).find(x => x.uuid === uuid);
      if (!p || !(await confirmDialog('Pegel entfernen?', `${p.name} wird aus deiner Liste entfernt.`, 'Entfernen'))) return;
      store.update(s => { s.settings.pegel = (s.settings.pegel || []).filter(x => x.uuid !== uuid); });
      try { localStorage.removeItem('ww-pegel:' + uuid); } catch { /* egal */ }
    },
  },
};

export async function refreshPegel(force = false) {
  const list = store.state.settings.pegel || [];
  if (!list.length || loading || !navigator.onLine) return;
  if (!force && !list.some(p => isStale(cached(p.uuid)))) return;
  loading = true; error = '';
  refresh();
  let failed = 0;
  await Promise.all(list.map(p => loadCurrent(p.uuid).catch(() => { failed++; })));
  loading = false;
  if (failed) error = failed === list.length ? 'Die Wasserstände konnten nicht geladen werden. Angezeigt wird der zuletzt gespeicherte Stand.' : 'Einige Pegel konnten nicht aktualisiert werden.';
  refresh();
}
