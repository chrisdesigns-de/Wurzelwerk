// Bereich „Vorsorge“: alles, was man vorher in Ruhe erledigt
import { store } from '../store.js';
import { header, hubTile, fmtNum, banner } from '../ui.js';
import { vorratStatus, rucksackStatus, planStatus, pruefStatus, nextTrip } from '../calc.js';

export default {
  render() {
    const s = store.state;
    const v = vorratStatus(s), r = rucksackStatus(s), p = planStatus(s), c = pruefStatus(s), trip = nextTrip(s);
    return `
      ${header('Vorsorge', { sub: 'Was du vorher erledigst – in Ruhe, Schritt für Schritt' })}
      ${banner('vorsorge')}
      <div class="hub-grid">
        ${hubTile({ href: '#/vorrat', icon: 'box', tone: 'green', title: 'Notvorrat', meta: `Wasser für ${fmtNum(v.waterDays)} von ${v.days} Tagen${v.expiring.length ? ' · ' + v.expiring.length + ' läuft bald ab' : ''}` })}
        ${hubTile({ href: '#/rucksack', icon: 'backpack', tone: 'orange', title: 'Notfallrucksack', meta: s.rucksaecke.length ? `${r.done} von ${r.total} Teilen gepackt` : 'Noch keiner angelegt' })}
        ${hubTile({ href: '#/familie', icon: 'family', tone: 'blue', title: 'Notfallplan', meta: `${p.done} von ${p.total} Punkten` })}
        ${hubTile({ href: '#/rucksack', icon: 'calendar', tone: 'amber', title: 'Prüfungen', meta: c.overdue.length ? `${c.overdue.length} fällig` : 'Nichts fällig' })}
        ${hubTile({ href: '#/reisen', icon: 'plane', tone: 'teal', title: 'Reisen', meta: trip ? trip.name : 'Packlisten für unterwegs' })}
        ${hubTile({ href: '#/kinder', icon: 'star', tone: 'purple', title: 'Kinderbereich', meta: 'Missionen und Quiz' })}
      </div>
      <h2 class="section-title">Mehr</h2>
      <div class="hub-grid">
        ${hubTile({ href: '#/blackout', icon: 'bolt', tone: 'amber', title: 'Stromausfall üben', meta: 'Blackout-Modus mit Checkliste' })}
        ${hubTile({ href: '#/einstellungen', icon: 'gear', tone: 'green', title: 'Einstellungen', meta: 'Haushalt, Benachrichtigungen, Sicherung' })}
      </div>`;
  },
};
