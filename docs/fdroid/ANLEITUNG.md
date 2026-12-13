# Wurzelwerk in F-Droid und IzzyOnDroid veröffentlichen

Voraussetzung: Das Repository ist **öffentlich**.

## Was schon vorbereitet ist

- **Reproduzierbarer Build:** Jeder Push wird in der CI ein zweites Mal aus einem anderen Verzeichnis gebaut und mit `apksigcopier compare` gegen die signierte APK geprüft. Release 0.3.0 hat den Test bestanden.
- **Feste Versionsnummern** in `app/build.gradle.kts` (`versionName = "0.3.0"`, `versionCode = 300`) und passende Git-Tags (`v0.3.0`).
- **Store-Texte, Icon, Feature-Grafik, Screenshots und Changelogs** in `fastlane/metadata/android/` (Deutsch und Englisch).
- **Signatur-Fingerabdruck** (SHA-256 des Zertifikats):
  `15b91c4b7319ae263e972febd42c963e228a9956a1eb72008b3199a29d448075`
- **Metadaten-Entwurf** für F-Droid: `de.chrisdesigns.wurzelwerk.yml` in diesem Ordner.

## IzzyOnDroid (schneller Weg)

1. Auf https://gitlab.com/IzzyOnDroid/repo/-/issues ein neues Issue mit der Vorlage für App-Aufnahmen öffnen (GitLab-Konto nötig).
2. Angeben: Link zum Repository, Paketname `de.chrisdesigns.wurzelwerk`, Lizenz MIT, dass Releases mit APK auf GitHub liegen und der Build reproduzierbar ist.
3. IzzyOnDroid holt neue Versionen danach automatisch aus den GitHub-Releases.

## F-Droid (offizielles Repository)

1. Auf GitLab das Projekt https://gitlab.com/fdroid/fdroiddata forken.
2. Im Fork die Datei `metadata/de.chrisdesigns.wurzelwerk.yml` mit dem Inhalt aus diesem Ordner anlegen.
3. Einen Merge Request mit der Vorlage „App inclusion“ öffnen und die Checkliste ausfüllen. Hinweisen auf: reproduzierbarer Build mit Entwickler-Signatur (`Binaries` und `AllowedAPKSigningKeys` sind eingetragen).
4. Die F-Droid-Prüfer melden sich im Merge Request, falls etwas fehlt (z. B. ein Hinweis wie „NonFreeNet“, weil die App Warnungen von warnung.bund.de abruft).

## Neue Versionen

`versionName` und `versionCode` erhöhen, Changelog anlegen, pushen – den Rest erledigen CI, IzzyOnDroid und F-Droid (Update-Prüfung über Git-Tags) automatisch.
