// Notfallradio: Sender und UKW-Frequenzen der eigenen Region, plus selbst notierte Frequenzen
import { store } from '../store.js';
import { icon, esc, header, openDialog, toast, field } from '../ui.js';
import { LAENDER, RADIO, RADIO_STAND } from '../data/radio.js';

const BACK = { sos: '#/sos', blackout: '#/blackout', warnungen: '#/warnungen', lage: '#/lage' };

function landOf(s) {
  if (s.settings.radioLand && LAENDER[s.settings.radioLand]) return s.settings.radioLand;
  const k = (s.settings.warnRegions || [])[0];
  return k && LAENDER[k.slice(0, 2)] ? k.slice(0, 2) : null;
}

function freqTable(list) {
  return `<div class="list" style="margin-top:8px">${list.map(([ort, mhz]) => `<div class="row" style="min-height:40px">
    <span class="grow"><span class="title">${esc(ort)}</span></span><strong style="font-variant-numeric:tabular-nums">${esc(mhz)} MHz</strong></div>`).join('')}</div>`;
}

export default {
  render(param) {
    const s = store.state;
    const land = landOf(s);
    const r = land ? RADIO[land] : null;
    const eigene = s.settings.radioEigene || [];
    return `
      ${header('Notfallradio', { back: BACK[param] || '#/lage', sub: land ? LAENDER[land] : 'UKW' })}

      <section class="card soft">
        <p class="small">Fallen Strom und Internet aus, kommen Warnungen und Hinweise der Behörden über das <strong>Radio</strong>. Ein Radio mit Batterie, Kurbel oder Solarzelle gehört deshalb in den Notvorrat – das Autoradio geht auch.</p>
      </section>

      <section class="card">
        <div class="card-head"><h2>Region</h2></div>
        <div class="chips" style="margin-top:10px">${Object.entries(LAENDER).map(([k, n]) => `<button class="chip ${k === land ? 'on' : ''}" data-act="land" data-k="${k}">${esc(n)}</button>`).join('')}</div>
      </section>

      ${r ? `
      <section class="card">
        <h2>Diese Sender einstellen</h2>
        <p class="small" style="margin-top:6px">${r.programme.map(p => `<strong>${esc(p)}</strong>`).join(', ')} (${esc(r.anstalt)}) und <strong>Deutschlandfunk</strong>. Die Landesprogramme bringen bei Gefahr Durchsagen für deine Region.</p>
        ${r.hinweis ? `<p class="small muted" style="margin-top:6px">${esc(r.hinweis)}</p>` : ''}
      </section>
      ${r.freq ? Object.entries(r.freq).map(([prog, list]) => `
        <h2 class="section-title">${esc(prog)} – UKW</h2>
        ${freqTable(list)}`).join('') : `
      <section class="card warn">
        <p class="small">Für ${esc(LAENDER[land])} sind noch keine Frequenzen hinterlegt. Such die Frequenz für deinen Ort jetzt heraus – zum Beispiel auf <a href="${esc(r.web)}" target="_blank" rel="noopener">${esc(r.web.replace('https://', ''))}</a> unter „Empfang“ oder „Frequenzen“, oder per Sendersuchlauf – und notiere sie unten. Im Ernstfall gibt es kein Internet.</p>
      </section>`}
      ` : `<section class="card"><p class="small">Wähle oben dein Bundesland.</p></section>`}

      <h2 class="section-title">Meine Sender</h2>
      ${eigene.length ? `<div class="list">${eigene.map((e, i) => `<div class="row">
        <span class="lead">${icon('speaker', 18)}</span><span class="grow"><span class="title">${esc(e.name)}</span>${e.note ? `<span class="meta">${esc(e.note)}</span>` : ''}</span>
        <strong style="margin-right:8px">${esc(e.freq)} MHz</strong>
        <button class="icon-btn" data-act="delEigene" data-i="${i}" aria-label="${esc(e.name)} löschen">${icon('trash', 18)}</button></div>`).join('')}</div>`
        : `<p class="small muted">Notiere hier die Frequenzen, die bei dir zu Hause am besten zu empfangen sind.</p>`}
      <button class="btn block" style="margin-top:10px" data-act="addEigene">${icon('plus', 18)} Sender notieren</button>

      <section class="card">
        <h2>Tipps</h2>
        <ul class="tips" style="margin-top:8px">
          <li>Teste dein Notfallradio jetzt und merke dir die Frequenz – am besten auf einem Zettel am Radio.</li>
          <li>Ersatzbatterien in den Notvorrat legen. Kurbel- und Solarradios brauchen keine.</li>
          <li>Die Frequenz hängt vom Ort ab: Nimm die mit dem besten Empfang.</li>
          <li>Viele Radios empfangen auch DAB+. Dort sind die Sender meist ohne Frequenzsuche zu finden.</li>
          <li>Durchsagen folgen: Sie haben Vorrang vor Gerüchten in sozialen Netzwerken.</li>
        </ul>
      </section>

      <p class="small muted">Frequenzen: Wikipedia, Stand ${esc(RADIO_STAND)}, ohne Gewähr. Sender ändern ihre Frequenzen gelegentlich – prüfe sie vor Ort per Sendersuchlauf.</p>
    `;
  },

  actions: {
    land({ k }) { store.update(s => { s.settings.radioLand = k; }); },
    addEigene() {
      openDialog({
        title: 'Sender notieren',
        body: field('Sender', '<input class="input" name="name" required maxlength="40" placeholder="z. B. hr4">') +
          field('Frequenz (MHz)', '<input class="input" name="freq" required inputmode="decimal" maxlength="6" placeholder="z. B. 101,7">') +
          field('Notiz (optional)', '<input class="input" name="note" maxlength="60" placeholder="z. B. guter Empfang in der Küche">'),
        onSubmit(fd) {
          const f = String(fd.get('freq')).trim().replace('.', ',');
          const n = parseFloat(f.replace(',', '.'));
          if (!(n >= 87.5 && n <= 108)) { toast('UKW-Frequenzen liegen zwischen 87,5 und 108 MHz'); return false; }
          store.update(s => {
            const list = s.settings.radioEigene || (s.settings.radioEigene = []);
            if (list.length < 20) list.push({ name: String(fd.get('name')).trim().slice(0, 40), freq: n.toFixed(1).replace('.', ','), note: String(fd.get('note') || '').trim().slice(0, 60) });
          });
        },
      });
    },
    delEigene({ i }) {
      store.update(s => { (s.settings.radioEigene || []).splice(+i, 1); });
    },
  },
};
