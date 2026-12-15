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

// Quiz-Themen für den Kinder-Modus. ok = Index der richtigen Antwort.
export const QUIZZES = [
  { id: 'notfall', title: 'Notfall-Grundwissen', icon: 'sos', questions: [
  { q: 'Welche Nummer rufst du bei einem Notfall an?', a: ['110', '112', '123'], ok: 1, info: 'Die 112 ist die Nummer für Feuerwehr und Rettungsdienst.' },
  { q: 'Der Strom ist weg und es ist dunkel. Was nimmst du?', a: ['Eine Kerze ganz allein', 'Die Taschenlampe', 'Das Handy-Spiel'], ok: 1, info: 'Eine Taschenlampe ist sicher. Kerzen nur mit Erwachsenen!' },
  { q: 'Du hast dich im Wald verlaufen. Was tust du?', a: ['Weiterlaufen und suchen', 'Stehen bleiben und rufen oder pfeifen', 'Dich verstecken'], ok: 1, info: 'Wer stehen bleibt, wird schneller gefunden.' },
  { q: 'Was gehört in deinen Notfall-Rucksack?', a: ['Trinkflasche', 'Spielzeugauto aus Glas', 'Fernbedienung'], ok: 0, info: 'Trinken ist besonders wichtig.' },
  { q: 'Was sagst du am Notruf-Telefon zuerst?', a: ['Wo du bist und was passiert ist', 'Deine Lieblingsfarbe', 'Gar nichts'], ok: 0, info: 'Wo und was: Dann können die Helfer schnell kommen.' },
  { q: 'Warum habt ihr einen Treffpunkt?', a: ['Damit sich alle wiederfinden', 'Zum Verstecken spielen', 'Den braucht man nicht'], ok: 0, info: 'Am Treffpunkt findet sich die Familie wieder.' },
  { q: 'Nach einem Waldtag suchst du deinen Körper ab. Wonach?', a: ['Zecken', 'Sternen', 'Muscheln'], ok: 0, info: 'Zecken sind klein, also gut hinschauen!' },
  { q: 'Es gewittert, du bist draußen. Was ist richtig?', a: ['Unter einen einzelnen Baum stellen', 'In ein Haus oder Auto gehen', 'Auf einen Hügel klettern'], ok: 1, info: 'In Gebäuden und Autos bist du bei Gewitter geschützt.' },
  ] },
  { id: 'strom', title: 'Wenn der Strom weg ist', icon: 'bolt', questions: [
    { q: 'Plötzlich ist überall der Strom weg. Was machst du zuerst?', a: ['Ruhig bleiben und zu den Erwachsenen gehen', 'Ganz schnell rausrennen', 'Alle Schalter ausprobieren'], ok: 0, info: 'Ruhig bleiben ist das Wichtigste. Zusammen überlegt ihr, was zu tun ist.' },
    { q: 'Warum soll der Kühlschrank bei Stromausfall zu bleiben?', a: ['Damit er nicht weint', 'Damit die Kälte drin bleibt', 'Weil er sonst piept'], ok: 1, info: 'Ein geschlossener Kühlschrank bleibt noch Stunden kalt.' },
    { q: 'Welches Gerät funktioniert auch ohne Strom aus der Steckdose?', a: ['Der Fernseher', 'Ein Radio mit Batterie oder Kurbel', 'Der Toaster'], ok: 1, info: 'Mit einem Batterie- oder Kurbelradio hört ihr die wichtigen Durchsagen.' },
    { q: 'Ohne Strom wird es in der Wohnung kalt. Was hilft?', a: ['Warme Pullover, Socken und Decken', 'Fenster weit aufmachen', 'Ein Eis essen'], ok: 0, info: 'Zieh dich in mehreren Schichten an und kuschel dich in eine Decke.' },
    { q: 'Was machst du mit dem Handy-Akku bei Stromausfall?', a: ['Ganz viel spielen', 'Sparen, damit ihr noch telefonieren könnt', 'Das Handy in den Kühlschrank legen'], ok: 1, info: 'Ein voller Akku ist wichtig, damit ihr im Notfall anrufen könnt.' },
    { q: 'Darfst du bei Stromausfall allein eine Kerze anzünden?', a: ['Ja, klar', 'Nein, Kerzen nur zusammen mit Erwachsenen', 'Nur im Bett'], ok: 1, info: 'Kerzen können einen Brand auslösen. Taschenlampen sind sicherer.' },
    { q: 'Wie könnt ihr euch die Zeit ohne Strom vertreiben?', a: ['Brettspiele, Vorlesen und Basteln', 'Fernsehen', 'Mit der Spielkonsole spielen'], ok: 0, info: 'Spiele und Bücher brauchen keinen Strom. Das kann richtig gemütlich sein!' },
    { q: 'Wo hast du deine Taschenlampe am besten?', a: ['Irgendwo im Keller', 'An einem festen Platz, den du im Dunkeln findest', 'Im Garten vergraben'], ok: 1, info: 'Ein fester Platz, zum Beispiel neben dem Bett, hilft im Dunkeln.' },
  ] },
  { id: 'feuer', title: 'Feuer und Rauch', icon: 'flame', questions: [
    { q: 'Der Rauchmelder piept laut. Was tust du?', a: ['Weiterschlafen', 'Sofort raus und Erwachsene rufen', 'Den Rauchmelder suchen'], ok: 1, info: 'Der Rauchmelder warnt vor Feuer. Raus und laut Bescheid sagen!' },
    { q: 'Im Zimmer ist Rauch. Wie bewegst du dich?', a: ['Tief gebückt oder krabbelnd', 'Auf Zehenspitzen', 'Auf einen Stuhl steigen'], ok: 0, info: 'Rauch steigt nach oben. Unten am Boden ist die Luft besser.' },
    { q: 'Es brennt in der Wohnung. Wo darfst du dich nicht verstecken?', a: ['Im Freien beim Treffpunkt', 'Unter dem Bett oder im Schrank', 'Bei den Nachbarn'], ok: 1, info: 'Versteck dich nie! Die Feuerwehr muss dich schnell finden.' },
    { q: 'Wie verlässt du ein brennendes Haus?', a: ['Mit dem Aufzug', 'Über die Treppe', 'Durch das Fenster im 3. Stock springen'], ok: 1, info: 'Bei Feuer nie den Aufzug nehmen. Die Treppe ist der richtige Weg.' },
    { q: 'Deine Kleidung fängt Feuer. Was ist richtig?', a: ['Wegrennen', 'Stehen bleiben, hinlegen und hin und her rollen', 'Mit den Armen wedeln'], ok: 1, info: 'Rennen facht das Feuer an. Hinlegen und rollen erstickt die Flammen.' },
    { q: 'Du findest ein Feuerzeug. Was machst du damit?', a: ['Ausprobieren', 'Einem Erwachsenen geben', 'In die Tasche stecken'], ok: 1, info: 'Feuerzeuge und Streichhölzer sind kein Spielzeug.' },
    { q: 'Welche Nummer hat die Feuerwehr?', a: ['112', '110', '115'], ok: 0, info: 'Unter 112 erreichst du Feuerwehr und Rettungsdienst.' },
    { q: 'Du bist aus dem brennenden Haus raus. Was nun?', a: ['Nochmal reingehen und das Kuscheltier holen', 'Zum Treffpunkt gehen und draußen bleiben', 'Dich im Garten verstecken'], ok: 1, info: 'Nie zurück ins Haus! Am Treffpunkt wissen alle, dass du in Sicherheit bist.' },
  ] },
  { id: 'wetter', title: 'Unwetter und Warnungen', icon: 'cloud', questions: [
    { q: 'Die Sirene heult eine Minute lang auf und ab. Was bedeutet das?', a: ['Feuerwehrfest', 'Achtung, Gefahr! Reingehen und Radio anmachen', 'Gleich gibt es Mittagessen'], ok: 1, info: 'Der auf- und abschwellende Heulton warnt vor Gefahr. Drinnen und im Radio erfährst du mehr.' },
    { q: 'Ein Sturm tobt draußen. Wo bist du am sichersten?', a: ['Im Haus, weg von den Fenstern', 'Im Wald unter Bäumen', 'Auf dem Spielplatz'], ok: 0, info: 'Bei Sturm können Äste abbrechen. Drinnen bist du geschützt.' },
    { q: 'Du siehst einen Blitz und zählst bis zum Donner. Warum?', a: ['Zum Spaß', 'Um zu schätzen, wie weit das Gewitter weg ist', 'Damit der Donner leiser wird'], ok: 1, info: 'Etwa 3 Sekunden zwischen Blitz und Donner bedeuten ungefähr 1 Kilometer.' },
    { q: 'Nach starkem Regen ist die Straße überflutet. Was tust du?', a: ['Durchs Wasser laufen und planschen', 'Weg vom Wasser bleiben', 'Mit dem Fahrrad durchfahren'], ok: 1, info: 'Hochwasser kann stark ziehen und gefährliche Sachen verstecken.' },
    { q: 'Bei Hochwasser: In welchen Raum gehst du nicht?', a: ['In den Keller', 'Ins Obergeschoss', 'In dein Zimmer oben'], ok: 0, info: 'In Keller kann Wasser schnell eindringen. Oben ist es sicherer.' },
    { q: 'Es ist sehr heiß draußen. Was ist richtig?', a: ['Viel Wasser trinken und im Schatten bleiben', 'Mittags in der Sonne rennen', 'Nichts trinken'], ok: 0, info: 'Bei Hitze braucht dein Körper viel Wasser. Hut und Sonnencreme nicht vergessen!' },
    { q: 'Draußen ist Glatteis. Wie gehst du?', a: ['Schnell rennen', 'Langsam, mit kleinen Schritten', 'Schlittern üben auf der Straße'], ok: 1, info: 'Kleine Schritte helfen, nicht hinzufallen.' },
    { q: 'Woher bekommt ihr Warnungen vor Unwettern?', a: ['Aus Warn-Apps, Radio und von Sirenen', 'Vom Wetterfrosch im Glas', 'Gar nicht'], ok: 0, info: 'Warn-Apps, Radio und Sirenen sagen euch, wenn Gefahr droht.' },
  ] },
  { id: 'wald', title: 'Draußen in der Natur', icon: 'leaf', questions: [
    { q: 'Du findest leckere Beeren und Pilze. Darfst du sie essen?', a: ['Ja, alle', 'Nur wenn ein Erwachsener sicher weiß, dass sie essbar sind', 'Nur die roten'], ok: 1, info: 'Viele Beeren und Pilze sind giftig. Immer erst fragen!' },
    { q: 'Wo geht die Sonne am Morgen auf?', a: ['Im Osten', 'Im Westen', 'Im Norden'], ok: 0, info: 'Morgens im Osten, mittags im Süden, abends geht sie im Westen unter.' },
    { q: 'Du hast Durst und siehst einen Bach. Was ist richtig?', a: ['Einfach daraus trinken', 'Lieber aus der mitgebrachten Flasche trinken', 'Das Wasser durch ein Taschentuch saugen'], ok: 1, info: 'Bachwasser kann Keime enthalten. Nimm immer genug Wasser mit.' },
    { q: 'Was schützt dich im Wald vor Zecken?', a: ['Kurze Hose', 'Lange Hose und Socken über die Hose', 'Barfuß laufen'], ok: 1, info: 'Lange Kleidung macht es Zecken schwer. Abends trotzdem absuchen!' },
    { q: 'Im Wald siehst du ein Schild mit einer Nummer, einen Rettungspunkt. Wofür ist es?', a: ['Zum Zielwerfen', 'Damit die Rettung weiß, wo du bist', 'Das ist ein Straßenschild'], ok: 1, info: 'Am Notruf nennst du die Nummer, dann finden die Helfer dich schnell.' },
    { q: 'Wie machst du auf dich aufmerksam, wenn du Hilfe brauchst?', a: ['Ganz leise sein', 'Mit einer Pfeife pfeifen und rufen', 'Steine werfen'], ok: 1, info: 'Eine Pfeife hört man viel weiter als deine Stimme, und sie wird nicht heiser.' },
    { q: 'Darf man im Wald ein Lagerfeuer machen?', a: ['Ja, überall', 'Nein, nur an erlaubten Feuerstellen mit Erwachsenen', 'Nur im Sommer'], ok: 1, info: 'Ein Funke kann einen Waldbrand auslösen. Besonders im Sommer ist es oft sehr trocken.' },
    { q: 'Was gehört auf jede Wanderung?', a: ['Trinken, Snack, Regenjacke und Pflaster', 'Der Fernseher', 'Nur ein Lutscher'], ok: 0, info: 'Mit Trinken, Essen, Regenschutz und Pflaster bist du gut gerüstet.' },
  ] },
  { id: 'erstehilfe', title: 'Erste Hilfe', icon: 'cross', questions: [
    { q: 'Jemand liegt am Boden und antwortet nicht. Was tust du?', a: ['Weggehen', 'Laut um Hilfe rufen und 112 anrufen', 'Ein Foto machen'], ok: 1, info: 'Hilfe holen ist das Wichtigste. Jeder kann das, auch Kinder!' },
    { q: 'Du hast Nasenbluten. Wie hältst du den Kopf?', a: ['Nach vorne beugen', 'Weit nach hinten legen', 'Kopfstand machen'], ok: 0, info: 'Kopf nach vorne, Nasenflügel zusammendrücken, Nacken kühlen.' },
    { q: 'Du hast dich an etwas Heißem verbrannt. Was hilft?', a: ['Butter draufschmieren', 'Unter kühles, nicht eiskaltes Wasser halten', 'Pusten und weiterspielen'], ok: 1, info: 'Kühles Wasser lindert den Schmerz. Bei großen Verbrennungen zum Arzt!' },
    { q: 'Du hast dir das Knie aufgeschürft. Was kommt drauf?', a: ['Ein Pflaster', 'Sand', 'Ein Blatt'], ok: 0, info: 'Erst vorsichtig sauber machen, dann ein Pflaster drauf.' },
    { q: 'Eine Wespe hat dich gestochen. Was hilft?', a: ['Die Stelle kühlen', 'Kratzen', 'Die Wespe jagen'], ok: 0, info: 'Kühlen hilft gegen die Schwellung. Ein Stich im Mund ist ein Notfall: sofort 112!' },
    { q: 'Wer darf eine Zecke entfernen?', a: ['Ein Erwachsener mit Zeckenkarte oder Pinzette', 'Du mit den Fingernägeln', 'Niemand, sie fällt von selbst ab'], ok: 0, info: 'Die Zecke soll schnell und ganz entfernt werden. Danach die Stelle beobachten.' },
    { q: 'Was findest du im Erste-Hilfe-Kasten?', a: ['Pflaster und Verbände', 'Süßigkeiten', 'Spielzeug'], ok: 0, info: 'Im Erste-Hilfe-Kasten sind Pflaster, Verbände und eine Schere.' },
    { q: 'Wie hilfst du jemandem, der sich wehgetan hat und weint?', a: ['Auslachen', 'Trösten und bei ihm bleiben', 'Schnell weglaufen'], ok: 1, info: 'Trösten und Dasein hilft sehr. Das ist auch Erste Hilfe!' },
  ] },
  { id: 'zuhause', title: 'Gut vorbereitet zu Hause', icon: 'home', questions: [
    { q: 'Warum habt ihr zu Hause einen Notvorrat?', a: ['Damit ihr ein paar Tage ohne Einkaufen auskommt', 'Damit der Schrank voll aussieht', 'Für eine Party'], ok: 0, info: 'Wenn die Läden mal zu sind, habt ihr genug zu essen und zu trinken.' },
    { q: 'Wie viel Wasser sollte pro Person und Tag im Vorrat sein?', a: ['Ein Schluck', 'Etwa 2 Liter', '100 Liter'], ok: 1, info: 'Zum Trinken und Kochen braucht jeder etwa 2 Liter am Tag.' },
    { q: 'Was solltest du auswendig wissen?', a: ['Deine Adresse und eine Telefonnummer der Eltern', 'Den Fernsehplan', 'Die Farbe vom Nachbarauto'], ok: 0, info: 'Wenn du dich verlierst, können dir andere so helfen, deine Familie zu finden.' },
    { q: 'Was darf in deinen Notfall-Rucksack?', a: ['Dein Lieblingskuscheltier', 'Die Fernbedienung', 'Ein Aquarium'], ok: 0, info: 'Ein Kuscheltier tröstet, wenn alles aufregend ist.' },
    { q: 'Was braucht euer Haustier im Notfall?', a: ['Nichts', 'Futter, Wasser und eine Transportbox', 'Ein Handy'], ok: 1, info: 'Haustiere gehören zur Familie. Plant sie mit ein!' },
    { q: 'Warum schaut ihr regelmäßig in den Vorrat?', a: ['Um abgelaufene Sachen auszutauschen', 'Um alles aufzuessen', 'Zum Verstecken spielen'], ok: 0, info: 'Was bald abläuft, wird gegessen und durch Neues ersetzt.' },
    { q: 'Ihr müsst schnell aus dem Haus. Was nehmt ihr mit?', a: ['Den gepackten Notfall-Rucksack', 'Das Sofa', 'Den ganzen Kleiderschrank'], ok: 0, info: 'Deshalb packt man den Notfall-Rucksack schon vorher.' },
    { q: 'Welche Nummer hat die Polizei?', a: ['110', '112', '111'], ok: 0, info: 'Die Polizei erreichst du unter 110, Feuerwehr und Rettungsdienst unter 112.' },
  ] },
];

// Für ältere Programmteile: das erste Quiz
export const QUIZ = QUIZZES[0].questions;
