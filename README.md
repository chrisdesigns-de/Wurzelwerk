# Wurzelwerk für Android

Android-App zu [Wurzelwerk](https://github.com/chrisdesigns-de/wurzelwerk) – Vorsorge, Notfallrucksack, Vorräte und Outdoor. Ein Projekt von chrisdesigns.de.

Die App bündelt die Web-App (offline, in `app/src/main/assets/www`) und ergänzt Funktionen, die nur nativ gehen:

- **Offline-Karte** – Kartendateien (OpenStreetMap, mapsforge.org) pro Bundesland/Land herunterladen, danach ohne Internet nutzbar, mit eigenem Standort und aufgezeichneter Tour.
- **Tour-Tracker** – Tour anmelden, Rückkehrzeit festlegen, Weg per GPS aufzeichnen. Ist man nicht rechtzeitig zurück, kommt eine Benachrichtigung mit dem Vorschlag, dem Notfallkontakt eine vorbereitete SMS mit dem letzten Standort zu senden (nichts wird automatisch verschickt).
- **Amtliche Warnungen** – NINA-Meldungen (warnung.bund.de) für gewählte Kreise, im Hintergrund als Benachrichtigung.
- **Rettungspunkte** – die forstlichen Rettungspunkte des KWF offline auf der Karte und im SOS-Bereich (© KWF-Rettungspunkte, Datenurheber, www.rettungspunkte-forst.de, CC BY-ND 4.0).
- **Home-Screen-Widget** – Vorsorge-Status, nächste Aufgaben, Warnungen und SOS-Knopf.
- Erinnerungen als echte Android-Benachrichtigungen, Taschenlampe im SOS-Bereich, Dateien speichern/teilen.

Keine Google-Dienste, kein Tracking – geeignet für F-Droid.

## Web-App aktualisieren

```bash
scripts/sync-web.sh ../wurzelwerk
git add app/src/main/assets/www && git commit -m "Web-App aktualisiert"
```

## Bauen

GitHub Actions baut bei jedem Push (Debug-APK als Artefakt). Für ein neues Release die Versionsnummer in `VERSION` erhöhen und pushen – der Workflow legt dann den Tag `vX.Y.Z` an und veröffentlicht die signierte APK.

Lokal: Android Studio oder `gradle assembleDebug` (JDK 17, Gradle 8.9).

## Signaturschlüssel (einmalig)

```bash
keytool -genkeypair -v -keystore wurzelwerk-release.jks -alias wurzelwerk \
  -keyalg RSA -keysize 4096 -validity 10000
base64 -w0 wurzelwerk-release.jks > keystore.txt   # macOS: base64 -i wurzelwerk-release.jks
```

Unter *Settings → Secrets and variables → Actions* anlegen:

| Secret | Inhalt |
|---|---|
| `KEYSTORE_BASE64` | Inhalt von `keystore.txt` |
| `KEYSTORE_PASSWORD` | Keystore-Passwort |
| `KEY_ALIAS` | `wurzelwerk` |
| `KEY_PASSWORD` | Schlüssel-Passwort |

Die `.jks`-Datei sicher aufbewahren – ohne sie lassen sich keine Updates mehr installieren.

## Lizenz

MIT. Kartendaten © OpenStreetMap-Mitwirkende (ODbL).
