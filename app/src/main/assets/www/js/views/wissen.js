import { icon, esc, header, empty, banner } from '../ui.js';
import { RATGEBER } from '../data/ratgeber.js';
import { SURVIVAL } from '../data/survival.js';

function survival(id) {
  const t = SURVIVAL.find(x => x.id === id);
  if (!t) return empty('book', 'Thema nicht gefunden', '', '<a class="btn primary" href="#/wissen">Zur Übersicht</a>');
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
  if (!t) return empty('book', 'Thema nicht gefunden', '', '<a class="btn primary" href="#/wissen">Zur Übersicht</a>');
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

export default {
  render(param) {
    if (param) return topic(param);
    return `
      ${header('Wissen', { sub: 'Auch ohne Internet verfügbar' })}
      ${banner('wissen')}
      <h2 class="section-title">Ratgeber für Notsituationen</h2>
      <div class="list">
        ${RATGEBER.map(t => `<a class="row" href="#/wissen/${t.id}">
          <span class="lead">${icon(t.icon)}</span>
          <span class="grow"><span class="title">${esc(t.title)}</span><span class="meta">${esc(t.intro.split('. ')[0].slice(0, 70))}${t.intro.length > 70 ? '…' : ''}</span></span>
          ${icon('chevron', 18)}</a>`).join('')}
      </div>
      <p class="small muted" style="padding:0 4px">Alle Texte sind eigene Zusammenfassungen. Jedes Thema nennt die Seite des BBK als Quelle.</p>

      <h2 class="section-title">Survival-Wissen für draußen</h2>
      <div class="list">
        ${SURVIVAL.map(t => `<a class="row" href="#/wissen/s-${t.id}">
          <span class="lead">${icon(t.icon)}</span>
          <span class="grow"><span class="title">${esc(t.title)}</span><span class="meta">${esc(t.intro.split('. ')[0].slice(0, 70))}${t.intro.length > 70 ? '…' : ''}</span></span>
          ${icon('chevron', 18)}</a>`).join('')}
      </div>
    `;
  },
};
