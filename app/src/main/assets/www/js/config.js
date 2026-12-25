// Zentrale Einstellungen der App. Hier Name, Impressum und Unterstützungslinks pflegen.
export const APP = {
  name: 'Wurzelwerk',
  version: '0.10.0', // immer gleich versionName in app/build.gradle.kts
  // Pflichtangaben nach § 5 DDG – vor der Veröffentlichung vervollständigen
  impressum: 'Christoph Fischer\nEin Projekt von chrisdesigns.de\nIm Oberdorf 20\n35325 Mücke',
  email: 'wurzelwerk@chrisdesigns.de',
  // Links eintragen, sobald die Konten eingerichtet sind (leer = ausgeblendet)
  // Website der App; auch der Link für „App weiterempfehlen“ (dort stehen alle Download-Wege)
  website: 'https://wurzelwerk-app.de',
  shareUrl: 'https://wurzelwerk-app.de',
  // Web-App für iPhone und Browser; Ziel für geteilte Listen
  webUrl: 'https://app.wurzelwerk-app.de/',
  support: [
    { label: 'Liberapay', url: '' },
    { label: 'PayPal', url: '' },
  ],
};
