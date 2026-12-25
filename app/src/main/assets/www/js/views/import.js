import { store, uid } from '../store.js';
import { icon, esc, header, empty, toast, confirmDialog } from '../ui.js';
import { decodePayload, expand } from '../share.js';
import { sanitizeValue } from '../sanitize.js';
import { needsInstall } from '../web.js';

const cache = new Map();
const refresh = () => window.dispatchEvent(new HashChangeEvent('hashchange'));

const LABEL = { rucksack: 'Notfallrucksack', reise: 'Reise mit Packliste', plan: 'Familien-Notfallplan' };

function describe(p) {
  const d = p.d;
  if (p.t === 'rucksack') return { title: d.name, meta: `${d.items.length} Einträge` };
  if (p.t === 'reise') return { title: d.name, meta: `${d.ziel ? d.ziel + ' · ' : ''}${d.items.length} Einträge` };
  if (p.t === 'plan') return { title: 'Notfallplan', meta: `${d.kontakte.length} Kontakte, ${d.aufgaben.length} Aufgaben` };
  return { title: 'Unbekannt', meta: '' };
}

export default {
  render(param) {
    const entry = cache.get(param);
    if (!entry) return `${header('Daten übernehmen', { back: '#/start' })}<section class="card"><p>Wird geöffnet …</p></section>`;
    if (entry.error) {
      return `${header('Daten übernehmen', { back: '#/start' })}
        ${empty('alert', 'Link kann nicht geöffnet werden', entry.error, '<a class="btn primary" href="#/start">Zur Startseite</a>')}`;
    }
    const p = entry.data;
    const info = describe(p);
    const exists = p.t === 'rucksack' ? store.state.rucksaecke.some(r => r.id === p.d.id)
      : p.t === 'reise' ? store.state.reisen.some(r => r.id === p.d.id) : false;
    return `
      ${header('Daten übernehmen', { back: '#/start', sub: 'Geteilt aus Wurzelwerk' })}
      ${needsInstall ? `<section class="card warn"><h2>Du bist gerade im Browser</h2>
        <p class="small" style="margin-top:6px">Nutzt du Wurzelwerk über das Symbol auf dem Home-Bildschirm? Dann kopiere den Link und füge ihn dort ein: Einstellungen → Geteilte Liste übernehmen.</p>
        <button class="btn small" style="margin-top:10px" data-act="copyLink">Link kopieren</button></section>` : ''}
      <section class="card">
        <p class="eyebrow">${esc(LABEL[p.t] || 'Daten')}</p>
        <h2 style="margin-top:6px">${esc(info.title)}</h2>
        <p class="small muted" style="margin-top:4px">${esc(info.meta)}</p>
      </section>
      ${p.t === 'plan' ? `<section class="card warn"><p class="small">Dein bisheriger Notfallplan auf diesem Gerät wird ersetzt.</p></section>` : ''}
      ${exists ? `<section class="card soft"><p class="small">Diese Liste gibt es hier schon. Sie wird mit dem geteilten Stand aktualisiert.</p></section>` : ''}
      <div class="btn-row">
        <button class="btn primary big-btn" data-act="accept">${icon('download', 18)} Übernehmen</button>
        <a class="btn big-btn" href="#/start">Abbrechen</a>
      </div>
    `;
  },

  async mounted(_, param) {
    if (cache.has(param)) return;
    try {
      const raw = sanitizeValue(await decodePayload(param));
      if (!raw || typeof raw !== 'object' || !raw.d || typeof raw.d !== 'object') throw new Error('Der Link enthält keine Daten aus Wurzelwerk.');
      const data = sanitizeValue(expand(raw, uid));
      if (!data || !['rucksack', 'reise', 'plan'].includes(data.t) || !data.d || typeof data.d !== 'object') throw new Error('Der Link enthält keine Daten aus Wurzelwerk.');
      const d = data.d;
      if (data.t !== 'plan' && !Array.isArray(d.items)) throw new Error('Der Link enthält keine Daten aus Wurzelwerk.');
      if (data.t === 'plan') {
        if (!Array.isArray(d.kontakte)) d.kontakte = [];
        if (!Array.isArray(d.aufgaben)) d.aufgaben = [];
        if (!d.felder || typeof d.felder !== 'object' || Array.isArray(d.felder)) d.felder = {};
      }
      if (typeof d.name !== 'string' && data.t !== 'plan') d.name = 'Geteilte Liste';
      d.items && (d.items = d.items.filter(i => i && typeof i === 'object' && typeof i.name === 'string'));
      cache.set(param, { data });
    } catch (e) {
      const own = e && /Wurzelwerk|Browser|unvollständig/.test(e.message || '');
      cache.set(param, { error: own ? e.message : 'Der Link ist beschädigt oder unvollständig. Bitte lass ihn dir noch einmal schicken.' });
    }
    refresh();
  },

  actions: {
    copyLink() { navigator.clipboard.writeText(location.href).then(() => toast('Link kopiert'), () => toast('Kopieren nicht möglich')); },
    async accept() {
      const param = location.hash.replace(/^#\/import\//, '');
      const p = cache.get(param)?.data;
      if (!p) return;
      if (p.t === 'plan' && !(await confirmDialog('Notfallplan ersetzen?', 'Der Notfallplan auf diesem Gerät wird durch den geteilten Plan ersetzt.', 'Ersetzen'))) return;
      let target = '#/start';
      store.update(s => {
        if (p.t === 'rucksack') {
          const d = { ...p.d, id: p.d.id || uid(), items: p.d.items.map(i => ({ ...i, id: i.id || uid() })) };
          const idx = s.rucksaecke.findIndex(r => r.id === d.id);
          if (idx >= 0) s.rucksaecke[idx] = d; else s.rucksaecke.push(d);
          target = '#/rucksack/' + d.id;
        } else if (p.t === 'reise') {
          const d = { info: { notruf: '', unterkunft: '', krankenhaus: '', notizen: '' }, types: [], ...p.d, id: p.d.id || uid() };
          const idx = s.reisen.findIndex(r => r.id === d.id);
          if (idx >= 0) s.reisen[idx] = d; else s.reisen.push(d);
          target = '#/reisen/' + d.id;
        } else if (p.t === 'plan') {
          s.plan = { kontakte: [], felder: {}, aufgaben: [], gesundheit: '', ...p.d };
          target = '#/familie';
        }
        if (!s.settings.onboarded) s.settings.onboarded = true;
      });
      toast('Übernommen');
      location.hash = target;
    },
  },
};
