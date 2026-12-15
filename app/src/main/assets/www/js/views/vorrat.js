import { store, uid } from '../store.js';
import { icon, esc, header, banner, bar, fmtNum, fmtDate, daysUntil, openDialog, confirmDialog, field, shareText, toast, empty } from '../ui.js';
import { VORRAT_KATEGORIEN, VORRAT_EXTRA } from '../data/templates.js';
import { vorratStatus } from '../calc.js';
import { scannerSupported, scanBarcode, lookupProduct, scannerNote } from '../scanner.js';

const ALL_CATS = [...VORRAT_KATEGORIEN, ...VORRAT_EXTRA];
const catById = id => ALL_CATS.find(c => c.id === id) || VORRAT_EXTRA[3];

function mhdBadge(mhd) {
  if (!mhd) return '';
  const d = daysUntil(mhd);
  if (d < 0) return `<span class="badge danger">abgelaufen</span>`;
  if (d <= 30) return `<span class="badge warn">bis ${fmtDate(mhd)}</span>`;
  return `<span class="badge">bis ${fmtDate(mhd)}</span>`;
}

function itemRow(i) {
  const c = catById(i.cat);
  return `<button class="row" style="width:100%;border-left:0;border-right:0;border-bottom:0;background:none;text-align:left;cursor:pointer" data-act="edit" data-id="${i.id}">
    <span class="grow"><span class="title">${esc(i.name)}</span><span class="meta">${fmtNum(i.qty, 2)} ${c.unit}${i.note ? ' · ' + esc(i.note) : ''}</span></span>
    ${mhdBadge(i.mhd)}
  </button>`;
}

function itemDialog(item, presetCat, autoScan = false) {
  const isNew = !item;
  const it = item || { name: '', cat: presetCat || 'wasser', qty: '', mhd: '', note: '', code: '' };
  const opts = ALL_CATS.map(c => `<option value="${c.id}" ${c.id === it.cat ? 'selected' : ''}>${esc(c.name)} (${c.unit})</option>`).join('');
  openDialog({
    title: isNew ? 'Vorrat hinzufügen' : 'Vorrat bearbeiten',
    body: `
      <div class="scan-row">
        ${field('Barcode', `<input class="input" name="code" id="codeIn" inputmode="numeric" value="${esc(it.code || '')}" placeholder="optional">`)}
        ${scannerSupported() ? `<button type="button" class="btn" id="scanBtn" aria-label="Barcode scannen">${icon('camera', 18)} Scannen</button>` : ''}
      </div>
      ${scannerNote()}
      <p class="small muted" id="scanInfo" style="margin:-6px 0 10px"></p>
      ${field('Was?', `<input class="input" name="name" required value="${esc(it.name)}" placeholder="z. B. Mineralwasser">`)}
      ${field('Kategorie', `<select class="input" name="cat" id="catSel">${opts}</select>`)}
      <div class="grid-2">
        ${field('Menge gesamt', `<input class="input" name="qty" type="number" inputmode="decimal" step="any" min="0" required value="${esc(it.qty)}">`, 'Einheit')}
        ${field('Haltbar bis', `<input class="input" name="mhd" type="date" value="${esc(it.mhd)}">`)}
      </div>
      ${field('Notiz', `<input class="input" name="note" value="${esc(it.note)}" placeholder="z. B. 6 Flaschen à 1,5 l, Keller">`)}
      ${!isNew ? `<button type="button" class="btn ghost block" id="delItem">${icon('trash', 18)} Löschen</button>` : ''}
    `,
    onOpen(dlg) {
      const sel = dlg.querySelector('#catSel');
      const upd = () => {
        const u = catById(sel.value).unit;
        const qtyHint = dlg.querySelectorAll('.hint')[0];
        if (qtyHint) qtyHint.textContent = u === 'Stk' ? 'Anzahl in Stück' : `in ${u === 'l' ? 'Litern' : 'Kilogramm'}`;
      };
      sel.addEventListener('change', upd);
      upd();
      const f = dlg.querySelector('form');
      const info = dlg.querySelector('#scanInfo');
      const fill = async code => {
        code = (code || '').trim();
        if (!code) return;
        f.code.value = code;
        const known = store.state.produkte[code];
        if (known) {
          f.name.value = known.name; sel.value = known.cat; upd();
          if (known.qty) f.qty.value = known.qty;
          if (known.note) f.note.value = known.note;
          info.textContent = 'Bekanntes Produkt – Angaben übernommen. Bitte noch das Haltbarkeitsdatum eintragen.';
          f.mhd.focus();
          return;
        }
        if (store.state.settings.productLookup) {
          info.textContent = 'Suche Produkt …';
          const p = await lookupProduct(code);
          if (p) {
            f.name.value = p.name;
            if (p.note && !f.note.value) f.note.value = p.note;
            info.textContent = 'Produktname von Open Food Facts (ODbL). Bitte Menge und Kategorie prüfen.';
            f.qty.focus();
            return;
          }
        }
        info.textContent = 'Neues Produkt – nach dem Speichern erkennt die App es beim nächsten Scan wieder.';
        f.name.focus();
      };
      const scanBtn = dlg.querySelector('#scanBtn');
      if (scanBtn) scanBtn.addEventListener('click', async () => fill(await scanBarcode()));
      dlg.querySelector('#codeIn').addEventListener('change', e => fill(e.target.value));
      if (autoScan && scanBtn) scanBtn.click();
      const del = dlg.querySelector('#delItem');
      if (del) del.addEventListener('click', async () => {
        dlg.close();
        if (await confirmDialog('Eintrag löschen?', `„${it.name}“ wird aus dem Vorrat entfernt.`)) {
          store.update(s => { s.vorrat = s.vorrat.filter(x => x.id !== it.id); });
        }
      });
    },
    onSubmit(fd) {
      const data = {
        name: fd.get('name').trim(),
        cat: fd.get('cat'),
        qty: Math.max(0, parseFloat(String(fd.get('qty')).replace(',', '.')) || 0),
        mhd: fd.get('mhd') || '',
        note: fd.get('note').trim(),
        code: String(fd.get('code') || '').trim(),
      };
      store.update(s => {
        if (data.code) s.produkte[data.code] = { name: data.name, cat: data.cat, qty: data.qty, note: data.note };
        if (isNew) s.vorrat.push({ id: uid(), ...data });
        else Object.assign(s.vorrat.find(x => x.id === it.id), data);
      });
      toast(isNew ? 'Hinzugefügt' : 'Gespeichert');
    },
  });
}

function shoppingText(s) {
  const v = vorratStatus(s);
  const lines = [`Einkaufsliste Notvorrat (${v.persons} Personen, ${v.days} Tage)`, ''];
  for (const c of v.cats) {
    if (c.missing > 0.01) lines.push(`- ${c.name}: noch ${fmtNum(c.missing, 1)} ${c.unit}`);
  }
  const expired = s.vorrat.filter(i => i.mhd && daysUntil(i.mhd) < 0);
  if (expired.length) {
    lines.push('', 'Ersetzen (abgelaufen):');
    expired.forEach(i => lines.push(`- ${i.name}`));
  }
  if (lines.length === 2) lines.push('Alles vollständig – nichts zu kaufen.');
  return lines.join('\n');
}

function detail(catId) {
  const s = store.state;
  const c = catById(catId);
  const v = vorratStatus(s);
  const stat = v.cats.find(x => x.id === catId);
  const items = s.vorrat.filter(i => i.cat === catId).sort((a, b) => (a.mhd || '9999').localeCompare(b.mhd || '9999'));
  return `
    ${header(c.name, { back: '#/vorrat', sub: 'Notvorrat', actions: `<button class="icon-btn" data-act="add" data-cat="${c.id}" aria-label="Hinzufügen">${icon('plus')}</button>` })}
    ${stat ? `<section class="card">
      <div class="card-head"><h2>${fmtNum(stat.have)} von ${fmtNum(stat.need)} ${c.unit}</h2><span class="small muted">${Math.round(stat.pct)} %</span></div>
      ${bar(stat.pct, stat.pct < 50)}
      <p class="small muted" style="margin-top:8px">Richtwert: ${fmtNum(c.perDay, 3)} ${c.unit} pro Person und Tag. Abgelaufenes zählt nicht mit.</p>
    </section>` : ''}
    ${items.length ? `<div class="list">${items.map(itemRow).join('')}</div>` :
      empty(c.icon, 'Noch nichts eingetragen', 'Trage ein, was du von dieser Kategorie zu Hause hast.', `<button class="btn primary" data-act="add" data-cat="${c.id}">${icon('plus', 18)} Hinzufügen</button>`)}
  `;
}

export default {
  render(param) {
    if (param) return detail(param);
    const s = store.state;
    const v = vorratStatus(s);
    const extraCount = id => s.vorrat.filter(i => i.cat === id).length;

    return `
      ${header('Notvorrat', {
        back: '#/vorsorge',
        sub: `${v.persons} ${v.persons === 1 ? 'Person' : 'Personen'} · ${v.days} Tage`,
        actions: `${scannerSupported() ? `<button class="icon-btn" data-act="scan" aria-label="Barcode scannen">${icon('camera')}</button>` : ''}
                  <button class="icon-btn" data-act="shop" aria-label="Einkaufsliste">${icon('cart')}</button>
                  <button class="icon-btn" data-act="add" aria-label="Vorrat hinzufügen">${icon('plus')}</button>`,
      })}

      ${banner('vorrat')}

      <a class="card row" style="text-decoration:none" href="#/kueche"><span class="lead">${icon('cup')}</span><span class="grow"><span class="title">Notfallküche</span><span class="meta">Rezepte aus deinem Vorrat – auch ohne Strom</span></span>${icon('chevron', 18)}</a>

      <section class="card dark">
        <p class="eyebrow">Reicht aktuell</p>
        <div class="grid-2" style="margin-top:8px">
          <div><p style="font-size:28px;font-weight:800">${fmtNum(Math.min(v.waterDays, 99))}</p><p class="small on-dark-muted">Tage Wasser</p></div>
          <div><p style="font-size:28px;font-weight:800">${fmtNum(Math.min(v.foodDays, 99))}</p><p class="small on-dark-muted">Tage Essen (knappste Gruppe)</p></div>
        </div>
      </section>

      ${v.expiring.length ? `<h2 class="section-title">Läuft bald ab</h2>
        <div class="list">${v.expiring.map(itemRow).join('')}</div>` : ''}

      <h2 class="section-title">Lebensmittel & Wasser</h2>
      <div class="list">
        ${v.cats.map(c => `<a class="row" href="#/vorrat/${c.id}">
          <span class="lead">${icon(c.icon)}</span>
          <span class="grow"><span class="title">${esc(c.name)}</span>
            <span class="meta">${fmtNum(c.have)} von ${fmtNum(c.need)} ${c.unit}</span>
            <span style="display:block;margin-top:6px">${bar(c.pct, c.pct < 50)}</span></span>
          ${icon('chevron', 18)}</a>`).join('')}
      </div>

      <h2 class="section-title">Weitere Vorräte</h2>
      <div class="list">
        ${VORRAT_EXTRA.map(c => `<a class="row" href="#/vorrat/${c.id}">
          <span class="lead">${icon(c.icon)}</span>
          <span class="grow"><span class="title">${esc(c.name)}</span><span class="meta">${extraCount(c.id)} Einträge</span></span>
          ${icon('chevron', 18)}</a>`).join('')}
      </div>

      <p class="small muted" style="padding:0 4px">Die Mengen sind vereinfachte Richtwerte für Erwachsene. Haushaltsgröße und Anzahl der Tage änderst du in den Einstellungen.</p>
    `;
  },

  actions: {
    add({ cat }) { itemDialog(null, cat); },
    scan() { itemDialog(null, null, true); },
    edit({ id }) {
      const it = store.state.vorrat.find(x => x.id === id);
      if (it) itemDialog(it);
    },
    shop() { shareText('Einkaufsliste Notvorrat', shoppingText(store.state)); },
  },
};
