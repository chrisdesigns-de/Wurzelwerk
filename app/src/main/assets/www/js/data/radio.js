// Notfallradio: Welche Sender bei Gefahr Durchsagen bringen und auf welchen UKW-Frequenzen.
// Bei Großschadenslagen senden die Landesrundfunkanstalten Warnungen und Hinweise der Behörden.
// Frequenzlisten: Wikipedia (Stand Dezember 2026), ohne Gewähr – vor Ort per Sendersuchlauf prüfen.

export const RADIO_STAND = 'Dezember 2026';

// Schlüssel = Landesschlüssel (erste zwei Stellen des Kreisschlüssels)
export const LAENDER = {
  '01': 'Schleswig-Holstein', '02': 'Hamburg', '03': 'Niedersachsen', '04': 'Bremen',
  '05': 'Nordrhein-Westfalen', '06': 'Hessen', '07': 'Rheinland-Pfalz', '08': 'Baden-Württemberg',
  '09': 'Bayern', '10': 'Saarland', '11': 'Berlin', '12': 'Brandenburg',
  '13': 'Mecklenburg-Vorpommern', '14': 'Sachsen', '15': 'Sachsen-Anhalt', '16': 'Thüringen',
};

// Sender je Land. freq: [Standort bzw. Gebiet, MHz]
export const RADIO = {
  '01': { anstalt: 'NDR', web: 'https://www.ndr.de', programme: ['NDR 1 Welle Nord'] },
  '02': { anstalt: 'NDR', web: 'https://www.ndr.de', programme: ['NDR 90,3'], hinweis: 'NDR 90,3 sendet in Hamburg auf 90,3 MHz.', freq: { 'NDR 90,3': [['Hamburg', '90,3']] } },
  '03': {
    anstalt: 'NDR', web: 'https://www.ndr.de', programme: ['NDR 1 Niedersachsen'],
    freq: {
      'NDR 1 Niedersachsen': [
        ['Alfeld (Wahrberg)', '87,8'], ['Goslar (Sudmerberg)', '88,2'], ['Hann. Münden (Kattenbühl)', '88,2'],
        ['Göttingen (Nikolausberg)', '88,5'], ['Bad Pyrmont (Hamberg)', '88,6'], ['Wolfsburg', '90,4'],
        ['Hannover (Hemmingen)', '90,9'], ['Steinkimmen', '91,1'], ['Dannenberg (Zernien)', '91,2'],
        ['Visselhövede', '91,8'], ['Osnabrück (Engter)', '92,4'], ['Holzminden (Stahle)', '92,7'],
        ['Lingen (Damaschke)', '92,8'], ['Aurich (Popens)', '95,8'], ['Bremerhaven (Schiffdorf)', '96,0'],
        ['Harz-West (Torfhaus)', '98,0'], ['Stadthagen (Bückeberg)', '100,8'], ['Rosengarten', '103,2'],
        ['Cuxhaven (Altenwalde)', '105,4'],
      ],
    },
  },
  '04': { anstalt: 'Radio Bremen', web: 'https://www.radiobremen.de', programme: ['Bremen Eins'] },
  '05': {
    anstalt: 'WDR', web: 'https://www1.wdr.de', programme: ['WDR 2'],
    freq: {
      'WDR 2': [
        ['Aachen/Euregio', '100,8'], ['Arnsberg', '99,4'], ['Bad Oeynhausen', '99,1'], ['Bonn/Kölner Bucht', '100,4'],
        ['Köln', '98,6'], ['Dortmund', '87,8'], ['Eifel', '101,0'], ['Erftkreis', '88,4'], ['Höxter', '96,4'],
        ['Ibbenbüren', '96,0'], ['Kleve', '93,3'], ['Lübbecke', '96,0'], ['Märkischer Kreis/Olpe', '93,5'],
        ['Monschau', '94,2'], ['Münsterland', '94,1'], ['Oberbergischer Kreis', '91,8'], ['Ostwestfalen', '93,2'],
        ['Remscheid', '95,7'], ['Rheinisch-Bergischer Kreis', '100,4'], ['Rhein-Ruhr', '99,2'], ['Sauerland', '102,1'],
        ['Schmallenberg', '93,8'], ['Siegen', '97,1'], ['Siegerland', '101,8'], ['Warburg', '91,8'],
        ['Wittgensteiner Land', '92,3'], ['Wuppertal', '99,8'],
      ],
    },
  },
  '06': {
    anstalt: 'hr', web: 'https://www.hr.de', programme: ['hr1', 'hr4', 'hr3', 'hr-iNFO'],
    hinweis: 'hr4 hat Regionalfenster für Nord-, Mittel-, Ost- und Südhessen sowie Rhein-Main.',
    freq: {
      hr1: [
        ['Bad Hersfeld', '88,9'], ['Mittelhessen', '91,0'], ['Darmstadt/Rhein-Neckar', '90,6'],
        ['Frankfurt/Rhein-Main', '94,4'], ['Fulda/Osthessen', '104,8'], ['Kassel/Nordhessen', '99,0'],
        ['Kassel Stadt', '94,3'], ['Michelstadt', '88,1'], ['Wiesbaden', '98,3'],
      ],
      hr4: [['Großer Feldberg (Rhein-Main)', '102,5'], ['Hoher Meißner (Nordosthessen)', '101,7'], ['Rimberg (Nordosthessen)', '91,9']],
    },
  },
  '07': { anstalt: 'SWR', web: 'https://www.swr.de', programme: ['SWR1 Rheinland-Pfalz', 'SWR4 Rheinland-Pfalz'] },
  '08': { anstalt: 'SWR', web: 'https://www.swr.de', programme: ['SWR1 Baden-Württemberg', 'SWR4 Baden-Württemberg'] },
  '09': { anstalt: 'BR', web: 'https://www.br.de', programme: ['Bayern 1', 'BR24'] },
  '10': { anstalt: 'SR', web: 'https://www.sr.de', programme: ['SR 3 Saarlandwelle', 'SR 1'] },
  '11': { anstalt: 'rbb', web: 'https://www.rbb-online.de', programme: ['rbb88.8', 'rbb24 Inforadio'] },
  '12': { anstalt: 'rbb', web: 'https://www.rbb-online.de', programme: ['Antenne Brandenburg', 'rbb24 Inforadio'] },
  '13': { anstalt: 'NDR', web: 'https://www.ndr.de', programme: ['NDR 1 Radio MV'] },
  '14': { anstalt: 'MDR', web: 'https://www.mdr.de', programme: ['MDR Sachsen'] },
  '15': {
    anstalt: 'MDR', web: 'https://www.mdr.de', programme: ['MDR Sachsen-Anhalt'],
    freq: {
      'MDR Sachsen-Anhalt': [
        ['Wittenberg', '88,1'], ['Berga', '91,1'], ['Naumburg', '92,3'], ['Hergisdorf', '92,9'], ['Brocken', '94,6'],
        ['Dequede', '94,9'], ['Magdeburg', '96,1'], ['Halle', '100,8'], ['Sangerhausen', '101,1'], ['Leipzig', '106,5'],
      ],
    },
  },
  '16': { anstalt: 'MDR', web: 'https://www.mdr.de', programme: ['MDR Thüringen'] },
};
