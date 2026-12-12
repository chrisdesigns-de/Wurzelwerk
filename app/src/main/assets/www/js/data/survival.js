// Survival-Wissen: eigene Texte und eigene Zeichnungen.
// Farben kommen aus CSS-Variablen, damit die Zeichnungen auch im dunklen Modus passen.

const S = 'stroke="var(--text)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"';
const ACC = 'var(--primary-2)';

const svg = (inner, label) => `<svg viewBox="0 0 320 170" role="img" aria-label="${label}" class="illu">${inner}</svg>`;

const IMG = {
  wasser: svg(`
    <path d="M40 150h240" ${S}/>
    <path d="M118 150l-14-20M202 150l14-20M120 132l40 10 40-10" ${S}/>
    <path d="M140 140c4-10 12-12 12-22M160 140c4-12 14-14 12-26M180 140c3-8 9-11 8-20" stroke="#E07A2E" stroke-width="3" fill="none" stroke-linecap="round"/>
    <rect x="112" y="82" width="96" height="40" rx="6" ${S}/>
    <path d="M104 82h112" ${S}/>
    <path d="M128 70c-4-8 4-12 0-20M160 70c-4-8 4-12 0-20M192 70c-4-8 4-12 0-20" stroke="${ACC}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M30 40h40l-12 26h-16z" ${S}/><path d="M50 70v14" ${S}/><circle cx="50" cy="92" r="3" fill="${ACC}"/>
    <text x="50" y="120" text-anchor="middle" font-size="12" fill="var(--muted)">Tuch filtern</text>
    <text x="160" y="30" text-anchor="middle" font-size="12" fill="var(--muted)">sprudelnd abkochen</text>`, 'Wasser durch ein Tuch filtern und sprudelnd abkochen'),

  feuer: svg(`
    <path d="M60 150h200" ${S}/>
    <ellipse cx="160" cy="148" rx="70" ry="10" stroke="var(--muted)" stroke-width="2" fill="none" stroke-dasharray="6 6"/>
    <path d="M160 40l-46 106M160 40l46 106M160 40l-20 106M160 40l20 106" ${S}/>
    <path d="M150 140c-6-10 0-18 10-24 0 8 6 10 6 18 0 4-3 8-6 8" stroke="#E07A2E" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="160" cy="128" r="9" fill="${ACC}" opacity=".35"/>
    <text x="40" y="60" font-size="12" fill="var(--muted)">Brennholz</text><path d="M95 62l22 10" stroke="var(--muted)" stroke-width="1.5"/>
    <text x="232" y="96" font-size="12" fill="var(--muted)">Anzündholz</text><path d="M230 92l-40 14" stroke="var(--muted)" stroke-width="1.5"/>
    <text x="214" y="132" font-size="12" fill="var(--muted)">Zunder</text><path d="M212 128l-42 2" stroke="var(--muted)" stroke-width="1.5"/>
    <text x="160" y="168" text-anchor="middle" font-size="11" fill="var(--muted)">Steinkreis, kein Laub ringsum</text>`, 'Feuer als Zelt aus Zunder, Anzündholz und Brennholz aufbauen'),

  knoten: svg(`
    <path d="M10 90h50" ${S}/>
    <path d="M60 90c10 0 16-14 30-14 16 0 22 12 22 22s-8 20-22 20-18-14-30-28c-10-12-14-26 0-30 12-4 22 6 30 30 4 12 14 0 30 0h30" ${S}/>
    <text x="85" y="160" text-anchor="middle" font-size="12" fill="var(--muted)">Achterknoten (Stopper)</text>
    <path d="M200 30v60" ${S}/>
    <circle cx="232" cy="108" r="30" ${S}/>
    <path d="M200 90c0 10 6 14 14 12M214 102c10-4 10-16 0-16s-12 8-8 14" stroke="${ACC}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M206 104c12 10 30 6 34-6" ${S}/>
    <text x="232" y="160" text-anchor="middle" font-size="12" fill="var(--muted)">Palstek (feste Schlinge)</text>`, 'Schemazeichnung Achterknoten und Palstek'),

  orientierung: svg(`
    <circle cx="80" cy="85" r="56" ${S}/>
    <path d="M80 85L80 37" stroke="var(--muted)" stroke-width="2" stroke-dasharray="4 4"/>
    <path d="M80 85l34-34" stroke="var(--text)" stroke-width="4" stroke-linecap="round"/>
    <path d="M80 85l14-46" stroke="${ACC}" stroke-width="3" stroke-dasharray="6 4"/>
    <circle cx="80" cy="85" r="4" fill="var(--text)"/>
    <text x="80" y="27" text-anchor="middle" font-size="12" fill="var(--muted)">12</text>
    <circle cx="140" cy="18" r="9" fill="#F2C94C"/><path d="M134 24l-16 22" stroke="#F2C94C" stroke-width="2"/>
    <text x="100" y="160" text-anchor="middle" font-size="11" fill="${ACC}">Mitte zwischen Zeiger und 12 = Süden</text>
    <circle cx="196" cy="88" r="4" fill="var(--text)"/><circle cx="216" cy="94" r="4" fill="var(--text)"/><circle cx="236" cy="96" r="4" fill="var(--text)"/>
    <circle cx="258" cy="100" r="4" fill="var(--text)"/><circle cx="262" cy="128" r="4" fill="var(--text)"/><circle cx="292" cy="130" r="4" fill="var(--text)"/><circle cx="290" cy="100" r="4" fill="var(--text)"/>
    <path d="M258 100L262 128L292 130L290 100Z" stroke="var(--muted)" stroke-width="1" fill="none"/>
    <path d="M290 96L287 40" stroke="${ACC}" stroke-width="2" stroke-dasharray="5 4"/>
    <path d="M287 34l-6 8M287 34l6 8" stroke="${ACC}" stroke-width="2"/><circle cx="287" cy="26" r="5" fill="#F2C94C"/>
    <text x="276" y="30" text-anchor="end" font-size="12" fill="var(--muted)">Polarstern (Norden)</text>
    <text x="248" y="160" text-anchor="middle" font-size="12" fill="var(--muted)">Großer Wagen</text>`, 'Süden mit der Armbanduhr finden und Polarstern über den Großen Wagen'),

  waerme: svg(`
    <path d="M30 150h260" ${S}/>
    <path d="M70 150L170 50l120 100" ${S}/>
    <path d="M170 50v100M120 100l50 50M220 100l-50 50" stroke="var(--muted)" stroke-width="1.5"/>
    <path d="M80 140h70" stroke="${ACC}" stroke-width="6" stroke-linecap="round"/>
    <text x="115" y="166" text-anchor="middle" font-size="12" fill="var(--muted)">Isolierung vom Boden</text>
    <path d="M20 70c20-6 30 6 50 0M14 90c20-6 30 6 50 0" stroke="var(--muted)" stroke-width="2" fill="none" stroke-linecap="round"/>
    <text x="20" y="56" font-size="12" fill="var(--muted)">Wind</text>`, 'Einfacher Unterschlupf mit Rücken zum Wind und Isolierung vom Boden'),

  signale: svg(`
    <circle cx="90" cy="40" r="12" ${S}/><path d="M90 52v50M90 102l-20 40M90 102l20 40M90 64L60 30M90 64l30-34" ${S}/>
    <text x="90" y="162" text-anchor="middle" font-size="13" font-weight="700" fill="${ACC}">Y – Hilfe nötig</text>
    <circle cx="230" cy="40" r="12" ${S}/><path d="M230 52v50M230 102l-20 40M230 102l20 40M230 64l34-30M230 64l-34 40" ${S}/>
    <text x="230" y="162" text-anchor="middle" font-size="13" font-weight="700" fill="var(--muted)">N – keine Hilfe nötig</text>`, 'Zeichen für Hubschrauber: Y heißt Hilfe nötig, N heißt keine Hilfe nötig'),

  zecken: svg(`
    <path d="M30 120c60-10 200-10 260 0" ${S}/>
    <ellipse cx="160" cy="104" rx="16" ry="12" fill="var(--text)"/>
    <path d="M146 98l-10-8M146 106l-12-2M174 98l10-8M174 106l12-2" ${S}/>
    <path d="M160 116v6" stroke="var(--text)" stroke-width="3"/>
    <path d="M120 40l34 52M200 40l-34 52" stroke="${ACC}" stroke-width="4" stroke-linecap="round"/>
    <path d="M120 40c20-10 60-10 80 0" stroke="${ACC}" stroke-width="4" fill="none"/>
    <path d="M160 30v-18M154 18l6-6 6 6" stroke="var(--muted)" stroke-width="2" fill="none"/>
    <text x="160" y="150" text-anchor="middle" font-size="12" fill="var(--muted)">dicht an der Haut greifen, langsam ziehen</text>`, 'Zecke mit Zeckenzange dicht an der Haut greifen und langsam herausziehen'),
};

export const SURVIVAL = [
  {
    id: 'wasser', title: 'Wasser aufbereiten', icon: 'drop', img: IMG.wasser,
    intro: 'Ohne Wasser hält der Körper nur wenige Tage durch. Wasser aus Bächen, Seen oder Regentonnen kann Keime enthalten und sollte vor dem Trinken aufbereitet werden.',
    sections: [
      { h: 'So geht es', items: [
        'Nimm möglichst klares, fließendes Wasser oberhalb von Siedlungen, Weiden und Straßen.',
        'Grobe Schwebstoffe durch ein sauberes Tuch oder einen Kaffeefilter gießen.',
        'Wasser sprudelnd aufkochen und mindestens eine Minute kochen lassen, in großer Höhe etwas länger.',
        'Alternativ einen Wasserfilter oder Entkeimungstabletten nach Packungsangabe verwenden.',
      ] },
      { h: 'Achtung', items: [
        'Abkochen und Filtern entfernen keine Chemikalien wie Öl, Dünger oder Treibstoff. Solches Wasser nicht trinken.',
        'Nach Hochwasser ist Leitungswasser erst wieder sicher, wenn der Versorger es freigibt.',
      ] },
    ],
    kids: 'Trink kein Wasser aus Bächen oder Pfützen. Erwachsene müssen es erst kochen oder filtern.',
  },
  {
    id: 'feuer', title: 'Feuer sicher machen', icon: 'flame', img: IMG.feuer,
    intro: 'Feuer spendet Wärme und Licht und macht Wasser trinkbar. Es muss aber sicher angelegt und vollständig gelöscht werden.',
    sections: [
      { h: 'Vorher klären', items: [
        'Im Wald und in Waldnähe ist offenes Feuer verboten, außer an ausgewiesenen Feuerstellen. Bei Trockenheit gar nicht.',
        'Einen Platz auf Erde oder Stein wählen, mit Abstand zu Bäumen, Zelten und trockenem Gras. Wasser zum Löschen bereitstellen.',
      ] },
      { h: 'Aufbau', items: [
        'Zunder: sehr trockenes, feines Material wie Birkenrinde, trockenes Gras oder Watte.',
        'Anzündholz: daumendünne, trockene Zweige zeltförmig über den Zunder stellen.',
        'Brennholz: erst nachlegen, wenn das Anzündholz gut brennt. Von unten anzünden, auf der Seite, von der der Wind kommt.',
      ] },
      { h: 'Löschen', items: [
        'Glut mit viel Wasser übergießen, umrühren und nochmals übergießen.',
        'Erst gehen, wenn nichts mehr warm ist – prüfe mit der Hand in sicherem Abstand.',
      ] },
    ],
    kids: 'Feuer machst du nur mit einem Erwachsenen. Und Wasser zum Löschen steht immer daneben.',
  },
  {
    id: 'knoten', title: 'Drei nützliche Knoten', icon: 'list', img: IMG.knoten,
    intro: 'Mit wenigen Knoten lassen sich Planen spannen, Lasten sichern und Seile verbinden.',
    sections: [
      { h: 'Achterknoten – verhindert das Durchrutschen', items: [
        'Eine Schlaufe legen, das Seilende einmal um das lange Ende herumführen.',
        'Das Ende von vorne durch die erste Schlaufe stecken und festziehen. Der Knoten sieht aus wie eine Acht.',
      ] },
      { h: 'Palstek – feste Schlinge, die sich nicht zuzieht', items: [
        'Ein kleines Auge in das lange Seilteil legen.',
        'Merksatz: Der Hase kommt aus dem Loch (Ende von unten durch das Auge), läuft um den Baum (hinter dem langen Teil herum) und springt zurück ins Loch.',
        'Festziehen und prüfen, ob die Schlinge ihre Größe behält.',
      ] },
      { h: 'Kreuzknoten – zwei gleich dicke Seile verbinden', items: [
        'Links über rechts und durch, dann rechts über links und durch.',
        'Beide Enden müssen auf derselben Seite liegen. Nicht für schwere oder lebenswichtige Lasten verwenden.',
      ] },
    ],
    kids: 'Übe den Achterknoten mit einer Schnur – er ist der leichteste und verhindert, dass ein Seil durchrutscht.',
  },
  {
    id: 'orientierung', title: 'Orientierung ohne GPS', icon: 'compass', img: IMG.orientierung,
    intro: 'Akku leer, kein Netz: Mit Sonne, Uhr und Sternen findest du trotzdem grob die Himmelsrichtung.',
    sections: [
      { h: 'Mit der Sonne', items: [
        'Die Sonne geht ungefähr im Osten auf und im Westen unter.',
        'Mittags steht sie im Süden – in der Winterzeit um etwa 12 Uhr, in der Sommerzeit um etwa 13 Uhr.',
      ] },
      { h: 'Mit einer Armbanduhr (Zeiger)', items: [
        'Halte die Uhr waagerecht und richte den Stundenzeiger auf die Sonne.',
        'Die Mitte zwischen Stundenzeiger und der 12 zeigt nach Süden. In der Sommerzeit nimmst du statt der 12 die 1.',
      ] },
      { h: 'Nachts mit dem Polarstern', items: [
        'Such den Großen Wagen. Verlängere die hintere Kante des Wagenkastens etwa fünfmal.',
        'Dort steht der Polarstern – er zeigt nach Norden.',
      ] },
      { h: 'Wenn du dich verlaufen hast', items: [
        'Stehen bleiben, durchatmen, den Weg zurückdenken.',
        'Nicht querfeldein laufen, sondern Wegen und Bächen talwärts folgen.',
        'Bei Dämmerung lieber einen geschützten Platz suchen und auf Hilfe warten.',
      ] },
    ],
    kids: 'Die Sonne geht im Osten auf, macht mittags im Süden Pause und geht im Westen schlafen.',
  },
  {
    id: 'waerme', title: 'Warm und trocken bleiben', icon: 'home', img: IMG.waerme,
    intro: 'Auskühlung ist draußen eine der größten Gefahren – auch im Sommer bei Regen und Wind.',
    sections: [
      { h: 'Kleidung', items: [
        'Mehrere dünne Schichten nach dem Zwiebelprinzip, außen Wind- und Regenschutz.',
        'Nasse Kleidung so schnell wie möglich wechseln. Baumwolle wärmt nass kaum noch.',
        'Mütze und Handschuhe halten viel Wärme im Körper.',
      ] },
      { h: 'Unterschlupf', items: [
        'Mit dem Rücken zum Wind einen geschützten Platz suchen, nicht in Senken, in denen sich Kälte oder Wasser sammelt.',
        'Isolier dich vom Boden: Rucksack, Isomatte, Äste oder Laub unterlegen.',
        'Eine Plane oder Rettungsdecke schräg gegen den Wind spannen.',
        'Rettungsdecke eng um den Körper wickeln, das Gesicht frei lassen.',
      ] },
    ],
    kids: 'Wenn du nass wirst, sag es sofort. Trockene Sachen und eine Mütze halten dich warm.',
  },
  {
    id: 'signale', title: 'Notsignale geben', icon: 'speaker', img: IMG.signale,
    intro: 'Wer sich bemerkbar macht, wird schneller gefunden – auch ohne Handynetz.',
    sections: [
      { h: 'Alpines Notsignal', items: [
        'Sechs Zeichen in einer Minute (alle zehn Sekunden), dann eine Minute Pause, dann wiederholen.',
        'Zeichen können Pfiffe, Rufe, Lichtblitze oder Winken sein.',
        'Die Antwort der Retter: drei Zeichen pro Minute.',
      ] },
      { h: 'Für Hubschrauber', items: [
        'Beide Arme schräg nach oben (Y): Wir brauchen Hilfe.',
        'Ein Arm schräg nach oben, einer schräg nach unten (N): Wir brauchen keine Hilfe.',
      ] },
      { h: 'Weitere Möglichkeiten', items: [
        'Eine Signalpfeife ist weit zu hören und spart Kraft.',
        'Mit einem Spiegel oder einem Handydisplay lässt sich Sonnenlicht weit sichtbar reflektieren.',
        'Den SOS-Bildschirm dieser App nutzen: Ton und Lichtsignal.',
      ] },
    ],
    kids: 'Hast du dich verlaufen, bleib stehen und pfeif immer wieder in deine Pfeife. Warte dazwischen und hör, ob jemand antwortet.',
  },
  {
    id: 'zecken', title: 'Zecken entfernen', icon: 'cross', img: IMG.zecken,
    intro: 'Zecken können Krankheiten übertragen. Je schneller sie entfernt werden, desto besser.',
    sections: [
      { h: 'Vorbeugen', items: [
        'Lange, helle Kleidung tragen und die Hose in die Socken stecken.',
        'Nach jedem Aufenthalt im Grünen den ganzen Körper absuchen, besonders Kniekehlen, Leiste, Achseln und Haaransatz.',
      ] },
      { h: 'Entfernen', items: [
        'Mit Zeckenzange, Zeckenkarte oder feiner Pinzette möglichst dicht an der Haut greifen.',
        'Langsam und gerade herausziehen, nicht quetschen.',
        'Kein Öl, Kleber oder Alkohol auf die Zecke geben.',
        'Die Stelle desinfizieren und das Datum notieren.',
      ] },
      { h: 'Zum Arzt, wenn …', items: [
        'sich in den folgenden Wochen ein roter Ring um die Stichstelle bildet,',
        'Fieber, Kopf- oder Gliederschmerzen auftreten,',
        'sich die Zecke nicht vollständig entfernen lässt und die Stelle sich entzündet.',
      ] },
    ],
    kids: 'Nach dem Spielen im Wald suchen deine Eltern dich nach Zecken ab. Das gehört dazu wie Zähneputzen.',
  },
];
