// Zurück-Navigation: Der Pfeil im Kopf und die Zurück-Geste führen immer zum selben Ziel –
// zur Seite, von der man kam. Über die untere Leiste geöffnete Bereiche führen zum Start.
const KEY = 'n' + Date.now();
const norm = h => (!h || h === '#' || h === '#/' ? '#/start' : h);

let stack = [];      // Weg vom Start bis zur aktuellen Seite
let hist = [];       // Einträge im Browser-Verlauf
let pos = -1;
let fromTab = false; // nächster Wechsel kommt aus der unteren Leiste

export function initNav() {
  hist = [norm(location.hash)];
  pos = 0;
  stack = [hist[0]];
  history.replaceState({ k: KEY, i: 0 }, '');
}

export const tabTapped = () => { fromTab = true; };

/** Bei jedem Seitenwechsel aufrufen (erneutes Zeichnen derselben Seite ändert nichts) */
export function track() {
  const h = norm(location.hash), st = history.state;
  if (st && st.k === KEY) {
    if (st.i === pos && hist[pos] === h) { fromTab = false; return; }
    pos = st.i;
  } else {
    pos += 1;
    hist.length = pos;
    history.replaceState({ k: KEY, i: pos }, '');
  }
  hist[pos] = h;

  const at = stack.indexOf(h), top = stack[stack.length - 1] || '';
  if (h === '#/start') stack = [h];
  else if (fromTab) stack = ['#/start', h];
  else if (at >= 0) stack.length = at + 1;
  else {
    // Übernommene Listen und gelöschte Einträge sind kein Ziel zum Zurückgehen
    if (top.startsWith('#/import') || top.startsWith(h + '/')) stack.pop();
    stack.push(h);
  }
  fromTab = false;
}

/** Ziel des Pfeils; ohne bekannten Weg die übergeordnete Seite */
export const backTarget = parent => stack[stack.length - 2] || parent || '#/start';

export function goBack(target) {
  for (let i = pos - 1; i >= 0; i--) {
    if (hist[i] === target) { history.go(i - pos); return; }
  }
  // Nicht im Verlauf (z. B. aus einer Benachrichtigung geöffnet): Seite ersetzen statt anhängen
  const s = stack.indexOf(target);
  if (s < 0) stack = [target];
  location.replace(target);
}

/** Bereich der unteren Leiste, aus dem man kam */
export function activeTab(tabs) {
  for (let i = stack.length - 1; i > 0; i--) {
    const id = stack[i].slice(2);
    if (tabs.includes(id)) return id;
  }
  return null;
}
