import { store, uid, today } from '../store.js';
import { icon, esc, header, banner, bar, fmtDate, daysUntil, openDialog, confirmDialog, field, toast, empty, shareText } from '../ui.js';
import { REISEARTEN, REISE_BASIS, REISE_ZUSATZ } from '../data/templates.js';
import { openShareDialog } from '../share.js';

function buildItems(types, kinder, hund, existing = []) {
  const src = [...REISE_BASIS];
  for (const t of types) {
    const def = REISEARTEN.find(r => r.id === t);
    if (def) src.push(...def.items);
  }
  if (kinder) src.push(...REISE_ZUSATZ.kinder);
  if (hund) src.push(...REISE_ZUSATZ.hund);
  const names = new Set(existing.map(i => i.name.toLowerCase()));
  const out = [];
  for (const [cat, name] of src) {
    if (names.has(name.toLowerCase())) continue;
    names.add(name.toLowerCase());
    out.push({ id: uid(), cat, name, done: false });
  }
  return out;
}

function typeChecks(selected = []) {
  return `<div class="chips">${REISEARTEN.map(t => `
    <label class="chip ${selected.includes(t.id) ? 'on' : ''}">
      <input type="checkbox" name="types" value="${t.id}" ${selected.includes(t.id) ? 'checked' : ''} style="position:absolute;opacity:0;width:1px;height:1px">
      ${icon(t.icon, 16)} ${esc(t.name)}</label>`).join('')}</div>`;
}

function chipToggle(dlg) {
  dlg.querySelectorAll('.chip input').forEach(inp => inp.addEventListener('change', () => inp.parentElement.classList.toggle('on', inp.checked)));
}

function tripDialog(trip) {
  const isNew = !trip;
  const t = trip || { name: '', ziel: '', start: '', end: '', personen: store.state.household.adults + store.state.household.kids, kinder: store.state.household.kids > 0, hund: false, types: [] };
  openDialog({
    title: isNew ? 'Neue Reise' : 'Reise bearbeiten',
    submit: isNew ? 'Packliste erstellen' : 'Speichern',
    body: `
      ${field('Name der Reise', `<input class="input" name="name" required value="${esc(t.name)}" placeholder="z. B. Sommer in der Hütte">`)}
      ${field('Ziel', `<input class="input" name="ziel" value="${esc(t.ziel)}" placeholder="Ort, Region oder Land">`)}
      <div class="grid-2">
        ${field('Von', `<input class="input" type="date" name="start" value="${esc(t.start)}">`)}
        ${field('Bis', `<input class="input" type="date" name="end" value="${esc(t.end)}">`)}
      </div>
      ${field('Personen', `<input class="input" type="number" min="1" name="personen" value="${esc(t.personen)}">`)}
      <div class="field"><span class="label">Art der Reise</span>${typeChecks(t.types)}<span class="hint">Mehrfachauswahl möglich</span></div>
      <label class="row" style="padding:8px 0;border:0"><input type="checkbox" class="check" name="kinder" ${t.kinder ? 'checked' : ''}><span class="grow">Mit Kindern</span></label>
      <label class="row" style="padding:8px 0;border:0"><input type="checkbox" class="check" name="hund" ${t.hund ? 'checked' : ''}><span class="grow">Mit Hund</span></label>
    `,
    onOpen: chipToggle,
    onSubmit(fd) {
      const data = {
        name: fd.get('name').trim(), ziel: fd.get('ziel').trim(),
        start: fd.get('start') || '', end: fd.get('end') || '',
        personen: parseInt(fd.get('personen'), 10) || 1,
        kinder: fd.get('kinder') === 'on', hund: fd.get('hund') === 'on',
        types: fd.getAll('types'),
      };
      if (data.start && data.end && data.end < data.start) { toast('Das Enddatum liegt vor dem Start'); return false; }
      let id = trip && trip.id;
      store.update(s => {
        if (isNew) {
          id = uid();
          s.reisen.push({ id, ...data, items: buildItems(data.types, data.kinder, data.hund), info: { notruf: '', unterkunft: '', krankenhaus: '', notizen: '' }, created: today() });
        } else {
          const r = s.reisen.find(x => x.id === id);
          Object.assign(r, data);
          const added = buildItems(data.types, data.kinder, data.hund, r.items);
          r.items.push(...added);
          if (added.length) toast(`${added.length} neue Vorschläge ergänzt`);
        }
      });
      if (isNew) location.hash = '#/reisen/' + id;
    },
  });
}

function itemDialog(trip, item) {
  const isNew = !item;
  const it = item || { name: '', cat: '' };
  const cats = [...new Set(trip.items.map(i => i.cat))];
  openDialog({
    title: isNew ? 'Eintrag hinzufügen' : 'Eintrag bearbeiten',
    body: `
      ${field('Was?', `<input class="input" name="name" required value="${esc(it.name)}">`)}
      ${field('Gruppe', `<input class="input" name="cat" list="tcat" value="${esc(it.cat || 'Sonstiges')}"><datalist id="tcat">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist>`)}
      ${!isNew ? `<button type="button" class="btn ghost block" id="delItem">${icon('trash', 18)} Löschen</button>` : ''}
    `,
    onOpen(dlg) {
      const del = dlg.querySelector('#delItem');
      if (del) del.addEventListener('click', () => {
        dlg.close();
        store.update(s => { const r = s.reisen.find(x => x.id === trip.id); r.items = r.items.filter(x => x.id !== it.id); });
      });
    },
    onSubmit(fd) {
      const data = { name: fd.get('name').trim(), cat: (fd.get('cat') || 'Sonstiges').trim() };
      store.update(s => {
        const r = s.reisen.find(x => x.id === trip.id);
        if (isNew) r.items.push({ id: uid(), done: false, ...data });
        else Object.assign(r.items.find(x => x.id === it.id), data);
      });
    },
  });
}

function infoDialog(trip) {
  const i = trip.info;
  openDialog({
    title: 'Infos zum Ziel',
    body: `
      ${field('Notrufnummer am Ziel', `<input class="input" name="notruf" value="${esc(i.notruf)}" placeholder="z. B. 112">`, 'In allen EU-Ländern gilt die 112.')}
      ${field('Adresse der Unterkunft', `<textarea class="input" name="unterkunft" rows="2">${esc(i.unterkunft)}</textarea>`)}
      ${field('Nächstes Krankenhaus oder Arzt', `<textarea class="input" name="krankenhaus" rows="2">${esc(i.krankenhaus)}</textarea>`)}
      ${field('Notizen', `<textarea class="input" name="notizen" rows="3" placeholder="z. B. Netzabdeckung, Anfahrt, Ansprechpartner">${esc(i.notizen)}</textarea>`)}
    `,
    onSubmit(fd) {
      store.update(s => {
        const r = s.reisen.find(x => x.id === trip.id);
        r.info = { notruf: fd.get('notruf').trim(), unterkunft: fd.get('unterkunft').trim(), krankenhaus: fd.get('krankenhaus').trim(), notizen: fd.get('notizen').trim() };
      });
    },
  });
}

function countdown(trip) {
  if (!trip.start) return 'Ohne Datum';
  const d = daysUntil(trip.start);
  const range = fmtDate(trip.start) + (trip.end ? ' – ' + fmtDate(trip.end) : '');
  if (d > 1) return `${range} · in ${d} Tagen`;
  if (d === 1) return `${range} · morgen`;
  if (d === 0) return `${range} · heute`;
  if (trip.end && daysUntil(trip.end) >= 0) return `${range} · läuft gerade`;
  return range;
}

function detail(id) {
  const t = store.state.reisen.find(x => x.id === id);
  if (!t) return header('Reise', { back: '#/reisen' }) + empty('compass', 'Reise nicht gefunden', 'Vielleicht wurde sie gelöscht.', '<a class="btn primary" href="#/reisen">Zur Übersicht</a>');
  const done = t.items.filter(i => i.done).length;
  const groups = {};
  t.items.forEach(i => (groups[i.cat] = groups[i.cat] || []).push(i));
  const types = t.types.map(x => REISEARTEN.find(r => r.id === x)?.name).filter(Boolean);
  const info = t.info;
  const infoRows = [
    ['phone', 'Notruf', info.notruf || '112 (EU) – bitte prüfen'],
    ['home', 'Unterkunft', info.unterkunft],
    ['cross', 'Krankenhaus / Arzt', info.krankenhaus],
    ['info', 'Notizen', info.notizen],
  ].filter(r => r[2]);
  return `
    ${header(t.name, {
      back: '#/reisen', sub: t.ziel || 'Reise',
      actions: `<button class="icon-btn" data-act="share" data-id="${t.id}" aria-label="Packliste teilen">${icon('share')}</button>
                <button class="icon-btn" data-act="addItem" data-id="${t.id}" aria-label="Eintrag hinzufügen">${icon('plus')}</button>`,
    })}
    <section class="card dark">
      <p class="eyebrow">${esc(countdown(t))}</p>
      <h2 style="margin-top:6px">${done} von ${t.items.length} gepackt</h2>
      <div style="margin-top:10px">${bar(t.items.length ? (done / t.items.length) * 100 : 0)}</div>
      <p class="small on-dark-muted" style="margin-top:10px">${esc([...types, t.kinder ? 'mit Kindern' : '', t.hund ? 'mit Hund' : ''].filter(Boolean).join(' · ') || 'Keine Reiseart gewählt')} · ${esc(t.personen)} Pers.</p>
    </section>

    <a class="card row" style="text-decoration:none" href="#/wetter/reise-${t.id}"><span class="lead">${icon('cloudsun')}</span><span class="grow"><span class="title">Wetter und Warnungen am Ziel</span><span class="meta">${t.geo ? esc(t.geo.name) : 'Ziel festlegen'} · Deutscher Wetterdienst</span></span>${icon('chevron', 18)}</a>

    <section class="card">
      <div class="card-head"><h2>Infos zum Ziel</h2><button class="btn small" data-act="info" data-id="${t.id}">${icon('edit', 16)} Bearbeiten</button></div>
      ${infoRows.length ? infoRows.map(([ic, label, val]) => `<div class="row" style="padding:8px 0"><span class="lead">${icon(ic, 18)}</span><span class="grow"><span class="meta">${label}</span><span style="white-space:pre-line">${esc(val)}</span></span></div>`).join('') : ''}
      ${!info.unterkunft ? `<p class="small muted">Trag die Adresse der Unterkunft und das nächste Krankenhaus ein – dann hast du sie auch ohne Netz griffbereit.</p>` : ''}
    </section>

    ${Object.entries(groups).map(([cat, items]) => `
      <h2 class="section-title">${esc(cat)}</h2>
      <div class="list">
        ${items.map(i => `<div class="row ${i.done ? 'done' : ''}">
          <input type="checkbox" class="check" id="t-${i.id}" ${i.done ? 'checked' : ''} data-change="toggle" data-tid="${t.id}" data-id="${i.id}">
          <label class="grow" for="t-${i.id}"><span class="title">${esc(i.name)}</span></label>
          <button class="icon-btn small" data-act="editItem" data-tid="${t.id}" data-id="${i.id}" aria-label="${esc(i.name)} bearbeiten">${icon('edit', 18)}</button>
        </div>`).join('')}
      </div>`).join('')}

    <button class="btn primary block" style="margin-top:20px" data-act="familyShare" data-id="${t.id}">${icon('qr', 18)} Mit Familie teilen</button>
    <div class="btn-row" style="margin-top:10px">
      <button class="btn ghost" data-act="edit" data-id="${t.id}">${icon('edit', 18)} Reise bearbeiten</button>
      <button class="btn ghost" data-act="delete" data-id="${t.id}">${icon('trash', 18)} Löschen</button>
    </div>
  `;
}

export default {
  render(param) {
    if (param) return detail(param);
    const s = store.state;
    const t0 = today();
    const upcoming = s.reisen.filter(r => !r.end || r.end >= t0).sort((a, b) => (a.start || '9999').localeCompare(b.start || '9999'));
    const past = s.reisen.filter(r => r.end && r.end < t0).sort((a, b) => b.end.localeCompare(a.end));
    const row = r => {
      const d = r.items.filter(i => i.done).length;
      return `<a class="row" href="#/reisen/${r.id}">
        <span class="lead">${icon(REISEARTEN.find(x => x.id === r.types[0])?.icon || 'compass')}</span>
        <span class="grow"><span class="title">${esc(r.name)}</span><span class="meta">${esc(countdown(r))}</span>
        <span style="display:block;margin-top:6px">${bar(r.items.length ? (d / r.items.length) * 100 : 0)}</span></span>
        ${icon('chevron', 18)}</a>`;
    };
    return `
      ${header('Reisen', { back: '#/vorsorge', sub: 'Packlisten mit Vorschlägen', actions: `<button class="icon-btn" data-act="new" aria-label="Neue Reise">${icon('plus')}</button>` })}
      ${banner('reisen')}
      ${upcoming.length ? `<div class="list">${upcoming.map(row).join('')}</div>` :
        empty('compass', 'Keine Reise geplant', 'Wähle die Art der Reise – unbekanntes Gebiet, Outdoor-Tour, Camping, Hütte ohne Strom und mehr. Die App schlägt passende Einträge vor.',
          `<button class="btn primary" data-act="new">${icon('plus', 18)} Reise planen</button>`)}
      ${past.length ? `<h2 class="section-title">Vergangene Reisen</h2><div class="list">${past.map(row).join('')}</div>` : ''}
    `;
  },

  actions: {
    new() { tripDialog(); },
    edit({ id }) { tripDialog(store.state.reisen.find(x => x.id === id)); },
    info({ id }) { infoDialog(store.state.reisen.find(x => x.id === id)); },
    toggle({ tid, id }, el) {
      store.update(s => { s.reisen.find(x => x.id === tid).items.find(x => x.id === id).done = el.checked; });
    },
    addItem({ id }) { itemDialog(store.state.reisen.find(x => x.id === id)); },
    editItem({ tid, id }) {
      const t = store.state.reisen.find(x => x.id === tid);
      itemDialog(t, t.items.find(x => x.id === id));
    },
    async delete({ id }) {
      const t = store.state.reisen.find(x => x.id === id);
      if (await confirmDialog('Reise löschen?', `„${t.name}“ und die Packliste werden gelöscht.`)) {
        store.update(s => { s.reisen = s.reisen.filter(x => x.id !== id); });
        location.hash = '#/reisen';
      }
    },
    familyShare({ id }) {
      const t = store.state.reisen.find(x => x.id === id);
      openShareDialog('Reise ' + t.name, { t: 'reise', v: 1, d: t });
    },
    share({ id }) {
      const t = store.state.reisen.find(x => x.id === id);
      const groups = {};
      t.items.forEach(i => (groups[i.cat] = groups[i.cat] || []).push(i));
      const lines = [`Packliste: ${t.name}${t.ziel ? ' (' + t.ziel + ')' : ''}`];
      for (const [cat, items] of Object.entries(groups)) {
        lines.push('', cat + ':');
        items.forEach(i => lines.push(`${i.done ? '[x]' : '[ ]'} ${i.name}`));
      }
      shareText('Packliste ' + t.name, lines.join('\n'));
    },
  },
};
