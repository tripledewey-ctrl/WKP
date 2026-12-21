/* Infos & Ergebnisse: wichtigste Seiten für Leichtathletik in Wiesbaden, Hessen und Deutschland.
   Stand der Recherche: 21.12.2026. Termine ohne Gewähr, immer die verlinkte Ausschreibung prüfen. */
'use strict';

const INFO_STAND = '21.12.2026';

const EBENEN = {
  wiesbaden: { name: 'Wiesbaden', text: 'Kreis-Ebene: Kreismeisterschaften, Kinderleichtathletik, Sportfeste vor Ort.' },
  hessen: { name: 'Hessen', text: 'Hessischer Leichtathletik-Verband (HLV): Hessische Meisterschaften, Bestenlisten, Meldungen.' },
  deutschland: { name: 'Deutschland', text: 'Deutscher Leichtathletik-Verband (DLV): Deutsche Meisterschaften, Ergebnisse, Bestenlisten.' },
  jugend: { name: 'DLV-Jugend', text: 'Was für U16, U18 und U20 wichtig ist: Regeln, Nominierung, Jugend-Bestenlisten.' }
};

/* wofuer = Kurzanalyse: was man dort findet und wann man es braucht */
const QUELLEN = [
  // Wiesbaden
  { ebene: 'wiesbaden', titel: 'HLV-Kreis Wiesbaden', url: 'https://wiesbaden.hlv.de', art: 'Termine & Ergebnisse',
    wofuer: 'Seite des Kreises im HLV. Hier stehen Ausschreibungen und Ergebnislisten (PDF) der Wiesbadener Kreisveranstaltungen, z. B. Kreis-Halle und Kinderleichtathletik (KiLa) im März.' },
  { ebene: 'wiesbaden', titel: 'LADV: Kreis Wiesbaden / Rheingau-Taunus', url: 'https://ladv.de/hessen/kreis/wiesbaden-rheingau-taunus', art: 'Meldung',
    wofuer: 'Online-Meldung und Ausschreibungen für Veranstaltungen im Kreis. Wiesbaden und Rheingau-Taunus richten Kreismeisterschaften teils gemeinsam aus (z. B. Kreis-Mehrkampf in Bad Schwalbach).' },
  { ebene: 'wiesbaden', titel: 'HLV-Kreis Rheingau-Taunus', url: 'https://rheingau-taunus.hlv.de', art: 'Termine & Ergebnisse',
    wofuer: 'Nachbarkreis mit gemeinsamen Ausschreibungen (Kreis-Einzel im Mai, Kreis-Mehrkampf im September, KiLa Wiesbaden).' },
  { ebene: 'wiesbaden', titel: 'Abendsportfest Wiesbaden', url: 'https://www.wiesbaden.de/en/leben-in-wiesbaden/sport/sportveranstaltungen/abendsportfest', art: 'Sportfest',
    wofuer: 'Jährlich im Mai im Helmut-Schön-Sportpark, Ausrichter TV Waldstraße und Wiesbadener Athletik-Club. U12 bis U20: Sprint, 400 m, 800/1500 m, Hoch, Kugel.' },
  // Hessen
  { ebene: 'hessen', titel: 'HLV – Hessischer Leichtathletik-Verband', url: 'https://www.hlv.de', art: 'Verband',
    wofuer: 'Ausschreibungen der Hessischen Meisterschaften (PDF), Meldelisten Hessen für DMs, Hessische Bestenlisten, Kaderinfos.' },
  { ebene: 'hessen', titel: 'HLV-Terminplan 2027 (PDF)', url: 'https://www.hlv.de/fileadmin/HLV/Dokumente_und_Formulare/03_Wettkampfsport/05_HLV_Termine/2027/RTP-2027.pdf', art: 'Termine',
    wofuer: 'Rahmenterminplan mit allen Hessischen und Deutschen Meisterschaften 2027. Grundlage für die Saisonplanung.' },
  { ebene: 'hessen', titel: 'LADV Hessen: Ausschreibungen', url: 'https://ladv.de/hessen/ausschreibungen', art: 'Meldung',
    wofuer: 'Das Meldeportal: Vereine melden hier ihre Athleten online. Meldeschluss steht in jeder Ausschreibung.' },
  { ebene: 'hessen', titel: 'LADV Hessen: Ergebnisse', url: 'https://ladv.de/hessen/ergebnisse', art: 'Ergebnisse',
    wofuer: 'Ergebnislisten hessischer Veranstaltungen, nach Monat sortiert.' },
  { ebene: 'hessen', titel: 'LADV Hessen: Kreismeisterschaften', url: 'https://ladv.de/hessen/meisterschaften/kreis/ausschreibungen', art: 'Meldung',
    wofuer: 'Alle Kreismeisterschaften in Hessen auf einen Blick.' },
  { ebene: 'hessen', titel: 'LA.net 2', url: 'https://www.lanet2.de', art: 'Meldung',
    wofuer: 'Zweites Meldesystem neben LADV. Manche Veranstalter nehmen Meldungen nur hier an, die Ausschreibung sagt welches.' },
  // Deutschland
  { ebene: 'deutschland', titel: 'DLV: Deutsche Meisterschaften', url: 'https://www.leichtathletik.de/wettkaempfe/termine/deutsche-meisterschaften', art: 'Termine',
    wofuer: 'Offizielle Termine und Orte aller DMs mit Ausschreibung, Zeitplan, Teilnehmerlisten und Live-Ergebnissen.' },
  { ebene: 'deutschland', titel: 'DLV: Wettkampf-Kalender', url: 'https://www.leichtathletik.de/wettkaempfe/termine/wettkampf-kalender', art: 'Termine',
    wofuer: 'Alle Veranstaltungen in Deutschland vom Vereinssportfest bis zur DM. Filter nach Landesverband, Disziplin und Altersklasse.' },
  { ebene: 'deutschland', titel: 'DLV: Ergebnisse', url: 'https://www.leichtathletik.de/wettkaempfe/ergebnisse', art: 'Ergebnisse',
    wofuer: 'Ergebnisdienst für Deutschland, oft mit Live-Ergebnissen. Filter nach Landesverband und Altersklasse.' },
  { ebene: 'deutschland', titel: 'DLV: Ergebnisse nationaler Wettkämpfe', url: 'https://ergebnisse.leichtathletik.de/Competitions/CurrentPast', art: 'Ergebnisse',
    wofuer: 'Live- und Endergebnisse der großen nationalen Wettkämpfe (DMs) direkt aus der Wettkampfsoftware.' },
  { ebene: 'deutschland', titel: 'DLV-Bestenliste', url: 'https://bestenliste.leichtathletik.de', art: 'Bestenliste',
    wofuer: 'Deutsche Bestenlisten nach Disziplin und Altersklasse. Zeigt, wo eigene Leistungen bundesweit stehen.' },
  { ebene: 'deutschland', titel: 'LADV: Ergebnisse bundesweit', url: 'https://ladv.de/ergebnisse', art: 'Ergebnisse',
    wofuer: 'Neue Ergebnisse aus allen Landesverbänden, die LADV nutzen.' },
  { ebene: 'deutschland', titel: 'LADV: Ausschreibungs-Suche', url: 'https://ladv.de/ausschreibung/suche', art: 'Meldung',
    wofuer: 'Sportfeste in ganz Deutschland suchen, z. B. zum Nachholen einer Norm.' },
  { ebene: 'deutschland', titel: 'LADV: Leistungsdatenbank & Athletenprofil', url: 'https://ladv.de/leistungsdatenbank', art: 'Ergebnisse',
    wofuer: 'Alle in LADV erfassten Leistungen einer Person. Gut zum Nachschlagen von Bestleistungen.' },
  { ebene: 'deutschland', titel: 'LADV: Mehrkampfrechner', url: 'https://ladv.de/mehrkampfrechner', art: 'Werkzeug',
    wofuer: 'Rechnet Leistungen in Mehrkampfpunkte um.' },
  // DLV-Jugend
  { ebene: 'jugend', titel: 'Deutsche Leichtathletik-Jugend', url: 'https://www.leichtathletik.de/leichtathletik-fuer-alle/deutsche-leichtathletik-jugend', art: 'Verband',
    wofuer: 'Jugendorganisation im DLV: Jugendwettbewerbe, Team-DM U16/U20, Angebote für Nachwuchs und Trainer.' },
  { ebene: 'jugend', titel: 'DM-Ausschreibungsbestimmungen (PDF)', url: 'https://www.leichtathletik.de/fileadmin/user_upload/002_Wettkaempfe/06_Service/01_Regeln-Bestimmungen/2026_Allgemeine_Ausschreibungsbestimmungen_Deutsche_Meisterschaften.pdf', art: 'Regeln',
    wofuer: 'Allgemeine Regeln für alle DMs: Startrecht, Meldung über den Verein, Teilnahmeberechtigung. Fassung 2026, die 2027er folgt.' },
  { ebene: 'jugend', titel: 'DLV: Regeln & Bestimmungen', url: 'https://www.leichtathletik.de/wettkaempfe/service/regeln-bestimmungen', art: 'Regeln',
    wofuer: 'Wettkampfregeln, Altersklassen, Gerätegewichte und Hürdenhöhen je Altersklasse.' },
  { ebene: 'jugend', titel: 'DLV-Nominierungsrichtlinien 2027', url: 'https://www.leichtathletik.de/aktuelles/news/news-detail/82608-dlv-beschliesst-nominierungsrichtlinien-fuer-2027', art: 'Regeln',
    wofuer: 'Normen und Kriterien für internationale Nachwuchs-Meisterschaften (U18-EM, U20-EM, EYOF 2027).' },
  { ebene: 'jugend', titel: 'DLV-Bestenliste Jugend', url: 'https://bestenliste.leichtathletik.de', art: 'Bestenliste',
    wofuer: 'Jugend-Bestenlisten (U16, U18, U20). Wichtig, um Chancen bei einer DM einzuschätzen.' }
];

/* Meisterschaften 2027. ak: für welche Altersgruppen relevant. Quellen: leichtathletik.de (DM), HLV-Rahmenterminplan 2027 (HM). */
const MEISTERSCHAFTEN = [
  // Hessen
  { ebene: 'hessen', von: '2027-01-23', bis: '2027-01-24', titel: 'Hessische Hallenmeisterschaften Jugend U20/U16', ort: 'Frankfurt-Kalbach', ak: ['U16', 'U20'], halle: true },
  { ebene: 'hessen', von: '2027-01-30', bis: '2027-01-31', titel: 'Hessische Hallenmeisterschaften Aktive/Jugend U18', ort: 'Frankfurt-Kalbach', ak: ['U18', 'Aktive'], halle: true },
  { ebene: 'hessen', von: '2027-02-21', titel: 'Hessische Hallenmeisterschaften Masters', ort: 'Stadtallendorf', ak: ['Senioren'], halle: true },
  { ebene: 'hessen', von: '2027-04-11', titel: 'Hessische Meisterschaften Langstrecke', ort: 'Stadtallendorf', ak: ['U18', 'U20', 'Aktive'] },
  { ebene: 'hessen', von: '2027-05-08', bis: '2027-05-09', titel: 'Hessische Meisterschaften Block U14/U16', ort: 'Fulda', ak: ['U14', 'U16'] },
  { ebene: 'hessen', von: '2027-05-22', bis: '2027-05-23', titel: 'Hessische Meisterschaften Aktive und Jugend U18', ort: 'Gelnhausen', ak: ['U18', 'Aktive'] },
  { ebene: 'hessen', von: '2027-05-29', bis: '2027-05-30', titel: 'Hessische Meisterschaften Jugend U20/U16', ort: 'Darmstadt', ak: ['U16', 'U20'] },
  { ebene: 'hessen', von: '2027-06-05', bis: '2027-06-06', titel: 'Hessische Hammerwurf-Meisterschaften', ort: 'Selters', ak: ['U16', 'U18', 'U20', 'Aktive'] },
  { ebene: 'hessen', von: '2027-06-16', titel: 'Hessische Meisterschaften Hindernis', ort: 'Marburg', ak: ['U18', 'U20', 'Aktive'] },
  { ebene: 'hessen', von: '2027-08-21', titel: 'Hessische Staffelmeisterschaften', ort: 'Marburg', ak: ['U14', 'U16', 'U18', 'U20', 'Aktive'] },
  { ebene: 'hessen', von: '2027-09-04', titel: 'Hessische DJMM U14 (Mannschaft)', ort: 'Hünfeld', ak: ['U14'] },
  { ebene: 'hessen', von: '2027-11-13', titel: 'Hessische Crossmeisterschaften', ort: 'n. n.', ak: ['U14', 'U16', 'U18', 'U20', 'Aktive'] },
  // Deutschland
  { ebene: 'deutschland', von: '2027-01-30', bis: '2027-01-31', titel: 'DM Halle Mehrkampf und Bahngehen', ort: 'Hamburg', ak: ['U18', 'U20', 'Aktive'], halle: true },
  { ebene: 'deutschland', von: '2027-02-19', bis: '2027-02-21', titel: 'DM Halle Männer/Frauen', ort: 'Dortmund', ak: ['Aktive'], halle: true },
  { ebene: 'deutschland', von: '2027-02-26', bis: '2027-02-28', titel: 'DM Halle U20 & DM Winterwurf', ort: 'Halle (Saale)', ak: ['U18', 'U20'], halle: true },
  { ebene: 'deutschland', von: '2027-05-01', titel: 'DM Langstrecke', ort: 'Wassenberg', ak: ['Aktive'] },
  { ebene: 'deutschland', von: '2027-05-02', titel: 'DM Langstaffeln', ort: 'Wassenberg', ak: ['U20', 'U23', 'Aktive'] },
  { ebene: 'deutschland', von: '2027-07-02', bis: '2027-07-04', titel: 'DM U18/U20', ort: 'Rostock', ak: ['U18', 'U20'] },
  { ebene: 'deutschland', von: '2027-07-09', bis: '2027-07-11', titel: 'DM U16/U23', ort: 'Koblenz', ak: ['U16', 'U23'] },
  { ebene: 'deutschland', von: '2027-07-31', bis: '2027-08-01', titel: 'DM Männer/Frauen', ort: 'n. n.', ak: ['Aktive'] },
  { ebene: 'deutschland', von: '2027-08-27', bis: '2027-08-29', titel: 'DM Mehrkampf (U16 bis U23 und Aktive)', ort: 'Hannover', ak: ['U16', 'U18', 'U20', 'U23', 'Aktive'] },
  { ebene: 'deutschland', von: '2027-09-11', bis: '2027-09-12', titel: 'Team-DM U16/U20 (DJMM)', ort: 'Lingen', ak: ['U16', 'U18', 'U20'] },
  { ebene: 'deutschland', von: '2027-11-28', titel: 'DM Cross', ort: 'Rosche', ak: ['U18', 'U20', 'Aktive'] }
];
