/* Stammdaten: Disziplinen, Altersklassen, Demo-Team */
'use strict';

const DISZIPLINEN = {
  'Sprint': ['50 m', '60 m', '75 m', '100 m', '150 m', '200 m', '300 m', '400 m'],
  'Hürden': ['60 m Hürden', '80 m Hürden', '100 m Hürden', '110 m Hürden', '300 m Hürden', '400 m Hürden'],
  'Lauf': ['800 m', '1000 m', '1500 m', '2000 m', '3000 m', '5000 m', '10000 m', '2000 m Hindernis', '3000 m Hindernis'],
  'Sprung': ['Hochsprung', 'Weitsprung', 'Dreisprung', 'Mehrfachsprung', 'Stabhochsprung'],
  'Wurf': ['Ballwurf', 'Kugelstoß', 'Diskuswurf', 'Speerwurf', 'Hammerwurf'],
  'Mehrkampf': ['Dreikampf', 'Vierkampf', 'Fünfkampf', 'Siebenkampf', 'Zehnkampf'],
  'Gehen': ['3000 m Gehen', '5000 m Gehen']
};

const STAFFELN = [
  { name: '4×50 m', legs: 4 },
  { name: '4×75 m', legs: 4 },
  { name: '4×100 m', legs: 4 },
  { name: '4×200 m', legs: 4 },
  { name: '4×400 m', legs: 4 },
  { name: '3×800 m', legs: 3 },
  { name: '3×1000 m', legs: 3 },
  { name: 'Schwedenstaffel', legs: 4 },
  { name: '4×400 m Mixed', legs: 4 }
];

/* Altersklasse nach DLV: entscheidend ist das Alter, das im Wettkampfjahr erreicht wird. */
function altersklasse(jahrgang, geschlecht, jahr) {
  const alter = jahr - jahrgang;
  const g = geschlecht === 'w' ? 'W' : 'M';
  if (alter < 14) {
    const u = alter < 8 ? 8 : alter < 10 ? 10 : alter < 12 ? 12 : 14;
    return { kurz: `${g}K U${u}`, gruppe: `U${u}`, einzel: `${g}${alter}` };
  }
  if (alter < 20) {
    const u = alter < 16 ? 16 : alter < 18 ? 18 : 20;
    return { kurz: `${g}J U${u}`, gruppe: `U${u}`, einzel: u === 16 ? `${g}${alter}` : `${g}J U${u}` };
  }
  if (alter < 23) return { kurz: `${g} U23`, gruppe: 'U23', einzel: `${g} U23` };
  const aktiv = g === 'W' ? 'Frauen' : 'Männer';
  if (alter < 30) return { kurz: aktiv, gruppe: 'Aktive', einzel: aktiv };
  const m = Math.floor(alter / 5) * 5;
  return { kurz: `${g}${m}`, gruppe: 'Senioren', einzel: `${g}${m}` };
}

function demoDaten() {
  const tag = (d, h = '10:00') => {
    const x = new Date(); x.setDate(x.getDate() + d);
    return { date: x.toISOString().slice(0, 10), time: h };
  };
  // Jahrgänge so wählen, dass die Altersklassen zu den Demo-Wettkämpfen passen
  const jahr = Number(tag(20).date.slice(0, 4));
  // [id, Name, Jahrgang, Geschlecht, Rolle, Trainingsgruppe, Zugangscode, Verein (sonst wlv)]. Alle Personen, Leistungen und Teamtermine sind erfunden,
  // die Nachnamen absichtlich als Beispiel erkennbar. Keine echten Namen, Leistungen oder Wappen eintragen.
  const members = [
    ['m1', 'Lena Beispiel', jahr - 15, 'w', 'athlet', 'Sprint', 'LENA15'],
    ['m2', 'Mia Muster', jahr - 15, 'w', 'athlet', 'Sprint', 'MIA15'],
    ['m3', 'Emma Probe', jahr - 14, 'w', 'athlet', 'Sprint', 'EMMA14', 'tvw'],
    ['m4', 'Hannah Demo', jahr - 15, 'w', 'athlet', 'Lauf', 'HANNAH15'],
    ['m5', 'Sophie Test', jahr - 14, 'w', 'athlet', 'Lauf', 'SOPHIE14', 'tvw'],
    ['m6', 'Jonas Beispiel', jahr - 16, 'm', 'athlet', 'Sprint', 'JONAS16'],
    ['m7', 'Paul Muster', jahr - 17, 'm', 'athlet', 'Wurf', 'PAUL17'],
    ['m8', 'Leon Probe', jahr - 16, 'm', 'athlet', 'Sprint', 'LEON16'],
    ['m9', 'Ben Demo', jahr - 17, 'm', 'athlet', 'Wurf', 'BEN17', 'tvw'],
    ['m10', 'Finn Test', jahr - 16, 'm', 'athlet', 'Lauf', 'FINN16', 'lco'],
    ['m11', 'Noah Beispiel', jahr - 13, 'm', 'athlet', 'Sprint', 'NOAH13'],
    ['m12', 'Clara Muster', jahr - 12, 'w', 'athlet', 'Lauf', 'CLARA12'],
    ['t1', 'Sabine Muster', jahr - 44, 'w', 'admin', '', 'ADMIN'],
    ['t2', 'Michael Beispiel', jahr - 51, 'm', 'trainer', '', 'TRAINER'],
    ['m13', 'Nils Muster', jahr - 14, 'm', 'athlet', 'Sprung', 'NILS14'],
    ['m14', 'Tim Probe', jahr - 15, 'm', 'athlet', 'Sprung', 'TIM15'],
    ['t3', 'Ninja Beispiel', jahr - 39, 'w', 'trainer', '', 'NINJA']
  ].map(([id, name, jahrgang, geschlecht, rolle, gruppe, code, verein = 'wlv']) => ({ id, name, jahrgang, geschlecht, rolle, gruppe, code, verein }));
  Object.assign(members.find(m => m.id === 'm13'), { betreuer: 't3', disziplinen: ['Weitsprung', 'Mehrfachsprung'] });
  Object.assign(members.find(m => m.id === 'm14'), { betreuer: 't3', disziplinen: ['Weitsprung', 'Dreisprung', 'Mehrfachsprung'] });

  const e1 = { id: 'e1', typ: 'wettkampf', titel: 'Kreismeisterschaften Halle', ort: 'Leichtathletikhalle Kreisstadt',
    ...tag(12, '09:30'), meldeschluss: tag(4).date, maxDisziplinen: 3,
    disziplinen: ['60 m', '60 m Hürden', 'Weitsprung', 'Mehrfachsprung', 'Hochsprung', 'Kugelstoß', '800 m'],
    info: 'Startpass mitbringen! Abfahrt 7:45 Uhr am Vereinsheim. Startgebühr 5 € pro Disziplin.' };
  const e2 = { id: 'e2', typ: 'wettkampf', titel: 'Regionsmeisterschaften Staffeln', ort: 'Stadion am See',
    ...tag(26, '13:00'), meldeschluss: tag(15).date, maxDisziplinen: 2,
    disziplinen: ['4×100 m', '3×800 m', '4×400 m', '100 m', '400 m'],
    info: 'Staffeltraining dienstags 18 Uhr. Einheitliche Vereinskleidung.' };
  const e3 = { id: 'e3', typ: 'training', titel: 'Training Sprint & Sprung', ort: 'Sportplatz', ...tag(2, '17:30'),
    meldeschluss: '', maxDisziplinen: 0, disziplinen: [], info: 'Spikes mitbringen.' };
  const e4 = { id: 'e4', typ: 'wettkampf', titel: 'Werfertag', ort: 'Wurfanlage Nord', ...tag(-1, '10:00'),
    meldeschluss: tag(-8).date, maxDisziplinen: 2, disziplinen: ['Kugelstoß', 'Diskuswurf', 'Speerwurf'],
    info: 'Ergebnisse folgen.' };

  return {
    version: 1,
    vereine: VEREINE_START.map(v => ({ ...v })),
    stg: [{ id: 'g1', name: 'StG Demo', vereine: ['wlv', 'tvw'], klassen: ['w14', 'm18'] }],
    team: { name: 'WKP Demo-Team', verein: 'wlv', saisonJahr: jahr, demo: true, staffelpartnerSichtbar: false },
    currentUser: null,
    members,
    events: [e1, e2, e3, e4],
    antworten: {
      e1: { m1: 'ja', m2: 'ja', m3: 'vielleicht', m4: 'ja', m5: 'nein', m6: 'ja', m7: 'ja', m8: 'ja', m13: 'ja' },
      e2: { m1: 'ja', m2: 'ja', m3: 'ja', m4: 'ja', m5: 'ja', m6: 'ja', m7: 'ja', m8: 'ja', m9: 'ja', m10: 'vielleicht' },
      e3: { m1: 'ja', m6: 'ja', m11: 'ja', m12: 'nein' },
      e4: { m7: 'ja', m9: 'ja' }
    },
    meldungen: {
      e1: { m1: [{ d: '60 m', best: '8,12' }, { d: 'Weitsprung', best: '5,10' }], m2: [{ d: '60 m Hürden', best: '9,45' }],
        m4: [{ d: '800 m', best: '2:31,8' }], m6: [{ d: '60 m', best: '7,61' }, { d: 'Kugelstoß', best: '11,20' }],
        m13: [{ d: 'Weitsprung', best: '4,62' }, { d: 'Mehrfachsprung', best: '14,35' }] },
      e2: { m1: [{ d: '100 m', best: '12,95' }], m7: [{ d: '400 m', best: '53,40' }] },
      e4: { m7: [{ d: 'Diskuswurf', best: '32,10', ergebnis: '33,45', platz: '2' }], m9: [{ d: 'Kugelstoß', best: '12,05', ergebnis: '11,87', platz: '4' }] }
    },
    staffeln: {
      e2: [
        { id: 's1', disziplin: '4×100 m', klasse: 'WJ U16', name: 'Staffel I', laeufer: ['m4', 'm1', 'm2', 'm3'], ersatz: ['m5'] },
        { id: 's2', disziplin: '4×100 m', klasse: 'MJ U18', name: 'Staffel I', laeufer: ['m6', 'm8', '', 'm7'], ersatz: [] }
      ]
    },
    vormerkungen: { m13: ['2027-01-23|Hessische Hallenmeisterschaften Jugend U20/U16'],
      // fertiger Jahresplan bis zur DM U16
      m14: ['2027-01-23|Hessische Hallenmeisterschaften Jugend U20/U16', '2027-05-08|Hessische Meisterschaften Block U14/U16',
        '2027-05-29|Hessische Meisterschaften Jugend U20/U16', '2027-06-26|SDM Aktive/U16', '2027-07-09|DM U16/U23'] },
    kommentare: {
      e1: [{ von: 't1', text: 'Bitte bis Meldeschluss eintragen, danach melde ich gesammelt beim Kreis.', ts: Date.now() - 86400000 },
        { von: 'm1', text: 'Kann ich statt Weitsprung auch Hochsprung machen?', ts: Date.now() - 3600000 }]
    }
  };
}
