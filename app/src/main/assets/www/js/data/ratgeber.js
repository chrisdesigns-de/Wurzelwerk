// Ratgeber: eigene Texte, thematisch orientiert an den Empfehlungen des
// Bundesamts für Bevölkerungsschutz und Katastrophenhilfe (BBK).
// Jedes Thema verweist auf die passende Seite des BBK als Quelle.

export const RATGEBER = [
  {
    id: 'grundlagen', title: 'Gut vorbereitet sein', icon: 'shield',
    intro: 'Wer ein paar Tage ohne Einkauf, Strom und fließendes Wasser zurechtkommt, bleibt in einer Krise ruhiger und entlastet die Rettungskräfte.',
    sections: [
      { h: 'Das Ziel', items: [
        'Plane einen Vorrat für zehn Tage. Schon drei Tage helfen – fang klein an und erweitere Schritt für Schritt.',
        'Lagere Wasser, Lebensmittel, Medikamente und Hygieneartikel so, dass du sie im Alltag aufbrauchst und nachkaufst.',
        'Halte etwas Bargeld bereit: Ohne Strom funktionieren Geldautomaten und Kartenzahlung oft nicht.',
      ] },
      { h: 'Informiert bleiben', items: [
        'Installiere eine Warn-App wie NINA und aktiviere Cell Broadcast auf deinem Handy.',
        'Ein Radio mit Batterie oder Kurbel ist die wichtigste Nachrichtenquelle, wenn Strom und Netz ausfallen.',
        'Verlass dich auf amtliche Quellen und teile keine ungeprüften Gerüchte.',
      ] },
      { h: 'Gemeinsam', items: [
        'Besprecht in der Familie, was im Notfall zu tun ist, und legt Treffpunkte fest.',
        'Denk an Nachbarn, die Hilfe brauchen könnten, zum Beispiel ältere oder kranke Menschen.',
        'Sprich mit Kindern ruhig und ehrlich über Krisen – Vorbereitung gibt ihnen Sicherheit.',
      ] },
    ],
    kids: 'Wenn deine Familie gut vorbereitet ist, müsst ihr bei einem Notfall nicht aus dem Haus. Ihr habt dann Essen, Trinken und eine Taschenlampe zu Hause.',
    source: { label: 'BBK – Ratgeber: Vorsorgen für Krisen und Katastrophen', url: 'https://www.bbk.bund.de/DE/Warnung-Vorsorge/Vorsorge/Ratgeber-Checkliste/ratgeber-checkliste_node.html' },
  },
  {
    id: 'stromausfall', title: 'Stromausfall', icon: 'bolt',
    intro: 'Ohne Strom fallen nicht nur Licht und Herd aus, sondern oft auch Heizung, Handynetz, Wasserversorgung und Kassensysteme.',
    sections: [
      { h: 'Vorbereiten', items: [
        'Leg Taschenlampen, Stirnlampen, Ersatzbatterien und geladene Powerbanks griffbereit.',
        'Ein Radio mit Batterie oder Kurbel hält dich informiert.',
        'Plane Wärme ein: warme Kleidung, Decken, Schlafsäcke. Wer einen Ofen hat, legt Brennstoff zurück.',
        'Mit einem Campingkocher lassen sich kleine Mahlzeiten zubereiten – nur im Freien oder bei guter Lüftung und nach Herstellerangaben.',
      ] },
      { h: 'Wenn der Strom weg ist', items: [
        'Ruhe bewahren und prüfen, ob nur dein Haus oder die ganze Straße betroffen ist.',
        'Kühl- und Gefriergerät geschlossen halten, damit es lange kalt bleibt.',
        'Telefoniere nur, wenn es nötig ist. So bleiben die Netze für Notrufe frei.',
        'Niemals Grill, Gasheizer oder Notstromaggregat in Innenräumen betreiben – es droht eine tödliche Kohlenmonoxid-Vergiftung.',
        'Kerzen nie unbeaufsichtigt brennen lassen.',
        'Schalte empfindliche Geräte aus oder zieh den Stecker, damit sie bei der Rückkehr des Stroms keinen Schaden nehmen. Lass eine Lampe an, dann merkst du, wann der Strom zurück ist.',
      ] },
      { h: 'Danach', items: [
        'Lebensmittel im Kühlschrank prüfen. Aufgetaute Ware nicht wieder einfrieren.',
        'Vorrat und Batterien wieder auffüllen.',
      ] },
    ],
    kids: 'Wenn der Strom ausfällt, nimm deine Taschenlampe. Kerzen zündest du nur zusammen mit einem Erwachsenen an.',
    source: { label: 'BBK – Vorsorge und Handeln bei Stromausfall', url: 'https://www.bbk.bund.de/DE/Warnung-Vorsorge/Vorsorge/Stromausfall/stromausfall_node.html' },
  },
  {
    id: 'unwetter', title: 'Sturm, Gewitter & Hagel', icon: 'wave',
    intro: 'Unwetter kommen oft schnell. Mit wenigen Handgriffen schützt du dich und dein Zuhause.',
    sections: [
      { h: 'Vorbereiten', items: [
        'Achte auf Unwetterwarnungen in der Warn-App und im Wetterbericht.',
        'Lose Gegenstände auf Balkon, Terrasse und im Garten sichern oder hineinholen.',
        'Taschenlampe und Radio bereithalten – Stürme verursachen häufig Stromausfälle.',
      ] },
      { h: 'Während des Unwetters', items: [
        'Bleib im Haus und verschiebe Wege, auch Einkäufe. Halte Fenster und Türen geschlossen.',
        'Draußen: Geh in ein festes Gebäude oder ein Auto. Meide einzeln stehende Bäume, Masten, Hügel und Wasser.',
        'Im Wald bei Sturm: Gefahr durch herabfallende Äste – den Wald möglichst schnell verlassen.',
        'Im Auto: langsamer fahren oder an sicherer Stelle anhalten, nicht unter Bäumen parken.',
      ] },
      { h: 'Danach', items: [
        'Halte Abstand von umgestürzten Bäumen und herabhängenden Leitungen.',
        'Schäden fotografieren und der Versicherung melden.',
      ] },
    ],
    kids: 'Bei Gewitter gehst du schnell in ein Haus oder ins Auto. Stell dich nie unter einen einzelnen Baum.',
    source: { label: 'BBK – Vorsorge und Handeln bei Sturm, Gewitter und Hagel', url: 'https://www.bbk.bund.de/DE/Warnung-Vorsorge/Vorsorge/Mit-Naturgefahren-umgehen/Unwetter/_documents/unwetter-vorsorgen_dossier1.html' },
  },
  {
    id: 'hochwasser', title: 'Hochwasser & Starkregen', icon: 'drop',
    intro: 'Wasser steigt manchmal innerhalb von Minuten. Keller, Tiefgaragen und Unterführungen werden dann schnell zur Gefahr.',
    sections: [
      { h: 'Vorbereiten', items: [
        'Frag bei deiner Gemeinde nach, ob dein Wohnort in einem Hochwasser- oder Starkregen-Risikogebiet liegt.',
        'Lagere Wertsachen, Dokumente und gefährliche Stoffe nicht im Keller.',
        'Halte Abdichtmaterial bereit, wenn du in einem gefährdeten Gebiet wohnst, und prüfe die Rückstauklappe.',
      ] },
      { h: 'Wenn das Wasser kommt', items: [
        'Geh nicht mehr in den Keller oder die Tiefgarage – dort besteht Lebensgefahr.',
        'Schalte in gefährdeten Räumen den Strom ab, aber nur, wenn du dabei nicht im Wasser stehst.',
        'Fahr das Auto rechtzeitig aus gefährdeten Bereichen. Durchfahre keine überfluteten Straßen.',
        'Folge den Anweisungen von Feuerwehr und Behörden und halte dich von abgesperrten Bereichen fern.',
        'Bring dich und andere in höhere Stockwerke in Sicherheit, wenn du das Haus nicht mehr verlassen kannst.',
      ] },
      { h: 'Danach', items: [
        'Hochwasser kann verschmutzt sein: Kontakt meiden, Hände gründlich waschen.',
        'Elektrik und Heizung erst von Fachleuten prüfen lassen.',
        'Schäden fotografieren, Räume zügig trocknen, um Schimmel zu vermeiden.',
      ] },
    ],
    kids: 'Spiel nie an Bächen oder Flüssen, wenn viel Wasser kommt. Geh bei Hochwasser nie in den Keller.',
    source: { label: 'BBK – Vorsorge und Handeln bei Hochwasser', url: 'https://www.bbk.bund.de/DE/Warnung-Vorsorge/Vorsorge/Mit-Naturgefahren-umgehen/Hochwasser/hochwasser_node.html' },
  },
  {
    id: 'hitze', title: 'Hitze', icon: 'sun',
    intro: 'Hitze belastet den Körper, besonders bei Kindern, älteren und kranken Menschen.',
    sections: [
      { h: 'An heißen Tagen', items: [
        'Trink regelmäßig, auch ohne Durst – am besten Wasser, Schorlen oder Tee.',
        'Trag leichte, helle Kleidung und draußen eine Kopfbedeckung.',
        'Verlege Anstrengung in die kühlen Morgen- und Abendstunden.',
        'Halte die Wohnung tagsüber verschattet und lüfte nachts.',
        'Lass Kinder und Tiere nie im geparkten Auto zurück, auch nicht kurz.',
      ] },
      { h: 'Wenn es jemandem schlecht geht', items: [
        'Anzeichen wie Schwindel, Kopfschmerzen, Übelkeit oder Verwirrtheit ernst nehmen.',
        'Die Person in den Schatten bringen, kühlen und etwas zu trinken anbieten, wenn sie bei Bewusstsein ist.',
        'Bei Bewusstseinsstörung sofort 112 anrufen.',
        'Schau nach Nachbarn, die allein leben.',
      ] },
    ],
    kids: 'Wenn es heiß ist: viel trinken, Mütze auf und im Schatten spielen.',
    source: { label: 'BBK – Vorsorge und Handeln bei Hitze und Dürre', url: 'https://www.bbk.bund.de/DE/Warnung-Vorsorge/Vorsorge/Mit-Naturgefahren-umgehen/Hitze-Duerre/hitze-duerre_node.html' },
  },
  {
    id: 'waldbrand', title: 'Waldbrand', icon: 'flame',
    intro: 'Bei Trockenheit kann schon ein Funke reichen. Die meisten Waldbrände entstehen durch Menschen.',
    sections: [
      { h: 'Vorbeugen', items: [
        'Kein offenes Feuer und kein Grillen im Wald oder in Waldnähe – außer an ausdrücklich erlaubten Plätzen.',
        'Keine Zigaretten wegwerfen, auch nicht aus dem Auto.',
        'Nicht mit dem Auto auf trockenem Gras parken: Der heiße Auspuff kann es entzünden.',
        'Zufahrten und Waldwege freihalten, damit die Feuerwehr durchkommt.',
      ] },
      { h: 'Wenn es brennt', items: [
        'Sofort 112 anrufen und möglichst genau sagen, wo es brennt.',
        'Den Gefahrenbereich auf dem kürzesten Weg verlassen und auf Wegen bleiben – möglichst gegen die Windrichtung, weg vom Rauch.',
        'In sicherem Abstand für die Feuerwehr erreichbar bleiben.',
        'Wer in der Nähe wohnt: Warnungen beachten und bei einer Aufforderung sofort gehen. Das Notgepäck hilft dabei.',
      ] },
    ],
    kids: 'Wenn du Rauch im Wald siehst, lauf mit deiner Familie weg und sag einem Erwachsenen Bescheid. Feuer machen ist im Wald verboten.',
    source: { label: 'BBK – Hitze, Dürre und Waldbrand vermeiden', url: 'https://www.bbk.bund.de/DE/Warnung-Vorsorge/Vorsorge/Mit-Naturgefahren-umgehen/Hitze-Duerre/hitze-duerre_node.html' },
  },
  {
    id: 'brand', title: 'Brand in der Wohnung', icon: 'alert',
    intro: 'Im Brandfall ist meistens der Rauch gefährlicher als das Feuer. Rauchmelder retten Leben.',
    sections: [
      { h: 'Vorbeugen', items: [
        'Rauchmelder in Schlafräumen, Kinderzimmern und Fluren regelmäßig testen.',
        'Einen Feuerlöscher oder eine Löschdecke griffbereit haben und wissen, wie sie funktionieren.',
        'Fluchtwege freihalten und mit der Familie besprechen.',
      ] },
      { h: 'Wenn es brennt', items: [
        'Nur löschen, wenn du dich dabei nicht in Gefahr bringst.',
        'Brennendes Fett oder Öl niemals mit Wasser löschen! Herd ausschalten und einen Deckel auflegen.',
        'Wenn du nicht löschen kannst: Raum verlassen, Tür schließen, alle warnen und 112 anrufen.',
        'Ist das Treppenhaus voller Rauch, bleib in der Wohnung, schließ die Tür, dichte sie ab und mach dich am Fenster bemerkbar.',
        'Keinen Aufzug benutzen.',
      ] },
    ],
    kids: 'Wenn der Rauchmelder piept: raus aus dem Zimmer, Tür zu und laut rufen. Versteck dich nie unter dem Bett oder im Schrank.',
    source: { label: 'BBK – Was tun, wenn es brennt', url: 'https://www.bbk.bund.de/DE/Service/LeichteSprache/LS-Ratgeber/Brandschutz/Was-tun-wenn-es-brennt/was-tun-wenn-es-brennt_node.html' },
  },
  {
    id: 'gefahrstoffe', title: 'Gefährliche Stoffe in der Luft', icon: 'wind',
    intro: 'Bei Bränden oder Unfällen können Rauch und Schadstoffe freigesetzt werden. Ein geschlossenes Gebäude schützt am besten.',
    sections: [
      { h: 'Wenn gewarnt wird', items: [
        'Geh sofort in das nächste geschlossene Gebäude.',
        'Fenster und Türen schließen, Lüftung und Klimaanlage ausschalten.',
        'Radio, Warn-App und Durchsagen von Polizei und Feuerwehr verfolgen.',
        'Draußen möglichst quer zur Windrichtung vom Gefahrenbereich weggehen.',
      ] },
      { h: 'Wenn du mit Stoffen in Berührung gekommen bist', items: [
        'Oberbekleidung und Schuhe noch vor der Wohnung ausziehen und in eine Tüte packen.',
        'Erst Hände, dann Gesicht und Haare gründlich waschen.',
        'Bei Beschwerden den Notruf 112 wählen.',
      ] },
    ],
    kids: 'Wenn es draußen komisch riecht oder gewarnt wird: schnell ins Haus und Fenster zu.',
    source: { label: 'BBK – Flyer zu chemischen, biologischen und radiologischen Gefahren (PDF)', url: 'https://www.bbk.bund.de/SharedDocs/Downloads/DE/Mediathek/Publikationen/Flyer/cbrn.pdf?__blob=publicationFile&v=4' },
  },
  {
    id: 'warnung', title: 'Warnungen verstehen', icon: 'speaker',
    intro: 'In Deutschland wird über mehrere Wege gewarnt: Sirenen, Cell Broadcast, Warn-Apps, Radio und Fernsehen.',
    sections: [
      { h: 'Sirenensignale', items: [
        'Warnung: eine Minute lang ein auf- und abschwellender Heulton. Es besteht Gefahr – informiere dich sofort.',
        'Entwarnung: eine Minute lang ein gleichbleibender Dauerton. Die Gefahr ist vorbei.',
      ] },
      { h: 'Was du tun solltest', items: [
        'Radio einschalten oder die Warn-App öffnen und den Anweisungen folgen.',
        'Gib Warnungen an Nachbarn weiter, die vielleicht nichts mitbekommen haben.',
        'Ruf nicht die 112 an, nur um nachzufragen – die Leitungen werden für Notfälle gebraucht.',
        'Am bundesweiten Warntag werden alle Warnwege getestet. Nutze ihn, um deine Geräte zu prüfen.',
      ] },
    ],
    kids: 'Wenn die Sirene auf und ab heult, gehst du zu einem Erwachsenen. Ein gleichbleibender Ton heißt: alles wieder gut.',
    source: { label: 'BBK – Warnungen erhalten und verstehen', url: 'https://www.bbk.bund.de/DE/Service/LeichteSprache/LS-Ratgeber/Informationen-in-der-Krise/Warnungen-erhalten-verstehen/warnung-erhalten-verstehen_node.html' },
  },
  {
    id: 'notgepaeck', title: 'Notgepäck', icon: 'backpack',
    intro: 'Manchmal muss man das Zuhause schnell verlassen. Ein gepackter Rucksack pro Person spart dann wertvolle Zeit.',
    sections: [
      { h: 'Was hineingehört', items: [
        'Persönliche Medikamente und ein Erste-Hilfe-Set.',
        'Radio und Taschenlampe mit Ersatzbatterien.',
        'Trinkflasche und haltbarer Proviant für etwa zwei Tage.',
        'Kleidung nach dem Zwiebelprinzip, Regenschutz und feste Schuhe, Schlafsack oder Decke.',
        'Kopien wichtiger Dokumente in einer wasserdichten Hülle.',
      ] },
      { h: 'Tipps', items: [
        'Der Rucksack sollte so leicht sein, dass du ihn eine Weile tragen kannst.',
        'Prüfe Inhalt, Haltbarkeit und Kleidergrößen regelmäßig – besonders bei Kindern.',
        'Leg die Rucksäcke an einen Platz, den alle kennen.',
      ] },
    ],
    kids: 'Pack deinen eigenen kleinen Rucksack mit Trinkflasche, Taschenlampe und deinem Kuscheltier.',
    source: { label: 'BBK – Notgepäck', url: 'https://www.bbk.bund.de/DE/Warnung-Vorsorge/Vorsorge/So-koennen-Sie-sich-vorbereiten/Notgepaeck/notgepaeck_node.html' },
  },
];
