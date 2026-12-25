// Willkommensbildschirm beim ersten Start: Funktionen erklären, Datenschutz, Haushalt einrichten
import { store } from '../store.js';
import { icon, esc, banner, toast } from '../ui.js';
import { isNative } from '../native.js';
import { needsInstall, installSteps } from '../web.js';
import { scannerSupported } from '../scanner.js';
import { LANG, LANGS, setLanguage } from '../i18n.js';

let step = 0;
let skipInstall = false; // „Trotzdem im Browser ansehen“

function features(list) {
  return `<ul class="welcome-list">${list.map(([ic, title, text]) => `
    <li><span class="welcome-ic">${icon(ic, 20)}</span><span><strong>${esc(title)}</strong><br><span class="small muted">${esc(text)}</span></span></li>`).join('')}</ul>`;
}

function stepper(key, label, val, min, max) {
  return `<div class="stepper-row">
    <span>${label}</span>
    <div class="stepper">
      <button type="button" aria-label="${label} verringern" data-act="hh" data-key="${key}" data-d="-1" data-min="${min}" data-max="${max}">${icon('minus', 18)}</button>
      <output>${val}</output>
      <button type="button" class="plus" aria-label="${label} erhöhen" data-act="hh" data-key="${key}" data-d="1" data-min="${min}" data-max="${max}">${icon('plus', 18)}</button>
    </div>
  </div>`;
}

function langChips() {
  return `<div class="chips" style="justify-content:center;margin-bottom:16px" role="radiogroup" aria-label="Sprache · Language" data-no-tr>
    ${LANGS.map(l => `<button type="button" class="chip ${l.id === LANG ? 'on' : ''}" role="radio" aria-checked="${l.id === LANG}" data-act="wLang" data-lang="${l.id}">${esc(l.label)}</button>`).join('')}
  </div>`;
}

function steps(s) {
  const h = s.household;
  const persons = h.adults + h.kids;
  const list = [
    {
      img: 'start',
      title: 'Willkommen bei Wurzelwerk',
      body: `${langChips()}
        <p>Schön, dass du da bist! Wurzelwerk hilft dir, dich und deine Familie entspannt auf Notfälle vorzubereiten – vom Stromausfall bis zum Wochenendausflug.</p>
        <p class="small muted">Ein kurzer Rundgang, dann richten wir gemeinsam deinen Haushalt ein.</p>`,
    },
    {
      img: 'vorrat',
      title: 'Vorrat & Notfallküche',
      body: features([
        ['box', 'Notvorrat', 'Berechnet, was ihr für eure Personenzahl braucht, und erinnert an ablaufende Lebensmittel.'],
        ['cart', 'Einkaufsliste', 'Was fehlt, landet mit einem Tipp auf der Liste' + (scannerSupported() ? ' – auch per Barcode-Scanner.' : '.')],
        ['flame', 'Notfallküche', 'Rezepte, die nur mit Vorräten und ohne Strom gelingen.'],
      ]),
    },
    {
      img: 'rucksack',
      title: 'Rucksack & Reisen',
      body: features([
        ['backpack', 'Notfallrucksack', 'Packlisten für jedes Familienmitglied, mit Prüf-Erinnerungen.'],
        ['compass', 'Reiselisten', 'Fertige Vorlagen für Urlaub, Camping und Wandern – abhaken und los.'],
        ['qr', 'Teilen', 'Listen per Link oder QR-Code an andere weitergeben.'],
      ]),
    },
    {
      img: 'familie',
      title: 'Familie & Kinder',
      body: features([
        ['family', 'Notfallplan', 'Kontakte, Treffpunkte und wichtige Infos an einem Ort.'],
        ['star', 'Kinderbereich', 'Missionen, Quiz und Sterne – Vorsorge spielerisch erklärt.'],
      ]),
    },
    {
      img: 'wissen',
      title: 'Wissen & Notfall',
      body: features([
        ['book', 'Ratgeber', 'Kompakte Tipps zu Stromausfall, Hochwasser, Hitze und mehr – mit Quellen.'],
        ['sos', 'SOS', 'Notrufnummern, Standort mit UTM-Koordinaten teilen, Taschenlampe und Signale.'],
        ['moon', 'Blackout-Modus', 'Schwarzer Bildschirm, wenig Akku, nur das Wichtigste.'],
        ['bell', 'Amtliche Warnungen', isNative ? 'Meldungen aus NINA für deine Kreise – auch als Benachrichtigung.' : 'Meldungen aus NINA für deine Kreise, solange die App geöffnet ist. Installiere für Warnungen im Hintergrund zusätzlich die Warn-App NINA.'],
        ['cloudsun', 'Wetter', 'Vorhersage und Unwetterwarnungen vom Deutschen Wetterdienst.'],
      ]),
    },
  ];
  if (isNative) {
    list.push({
      img: 'reisen',
      title: 'Karte, Routen & Touren',
      body: features([
        ['pin', 'Offline-Karte', 'Lade die Karte deiner Region einmal herunter – danach klappt sie auch im Funkloch.'],
        ['compass', 'Routenplanung', 'Wanderungen per Fingertipp planen oder als GPX importieren – mit Strecke, Gehzeit und Navigation.'],
        ['cross', 'Rettungspunkte', 'Die nummerierten Rettungspunkte im Wald offline auf der Karte und im SOS-Bereich.'],
        ['mountain', 'Tour-Tracker', 'Melde deine Tour an. Bist du nicht rechtzeitig zurück, schlägt die App eine vorbereitete Nachricht an deinen Notfallkontakt vor.'],
      ]),
    });
  }
  list.push({
    icon: 'shield',
    title: 'Deine Daten gehören dir',
    body: `<p class="welcome-quote">„Datenschutz ist mir sehr wichtig. Daher funktioniert alles offline und es wird nichts getrackt. Mehr Datenschutz geht nicht.“ <span aria-hidden="true">😉</span></p>
      ${features([
        ['check', 'Kein Konto, keine Anmeldung', 'Einfach öffnen und loslegen.'],
        ['check', 'Kein Tracking, keine Werbung, keine Analyse', 'Nicht mal ein Cookie-Banner – es gibt schlicht nichts zu fragen.'],
        ['check', 'Alles bleibt auf deinem Gerät', 'Deine Listen und dein Notfallplan werden nirgendwohin übertragen. Sichern kannst du sie selbst als Datei.'],
      ])}
      <p class="small muted">Nur für Dinge, die du selbst einrichtest – Wetter, Warnungen für deine Regionen${isNative ? ', Karten und Rettungspunkte laden' : ''} oder Produktnamen nachschlagen – holt die App Daten aus dem Internet. Dabei wird nur das Nötigste gesendet (z. B. der Ort fürs Wetter oder dein Kreis für Warnungen), nie etwas über dich.</p>`,
  });
  list.push({
    img: 'familie',
    title: 'Wer gehört zum Haushalt?',
    last: true,
    body: `<p class="small muted">Danach richten sich die Mengen für deinen Notvorrat. Du kannst das später in den Einstellungen ändern.</p>
      <section class="card" style="margin-top:12px">
        ${stepper('adults', 'Erwachsene', h.adults, 1, 12)}
        ${stepper('kids', 'Kinder', h.kids, 0, 12)}
        ${stepper('days', 'Vorrat für Tage', h.days, 3, 30)}
      </section>
      <p class="small muted">${persons} ${persons === 1 ? 'Person' : 'Personen'} für ${h.days} Tage. Das BBK empfiehlt einen Vorrat für mindestens 10 Tage.</p>`,
  });
  return list;
}

function installPage() {
  return `
    <div class="welcome">
      <div class="welcome-top"><span class="small muted">Wurzelwerk</span></div>
      ${banner('start')}
      <h1 class="welcome-title">Wurzelwerk auf dem iPhone installieren</h1>
      <div class="welcome-body">${langChips()}
        <p>Kostenlos und ohne App Store – in vier Schritten:</p>
        ${installSteps()}
      </div>
      <div class="btn-row welcome-nav"><button class="btn grow" data-act="wBrowser">Trotzdem im Browser ansehen</button></div>
    </div>`;
}

export function welcome(s) {
  if (needsInstall && !skipInstall) return installPage();
  const list = steps(s);
  if (step >= list.length) step = list.length - 1;
  const st = list[step];
  const visual = st.img
    ? banner(st.img)
    : `<div class="welcome-hero">${icon(st.icon, 64)}</div>`;
  return `
    <div class="welcome">
      <div class="welcome-top">
        <span class="small muted">Wurzelwerk</span>
        ${st.last ? '' : `<button class="link-btn" data-act="wSkip">Überspringen</button>`}
      </div>
      ${visual}
      <h1 class="welcome-title">${esc(st.title)}</h1>
      <div class="welcome-body">${st.body}</div>
      <div class="welcome-dots" aria-label="Schritt ${step + 1} von ${list.length}">
        ${list.map((_, i) => `<span class="${i === step ? 'on' : ''}"></span>`).join('')}
      </div>
      <div class="btn-row welcome-nav">
        ${step > 0 ? `<button class="btn" data-act="wPrev">${icon('back', 18)} Zurück</button>` : ''}
        ${st.last
          ? `<button class="btn primary big-btn grow" data-act="finishOnboarding">Los geht's</button>`
          : `<button class="btn primary grow" data-act="wNext">Weiter</button>`}
      </div>
    </div>`;
}

function go(d) {
  const max = steps(store.state).length - 1;
  step = Math.max(0, Math.min(max, step + d));
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

export const welcomeActions = {
  wBrowser() { skipInstall = true; go(0); },
  wNext() { go(1); },
  wLang({ lang }) { setLanguage(lang); },
  wPrev() { go(-1); },
  wSkip() { step = steps(store.state).length - 1; go(0); },
  finishOnboarding() {
    step = 0;
    store.update(s => { s.settings.onboarded = true; });
    toast('Los geht’s! Leg als Erstes deinen Notfallrucksack an.');
  },
};

// Wischen zwischen den Schritten
export function welcomeMounted(el) {
  const box = el.querySelector('.welcome');
  if (!box) return;
  let x0 = null, y0 = null;
  box.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  box.addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    const dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  }, { passive: true });
}
