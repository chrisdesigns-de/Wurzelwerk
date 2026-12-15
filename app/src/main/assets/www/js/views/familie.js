import { store, uid } from '../store.js';
import { icon, esc, header, banner, bar, openDialog, confirmDialog, field, shareText } from '../ui.js';
import { PLAN_FELDER } from '../data/templates.js';
import { planStatus } from '../calc.js';
import { openShareDialog } from '../share.js';

function kontaktDialog(k) {
  const isNew = !k;
  const c = k || { name: '', rolle: '', tel: '' };
  openDialog({
    title: isNew ? 'Kontakt hinzufügen' : 'Kontakt bearbeiten',
    body: `
      ${field('Name', `<input class="input" name="name" required value="${esc(c.name)}">`)}
      ${field('Beziehung oder Rolle', `<input class="input" name="rolle" value="${esc(c.rolle)}" placeholder="z. B. Oma, Nachbarin, Hausarzt">`)}
      ${field('Telefon', `<input class="input" name="tel" type="tel" inputmode="tel" value="${esc(c.tel)}">`)}
      ${!isNew ? `<button type="button" class="btn ghost block" id="delK">${icon('trash', 18)} Löschen</button>` : ''}
    `,
    onOpen(dlg) {
      const del = dlg.querySelector('#delK');
      if (del) del.addEventListener('click', () => {
        dlg.close();
        store.update(s => { s.plan.kontakte = s.plan.kontakte.filter(x => x.id !== c.id); });
      });
    },
    onSubmit(fd) {
      const data = { name: fd.get('name').trim(), rolle: fd.get('rolle').trim(), tel: fd.get('tel').trim() };
      store.update(s => {
        if (isNew) s.plan.kontakte.push({ id: uid(), ...data });
        else Object.assign(s.plan.kontakte.find(x => x.id === c.id), data);
      });
    },
  });
}

function aufgabeDialog(a) {
  const isNew = !a;
  const x = a || { wer: '', was: '' };
  openDialog({
    title: isNew ? 'Aufgabe hinzufügen' : 'Aufgabe bearbeiten',
    body: `
      ${field('Wer?', `<input class="input" name="wer" required value="${esc(x.wer)}" placeholder="z. B. Papa">`)}
      ${field('Was?', `<input class="input" name="was" required value="${esc(x.was)}" placeholder="z. B. Notfallrucksäcke aus dem Keller holen">`)}
      ${!isNew ? `<button type="button" class="btn ghost block" id="delA">${icon('trash', 18)} Löschen</button>` : ''}
    `,
    onOpen(dlg) {
      const del = dlg.querySelector('#delA');
      if (del) del.addEventListener('click', () => {
        dlg.close();
        store.update(s => { s.plan.aufgaben = s.plan.aufgaben.filter(y => y.id !== x.id); });
      });
    },
    onSubmit(fd) {
      const data = { wer: fd.get('wer').trim(), was: fd.get('was').trim() };
      store.update(s => {
        if (isNew) s.plan.aufgaben.push({ id: uid(), ...data });
        else Object.assign(s.plan.aufgaben.find(y => y.id === x.id), data);
      });
    },
  });
}

function planText(s) {
  const p = s.plan;
  const lines = ['FAMILIEN-NOTFALLPLAN', ''];
  lines.push('Notruf Feuerwehr/Rettungsdienst: 112 · Polizei: 110', '');
  if (p.kontakte.length) {
    lines.push('Kontakte:');
    p.kontakte.forEach(k => lines.push(`- ${k.name}${k.rolle ? ' (' + k.rolle + ')' : ''}: ${k.tel}`));
    lines.push('');
  }
  PLAN_FELDER.forEach(f => {
    const v = (p.felder[f.id] || '').trim();
    if (v) lines.push(`${f.label}:`, v, '');
  });
  if (p.aufgaben.length) {
    lines.push('Wer macht was:');
    p.aufgaben.forEach(a => lines.push(`- ${a.wer}: ${a.was}`));
    lines.push('');
  }
  if (p.gesundheit.trim()) lines.push('Gesundheit:', p.gesundheit.trim());
  return lines.join('\n');
}

export default {
  render() {
    const s = store.state;
    const p = s.plan;
    const st = planStatus(s);
    return `
      ${header('Notfallplan', {
        back: '#/vorsorge',
        sub: 'Familie',
        actions: `<button class="icon-btn" data-act="familyShare" aria-label="Mit Familie teilen">${icon('qr')}</button>
                  <button class="icon-btn" data-act="print" aria-label="Drucken">${icon('print')}</button>
                  <button class="icon-btn" data-act="share" aria-label="Teilen">${icon('share')}</button>`,
      })}

      ${banner('familie')}

      <section class="card">
        <div class="card-head"><h2>${st.done} von ${st.total} Punkten</h2><span class="small muted">${Math.round(st.pct)} %</span></div>
        ${bar(st.pct)}
        <p class="small muted" style="margin-top:8px">Besprecht den Plan gemeinsam und hängt eine ausgedruckte Version an einen festen Ort.</p>
      </section>

      <div class="card dark row no-print" style="border:0">
        <span class="lead accent">${icon('phone')}</span>
        <span class="grow"><span class="title">Notruf 112</span><span class="meta on-dark-muted">Feuerwehr und Rettungsdienst · Polizei 110</span></span>
        <a class="btn light" href="tel:112">Anrufen</a>
      </div>

      <h2 class="section-title">Kontakte</h2>
      <div class="list">
        ${p.kontakte.map(k => `<div class="row">
          <span class="lead">${icon('phone', 18)}</span>
          <button class="grow" style="background:none;border:0;text-align:left;padding:0;cursor:pointer" data-act="editK" data-id="${k.id}">
            <span class="title">${esc(k.name)}</span><span class="meta">${esc([k.rolle, k.tel].filter(Boolean).join(' · '))}</span></button>
          ${k.tel ? `<a class="icon-btn small" href="tel:${esc(k.tel.replace(/[^\d+]/g, ''))}" aria-label="${esc(k.name)} anrufen">${icon('phone', 18)}</a>` : ''}
        </div>`).join('')}
        <button class="row" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;cursor:pointer;color:var(--primary);font-weight:600" data-act="addK">${icon('plus', 18)} Kontakt hinzufügen</button>
      </div>

      <h2 class="section-title">Treffpunkte & Absprachen</h2>
      <section class="card">
        ${PLAN_FELDER.map(f => field(f.label,
          `<textarea class="input" rows="2" id="f-${f.id}" data-change="feld" data-id="${f.id}" placeholder="${esc(f.hint)}">${esc(p.felder[f.id] || '')}</textarea>`)).join('')}
      </section>

      <h2 class="section-title">Wer macht was?</h2>
      <div class="list">
        ${p.aufgaben.map(a => `<button class="row" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left;cursor:pointer" data-act="editA" data-id="${a.id}">
          <span class="lead">${icon('check', 18)}</span><span class="grow"><span class="title">${esc(a.wer)}</span><span class="meta">${esc(a.was)}</span></span></button>`).join('')}
        <button class="row" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;cursor:pointer;color:var(--primary);font-weight:600" data-act="addA">${icon('plus', 18)} Aufgabe hinzufügen</button>
      </div>

      <h2 class="section-title">Gesundheit</h2>
      <section class="card">
        ${field('Allergien, Medikamente, Vorerkrankungen', `<textarea class="input" rows="3" id="f-ges" data-change="gesundheit" placeholder="Nur auf diesem Gerät gespeichert">${esc(p.gesundheit)}</textarea>`, 'Hilft Rettungskräften und Betreuern. Bleibt auf deinem Gerät.')}
      </section>

      <a class="card row no-print" style="border:0;text-decoration:none;margin-top:20px" href="#/kinder">
        <span class="lead">${icon('star')}</span>
        <span class="grow"><span class="title">Kinder-Modus</span><span class="meta">Missionen und Quiz für Kinder ab ca. 6 Jahren</span></span>
        ${icon('chevron', 18)}
      </a>
    `;
  },

  actions: {
    addK() { kontaktDialog(); },
    editK({ id }) { kontaktDialog(store.state.plan.kontakte.find(x => x.id === id)); },
    addA() { aufgabeDialog(); },
    editA({ id }) { aufgabeDialog(store.state.plan.aufgaben.find(x => x.id === id)); },
    feld({ id }, el) { store.update(s => { s.plan.felder[id] = el.value; }); },
    gesundheit(_, el) { store.update(s => { s.plan.gesundheit = el.value; }); },
    print() { window.print(); },
    familyShare() { openShareDialog('Familien-Notfallplan', { t: 'plan', v: 1, d: store.state.plan }); },
    share() { shareText('Familien-Notfallplan', planText(store.state)); },
  },
};
