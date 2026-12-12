// Notfallküche: eigene Rezepte aus typischen Vorratszutaten.
// Zutaten verweisen auf Vorrats-Kategorien; "keys" sind Suchwörter im Namen der Vorräte.
// Ohne "keys" passt jeder Vorrat der Kategorie.

export const KOCHARTEN = {
  kalt: { label: 'Ohne Kochen', icon: 'leaf' },
  wasser: { label: 'Nur heißes Wasser', icon: 'drop' },
  kocher: { label: 'Campingkocher', icon: 'flame' },
};

export const REZEPTE = [
  {
    id: 'overnight-oats', title: 'Haferflocken-Frühstück', art: 'kalt', minuten: 10, portionen: 2,
    zutaten: [
      { name: 'Haferflocken (150 g)', cat: 'getreide', keys: ['hafer', 'müsli', 'flocken'] },
      { name: 'H-Milch oder Milchpulver', cat: 'milch', keys: ['milch'] },
      { name: 'Trockenobst oder Nüsse (optional)', cat: 'obst', keys: [], optional: true },
    ],
    schritte: [
      'Haferflocken in eine Schüssel geben und mit Milch bedecken. Mit Milchpulver einfach Pulver und Wasser verrühren.',
      'Zehn Minuten quellen lassen – über Nacht im Kühlen wird es besonders weich.',
      'Trockenobst oder Nüsse darüberstreuen.',
    ],
    tipp: 'Sättigt lange und braucht keine Energie zum Kochen.',
  },
  {
    id: 'knaecke-fisch', title: 'Knäckebrot mit Thunfisch', art: 'kalt', minuten: 5, portionen: 2,
    zutaten: [
      { name: 'Knäckebrot, Zwieback oder Dauerbrot', cat: 'getreide', keys: ['knäcke', 'zwieback', 'brot', 'cracker'] },
      { name: 'Thunfisch, Makrele oder Sardinen (Dose)', cat: 'eiweiss', keys: ['thun', 'fisch', 'makrele', 'sardine', 'hering'] },
      { name: 'Essiggurken oder Mais (optional)', cat: 'gemuese', keys: ['gurke', 'mais'], optional: true },
    ],
    schritte: [
      'Fisch abtropfen lassen und mit einer Gabel zerdrücken.',
      'Auf das Knäckebrot geben, nach Belieben mit Gurke oder Mais belegen.',
    ],
    tipp: 'Das Öl aus der Dose nicht wegschütten – es liefert Energie und schmeckt auf dem Brot.',
  },
  {
    id: 'bohnensalat', title: 'Bunter Bohnensalat', art: 'kalt', minuten: 10, portionen: 3,
    zutaten: [
      { name: 'Kidneybohnen oder weiße Bohnen (Dose)', cat: 'gemuese', keys: ['bohne', 'kidney', 'kichererbse'] },
      { name: 'Mais (Dose)', cat: 'gemuese', keys: ['mais'] },
      { name: 'Speiseöl', cat: 'fett', keys: ['öl'] },
      { name: 'Essig, Salz, Pfeffer', cat: 'sonstiges', keys: [], optional: true },
    ],
    schritte: [
      'Bohnen und Mais abgießen und kurz mit Trinkwasser abspülen.',
      'Mit zwei Esslöffeln Öl, einem Schuss Essig, Salz und Pfeffer vermengen.',
      'Zehn Minuten ziehen lassen.',
    ],
    tipp: 'Hülsenfrüchte aus der Dose sind vorgegart und können kalt gegessen werden.',
  },
  {
    id: 'trailmix', title: 'Energie-Mischung für unterwegs', art: 'kalt', minuten: 3, portionen: 4,
    zutaten: [
      { name: 'Nüsse', cat: 'obst', keys: ['nuss', 'nüsse', 'mandel', 'erdnuss', 'cashew'] },
      { name: 'Trockenobst', cat: 'obst', keys: ['rosine', 'trocken', 'aprikose', 'dattel', 'pflaume'] },
      { name: 'Haferflocken oder Cornflakes (optional)', cat: 'getreide', keys: ['hafer', 'flakes', 'müsli'], optional: true },
    ],
    schritte: [
      'Alles in einer Dose oder einem Beutel mischen.',
      'Portionsweise in den Rucksack packen.',
    ],
    tipp: 'Ideal für den Notfallrucksack und für Kinder als Snack.',
  },
  {
    id: 'pueree', title: 'Kartoffelpüree aus Flocken', art: 'wasser', minuten: 10, portionen: 2, wasser: 0.5,
    zutaten: [
      { name: 'Kartoffelpüree-Flocken', cat: 'getreide', keys: ['püree', 'kartoffel'] },
      { name: 'H-Milch oder Milchpulver (optional)', cat: 'milch', keys: ['milch'], optional: true },
      { name: 'Würstchen oder Fleisch aus dem Glas (optional)', cat: 'eiweiss', keys: ['würst', 'fleisch', 'wurst'], optional: true },
    ],
    schritte: [
      'Etwa einen halben Liter Wasser erhitzen, nicht unbedingt kochen.',
      'Flocken einrühren, nach Packungsangabe etwas Milch dazugeben.',
      'Würstchen klein schneiden und unterheben.',
    ],
    tipp: 'Spart Energie: Das Wasser muss nur heiß sein, nicht sprudelnd kochen.',
  },
  {
    id: 'couscous', title: 'Couscous mit Gemüse', art: 'wasser', minuten: 15, portionen: 2, wasser: 0.3,
    zutaten: [
      { name: 'Couscous oder Bulgur (150 g)', cat: 'getreide', keys: ['couscous', 'bulgur'] },
      { name: 'Gemüse aus der Dose (z. B. Erbsen, Mais, Paprika)', cat: 'gemuese', keys: [] },
      { name: 'Speiseöl', cat: 'fett', keys: ['öl'] },
      { name: 'Brühe oder Salz', cat: 'sonstiges', keys: ['brühe', 'salz'], optional: true },
    ],
    schritte: [
      'Couscous mit Öl und Salz oder Brühe mischen.',
      'Mit heißem Wasser knapp bedecken, abdecken und fünf Minuten quellen lassen.',
      'Ohne Strom geht es auch kalt: mit kaltem Wasser übergießen und etwa 30 Minuten warten.',
      'Gemüse abtropfen lassen und unterheben.',
    ],
    tipp: 'Couscous gart durch reines Quellen – das spart viel Brennstoff.',
  },
  {
    id: 'eintopf', title: 'Eintopf aus der Dose', art: 'kocher', minuten: 10, portionen: 2,
    zutaten: [
      { name: 'Eintopf (Linsen, Erbsen, Bohnen oder Gulasch)', cat: 'gemuese', keys: ['eintopf', 'linse', 'erbsen', 'suppe', 'gulasch'] },
      { name: 'Brot oder Zwieback', cat: 'getreide', keys: ['brot', 'zwieback', 'knäcke'], optional: true },
    ],
    schritte: [
      'Eintopf in einen Topf geben und unter Rühren erhitzen.',
      'Dazu Brot oder Zwieback reichen.',
      'Ohne Kocher: Dosengerichte sind vorgegart und können zur Not kalt gegessen werden.',
    ],
    tipp: 'Die einfachste warme Mahlzeit – ein Topf, kaum Abwasch.',
  },
  {
    id: 'nudeln-tomate', title: 'Nudeln mit Tomatensoße', art: 'kocher', minuten: 20, portionen: 3, wasser: 1.5,
    zutaten: [
      { name: 'Nudeln (250 g)', cat: 'getreide', keys: ['nudel', 'pasta', 'spaghetti', 'penne', 'fusilli'] },
      { name: 'Passierte oder stückige Tomaten', cat: 'gemuese', keys: ['tomate'] },
      { name: 'Speiseöl', cat: 'fett', keys: ['öl'] },
      { name: 'Thunfisch oder Hackfleisch aus dem Glas (optional)', cat: 'eiweiss', keys: [], optional: true },
    ],
    schritte: [
      'Wasser mit etwas Salz zum Kochen bringen, Nudeln hineingeben.',
      'Energie sparen: Nach zwei Minuten den Kocher ausschalten, Deckel drauf und die Nudeln etwa zehn Minuten ziehen lassen.',
      'Nudeln abgießen, das Kochwasser für den Abwasch aufheben.',
      'Tomaten mit Öl im selben Topf kurz erhitzen, Nudeln unterrühren.',
    ],
    tipp: 'Mit der Deckel-Methode sparst du einen großen Teil des Brennstoffs.',
  },
  {
    id: 'reis-bohnen', title: 'Reis mit Bohnen und Mais', art: 'kocher', minuten: 25, portionen: 3, wasser: 0.6,
    zutaten: [
      { name: 'Reis (200 g)', cat: 'getreide', keys: ['reis'] },
      { name: 'Kidneybohnen (Dose)', cat: 'gemuese', keys: ['bohne', 'kidney'] },
      { name: 'Mais (Dose)', cat: 'gemuese', keys: ['mais'] },
      { name: 'Speiseöl', cat: 'fett', keys: ['öl'] },
    ],
    schritte: [
      'Reis mit der doppelten Menge Wasser und etwas Salz aufkochen.',
      'Deckel drauf, Hitze stark reduzieren oder Kocher aus – 15 bis 20 Minuten quellen lassen.',
      'Bohnen und Mais abgießen, mit Öl unter den Reis mischen und kurz erwärmen.',
    ],
    tipp: 'Schnellkochreis braucht nur etwa zehn Minuten und spart Brennstoff.',
  },
  {
    id: 'griessbrei', title: 'Grießbrei', art: 'kocher', minuten: 10, portionen: 2,
    zutaten: [
      { name: 'Grieß (60 g)', cat: 'getreide', keys: ['grieß'] },
      { name: 'H-Milch (500 ml)', cat: 'milch', keys: ['milch'] },
      { name: 'Apfelmus oder Obstkonserve', cat: 'obst', keys: ['apfelmus', 'kompott', 'pfirsich', 'mandarine', 'kirsche'], optional: true },
    ],
    schritte: [
      'Milch mit etwas Zucker erhitzen.',
      'Grieß unter Rühren einstreuen, kurz aufkochen und vom Kocher nehmen.',
      'Einige Minuten quellen lassen und mit Obst servieren.',
    ],
    tipp: 'Warm, süß und tröstlich – besonders bei Kindern beliebt.',
  },
  {
    id: 'ravioli', title: 'Ravioli aus der Dose', art: 'kocher', minuten: 8, portionen: 2,
    zutaten: [
      { name: 'Ravioli oder Nudelgericht (Dose)', cat: 'getreide', keys: ['ravioli', 'tortellini', 'nudelgericht'] },
    ],
    schritte: [
      'Dose öffnen und den Inhalt im Topf unter Rühren erhitzen.',
      'Die Dose nie verschlossen erhitzen – sie kann platzen.',
    ],
    tipp: 'Schnell und beliebt bei Kindern. Auch kalt essbar.',
  },
  {
    id: 'obstbecher', title: 'Obstbecher mit Joghurt-Ersatz', art: 'kalt', minuten: 5, portionen: 2,
    zutaten: [
      { name: 'Obstkonserve oder Apfelmus', cat: 'obst', keys: ['apfelmus', 'kompott', 'pfirsich', 'mandarine', 'ananas', 'obst'] },
      { name: 'H-Milch, Milchpulver oder Kondensmilch', cat: 'milch', keys: ['milch'] },
      { name: 'Haferflocken oder Zwieback (optional)', cat: 'getreide', keys: ['hafer', 'zwieback'], optional: true },
    ],
    schritte: [
      'Obst abtropfen lassen, den Saft trinken.',
      'Mit etwas Milch und zerbröseltem Zwieback oder Haferflocken in Bechern schichten.',
    ],
    tipp: 'Bringt Abwechslung und Vitamine in den Vorrat.',
  },
];

export const KUECHE_HINWEISE = [
  'Campingkocher, Grill und Gasheizer nur im Freien oder bei sehr guter Lüftung benutzen – sonst droht eine Kohlenmonoxid-Vergiftung.',
  'Konservendosen nie geschlossen erhitzen.',
  'Kochwasser und Nudelwasser aufheben: zum Abwaschen oder für die Toilettenspülung.',
  'Verbrauche zuerst, was bald abläuft, und kaufe es danach nach.',
];
