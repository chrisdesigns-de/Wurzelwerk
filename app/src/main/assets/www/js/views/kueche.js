import { store } from '../store.js';
import { icon, esc, header, empty, daysUntil, fmtDate, shareText } from '../ui.js';
import { REZEPTE, KOCHARTEN, KUECHE_HINWEISE } from '../data/kueche.js';

let filter = 'alle';
const refresh = () => window.dispatchEvent(new HashChangeEvent('hashchange'));

// Passende Vorräte für eine Zutat suchen (nicht abgelaufen, Menge > 0)
function findStock(z, vorrat) {
  return vorrat.filter(v => v.cat === z.cat && (Number(v.qty) || 0) > 0 && !(v.mhd && daysUntil(v.mhd) < 0) &&
    (!z.keys.length || z.keys.some(k => v.name.toLowerCase().includes(k))));
}

export function bewerte(r, vorrat) {
  const res = r.zutaten.map(z => ({ ...z, stock: findStock(z, vorrat) }));
  const pflicht = res.filter(z => !z.optional);
  const fehlt = pflicht.filter(z => !z.stock.length);
  const bald = res.flatMap(z => z.stock).filter(v => v.mhd && daysUntil(v.mhd) <= 30);
  return { zutaten: res, fehlt, bald, kochbar: fehlt.length === 0 };
}

function karte(r, b) {
  const art = KOCHARTEN[r.art];
  const status = b.kochbar ? `<span class="badge">kochbar</span>` : `<span class="badge warn">${b.fehlt.length} fehlt</span>`;
  return `<a class="row" href="#/kueche/${r.id}">
    <span class="lead">${icon(art.icon)}</span>
    <span class="grow"><span class="title">${esc(r.title)}</span>
      <span class="meta">${art.label} · ${r.minuten} Min. · ${r.portionen} Port.${b.bald.length ? ' · verbraucht bald Ablaufendes' : ''}</span></span>
    ${status}${icon('chevron', 18)}</a>`;
}

function detail(id) {
  const r = REZEPTE.find(x => x.id === id);
  if (!r) return header('Notfallküche', { back: '#/kueche' }) + empty('cup', 'Rezept nicht gefunden', '', '<a class="btn primary" href="#/kueche">Zur Übersicht</a>');
  const b = bewerte(r, store.state.vorrat);
  const art = KOCHARTEN[r.art];
  return `
    ${header(r.title, { back: '#/kueche', sub: 'Notfallküche' })}
    <section class="card dark">
      <p class="eyebrow">${art.label} · ${r.minuten} Minuten · ${r.portionen} Portionen</p>
      <p style="margin-top:6px">${esc(r.tipp)}</p>
      ${r.wasser ? `<p class="small on-dark-muted" style="margin-top:6px">Wasserbedarf: etwa ${String(r.wasser).replace('.', ',')} Liter</p>` : ''}
    </section>
    <h2 class="section-title">Zutaten</h2>
    <div class="list">
      ${b.zutaten.map(z => {
        const has = z.stock.length > 0;
        const exp = z.stock.find(v => v.mhd && daysUntil(v.mhd) <= 30);
        return `<div class="row">
          <span class="lead" style="${has ? '' : 'opacity:.5'}">${icon(has ? 'check' : (z.optional ? 'plus' : 'x'), 18)}</span>
          <span class="grow"><span class="title">${esc(z.name)}</span>
          <span class="meta">${has ? 'Im Vorrat: ' + esc(z.stock.map(v => v.name).slice(0, 2).join(', ')) : (z.optional ? 'optional' : 'nicht im Vorrat')}</span></span>
          ${exp ? `<span class="badge warn">bis ${fmtDate(exp.mhd)}</span>` : ''}
        </div>`;
      }).join('')}
    </div>
    <h2 class="section-title">Zubereitung</h2>
    <section class="card"><ol class="tips">${r.schritte.map(s => `<li>${esc(s)}</li>`).join('')}</ol></section>
    ${b.fehlt.length ? `<button class="btn block" style="margin-top:14px" data-act="einkauf" data-id="${r.id}">${icon('cart', 18)} Fehlendes auf die Einkaufsliste</button>` : ''}
    <p class="small muted" style="padding:12px 4px 0">${icon('alert', 14)} Kocher nur im Freien oder bei guter Lüftung benutzen.</p>
  `;
}

export default {
  render(param) {
    if (param) return detail(param);
    const vorrat = store.state.vorrat;
    const list = REZEPTE.map(r => ({ r, b: bewerte(r, vorrat) }))
      .filter(x => filter === 'alle' || x.r.art === filter)
      .sort((a, b) => (b.b.kochbar - a.b.kochbar) || (b.b.bald.length - a.b.bald.length) || (a.b.fehlt.length - b.b.fehlt.length));
    const kochbar = list.filter(x => x.b.kochbar);
    const rest = list.filter(x => !x.b.kochbar);
    const chip = (id, label) => `<button class="chip ${filter === id ? 'on' : ''}" data-act="filter" data-f="${id}">${label}</button>`;
    return `
      ${header('Notfallküche', { back: '#/wissen', sub: 'Kochen aus dem Vorrat' })}
      <section class="card dark">
        <p>Rezepte, die du mit deinem Vorrat kochen kannst – auch ohne Strom. Was bald abläuft, steht oben.</p>
      </section>
      <div class="chips">${chip('alle', 'Alle')}${Object.entries(KOCHARTEN).map(([id, k]) => chip(id, k.label)).join('')}</div>
      ${kochbar.length ? `<h2 class="section-title">Jetzt kochbar</h2><div class="list">${kochbar.map(x => karte(x.r, x.b)).join('')}</div>` :
        `<section class="card soft"><p class="small">Mit deinem aktuellen Vorrat ist noch kein Rezept vollständig. Trag deine Vorräte mit Namen ein, z. B. „Nudeln“ oder „Kidneybohnen“ – dann findet die Küche passende Rezepte.</p></section>`}
      ${rest.length ? `<h2 class="section-title">Mit kleinem Einkauf</h2><div class="list">${rest.map(x => karte(x.r, x.b)).join('')}</div>` : ''}
      <h2 class="section-title">Sicher kochen</h2>
      <section class="card"><ul class="tips">${KUECHE_HINWEISE.map(h => `<li>${esc(h)}</li>`).join('')}</ul></section>
    `;
  },
  actions: {
    filter({ f }) { filter = f; refresh(); },
    einkauf({ id }) {
      const r = REZEPTE.find(x => x.id === id);
      const b = bewerte(r, store.state.vorrat);
      shareText('Einkaufsliste ' + r.title, [`Für „${r.title}“ fehlt:`, ...b.fehlt.map(z => '- ' + z.name)].join('\n'));
    },
  },
};
