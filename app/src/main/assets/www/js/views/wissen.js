import { icon, esc, header, empty, banner, hubTile } from '../ui.js';
import { RATGEBER } from '../data/ratgeber.js';
import { SURVIVAL } from '../data/survival.js';

function survival(id) {
  const t = SURVIVAL.find(x => x.id === id);
  if (!t) return header('Wissen', { back: '#/wissen' }) + empty('book', 'Thema nicht gefunden', '', '<a class="btn primary" href="#/wissen">Zur Übersicht</a>');
  return `
    ${header(t.title, { back: '#/wissen', sub: 'Survival-Wissen' })}
    <section class="card illu-card">${t.img}</section>
    <section class="card dark"><p style="font-size:16px">${esc(t.intro)}</p></section>
    ${t.sections.map(s => `
      <h2 class="section-title">${esc(s.h)}</h2>
      <section class="card"><ul class="tips">${s.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></section>`).join('')}
    <section class="card soft" style="margin-top:20px">
      <p class="eyebrow">${icon('star', 14)} Für Kinder erklärt</p>
      <p style="margin-top:6px;font-size:17px">${esc(t.kids)}</p></section>
    <p class="small muted" style="padding:0 4px">Eigene Texte und Zeichnungen. Übt Knoten, Feuer und Orientierung am besten vorher in Ruhe – nicht erst im Ernstfall.</p>
  `;
}

function topic(id) {
  if (id.startsWith('s-')) return survival(id.slice(2));
  const t = RATGEBER.find(x => x.id === id);
  if (!t) return header('Wissen', { back: '#/wissen' }) + empty('book', 'Thema nicht gefunden', '', '<a class="btn primary" href="#/wissen">Zur Übersicht</a>');
  return `
    ${header(t.title, { back: '#/wissen', sub: 'Ratgeber' })}
    <section class="card dark"><p style="font-size:16px">${esc(t.intro)}</p></section>
    ${t.sections.map(s => `
      <h2 class="section-title">${esc(s.h)}</h2>
      <section class="card"><ul class="tips">${s.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></section>`).join('')}
    ${t.id === 'stromausfall' ? `<a class="btn primary block" style="margin-top:14px" href="#/blackout">${icon('bolt', 18)} Blackout-Modus öffnen</a>` : ''}
    ${t.kids ? `<section class="card soft" style="margin-top:20px">
      <p class="eyebrow">${icon('star', 14)} Für Kinder erklärt</p>
      <p style="margin-top:6px;font-size:17px">${esc(t.kids)}</p></section>` : ''}
    <section class="card source">
      <p class="small muted">Eigene Zusammenfassung, orientiert an den Empfehlungen des Bundesamts für Bevölkerungsschutz und Katastrophenhilfe (BBK). Quelle und weitere Informationen:</p>
      <a class="source-link" href="${esc(t.source.url)}" target="_blank" rel="noopener">${icon('external', 16)} ${esc(t.source.label)}</a>
    </section>
  `;
}

// Passende Bilder (Symbole und Farben) je Thema
const TOPIC_ICON = { grundlagen: 'shield', stromausfall: 'bolt', unwetter: 'wind', hochwasser: 'wave', hitze: 'thermo', waldbrand: 'flame', brand: 'flame', gefahrstoffe: 'alert', warnung: 'bell', notgepaeck: 'backpack',
  's-wasser': 'drop', 's-feuer': 'flame', 's-knoten': 'knot', 's-orientierung': 'compass', 's-waerme': 'tent', 's-signale': 'light', 's-zecken': 'bug' };
const TOPIC_TONE = { grundlagen: 'green', stromausfall: 'amber', unwetter: 'blue', hochwasser: 'teal', hitze: 'orange', waldbrand: 'red', brand: 'red', gefahrstoffe: 'purple', warnung: 'amber', notgepaeck: 'orange',
  's-wasser': 'blue', 's-feuer': 'orange', 's-knoten': 'purple', 's-orientierung': 'green', 's-waerme': 'amber', 's-signale': 'red', 's-zecken': 'teal' };

export default {
  render(param) {
    if (param) return topic(param);
    return `
      ${header('Wissen', { back: '#/start', sub: 'Auch ohne Internet verfügbar' })}
      ${banner('wissen')}
      <div class="hub-grid">
        ${hubTile({ href: '#/kueche', icon: 'cup', tone: 'amber', title: 'Notfallküche', meta: 'Rezepte aus dem Vorrat, ohne Strom', wide: true })}
      </div>
      <h2 class="section-title">Ratgeber für Notsituationen</h2>
      <div class="hub-grid">
        ${RATGEBER.map(t => hubTile({ href: '#/wissen/' + t.id, icon: TOPIC_ICON[t.id] || t.icon, tone: TOPIC_TONE[t.id] || 'green', title: t.title })).join('')}
      </div>
      <p class="small muted" style="padding:8px 4px 0">Alle Texte sind eigene Zusammenfassungen. Jedes Thema nennt die Seite des BBK als Quelle.</p>

      <h2 class="section-title">Survival-Wissen für draußen</h2>
      <div class="hub-grid">
        ${SURVIVAL.map(t => hubTile({ href: '#/wissen/s-' + t.id, icon: TOPIC_ICON['s-' + t.id] || t.icon, tone: TOPIC_TONE['s-' + t.id] || 'teal', title: t.title })).join('')}
      </div>
    `;
  },
};
