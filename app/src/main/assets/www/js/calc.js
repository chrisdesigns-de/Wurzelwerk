import { VORRAT_KATEGORIEN, PLAN_FELDER } from './data/templates.js';
import { daysUntil, addDays } from './ui.js';
import { today } from './store.js';

export function persons(s) {
  return Math.max(1, (s.household.adults || 0) + (s.household.kids || 0));
}

export function vorratStatus(s) {
  const p = persons(s);
  const days = s.household.days || 10;
  const cats = VORRAT_KATEGORIEN.map(k => {
    const need = k.perDay * p * days;
    const have = s.vorrat
      .filter(i => i.cat === k.id && !(i.mhd && daysUntil(i.mhd) < 0))
      .reduce((sum, i) => sum + (Number(i.qty) || 0), 0);
    return { ...k, need, have, pct: need ? Math.min(100, (have / need) * 100) : 0, missing: Math.max(0, need - have) };
  });
  const pct = cats.reduce((a, c) => a + c.pct, 0) / cats.length;
  const water = cats.find(c => c.id === 'wasser');
  const waterDays = water.have / (water.perDay * p);
  const foodCats = cats.filter(c => c.id !== 'wasser');
  const foodDays = Math.min(...foodCats.map(c => c.have / (c.perDay * p)));
  const expiring = s.vorrat
    .filter(i => i.mhd && daysUntil(i.mhd) <= 30)
    .sort((a, b) => a.mhd.localeCompare(b.mhd));
  return { cats, pct, waterDays, foodDays, expiring, persons: p, days };
}

export function rucksackStatus(s) {
  const all = s.rucksaecke.flatMap(r => r.items);
  const done = all.filter(i => i.done).length;
  return { total: all.length, done, pct: all.length ? (done / all.length) * 100 : 0, count: s.rucksaecke.length };
}

export function planStatus(s) {
  const filled = PLAN_FELDER.filter(f => (s.plan.felder[f.id] || '').trim()).length;
  const total = PLAN_FELDER.length + 1;
  const done = filled + (s.plan.kontakte.length ? 1 : 0);
  return { done, total, pct: (done / total) * 100 };
}

export function pruefStatus(s) {
  const t = today();
  const list = s.pruefungen.map(p => {
    const due = p.last ? addDays(p.last, p.days) : t;
    return { ...p, due, overdue: due <= t, inDays: daysUntil(due) };
  }).sort((a, b) => a.due.localeCompare(b.due));
  const ok = list.filter(p => !p.overdue).length;
  return { list, overdue: list.filter(p => p.overdue), pct: list.length ? (ok / list.length) * 100 : 100 };
}

export function overall(s) {
  const v = vorratStatus(s).pct;
  const r = rucksackStatus(s).pct;
  const p = planStatus(s).pct;
  const c = pruefStatus(s).pct;
  return 0.4 * v + 0.3 * r + 0.2 * p + 0.1 * c;
}

export function nextTrip(s) {
  const t = today();
  return s.reisen
    .filter(r => !r.end || r.end >= t)
    .sort((a, b) => (a.start || '9999').localeCompare(b.start || '9999'))[0];
}
