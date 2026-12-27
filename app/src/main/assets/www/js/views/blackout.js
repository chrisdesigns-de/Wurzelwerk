import { store } from '../store.js';
import { icon, esc, header, fmtNum, toast, confirmDialog } from '../ui.js';
import { vorratStatus } from '../calc.js';

// Eigene Checkliste für einen Stromausfall, nach Phasen geordnet
const PHASEN = [
  { h: 'Sofort', items: [
    ['lage', 'Prüfen: Nur unser Haus oder die ganze Straße? Sicherungskasten checken.'],
    ['licht', 'Taschenlampen und Stirnlampen holen, Kerzen nur unter Aufsicht.'],
    ['radio', 'Radio mit Batterie oder Kurbel einschalten und Nachrichten verfolgen.'],
    ['geraete', 'Empfindliche Geräte ausschalten oder ausstecken. Eine Lampe eingeschaltet lassen, um die Rückkehr des Stroms zu bemerken.'],
    ['kuehl', 'Kühlschrank und Gefriertruhe geschlossen halten.'],
  ] },
  { h: 'In den ersten Stunden', items: [
    ['akku', 'Handy-Akku schonen: Helligkeit runter, Energiesparmodus an, nur nötige Anrufe.'],
    ['familie', 'Familie kurz informieren, wo alle sind. Treffpunkt aus dem Notfallplan im Kopf behalten.'],
    ['nachbarn', 'Bei älteren oder kranken Nachbarn nachsehen.'],
    ['wasser', 'Trinkwasservorrat bereitstellen. Wenn noch Wasser läuft: Gefäße und Badewanne füllen.'],
  ] },
  { h: 'Wenn es länger dauert', items: [
    ['waerme', 'Wärme halten: einen Raum gemeinsam nutzen, Türen schließen, warme Kleidung und Decken.'],
    ['kochen', 'Mahlzeiten aus der Notfallküche planen. Kocher nur im Freien oder bei guter Lüftung.'],
    ['co', 'Niemals Grill, Gasheizer oder Notstromaggregat in Innenräumen betreiben.'],
    ['muell', 'Abfall und Lebensmittelreste geschlossen aufbewahren.'],
  ] },
  { h: 'Wenn der Strom zurück ist', items: [
    ['nach-kuehl', 'Lebensmittel im Kühlschrank prüfen, Aufgetautes nicht wieder einfrieren.'],
    ['nach-geraete', 'Geräte nach und nach wieder einschalten.'],
    ['nach-vorrat', 'Vorräte, Batterien und Powerbanks wieder auffüllen.'],
  ] },
];

function since(iso) {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (min < 60) return `${min} Min.`;
  const h = Math.floor(min / 60);
  if (h < 48) return `${h} Std. ${min % 60} Min.`;
  return `${Math.floor(h / 24)} Tagen`;
}

let timer = null;

export default {
  render() {
    const s = store.state;
    const b = s.settings.blackout || {};
    const v = vorratStatus(s);
    const energie = s.vorrat.filter(i => i.cat === 'energie');
    const kontakte = s.plan.kontakte.filter(k => k.tel);
    if (!b.active) {
      return `
        ${header('Blackout-Modus', { back: '#/sos', sub: 'Stromausfall' })}
        <section class="card dark">
          <p>Der Strom ist weg? Der Blackout-Modus führt dich Schritt für Schritt durch die ersten Stunden, zeigt deine Vorräte für Licht und Wärme und spart Akku mit einem tiefschwarzen Bildschirm.</p>
        </section>
        <button class="btn primary block big-btn" data-act="start">${icon('bolt', 20)} Blackout-Modus starten</button>
        <a class="btn block" style="margin-top:10px" href="#/wissen/stromausfall">${icon('book', 18)} Ratgeber Stromausfall lesen</a>
      `;
    }
    const total = PHASEN.reduce((a, p) => a + p.items.length, 0);
    const done = Object.values(b.done || {}).filter(Boolean).length;
    return `
      ${header('Blackout-Modus', { back: '#/sos', sub: 'Stromausfall · aktiv' })}
      <section class="card dark">
        <p class="eyebrow">Seit</p>
        <p style="font-size:30px;font-weight:800" id="bo-since">${since(b.start)}</p>
        <p class="small on-dark-muted">${done} von ${total} Schritten erledigt</p>
      </section>

      <div class="grid-2">
        <a class="btn big-btn" href="#/sos">${icon('light', 18)} Licht & SOS</a>
        <a class="btn big-btn" href="#/kueche">${icon('cup', 18)} Notfallküche</a>
        <a class="btn big-btn" href="#/radio/blackout">${icon('radio', 18)} Notfallradio</a>
        <a class="btn big-btn" href="#/warnungen">${icon('alert', 18)} Warnungen</a>
      </div>

      <section class="card">
        <h2>Vorräte</h2>
        <ul class="tips" style="margin-top:8px">
          <li>Wasser reicht etwa <strong>${fmtNum(v.waterDays)}</strong> Tage, Essen etwa <strong>${fmtNum(v.foodDays)}</strong> Tage.</li>
          <li>${energie.length ? 'Licht, Wärme & Energie: ' + esc(energie.map(e => e.name).join(', ')) : 'Keine Vorräte für Licht und Energie eingetragen.'}</li>
        </ul>
      </section>

      ${PHASEN.map(p => `
        <h2 class="section-title">${esc(p.h)}</h2>
        <div class="list">${p.items.map(([id, text]) => `<div class="row ${b.done && b.done[id] ? 'done' : ''}">
          <input type="checkbox" class="check" id="bo-${id}" ${b.done && b.done[id] ? 'checked' : ''} data-change="toggle" data-id="${id}">
          <label class="grow" for="bo-${id}"><span class="title" style="font-weight:500">${esc(text)}</span></label></div>`).join('')}</div>`).join('')}

      ${kontakte.length ? `<h2 class="section-title">Kontakte</h2><div class="list">${kontakte.map(k => `<a class="row" href="tel:${esc(k.tel.replace(/[^\d+]/g, ''))}"><span class="lead">${icon('phone', 18)}</span><span class="grow"><span class="title">${esc(k.name)}</span><span class="meta">${esc(k.tel)}</span></span></a>`).join('')}</div>` : ''}

      <button class="btn ghost block" style="margin-top:20px" data-act="stop">Strom ist zurück – Modus beenden</button>
    `;
  },
  mounted() {
    clearInterval(timer);
    const b = store.state.settings.blackout || {};
    if (b.active) {
      timer = setInterval(() => {
        const el = document.getElementById('bo-since');
        if (el) el.textContent = since(b.start); else clearInterval(timer);
      }, 30000);
    }
  },
  leave() { clearInterval(timer); },
  actions: {
    start() {
      store.update(s => { s.settings.blackout = { active: true, start: new Date().toISOString(), done: {} }; });
      toast('Blackout-Modus aktiv – der Bildschirm spart jetzt Strom');
    },
    toggle({ id }, el) {
      store.update(s => { s.settings.blackout.done = { ...(s.settings.blackout.done || {}), [id]: el.checked }; });
    },
    async stop() {
      if (await confirmDialog('Blackout-Modus beenden?', 'Gut, dass der Strom zurück ist. Denk daran, Vorräte und Batterien wieder aufzufüllen.', 'Beenden')) {
        store.update(s => { s.settings.blackout = { active: false }; });
        location.hash = '#/start';
      }
    },
  },
};
