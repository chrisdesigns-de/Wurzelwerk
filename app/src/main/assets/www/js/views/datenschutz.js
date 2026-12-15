// Datenschutzerklärung (offline in der App)
import { esc, header } from '../ui.js';
import { DATENSCHUTZ, DATENSCHUTZ_STAND } from '../data/datenschutz.js';

export default {
  render() {
    return `
      ${header('Datenschutz', { back: '#/einstellungen', sub: 'Stand ' + DATENSCHUTZ_STAND })}
      ${DATENSCHUTZ.map(s => `<section class="card">
        <h2>${esc(s.h)}</h2>
        ${(s.p || []).map(t => `<p class="small" style="margin-top:8px">${esc(t)}</p>`).join('')}
        ${s.list ? `<ul class="small" style="margin:8px 0 0;padding-left:20px;line-height:1.5">${s.list.map(t => `<li style="margin-top:6px">${esc(t)}</li>`).join('')}</ul>` : ''}
        ${(s.after || []).map(t => `<p class="small" style="margin-top:8px">${esc(t)}</p>`).join('')}
      </section>`).join('')}
      <p class="small muted">Diese Erklärung gibt es auch online: <a href="https://github.com/chrisdesigns-de/Wurzelwerk/blob/main/docs/DATENSCHUTZ.md" target="_blank" rel="noopener">github.com/chrisdesigns-de/Wurzelwerk</a></p>`;
  },
};
