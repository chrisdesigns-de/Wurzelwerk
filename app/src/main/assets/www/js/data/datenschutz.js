// Datenschutzerklärung – in der App offline lesbar, gleicher Inhalt wie docs/DATENSCHUTZ.md
export const DATENSCHUTZ_STAND = '25.12.2026';

export const DATENSCHUTZ = [
  {
    h: 'Kurz gesagt',
    p: [
      'Wurzelwerk funktioniert ohne Konto, ohne Werbung, ohne Tracking und ohne Analyse-Werkzeuge. Alles, was du eingibst – Vorrat, Rucksäcke, Notfallplan, Routen und Touren – bleibt auf deinem Gerät.',
      'Ins Internet geht die App nur für Funktionen, die du selbst nutzt oder einrichtest. Dabei wird nur das Nötigste übertragen.',
    ],
  },
  {
    h: 'Verantwortlicher',
    p: ['Christoph Fischer, chrisdesigns.de, Im Oberdorf 20, 35325 Mücke. E-Mail: wurzelwerk@chrisdesigns.de'],
  },
  {
    h: 'Daten auf deinem Gerät',
    p: [
      'Deine Eingaben speichert die App nur im App-Speicher deines Geräts. Der Entwickler hat darauf keinen Zugriff. Ein automatisches Cloud-Backup ist abgeschaltet.',
      'Eine Datensicherung erstellst du nur selbst als Datei; wohin du sie speicherst oder sendest, entscheidest du. Auf Wunsch wird sie auf dem Gerät mit deinem Passwort verschlüsselt; das Passwort wird nicht gespeichert.',
      'Beim Deinstallieren der App werden alle Daten gelöscht.',
      'Stürzt die App ab, legt sie einen Fehlerbericht nur auf deinem Gerät ab. Er enthält App- und Android-Version, Gerätemodell und die technische Fehlerstelle, keine Eingaben und keinen Standort. Beim nächsten Start fragt die App, ob du ihn per E-Mail sendest, kopierst oder verwirfst. Ohne deine Entscheidung wird nichts übertragen.',
      'Über „Feedback und Wünsche“ öffnet die App dein E-Mail-Programm oder GitHub mit einem vorausgefüllten Text. Die App selbst überträgt dabei nichts; gesendet wird nur, was du selbst abschickst. Auf Wunsch enthält der Text die App- und Android-Version. Auf GitHub veröffentlichte Beiträge sind öffentlich sichtbar.',
    ],
  },
  {
    h: 'Berechtigungen',
    p: [
      'Standort: für die Anzeige deiner Koordinaten im SOS-Bereich, deine Position auf der Offline-Karte, den nächsten Rettungspunkt und den Tour-Tracker. Während einer Tour zeichnet die App den Weg auch im Hintergrund auf; eine dauerhafte Benachrichtigung zeigt das an. Der Weg wird nur auf dem Gerät gespeichert.',
      'Kamera: für den Barcode-Scanner und die Taschenlampe. Bilder werden nicht gespeichert oder übertragen.',
      'Benachrichtigungen, Wecker und Erinnerungen: für Erinnerungen, Warnungen und den Tour-Tracker.',
    ],
  },
  {
    h: 'Verbindungen ins Internet',
    p: [
      'Bei jeder Verbindung erhält der jeweilige Server technisch bedingt deine IP-Adresse und übliche Verbindungsdaten. Zusätzlich wird nur Folgendes übertragen:',
    ],
    list: [
      'Wetter (Daten des Deutschen Wetterdienstes über brightsky.dev): die Koordinaten des gewählten Ortes. Tippst du auf „Meinen Standort verwenden“, wird dein Standort auf etwa 1 km gerundet gesendet.',
      'Ortssuche fürs Wetter (geocoding-api.open-meteo.com): der eingegebene Suchbegriff.',
      'Amtliche Warnungen (warnung.bund.de, Bundesamt für Bevölkerungsschutz und Katastrophenhilfe): die Kennnummer der von dir gewählten Kreise.',
      'Hochwasser-Pegel (pegelonline.wsv.de, Wasserstraßen- und Schifffahrtsverwaltung des Bundes): der Suchbegriff bzw. die Kennung der gemerkten Pegel. Tippst du auf „Pegel in meiner Nähe“, wird dein Standort auf etwa 1 km gerundet gesendet.',
      'Produktsuche per Barcode (world.openfoodfacts.org, standardmäßig ausgeschaltet): die Barcode-Nummer.',
      'Download von Offline-Karten (download.mapsforge.org) und Rettungspunkten (rettungspunkte-forst.de): nur der Abruf der Datei.',
    ],
    after: [
      'Weitergegeben oder verkauft werden keine Daten. Die Dienste werden nur in dem Moment angefragt, in dem du die Funktion nutzt.',
      'Links auf externe Seiten öffnen deinen Browser; dort gelten die Datenschutzbestimmungen der jeweiligen Seite.',
    ],
  },
  {
    h: 'Web-App',
    p: [
      'Die Web-App für iPhone und Browser liegt auf app.wurzelwerk-app.de. Nach dem ersten Öffnen ist sie auf deinem Gerät gespeichert und startet auch ohne Internet. Deine Eingaben bleiben im Speicher des Browsers bzw. der installierten Web-App und werden nicht an diesen Server übertragen.',
      'Beim Laden der Web-App und bei der Suche nach Updates erhält der Webspace-Anbieter technisch bedingt deine IP-Adresse, den Zeitpunkt und die abgerufene Datei und kann diese Zugriffsdaten protokollieren.',
      'Warnungen und Pegel fragt die Web-App direkt bei den Behörden ab. Lassen deren Server das im Browser nicht zu, holt ein kleines Programm auf app.wurzelwerk-app.de die Antwort. Es erhält die Kennnummer des Kreises bzw. die Pegel-Anfrage, gibt deine IP-Adresse nicht weiter und speichert nichts. Auch die Datei mit den Rettungspunkten wird auf diesem Weg geladen; dabei wird dein Standort nicht übertragen.',
      'Der Kompass nutzt den Bewegungssensor, der Barcode-Scanner die Kamera. Beides wird nur auf dem Gerät ausgewertet. Tippst du bei einem Rettungspunkt auf „Karten-App“, erhält der Kartendienst die Koordinaten dieses Punktes.',
      'Teilst du eine Liste per Link oder QR-Code, stehen die Daten im Link hinter dem Zeichen „#“. Dieser Teil wird beim Öffnen nicht an den Server übertragen.',
      'Entfernst du die Web-App vom Home-Bildschirm oder löschst die Websitedaten im Browser, sind alle Eingaben gelöscht.',
    ],
  },
  {
    h: 'Google Play',
    p: [
      'Wenn du Wurzelwerk über Google Play installierst, verarbeitet Google Daten im Rahmen des Play Stores nach eigenen Datenschutzbestimmungen. Google stellt Entwicklern zusammengefasste Statistiken (z. B. Installationszahlen, Abstürze) bereit, aus denen keine einzelnen Personen erkennbar sind.',
    ],
  },
  {
    h: 'Rechtsgrundlagen und Speicherdauer',
    p: [
      'Die Übertragungen dienen ausschließlich der Bereitstellung der von dir genutzten Funktionen (Art. 6 Abs. 1 lit. b DSGVO). Der Entwickler wertet keine Daten über dich aus und legt keine Profile an.',
    ],
  },
  {
    h: 'Deine Rechte',
    p: [
      'Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch. Deine Eingaben liegen nur auf deinem Gerät, deshalb liegen dem Entwickler in der Regel keine Daten vor. Fragen beantwortet wurzelwerk@chrisdesigns.de.',
      'Du kannst dich bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel beim Hessischen Beauftragten für Datenschutz und Informationsfreiheit.',
    ],
  },
];
