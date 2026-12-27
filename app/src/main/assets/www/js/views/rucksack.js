import { store, uid, today } from '../store.js';
import { icon, esc, header, banner, bar, fmtNum, fmtDate, openDialog, confirmDialog, field, toast, empty, shareText } from '../ui.js';
import { RUCKSACK_VORLAGEN } from '../data/templates.js';
import { pruefStatus } from '../calc.js';
import { openShareDialog } from '../share.js';

const kg = g => fmtNum((g || 0) / 1000, 1) + ' kg';

function newRucksackDialog() {
  const opts = Object.entries(RUCKSACK_VORLAGEN).map(([k, v]) => `<option value="${k}">${esc(v.name)}</option>`).join('');
  openDialog({
    title: 'Neuer Notfallrucksack',
    submit: 'Anlegen',
    body: `
      ${field('Für wen?', `<input class="input" name="name" required placeholder="z. B. Papa, Lena, Hund Bello">`)}
      ${field('Vorlage', `<select class="input" name="tpl">${opts}<option value="leer">Leere Liste</option></select>`, 'Die Vorschläge kannst du danach frei anpassen.')}
    `,
    onSubmit(fd) {
      const tpl = RUCKSACK_VORLAGEN[fd.get('tpl')];
      const id = uid();
      store.update(s => {
        s.rucksaecke.push({
          id, name: fd.get('name').trim(), tpl: fd.get('tpl'),
          items: tpl ? tpl.items.map(([cat, name, g]) => ({ id: uid(), cat, name, g, done: false })) : [],
        });
      });
      location.hash = '#/rucksack/' + id;
    },
  });
}

function itemDialog(r, item) {
  const isNew = !item;
  const it = item || { name: '', cat: '', g: '' };
  const cats = [...new Set(r.items.map(i => i.cat))];
  openDialog({
    title: isNew ? 'Eintrag hinzufügen' : 'Eintrag bearbeiten',
    body: `
      ${field('Was?', `<input class="input" name="name" required value="${esc(it.name)}">`)}
      ${field('Gruppe', `<input class="input" name="cat" list="catList" value="${esc(it.cat || cats[0] || 'Sonstiges')}"><datalist id="catList">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist>`)}
      ${field('Gewicht in Gramm', `<input class="input" name="g" type="number" inputmode="numeric" min="0" value="${esc(it.g)}">`, 'Optional, für das Gesamtgewicht')}
      ${!isNew ? `<button type="button" class="btn ghost block" id="delItem">${icon('trash', 18)} Löschen</button>` : ''}
    `,
    onOpen(dlg) {
      const del = dlg.querySelector('#delItem');
      if (del) del.addEventListener('click', () => {
        dlg.close();
        store.update(s => {
          const rr = s.rucksaecke.find(x => x.id === r.id);
          rr.items = rr.items.filter(x => x.id !== it.id);
        });
      });
    },
    onSubmit(fd) {
      const data = { name: fd.get('name').trim(), cat: (fd.get('cat') || 'Sonstiges').trim(), g: parseInt(fd.get('g'), 10) || 0 };
      store.update(s => {
        const rr = s.rucksaecke.find(x => x.id === r.id);
        if (isNew) rr.items.push({ id: uid(), done: false, ...data });
        else Object.assign(rr.items.find(x => x.id === it.id), data);
      });
    },
  });
}

function pruefDialog() {
  openDialog({
    title: 'Erinnerung hinzufügen',
    body: `
      ${field('Was prüfen?', `<input class="input" name="name" required placeholder="z. B. Gaskartusche prüfen">`)}
      ${field('Alle wie viele Tage?', `<input class="input" name="days" type="number" min="1" value="180" required>`)}
    `,
    onSubmit(fd) {
      store.update(s => { s.pruefungen.push({ id: uid(), name: fd.get('name').trim(), days: parseInt(fd.get('days'), 10) || 180, last: null }); });
    },
  });
}

function detail(id) {
  const r = store.state.rucksaecke.find(x => x.id === id);
  if (!r) return header('Notfallrucksack', { back: '#/rucksack' }) + empty('backpack', 'Rucksack nicht gefunden', 'Vielleicht wurde er gelöscht.', '<a class="btn primary" href="#/rucksack">Zur Übersicht</a>');
  const done = r.items.filter(i => i.done);
  const pct = r.items.length ? (done.length / r.items.length) * 100 : 0;
  const weight = r.items.reduce((a, i) => a + (i.g || 0), 0);
  const groups = {};
  r.items.forEach(i => (groups[i.cat] = groups[i.cat] || []).push(i));
  return `
    ${header(r.name, {
      back: '#/rucksack', sub: 'Notfallrucksack',
      actions: `<button class="icon-btn" data-act="share" data-id="${r.id}" aria-label="Liste teilen">${icon('share')}</button>
                <button class="icon-btn" data-act="addItem" data-id="${r.id}" aria-label="Eintrag hinzufügen">${icon('plus')}</button>`,
    })}
    <section class="card">
      <div class="card-head"><h2>${done.length} von ${r.items.length} gepackt</h2><span class="small muted">ca. ${kg(weight)}</span></div>
      ${bar(pct)}
    </section>
    ${Object.entries(groups).map(([cat, items]) => `
      <h2 class="section-title">${esc(cat)}</h2>
      <div class="list">
        ${items.map(i => `<div class="row ${i.done ? 'done' : ''}">
          <input type="checkbox" class="check" id="c-${i.id}" ${i.done ? 'checked' : ''} data-change="toggle" data-rid="${r.id}" data-id="${i.id}">
          <label class="grow" for="c-${i.id}"><span class="title">${esc(i.name)}</span>${i.g ? `<span class="meta">${i.g >= 1000 ? kg(i.g) : i.g + ' g'}</span>` : ''}</label>
          <button class="icon-btn small" data-act="editItem" data-rid="${r.id}" data-id="${i.id}" aria-label="${esc(i.name)} bearbeiten">${icon('edit', 18)}</button>
        </div>`).join('')}
      </div>`).join('')}
    ${!r.items.length ? empty('list', 'Die Liste ist leer', 'Füge eigene Einträge hinzu.') : ''}
    <button class="btn primary block" style="margin-top:20px" data-act="familyShare" data-id="${r.id}">${icon('qr', 18)} Mit Familie teilen</button>
    <div class="btn-row" style="margin-top:10px">
      <button class="btn ghost" data-act="rename" data-id="${r.id}">${icon('edit', 18)} Umbenennen</button>
      <button class="btn ghost" data-act="uncheck" data-id="${r.id}">Häkchen entfernen</button>
      <button class="btn ghost" data-act="delete" data-id="${r.id}">${icon('trash', 18)} Löschen</button>
    </div>
  `;
}

export default {
  render(param) {
    if (param) return detail(param);
    const s = store.state;
    const c = pruefStatus(s);
    return `
      ${header('Notfallrucksack', { back: '#/vorsorge', sub: 'Griffbereit für jede Person', actions: `<button class="icon-btn" data-act="new" aria-label="Neuer Rucksack">${icon('plus')}</button>` })}
      ${banner('rucksack')}
      ${s.rucksaecke.length ? `<div class="list">
        ${s.rucksaecke.map(r => {
          const d = r.items.filter(i => i.done).length;
          const w = r.items.reduce((a, i) => a + (i.g || 0), 0);
          return `<a class="row" href="#/rucksack/${r.id}">
            <span class="lead">${icon('backpack')}</span>
            <span class="grow"><span class="title">${esc(r.name)}</span>
              <span class="meta">${d} von ${r.items.length} gepackt · ca. ${kg(w)}</span>
              <span style="display:block;margin-top:6px">${bar(r.items.length ? (d / r.items.length) * 100 : 0)}</span></span>
            ${icon('chevron', 18)}</a>`;
        }).join('')}
      </div>` : empty('backpack', 'Noch kein Rucksack', 'Leg für jede Person einen eigenen Rucksack an. Vorlagen gibt es für Erwachsene, Kinder, Babys und Haustiere.',
        `<button class="btn primary" data-act="new">${icon('plus', 18)} Rucksack anlegen</button>`)}

      <h2 class="section-title">Regelmäßig prüfen</h2>
      <div class="list">
        ${c.list.map(p => `<div class="row">
          <span class="lead">${icon('clock')}</span>
          <span class="grow"><span class="title">${esc(p.name)}</span>
            <span class="meta">${p.last ? 'Zuletzt ' + fmtDate(p.last) + ' · ' : ''}${p.overdue ? (p.last ? 'fällig' : 'Noch nie erledigt') : 'nächstes Mal ' + fmtDate(p.due)}</span></span>
          ${p.overdue ? `<button class="btn small" data-act="pruefDone" data-id="${p.id}">Erledigt</button>` : `<span class="badge">alle ${p.days} T.</span>`}
          <button class="icon-btn small" data-act="pruefDel" data-id="${p.id}" aria-label="${esc(p.name)} entfernen">${icon('trash', 18)}</button>
        </div>`).join('')}
      </div>
      <button class="btn ghost block" style="margin-top:10px" data-act="pruefAdd">${icon('plus', 18)} Erinnerung hinzufügen</button>
    `;
  },

  actions: {
    new() { newRucksackDialog(); },
    toggle({ rid, id }, el) {
      store.update(s => {
        const it = s.rucksaecke.find(x => x.id === rid).items.find(x => x.id === id);
        it.done = el.checked;
      });
    },
    addItem({ id }) { itemDialog(store.state.rucksaecke.find(x => x.id === id)); },
    editItem({ rid, id }) {
      const r = store.state.rucksaecke.find(x => x.id === rid);
      itemDialog(r, r.items.find(x => x.id === id));
    },
    rename({ id }) {
      const r = store.state.rucksaecke.find(x => x.id === id);
      openDialog({
        title: 'Umbenennen',
        body: field('Name', `<input class="input" name="name" required value="${esc(r.name)}">`),
        onSubmit(fd) { store.update(s => { s.rucksaecke.find(x => x.id === id).name = fd.get('name').trim(); }); },
      });
    },
    uncheck({ id }) {
      store.update(s => { s.rucksaecke.find(x => x.id === id).items.forEach(i => (i.done = false)); });
      toast('Alle Häkchen entfernt');
    },
    async delete({ id }) {
      const r = store.state.rucksaecke.find(x => x.id === id);
      if (await confirmDialog('Rucksack löschen?', `Der Rucksack „${r.name}“ und seine Liste werden gelöscht.`)) {
        store.update(s => { s.rucksaecke = s.rucksaecke.filter(x => x.id !== id); });
        location.hash = '#/rucksack';
      }
    },
    share({ id }) {
      const r = store.state.rucksaecke.find(x => x.id === id);
      const text = [`Notfallrucksack: ${r.name}`, '', ...r.items.map(i => `${i.done ? '[x]' : '[ ]'} ${i.name}`)].join('\n');
      shareText('Notfallrucksack ' + r.name, text);
    },
    familyShare({ id }) {
      const r = store.state.rucksaecke.find(x => x.id === id);
      openShareDialog('Notfallrucksack ' + r.name, { t: 'rucksack', v: 1, d: r });
    },
    pruefDone({ id }) {
      store.update(s => { s.pruefungen.find(x => x.id === id).last = today(); });
      toast('Als erledigt markiert');
    },
    pruefAdd() { pruefDialog(); },
    async pruefDel({ id }) {
      const p = store.state.pruefungen.find(x => x.id === id);
      if (await confirmDialog('Erinnerung entfernen?', `„${p.name}“ wird nicht mehr angezeigt.`, 'Entfernen')) {
        store.update(s => { s.pruefungen = s.pruefungen.filter(x => x.id !== id); });
      }
    },
  },
};
