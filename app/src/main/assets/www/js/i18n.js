// Sprache der App. Deutsch ist Standard und steht direkt im Code.
// Für Englisch übersetzt ein Wörterbuch (i18n/en.json) alle angezeigten Texte:
// exakte Sätze unter "strings", Texte mit Zahlen oder Namen unter "rules" (reguläre Ausdrücke).
// Die Übersetzung läuft auf der fertigen Seite (Textknoten und Attribute), deshalb
// müssen die Ansichten nichts davon wissen. Eingaben der Nutzer bleiben unverändert.

const STORE_KEY = 'vorsorge-app';
export const LANGS = [
  { id: 'de', label: 'Deutsch' },
  { id: 'en', label: 'English' },
];

function storedLang() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    return s && s.settings && s.settings.lang === 'en' ? 'en' : 'de';
  } catch { return 'de'; }
}

export const LANG = storedLang();
export const LOCALE = LANG === 'en' ? 'en-GB' : 'de-DE';

let dict = null;
let rules = [];
let english = new Set();

// Wörterbuch laden (nur bei Englisch). Danach wird die Seite laufend übersetzt.
export async function initLang() {
  document.documentElement.lang = LANG;
  if (LANG !== 'en') return;
  try {
    const res = await fetch('./i18n/en.json');
    const j = await res.json();
    dict = new Map(Object.entries(j.strings || {}));
    rules = (j.rules || []).map(([re, rep]) => [new RegExp('^' + re + '$', 's'), rep]);
    english = new Set(dict.values());
  } catch (e) {
    console.warn('Englisches Wörterbuch nicht geladen', e);
    return;
  }
  document.title = tr(document.title);
  translateTree(document.body);
  new MutationObserver(muts => {
    for (const m of muts) {
      if (m.type === 'characterData') translateText(m.target);
      else if (m.type === 'attributes') translateAttr(m.target, m.attributeName);
      else m.addedNodes.forEach(n => n.nodeType === 3 ? translateText(n) : n.nodeType === 1 && translateTree(n));
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

// Einen Text übersetzen (auch für Texte, die nicht auf der Seite landen: Benachrichtigungen, Teilen …)
export function tr(s) {
  if (!dict || typeof s !== 'string') return s;
  // Mehrzeilige Texte zeilenweise übersetzen, damit Umbrüche erhalten bleiben
  if (/\n/.test(s.trim())) return s.split('\n').map(tr).join('\n');
  const key = s.replace(/\s+/g, ' ').trim();
  if (!key) return s;
  let v = dict.get(key);
  if (v === undefined) {
    for (const [re, rep] of rules) {
      const m = key.match(re);
      if (m) { v = rep.replace(/\$(\d)/g, (_, i) => tr(m[+i] || '')); break; }
    }
  }
  if (v === undefined || v === key) return s;
  // Leerraum am Rand erhalten (wichtig zwischen Symbolen und Text)
  const lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0];
  return lead + v + trail;
}

const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE']);

function skipped(el) {
  return el && el.closest && el.closest('[data-no-tr], [contenteditable]');
}

function translateText(node) {
  const p = node.parentElement;
  if (!p || SKIP.has(p.tagName) || skipped(p)) return;
  const v = tr(node.nodeValue);
  if (v !== node.nodeValue) node.nodeValue = v;
}

function translateAttr(el, a) {
  if (skipped(el)) return;
  const old = el.getAttribute(a);
  if (!old) return;
  const v = tr(old);
  if (v !== old) el.setAttribute(a, v);
}

function translateTree(root) {
  if (!root || skipped(root) || SKIP.has(root.tagName)) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(translateText);
  const els = root.querySelectorAll ? [root, ...root.querySelectorAll('[placeholder],[aria-label],[title],[alt]')] : [];
  for (const el of els) for (const a of ATTRS) if (el.hasAttribute && el.hasAttribute(a)) translateAttr(el, a);
}

// Für Tests: alle sichtbaren Texte, die nicht übersetzt wurden
export function untranslated() {
  if (!dict) return [];
  const out = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const n = walker.currentNode, p = n.parentElement;
    if (!p || SKIP.has(p.tagName) || skipped(p)) continue;
    const t = n.nodeValue.replace(/\s+/g, ' ').trim();
    if (t && /[A-Za-zÄÖÜäöüß]{2}/.test(t) && tr(t) === t && !english.has(t)) out.add(t);
  }
  return [...out];
}

// Sprache wechseln: speichern und die App neu laden, damit alles in der neuen Sprache erscheint
export function setLanguage(lang) {
  if (lang !== 'de' && lang !== 'en' || lang === LANG) return;
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    s.settings = { ...(s.settings || {}), lang };
    localStorage.setItem(STORE_KEY, JSON.stringify(s));
  } catch { return; }
  try { window.WurzelwerkNative && window.WurzelwerkNative.setLanguage && window.WurzelwerkNative.setLanguage(lang); } catch {}
  location.reload();
}
