// Eigene Vorlagen der App. Alle Texte sind selbst formuliert.

// Notvorrat: Bedarf pro Person und Tag (vereinfachte Richtwerte, frei anpassbar).
export const VORRAT_KATEGORIEN = [
  { id: 'wasser', name: 'Trinkwasser & Getränke', unit: 'l', perDay: 2.0, icon: 'drop' },
  { id: 'getreide', name: 'Getreide, Brot, Nudeln, Reis', unit: 'kg', perDay: 0.35, icon: 'wheat' },
  { id: 'gemuese', name: 'Gemüse & Hülsenfrüchte', unit: 'kg', perDay: 0.4, icon: 'leaf' },
  { id: 'obst', name: 'Obst & Nüsse', unit: 'kg', perDay: 0.25, icon: 'apple' },
  { id: 'milch', name: 'Milch & Milchprodukte', unit: 'kg', perDay: 0.26, icon: 'cup' },
  { id: 'eiweiss', name: 'Fisch, Fleisch, Eier', unit: 'kg', perDay: 0.15, icon: 'fish' },
  { id: 'fett', name: 'Fette & Öle', unit: 'kg', perDay: 0.036, icon: 'bottle' },
];

// Kategorien ohne Mengenziel (Stückzahl, nur Bestand)
export const VORRAT_EXTRA = [
  { id: 'hygiene', name: 'Hygiene', unit: 'Stk', icon: 'soap' },
  { id: 'apotheke', name: 'Hausapotheke', unit: 'Stk', icon: 'cross' },
  { id: 'energie', name: 'Licht, Wärme & Energie', unit: 'Stk', icon: 'bolt' },
  { id: 'sonstiges', name: 'Sonstiges', unit: 'Stk', icon: 'box' },
];

// Notfallrucksack-Vorlagen: [Kategorie, Name, Gewicht in g]
const R_BASIS = [
  ['Dokumente & Geld', 'Kopien von Ausweis und wichtigen Unterlagen in wasserdichter Hülle', 100],
  ['Dokumente & Geld', 'Bargeld in kleinen Scheinen und Münzen', 50],
  ['Dokumente & Geld', 'Liste mit Telefonnummern auf Papier', 10],
  ['Erste Hilfe & Gesundheit', 'Erste-Hilfe-Set', 400],
  ['Erste Hilfe & Gesundheit', 'Persönliche Medikamente für einige Tage', 100],
  ['Erste Hilfe & Gesundheit', 'Ersatzbrille oder Kontaktlinsen', 50],
  ['Licht, Strom & Info', 'Taschen- oder Stirnlampe mit Ersatzbatterien', 200],
  ['Licht, Strom & Info', 'Radio mit Batterie oder Kurbel', 300],
  ['Licht, Strom & Info', 'Geladene Powerbank mit Kabel', 300],
  ['Kleidung & Schutz', 'Regenjacke oder Poncho', 300],
  ['Kleidung & Schutz', 'Warme Wechselkleidung', 600],
  ['Kleidung & Schutz', 'Rettungsdecke', 60],
  ['Kleidung & Schutz', 'Arbeitshandschuhe', 100],
  ['Wasser & Essen', 'Trinkflasche, gefüllt', 1100],
  ['Wasser & Essen', 'Haltbarer Proviant für zwei Tage', 800],
  ['Wasser & Essen', 'Besteck und Becher', 100],
  ['Hygiene', 'Zahnbürste, Seife, kleines Handtuch', 250],
  ['Hygiene', 'Taschentücher und Toilettenpapier', 100],
  ['Werkzeug', 'Taschenmesser oder Multitool', 150],
  ['Werkzeug', 'Signalpfeife', 10],
  ['Werkzeug', 'Feuerzeug oder Streichhölzer', 30],
];

const R_KIND = [
  ['Dokumente & Geld', 'Karte mit Name, Adresse und Telefonnummer der Eltern', 10],
  ['Erste Hilfe & Gesundheit', 'Kinderpflaster und eigene Medikamente', 80],
  ['Licht, Strom & Info', 'Kleine Taschenlampe', 100],
  ['Kleidung & Schutz', 'Wechselkleidung und Mütze', 400],
  ['Kleidung & Schutz', 'Regenjacke', 250],
  ['Wasser & Essen', 'Trinkflasche', 600],
  ['Wasser & Essen', 'Lieblingssnack', 150],
  ['Trost & Beschäftigung', 'Kuscheltier', 150],
  ['Trost & Beschäftigung', 'Kleines Spiel, Buch oder Malzeug', 200],
  ['Werkzeug', 'Signalpfeife', 10],
];

const R_KLEINKIND = [
  ['Pflege', 'Windeln für zwei Tage', 600],
  ['Pflege', 'Feuchttücher', 200],
  ['Wasser & Essen', 'Babynahrung oder Milchpulver, Fläschchen', 600],
  ['Trost & Beschäftigung', 'Schnuller und Schmusetuch', 50],
];

const R_HAUSTIER = [
  ['Versorgung', 'Futter für mehrere Tage', 1000],
  ['Versorgung', 'Faltbarer Napf', 80],
  ['Versorgung', 'Wasser für das Tier', 1000],
  ['Unterwegs', 'Leine, Geschirr oder Transportbox', 400],
  ['Gesundheit', 'Impfpass und Medikamente', 100],
  ['Gesundheit', 'Kotbeutel', 30],
];

export const RUCKSACK_VORLAGEN = {
  erwachsen: { name: 'Erwachsene Person', items: R_BASIS },
  kind: { name: 'Kind (ab ca. 4 Jahren)', items: R_KIND },
  kleinkind: { name: 'Baby / Kleinkind', items: [...R_KIND.filter(i => i[0] !== 'Werkzeug'), ...R_KLEINKIND] },
  haustier: { name: 'Haustier', items: R_HAUSTIER },
};

// Wiederkehrende Prüfungen
export const PRUEF_VORLAGEN = [
  { name: 'Powerbank aufladen', days: 90 },
  { name: 'Batterien und Lampen testen', days: 180 },
  { name: 'Medikamente auf Haltbarkeit prüfen', days: 180 },
  { name: 'Wasservorrat tauschen', days: 180 },
  { name: 'Kinderkleidung im Rucksack: passt sie noch?', days: 180 },
];

// Reisearten mit Packvorschlägen: [Kategorie, Name]
export const REISE_BASIS = [
  ['Dokumente', 'Ausweis oder Reisepass'],
  ['Dokumente', 'Krankenversicherungskarte'],
  ['Dokumente', 'Buchungsbestätigungen, auch offline gespeichert'],
  ['Sicherheit', 'Adresse der Unterkunft notieren'],
  ['Sicherheit', 'Notfallkontakte in der App eingetragen'],
  ['Gesundheit', 'Reiseapotheke'],
  ['Gesundheit', 'Persönliche Medikamente'],
  ['Technik', 'Ladekabel und Powerbank'],
];

export const REISEARTEN = [
  {
    id: 'stadt', name: 'Unbekanntes Gebiet / Stadt', icon: 'pin', items: [
      ['Sicherheit', 'Treffpunkt ausmachen, falls man sich verliert'],
      ['Sicherheit', 'Offline-Karte des Gebiets laden'],
      ['Sicherheit', 'Notrufnummer am Ziel herausfinden'],
      ['Dokumente', 'Kopien der Dokumente getrennt aufbewahren'],
      ['Geld', 'Etwas Bargeld in Landeswährung'],
      ['Kleidung', 'Bequeme Schuhe'],
    ]
  },
  {
    id: 'tagestour', name: 'Outdoor-Tagestour', icon: 'mountain', items: [
      ['Sicherheit', 'Route und Rückkehrzeit jemandem mitteilen'],
      ['Sicherheit', 'Offline-Karte oder Papierkarte, Kompass'],
      ['Sicherheit', 'Signalpfeife'],
      ['Ausrüstung', 'Tagesrucksack'],
      ['Ausrüstung', 'Stirnlampe'],
      ['Kleidung', 'Regenjacke und eine warme Schicht'],
      ['Kleidung', 'Feste Schuhe'],
      ['Verpflegung', 'Ausreichend Wasser'],
      ['Verpflegung', 'Proviant und Notfallriegel'],
      ['Gesundheit', 'Erste-Hilfe-Set klein, Blasenpflaster'],
      ['Gesundheit', 'Sonnenschutz und Insektenschutz'],
      ['Gesundheit', 'Zeckenkarte oder Zeckenzange'],
    ]
  },
  {
    id: 'trekking', name: 'Mehrtägige Tour', icon: 'backpack', items: [
      ['Sicherheit', 'Etappen und Unterkünfte jemandem mitteilen'],
      ['Sicherheit', 'Wetterlage vorab prüfen'],
      ['Ausrüstung', 'Trekkingrucksack mit Regenhülle'],
      ['Ausrüstung', 'Wasserfilter oder Entkeimungstabletten'],
      ['Ausrüstung', 'Rettungsdecke'],
      ['Ausrüstung', 'Reparaturset (Tape, Kabelbinder, Nadel)'],
      ['Kleidung', 'Wechselsocken und Funktionswäsche'],
      ['Verpflegung', 'Proviant für alle Etappen plus Reserve'],
    ]
  },
  {
    id: 'camping', name: 'Camping', icon: 'tent', items: [
      ['Ausrüstung', 'Zelt, Heringe, Reparaturset'],
      ['Ausrüstung', 'Schlafsack und Isomatte'],
      ['Ausrüstung', 'Kocher mit Brennstoff, Topf, Feuerzeug'],
      ['Ausrüstung', 'Laterne oder Stirnlampe pro Person'],
      ['Hygiene', 'Müllbeutel'],
      ['Gesundheit', 'Mückenschutz'],
      ['Verpflegung', 'Wasserkanister'],
    ]
  },
  {
    id: 'huette', name: 'Hütte ohne Strom/Wasser', icon: 'home', items: [
      ['Wasser', 'Wasserkanister oder Trinkwasser für alle Tage'],
      ['Wasser', 'Wasserfilter oder Abkochmöglichkeit'],
      ['Licht & Energie', 'Stirnlampen, Laternen, Ersatzbatterien'],
      ['Licht & Energie', 'Powerbanks oder Solarpanel'],
      ['Licht & Energie', 'Brennholz, Anzünder, Feuerlöscher oder Löschdecke'],
      ['Küche', 'Gaskocher mit ausreichend Kartuschen'],
      ['Küche', 'Kühlbox und haltbare Lebensmittel'],
      ['Hygiene', 'Trockentoilette oder Toilettenlösung klären'],
      ['Hygiene', 'Biologisch abbaubare Seife'],
      ['Gesundheit', 'Zeckenkarte oder Zeckenzange'],
      ['Gesundheit', 'Sonnenschutz und Insektenschutz'],
      ['Sicherheit', 'Wo ist das nächste Telefonnetz?'],
      ['Sicherheit', 'Anfahrt für Rettungsdienst beschreiben können'],
    ]
  },
  {
    id: 'fern', name: 'Fernreise', icon: 'plane', items: [
      ['Dokumente', 'Visum und Einreisebestimmungen prüfen'],
      ['Dokumente', 'Auslandskrankenversicherung'],
      ['Gesundheit', 'Impfungen rechtzeitig prüfen'],
      ['Gesundheit', 'Erweiterte Reiseapotheke'],
      ['Sicherheit', 'Reise- und Sicherheitshinweise für das Land lesen'],
      ['Sicherheit', 'Kontakt der deutschen Auslandsvertretung notieren'],
      ['Technik', 'Steckdosenadapter'],
    ]
  },
  {
    id: 'winter', name: 'Winter & Schnee', icon: 'snow', items: [
      ['Kleidung', 'Mütze, Handschuhe, Schal'],
      ['Kleidung', 'Wärmende Schichten und Ersatzhandschuhe'],
      ['Ausrüstung', 'Thermosflasche mit warmem Getränk'],
      ['Ausrüstung', 'Schneeketten oder Winterausrüstung fürs Auto'],
      ['Sicherheit', 'Lawinen- und Wetterlage prüfen'],
      ['Gesundheit', 'Sonnenbrille und Sonnenschutz'],
    ]
  },
  {
    id: 'wasser', name: 'Strand & Wasser', icon: 'wave', items: [
      ['Gesundheit', 'Sonnenschutz mit hohem Schutzfaktor'],
      ['Gesundheit', 'Kopfbedeckung'],
      ['Sicherheit', 'Schwimmhilfen für Kinder'],
      ['Sicherheit', 'Fester Treffpunkt am Strand'],
      ['Verpflegung', 'Viel Trinkwasser'],
      ['Ausrüstung', 'Wasserdichte Hülle für das Handy'],
    ]
  },
];

export const REISE_ZUSATZ = {
  kinder: [
    ['Kinder', 'Notfallkarte mit Telefonnummer der Eltern für jedes Kind'],
    ['Kinder', 'Aktuelles Foto jedes Kindes auf dem Handy'],
    ['Kinder', 'Signalpfeife für jedes Kind'],
    ['Kinder', 'Absprache: Was tun, wenn wir uns verlieren?'],
    ['Kinder', 'Beschäftigung für unterwegs'],
    ['Kinder', 'Kinder-Reiseapotheke'],
  ],
  hund: [
    ['Hund', 'Futter, Napf und Leine'],
    ['Hund', 'Impfpass'],
    ['Hund', 'Zeckenschutz'],
  ],
};

// Familien-Notfallplan: Checkpunkte für den Fortschritt
export const PLAN_FELDER = [
  { id: 'treffHaus', label: 'Treffpunkt in der Nähe des Hauses', hint: 'z. B. vor dem Haus der Nachbarn' },
  { id: 'treffOrt', label: 'Treffpunkt außerhalb der Nachbarschaft', hint: 'z. B. bei den Großeltern' },
  { id: 'kontaktExtern', label: 'Kontaktperson außerhalb der Region', hint: 'Alle melden sich dort, wenn das Netz vor Ort überlastet ist' },
  { id: 'kinderAbholen', label: 'Wer holt die Kinder von Kita oder Schule?', hint: '' },
  { id: 'dokumente', label: 'Wo liegen die wichtigen Dokumente?', hint: '' },
  { id: 'abschalten', label: 'Wo sind Hauptschalter für Strom, Wasser und Gas?', hint: '' },
];

// Kinder-Modus: eigene Missionen und Quizfragen
export const MISSIONEN = [
  {
    id: 'notruf', title: 'Notruf-Profi', stars: 3,
    steps: [
      'Die Notrufnummer ist 112. Sag sie dreimal laut!',
      'Übe mit einem Erwachsenen: Sag deinen Namen und wo du bist.',
      'Erkläre, was passiert ist und ob jemand verletzt ist.',
      'Ganz wichtig: Nicht auflegen! Warte, bis die Leitstelle Fragen stellt.',
    ],
  },
  {
    id: 'lampe', title: 'Taschenlampen-Detektiv', stars: 2,
    steps: [
      'Finde heraus, wo bei euch die Taschenlampe liegt.',
      'Probiere aus, ob sie funktioniert.',
      'Lege sie an einen Platz, den alle kennen.',
    ],
  },
  {
    id: 'treffpunkt', title: 'Treffpunkt-Kenner', stars: 2,
    steps: [
      'Frag deine Eltern, wo euer Treffpunkt in der Nähe ist.',
      'Geht einmal gemeinsam dorthin.',
      'Erkläre ihn jemand anderem aus deiner Familie.',
    ],
  },
  {
    id: 'adresse', title: 'Adress-Meister', stars: 2,
    steps: [
      'Lerne deine Adresse: Straße, Hausnummer und Ort.',
      'Sag sie ohne Hilfe auf.',
      'Lerne eine Telefonnummer von Mama oder Papa auswendig.',
    ],
  },
  {
    id: 'verlaufen', title: 'Bleib-stehen-Held', stars: 3,
    steps: [
      'Wenn du deine Familie im Wald nicht mehr siehst: Bleib stehen!',
      'Umarme einen Baum, dann bist du leichter zu finden.',
      'Pfeif in deine Pfeife oder ruf laut.',
      'Übt das zusammen beim nächsten Spaziergang.',
    ],
  },
];

export const RUCKSACK_SPIEL = {
  richtig: ['Taschenlampe', 'Trinkflasche', 'Pflaster', 'Kuscheltier', 'Regenjacke', 'Pfeife', 'Snack'],
  falsch: ['Spielkonsole', 'Bowlingkugel', 'Eis am Stiel', 'Sandkasten', 'Fernseher'],
};

export const QUIZ = [
  { q: 'Welche Nummer rufst du bei einem Notfall an?', a: ['110', '112', '123'], ok: 1, info: 'Die 112 ist die Nummer für Feuerwehr und Rettungsdienst.' },
  { q: 'Der Strom ist weg und es ist dunkel. Was nimmst du?', a: ['Eine Kerze ganz allein', 'Die Taschenlampe', 'Das Handy-Spiel'], ok: 1, info: 'Eine Taschenlampe ist sicher. Kerzen nur mit Erwachsenen!' },
  { q: 'Du hast dich im Wald verlaufen. Was tust du?', a: ['Weiterlaufen und suchen', 'Stehen bleiben und rufen oder pfeifen', 'Dich verstecken'], ok: 1, info: 'Wer stehen bleibt, wird schneller gefunden.' },
  { q: 'Was gehört in deinen Notfall-Rucksack?', a: ['Trinkflasche', 'Spielzeugauto aus Glas', 'Fernbedienung'], ok: 0, info: 'Trinken ist besonders wichtig.' },
  { q: 'Was sagst du am Notruf-Telefon zuerst?', a: ['Wo du bist und was passiert ist', 'Deine Lieblingsfarbe', 'Gar nichts'], ok: 0, info: 'Wo und was: Dann können die Helfer schnell kommen.' },
  { q: 'Warum habt ihr einen Treffpunkt?', a: ['Damit sich alle wiederfinden', 'Zum Verstecken spielen', 'Den braucht man nicht'], ok: 0, info: 'Am Treffpunkt findet sich die Familie wieder.' },
  { q: 'Nach einem Waldtag suchst du deinen Körper ab. Wonach?', a: ['Zecken', 'Sternen', 'Muscheln'], ok: 0, info: 'Zecken sind klein, also gut hinschauen!' },
  { q: 'Es gewittert, du bist draußen. Was ist richtig?', a: ['Unter einen einzelnen Baum stellen', 'In ein Haus oder Auto gehen', 'Auf einen Hügel klettern'], ok: 1, info: 'In Gebäuden und Autos bist du bei Gewitter geschützt.' },
];
