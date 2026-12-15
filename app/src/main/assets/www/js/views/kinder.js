import { store } from '../store.js';
import { icon, esc } from '../ui.js';
import { MISSIONEN, QUIZZES, RUCKSACK_SPIEL } from '../data/templates.js';

// Zustand für laufende Spiele (nur im Speicher)
let mission = { id: null, step: 0 };
let quiz = { id: null, list: [], i: 0, score: 0, picked: null };
let spiel = { items: [], found: [], wrong: [] };

const refresh = () => window.dispatchEvent(new HashChangeEvent('hashchange'));
const star = (n = 24) => icon('star', n);

function shuffle(a) {
  const arr = [...a];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Rekord je Quiz; der alte Einzelrekord gehört zum ersten Quiz
function rekord(k, id) {
  const r = (k.quizRekorde || {})[id] || 0;
  return id === QUIZZES[0].id ? Math.max(r, k.quizBest || 0) : r;
}

// Fragen und Antworten mischen, damit man nicht nach Position rät
function mixQuiz(z) {
  return shuffle(z.questions).map(q => {
    const order = shuffle(q.a.map((_, i) => i));
    return { q: q.q, info: q.info, a: order.map(i => q.a[i]), ok: order.indexOf(q.ok) };
  });
}

function addStars(n) {
  store.update(s => { s.kinder.sterne += n; });
}

function top(title, back = '#/kinder') {
  return `<header class="top">
    <a class="icon-btn" href="${back}" aria-label="Zurück">${icon('back')}</a>
    <div class="top-title"><h1>${esc(title)}</h1></div>
    <div class="stars">${star()} ${store.state.kinder.sterne}</div>
  </header>`;
}

function home() {
  const k = store.state.kinder;
  const doneCount = MISSIONEN.filter(m => k.missionen[m.id]).length;
  return `
    <header class="top">
      <a class="icon-btn" href="#/familie" aria-label="Kinder-Modus verlassen">${icon('x')}</a>
      <div class="top-title"><p class="sub">Kinder-Modus</p><h1>Vorsorge-Held</h1></div>
    </header>
    <section class="kids-hero">
      <div class="stars">${star(30)} ${k.sterne} Sterne</div>
      <p style="font-size:17px">Du hast ${doneCount} von ${MISSIONEN.length} Missionen geschafft!</p>
    </section>

    <h2 class="section-title">Missionen</h2>
    <div style="display:grid;gap:10px">
      ${MISSIONEN.map(m => `<a class="kid-card ${k.missionen[m.id] ? 'done' : ''}" href="#/kinder/mission-${m.id}">
        <span class="lead">${k.missionen[m.id] ? icon('check', 28) : icon('star', 28)}</span>
        <span style="flex:1">${esc(m.title)}</span>
        <span class="stars" style="font-size:16px">${star(18)} ${m.stars}</span>
      </a>`).join('')}
    </div>

    <h2 class="section-title">Spiele</h2>
    <div style="display:grid;gap:10px">
      <a class="kid-card" href="#/kinder/spiel" data-act="startSpiel"><span class="lead">${icon('backpack', 28)}</span><span style="flex:1">Rucksack packen</span>${k.spielBest ? `<span class="small muted">gewonnen</span>` : ''}</a>
      <a class="kid-card" href="#/kinder/quiz"><span class="lead">${icon('trophy', 28)}</span><span style="flex:1">Quiz<span class="small muted" style="display:block;font-weight:500">${QUIZZES.length} Themen</span></span>${icon('chevron', 22)}</a>
    </div>
    <p class="small muted" style="margin-top:20px;text-align:center">Tipp für Eltern: Macht die Missionen gemeinsam.</p>
  `;
}

function missionView(id) {
  const m = MISSIONEN.find(x => x.id === id);
  if (!m) return home();
  if (mission.id !== id) mission = { id, step: 0 };
  const last = mission.step >= m.steps.length;
  if (last) {
    return `${top(m.title)}
      <section class="kids-hero" style="text-align:center;justify-items:center">
        <div class="stars">${star(56)}</div>
        <h1>Geschafft!</h1>
        <p style="font-size:18px">${store.state.kinder.missionen[id] ? 'Du bist jetzt ' + esc(m.title) + '!' : ''}</p>
      </section>
      <a class="btn primary block big-btn" href="#/kinder">Zurück zu den Missionen</a>`;
  }
  return `${top(m.title)}
    <p class="eyebrow">Schritt ${mission.step + 1} von ${m.steps.length}</p>
    <section class="card"><p class="kid-step">${esc(m.steps[mission.step])}</p></section>
    <button class="btn primary block big-btn" data-act="nextStep" data-id="${m.id}">${mission.step === m.steps.length - 1 ? 'Mission geschafft!' : 'Erledigt – weiter'}</button>`;
}

function quizList() {
  const k = store.state.kinder;
  return `${top('Quiz')}
    <section class="card"><p class="kid-step">Such dir ein Thema aus! Für jede richtige Antwort gibt es einen Stern.</p></section>
    <div style="display:grid;gap:10px">
      ${QUIZZES.map(z => {
        const r = rekord(k, z.id), all = z.questions.length;
        return `<a class="kid-card ${r === all ? 'done' : ''}" href="#/kinder/quiz-${z.id}" data-act="startQuiz" data-id="${z.id}">
          <span class="lead">${icon(r === all ? 'check' : z.icon, 28)}</span>
          <span style="flex:1">${esc(z.title)}<span class="small muted" style="display:block;font-weight:500">${r ? 'Rekord ' + r + ' von ' + all : all + ' Fragen'}</span></span>
        </a>`;
      }).join('')}
    </div>`;
}

function quizView(id) {
  const z = QUIZZES.find(x => x.id === id);
  if (!z) return quizList();
  if (quiz.id !== id) quiz = { id, list: mixQuiz(z), i: 0, score: 0, picked: null };
  const n = quiz.list.length;
  if (quiz.i >= n) {
    return `${top(z.title, '#/kinder/quiz')}
      <section class="kids-hero" style="text-align:center;justify-items:center">
        <div class="stars">${star(56)}</div>
        <h1>${quiz.score} von ${n} richtig!</h1>
        <p style="font-size:18px">${quiz.score === n ? 'Perfekt! Du bist ein echter Vorsorge-Profi.' : 'Super gemacht! Versuch es gleich noch einmal.'}</p>
      </section>
      <div class="btn-row"><button class="btn primary big-btn" data-act="startQuiz" data-id="${z.id}">Nochmal</button><a class="btn big-btn" href="#/kinder/quiz">Anderes Thema</a></div>`;
  }
  const q = quiz.list[quiz.i];
  const answered = quiz.picked !== null;
  return `${top(z.title, '#/kinder/quiz')}
    <p class="eyebrow">Frage ${quiz.i + 1} von ${n}</p>
    <section class="card"><p class="kid-step">${esc(q.q)}</p></section>
    <div style="display:grid;gap:10px">
      ${q.a.map((a, idx) => {
        let cls = '';
        if (answered && idx === q.ok) cls = 'right';
        else if (answered && idx === quiz.picked) cls = 'wrong';
        return `<button class="answer ${cls}" data-act="answer" data-idx="${idx}" ${answered ? 'disabled' : ''}>${esc(a)}</button>`;
      }).join('')}
    </div>
    ${answered ? `<section class="card soft"><p style="font-size:17px"><strong>${quiz.picked === q.ok ? 'Richtig!' : 'Fast!'}</strong> ${esc(q.info)}</p></section>
      <button class="btn primary block big-btn" data-act="nextQ">Weiter</button>` : ''}`;
}

function spielView() {
  if (!spiel.items.length) spiel = { items: shuffle([...RUCKSACK_SPIEL.richtig, ...RUCKSACK_SPIEL.falsch]), found: [], wrong: [] };
  const goal = RUCKSACK_SPIEL.richtig.length;
  const won = spiel.found.length === goal;
  return `${top('Rucksack packen')}
    <section class="card"><p class="kid-step">${won ? 'Super, dein Rucksack ist gepackt!' : `Was gehört in deinen Notfall-Rucksack? Finde alle ${goal} Sachen!`}</p>
      <p class="small muted" style="margin-top:6px">${spiel.found.length} von ${goal} gefunden</p></section>
    <div class="pick-grid">
      ${spiel.items.map(name => {
        const cls = spiel.found.includes(name) ? 'right' : spiel.wrong.includes(name) ? 'wrong' : '';
        return `<button class="pick ${cls}" data-act="pick" data-name="${esc(name)}" ${cls || won ? 'disabled' : ''}>${esc(name)}</button>`;
      }).join('')}
    </div>
    ${won ? `<div class="btn-row"><button class="btn primary big-btn" data-act="startSpiel">Nochmal</button><a class="btn big-btn" href="#/kinder">Fertig</a></div>` : ''}`;
}

export default {
  render(param) {
    if (param.startsWith('mission-')) return missionView(param.slice(8));
    if (param === 'quiz') return quizList();
    if (param.startsWith('quiz-')) return quizView(param.slice(5));
    if (param === 'spiel') return spielView();
    return home();
  },

  actions: {
    nextStep({ id }) {
      const m = MISSIONEN.find(x => x.id === id);
      mission.step++;
      if (mission.step >= m.steps.length && !store.state.kinder.missionen[id]) {
        store.update(s => { s.kinder.missionen[id] = true; s.kinder.sterne += m.stars; });
      }
      refresh();
    },
    startQuiz({ id }) {
      if (!id) return;
      quiz = { id: null, list: [], i: 0, score: 0, picked: null };
      const h = '#/kinder/quiz-' + id;
      if (location.hash !== h) location.hash = h; else refresh();
    },
    answer({ idx }) {
      if (quiz.picked !== null) return;
      quiz.picked = +idx;
      if (+idx === quiz.list[quiz.i].ok) { quiz.score++; addStars(1); } else refresh();
    },
    nextQ() {
      quiz.i++;
      quiz.picked = null;
      const k = store.state.kinder;
      if (quiz.i >= quiz.list.length && quiz.score > rekord(k, quiz.id)) {
        const { id, score } = quiz;
        store.update(s => { s.kinder.quizRekorde = { ...(s.kinder.quizRekorde || {}), [id]: score }; });
      } else refresh();
    },
    startSpiel() {
      spiel = { items: [], found: [], wrong: [] };
      if (location.hash !== '#/kinder/spiel') location.hash = '#/kinder/spiel'; else refresh();
    },
    pick({ name }) {
      if (RUCKSACK_SPIEL.richtig.includes(name)) {
        spiel.found.push(name);
        if (spiel.found.length === RUCKSACK_SPIEL.richtig.length) {
          store.update(s => { s.kinder.sterne += 2; s.kinder.spielBest = 1; });
          return;
        }
      } else spiel.wrong.push(name);
      refresh();
    },
  },
};
