# Wurzelwerk in F-Droid veröffentlichen

## Wann

F-Droid nimmt Apps in der Regel erst nach **drei Monaten aktiver Entwicklung** auf. Das Repository besteht seit dem 12.12.2026, der Merge Request ist also ab etwa **12.03.2027** sinnvoll. Früher geht es nur, wenn die App nachweislich Nutzer hat (z. B. Installationen über Google Play).

**IzzyOnDroid** kommt nicht infrage: Die Aufnahmeregeln lehnen Apps ab, deren Code ganz oder teilweise mit generativer KI erstellt wurde.

## Was schon vorbereitet ist

- Reproduzierbarer Build: Die CI baut jede Version ein zweites Mal aus einem anderen Ordner und vergleicht mit `apksigcopier compare`.
- Feste Versionsnummern in `app/build.gradle.kts` und passende Git-Tags (`v<versionName>`).
- Store-Texte, Icon, Feature-Grafik, Screenshots und Changelogs in `fastlane/metadata/android/` (Deutsch und Englisch).
- Signatur-Fingerabdruck (SHA-256): `15b91c4b7319ae263e972febd42c963e228a9956a1eb72008b3199a29d448075`
- Metadaten-Datei für fdroiddata: `de.chrisdesigns.wurzelwerk.yml` in diesem Ordner (aktuelle Version, Anti-Feature `NonFreeNet` für warnung.bund.de).

## Ablauf

1. Konto auf gitlab.com anlegen.
2. https://gitlab.com/fdroid/fdroiddata forken (Fork öffentlich lassen).
3. Im Fork einen Branch `wurzelwerk` anlegen und `metadata/de.chrisdesigns.wurzelwerk.yml` mit dem Inhalt aus diesem Ordner hinzufügen. Vorher `versionName`, `versionCode`, `commit` und `CurrentVersion…` auf das neueste Release setzen.
4. Merge Request mit dem Titel **„New app: Wurzelwerk“** und der Vorlage „App inclusion“ öffnen, Checkliste ausfüllen.
5. Die Pipeline (Lint, Build) abwarten und Rückfragen der Prüfer im Merge Request beantworten.
6. Nach dem Merge erscheint die App mit dem nächsten Build-Durchlauf. Neue Versionen erkennt F-Droid danach automatisch an den Git-Tags.

Ausführliche Anleitung: Claude Doc „Wurzelwerk in F-Droid veröffentlichen“.
