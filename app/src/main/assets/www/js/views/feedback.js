// Feedback und Feature-Wünsche: die App sendet selbst nichts,
// sie öffnet das E-Mail-Programm oder GitHub mit vorausgefülltem Text.
import { icon, esc, header, toast } from '../ui.js';
import { APP } from '../config.js';
import { isNative, native } from '../native.js';
import { tr } from '../i18n.js';

const REPO = 'https://github.com/chrisdesigns-de/Wurzelwerk';
const TYPES = [
  { id: 'idee', label: 'Feature wünschen', ic: 'star', tag: 'Idee',
    hint: 'Was wünschst du dir? Beschreib gern die Situation, in der es dir helfen würde.' },
  { id: 'fehler', label: 'Fehler melden', ic: 'bug', tag: 'Fehler',
    hint: 'Was ist passiert, und was hättest du erwartet? Wo in der App war das?' },
  { id: 'lob', label: 'Lob oder Sonstiges', ic: 'heart', tag: 'Feedback',
    hint: 'Was gefällt dir, was stört dich? Jede Rückmeldung hilft.' },
];
const MAX = 3000;

// Entwurf bleibt erhalten, solange die App offen ist
let draft = { typ: 'idee', text: '', info: true };

function techInfo() {
  const android = (navigator.userAgent.match(/Android ([\d.]+)/) || [])[1];
  const ios = (navigator.userAgent.match(/OS ([\d_]+) like Mac/) || [])[1];
  return [
    `Wurzelwerk ${isNative ? native.appVersion() : APP.version + ' (Browser)'}`,
    android ? 'Android ' + android : null,
    ios ? 'iOS ' + ios.replace(/_/g, '.') : null,
  ].filter(Boolean).join(' · ');
}

function readForm() {
  const f = document.getElementById('fb-form');
  if (!f) return draft;
  draft = {
    typ: (f.querySelector('input[name=typ]:checked') || {}).value || 'idee',
    text: f.querySelector('textarea').value.trim().slice(0, MAX),
    info: f.querySelector('input[name=info]').checked,
  };
  return draft;
}

function compose() {
  const d = readForm();
  const t = TYPES.find(x => x.id === d.typ) || TYPES[0];
  const first = d.text.split('\n')[0].slice(0, 70);
  const title = `[${t.tag}] ${first}${d.text.split('\n')[0].length > 70 ? '…' : ''}`;
  const body = d.text + (d.info ? `\n\n---\n${techInfo()}` : '');
  return { d, t, title, body };
}

// Externe Adressen über einen Link öffnen, wie alle anderen Links der App
function openExternal(url) {
  const a = document.createElement('a');
  a.href = url; a.target = '_blank'; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
}

export default {
  render(param) {
    if (param && TYPES.some(t => t.id === param)) draft.typ = param;
    const cur = TYPES.find(t => t.id === draft.typ) || TYPES[0];
    return `
      ${header('Feedback und Wünsche', { back: '#/einstellungen', sub: 'Hilf mit, Wurzelwerk besser zu machen' })}
      <section class="card soft">
        <p class="small">Ich lese jede Nachricht. Ob dir eine Funktion fehlt, etwas nicht klappt oder dir etwas gefällt: Deine Rückmeldung entscheidet mit, was als Nächstes kommt.</p>
      </section>
      <form id="fb-form" class="card" data-submit="email" novalidate>
        <fieldset style="border:0;padding:0;margin:0">
          <legend class="small muted" style="margin-bottom:8px">Worum geht es?</legend>
          <div class="chips">
            ${TYPES.map(t => `<label class="chip ${t.id === cur.id ? 'on' : ''}"><input type="radio" name="typ" value="${t.id}" data-change="typ" ${t.id === cur.id ? 'checked' : ''} style="position:absolute;opacity:0;width:1px;height:1px">${icon(t.ic, 16)} ${esc(t.label)}</label>`).join('')}
          </div>
        </fieldset>
        <label class="small muted" for="fb-text" style="display:block;margin:16px 0 6px">Deine Nachricht</label>
        <textarea id="fb-text" class="input" data-change="keep" rows="6" maxlength="${MAX}" placeholder="${esc(cur.hint)}">${esc(draft.text)}</textarea>
        <label class="row" style="padding:12px 0 0;border:0">
          <input type="checkbox" class="check" name="info" ${draft.info ? 'checked' : ''}>
          <span class="grow small">Technische Angaben anhängen<span class="meta" style="display:block">${esc(techInfo())}</span></span>
        </label>
        <div class="btn-row" style="margin-top:16px">
          <button class="btn primary" type="submit">${icon('mail', 18)} Per E-Mail senden</button>
          <button class="btn" type="button" data-act="github">${icon('share', 18)} Öffentlich auf GitHub</button>
        </div>
        <p class="small muted" style="margin-top:12px"><strong>E-Mail:</strong> Nur ich lese deine Nachricht. Dein E-Mail-Programm öffnet sich mit dem fertigen Text, du schickst ihn selbst ab.<br>
        <strong>GitHub:</strong> Für alle sichtbar. Andere können Wünsche dort mit 👍 unterstützen; du brauchst ein kostenloses GitHub-Konto.</p>
      </form>
      <div class="list">
        <a class="row" href="${REPO}/issues" target="_blank" rel="noopener"><span class="lead">${icon('list', 18)}</span><span class="grow"><span class="title">Wünsche anderer ansehen</span><span class="meta">Bestehende Ideen und gemeldete Fehler auf GitHub, zum Mitreden und Abstimmen</span></span>${icon('chevron', 18)}</a>
      </div>
      <p class="small muted">Die App selbst überträgt dabei nichts. Gesendet wird nur, was du in deinem E-Mail-Programm oder auf GitHub abschickst.</p>`;
  },

  actions: {
    keep() { readForm(); },
    typ(_, el) {
      // Nur Markierung und Hinweistext tauschen, der eingegebene Text bleibt stehen
      readForm();
      const f = document.getElementById('fb-form');
      f.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c.contains(el)));
      const t = TYPES.find(x => x.id === el.value);
      if (t) f.querySelector('textarea').placeholder = t.hint;
    },
    email() {
      const { d, t, body } = compose();
      if (d.text.length < 3) { toast('Bitte schreib kurz, worum es geht'); return; }
      const subject = `Wurzelwerk: ${tr(t.label)}`;
      openExternal(`mailto:${APP.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
    },
    github() {
      const { d, title, body } = compose();
      if (d.text.length < 3) { toast('Bitte schreib kurz, worum es geht'); return; }
      openExternal(`${REPO}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`);
    },
  },
};
