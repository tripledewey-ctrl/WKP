/* Kalender: Monatsansicht, Kalenderdatei (ICS) und Suche nach Wettkämpfen in der Nähe.
   Der obere Teil sind reine Funktionen ohne Zugriff auf die Oberfläche (siehe test/kalender.test.js). */
'use strict';

/* Ungefähre Ortsmitten [Breite, Länge]. Reicht für die Umkreissuche per Luftlinie, ganz ohne Kartendienst. */
const ORTE = {
  'Aalen': [48.84, 10.09], 'Augsburg': [48.37, 10.90], 'Berlin': [52.52, 13.40], 'Bernhausen': [48.68, 9.22], 'Biberach': [48.10, 9.79],
  'Bietigheim-Bissingen': [48.96, 9.13], 'Böblingen': [48.69, 9.01], 'Bremen': [53.08, 8.80], 'Darmstadt': [49.87, 8.65], 'Donaueschingen': [47.95, 8.50],
  'Dortmund': [51.51, 7.47], 'Dresden': [51.05, 13.74], 'Düsseldorf': [51.23, 6.77], 'Erding': [48.31, 11.91], 'Erfurt': [50.98, 11.03], 'Essen': [51.46, 7.01],
  'Esslingen': [48.74, 9.31], 'Frankfurt': [50.11, 8.68], 'Freiburg': [48.00, 7.85], 'Freudenstadt': [48.46, 8.41], 'Friedrichshafen': [47.65, 9.48],
  'Fulda': [50.55, 9.68], 'Gelnhausen': [50.20, 9.19], 'Göppingen': [48.70, 9.65], 'Halle (Saale)': [51.48, 11.97], 'Hamburg': [53.55, 9.99], 'Hannover': [52.37, 9.73],
  'Heidelberg': [49.40, 8.69], 'Heidenheim': [48.68, 10.15], 'Heilbronn': [49.14, 9.22], 'Hünfeld': [50.67, 9.77], 'Karlsruhe': [49.01, 8.40], 'Kassel': [51.31, 9.49],
  'Kiel': [54.32, 10.13], 'Koblenz': [50.36, 7.59], 'Köln': [50.94, 6.96], 'Konstanz': [47.66, 9.18], 'Leipzig': [51.34, 12.37], 'Lingen': [52.52, 7.32],
  'Ludwigsburg': [48.90, 9.19], 'Magdeburg': [52.13, 11.63], 'Mainz': [50.00, 8.27], 'Mannheim': [49.49, 8.47], 'Marburg': [50.81, 8.77], 'Mössingen': [48.41, 9.06],
  'München': [48.14, 11.58], 'Münster': [51.96, 7.63], 'Nürnberg': [49.45, 11.08], 'Oberstdorf': [47.41, 10.28], 'Pliezhausen': [48.56, 9.21], 'Ravensburg': [47.78, 9.61],
  'Regensburg': [49.02, 12.10], 'Reutlingen': [48.49, 9.21], 'Rosche': [52.98, 10.75], 'Rostock': [54.09, 12.10], 'Rottenburg': [48.48, 8.93], 'Rottweil': [48.17, 8.63],
  'Saarbrücken': [49.23, 7.00], 'Schwäbisch Hall': [49.11, 9.74], 'Sigmaringen': [48.09, 9.22], 'Sindelfingen': [48.71, 9.00], 'Stadtallendorf': [50.82, 9.01],
  'Stuttgart': [48.78, 9.18], 'Trier': [49.75, 6.64], 'Tübingen': [48.52, 9.06], 'Tuttlingen': [47.98, 8.82], 'Ulm': [48.40, 9.99], 'Walldorf': [49.31, 8.64],
  'Wassenberg': [51.10, 6.15], 'Weingarten': [47.81, 9.64], 'Weinstadt': [48.81, 9.38], 'Wiesbaden': [50.08, 8.24], 'Würzburg': [49.79, 9.95],
  'Zell am Harmersbach': [48.35, 8.07], 'Brackenheim': [49.08, 9.07], 'Essingen': [48.81, 10.03], 'Frickenhausen': [48.59, 9.36],
  'Helmsheim': [49.10, 8.63], 'Selters': [50.33, 8.28], 'Frankenberg': [51.06, 8.80], 'Eppstein': [50.14, 8.39], 'Schlüchtern': [50.35, 9.53], 'Fränkisch-Crumbach': [49.75, 8.86],
  'Kelsterbach': [50.06, 8.53], 'Willingen': [51.29, 8.61], 'Meißner': [51.21, 9.93], 'Bruchköbel': [50.18, 8.92], 'Aichach': [48.46, 11.13], 'Waldkirch': [48.09, 7.96]
};

const ortNorm = t => String(t || '').toLocaleLowerCase('de').trim();
/* Findet einen bekannten Ort als ganzes Wort im Text, z. B. „Halle Frankfurt-Kalbach“. Der längste Name gewinnt. */
function ortFinden(text) {
  const t = ortNorm(text); if (!t) return null;
  const name = Object.keys(ORTE).sort((a, b) => b.length - a.length).find(o => {
    const i = t.indexOf(ortNorm(o)); if (i < 0) return false;
    const buchstabe = c => !!c && /\p{L}/u.test(c);
    return !buchstabe(t[i - 1]) && !buchstabe(t[i + ortNorm(o).length]);
  });
  return name ? { name, lat: ORTE[name][0], lng: ORTE[name][1] } : null;
}
function entfernungKm(a, b) {
  const r = x => x * Math.PI / 180, dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/* Meisterschaften ohne Altersklasse in der Quelle passen zu jedem Filter, damit nichts still verschwindet. */
const akPasst = (m, klasse) => klasse === 'alle' || !m.ak.length || m.ak.includes(klasse);
const AK_FILTER = ['alle', 'U12', 'U14', 'U16', 'U18', 'U20', 'U23', 'Aktive', 'Senioren'];
const akText = m => m.ak.length ? m.ak.join(', ') : 'siehe Ausschreibung';

const isoTag = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function plusTage(iso, n) { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + n); return isoTag(d); }
const endeVon = e => (e.bis && e.bis > e.date ? e.bis : e.date);
const amTag = (e, iso) => e.date <= iso && iso <= endeVon(e);
const ueberschneidet = (e, von, bis) => e.date <= bis && endeVon(e) >= von;

/* Alle Tage der Monatsansicht, immer ganze Wochen von Montag bis Sonntag. */
function monatsTage(monat) {
  const [j, m] = monat.split('-').map(Number);
  const erster = new Date(j, m - 1, 1, 12), tage = new Date(j, m, 0, 12).getDate(), vor = (erster.getDay() + 6) % 7;
  return Array.from({ length: Math.ceil((vor + tage) / 7) * 7 }, (_, i) => isoTag(new Date(j, m - 1, 1 - vor + i, 12)));
}
function monatPlus(monat, n) { const [j, m] = monat.split('-').map(Number); return isoTag(new Date(j, m - 1 + n, 1, 12)).slice(0, 7); }

/* Treffer im Zeitraum und Umkreis, sortiert nach Entfernung. Termine mit unbekanntem Ort kommen getrennt zurück. */
function inDerNaehe(eintraege, { von, bis, ort, km }) {
  const treffer = [], ohneOrt = [];
  eintraege.filter(e => ueberschneidet(e, von, bis)).forEach(e => {
    const o = ortFinden(e.ort); if (!o) { ohneOrt.push(e); return; }
    const d = entfernungKm(ort, o); if (d <= km) treffer.push({ e, km: Math.round(d) });
  });
  return { treffer: treffer.sort((a, b) => a.km - b.km || a.e.date.localeCompare(b.e.date)), ohneOrt };
}

/* ---------- Kalenderdatei nach RFC 5545 ---------- */
const icsText = v => String(v ?? '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
/* Zeilen dürfen höchstens 75 Byte lang sein, Folgezeilen beginnen mit einem Leerzeichen. */
function icsFalten(zeile) {
  const enc = new TextEncoder(), teile = []; let teil = '', n = 0;
  for (const c of zeile) {
    const b = enc.encode(c).length;
    if (n + b > 75) { teile.push(teil); teil = ' '; n = 1; }
    teil += c; n += b;
  }
  return [...teile, teil].join('\r\n');
}
const ICS_ZONE = ['BEGIN:VTIMEZONE', 'TZID:Europe/Berlin',
  'BEGIN:DAYLIGHT', 'DTSTART:19810329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'DTSTART:19961027T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'END:STANDARD',
  'END:VTIMEZONE'];

/* termine: [{ uid, titel, date, bis, time, stunden, ort, text, url, sicher, alarm }], alarm relativ zum Beginn: 'PT9H' = am Tag um 9 Uhr, '-PT39H' = zwei Tage vorher um 9 Uhr */
function icsDatei(termine, jetzt = new Date()) {
  const stempel = jetzt.toISOString().replace(/[-:]|\.\d+/g, ''), tag = iso => iso.replace(/-/g, '');
  const z = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//WKP//Kalender//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', ...ICS_ZONE];
  termine.forEach(t => {
    const ganztags = !t.time || endeVon(t) !== t.date;
    z.push('BEGIN:VEVENT', `UID:${t.uid}@de.lateam.app`, `DTSTAMP:${stempel}`);
    if (ganztags) z.push(`DTSTART;VALUE=DATE:${tag(t.date)}`, `DTEND;VALUE=DATE:${tag(plusTage(endeVon(t), 1))}`, 'TRANSP:TRANSPARENT');
    else z.push(`DTSTART;TZID=Europe/Berlin:${tag(t.date)}T${t.time.slice(0, 5).replace(':', '')}00`, `DURATION:PT${t.stunden || 2}H`);
    z.push(`SUMMARY:${icsText(t.titel)}`);
    if (t.ort) z.push(`LOCATION:${icsText(t.ort)}`);
    if (t.text) z.push(`DESCRIPTION:${icsText(t.text)}`);
    if (/^https?:\/\//.test(t.url || '')) z.push(`URL:${t.url.replace(/\s/g, '')}`);
    z.push(`STATUS:${t.sicher ? 'CONFIRMED' : 'TENTATIVE'}`);
    if (t.alarm) z.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(t.titel)}`, `TRIGGER:${t.alarm}`, 'END:VALARM');
    z.push('END:VEVENT');
  });
  z.push('END:VCALENDAR');
  return z.map(icsFalten).join('\r\n') + '\r\n';
}

/* ---------- Ansicht (nutzt S, esc, istTrainer usw. aus app.js) ---------- */
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
let kalMonat = isoTag(new Date()).slice(0, 7), kalTag = isoTag(new Date()), kalEbene = 'alle', kalAk = null, kalNaehe = null;

/* Eigene Termine für die Kalenderdatei: nur eigene Meldungen, nie Namen anderer Personen. */
function icsTermine(events) {
  return events.flatMap(e => {
    const meine = (S.meldungen[e.id]?.[S.currentUser] || []).map(x => x.d), mehrtaegig = endeVon(e) !== e.date;
    const haupt = { uid: e.id, titel: e.titel, date: e.date, bis: e.bis, time: e.time, stunden: e.typ === 'wettkampf' ? 4 : 2, ort: e.ort,
      url: e.ausschreibungLink, sicher: antwortVon(e.id, S.currentUser) === 'ja',
      text: [mehrtaegig && e.time ? `Beginn am ersten Tag: ${e.time} Uhr` : '', meine.length ? `Meine Disziplinen: ${meine.join(', ')}` : '', e.info].filter(Boolean).join('\n') };
    return e.meldeschluss && !meldeschlussVorbei(e)
      ? [haupt, { uid: `${e.id}-meldeschluss`, titel: `Meldeschluss: ${e.titel}`, date: e.meldeschluss, url: e.ausschreibungLink, sicher: true, alarm: '-PT39H' }] : [haupt];
  });
}
const meineKommenden = () => S.events.filter(e => !vorbei(e) && antwortVon(e.id, S.currentUser) !== 'nein').sort((a, b) => a.date.localeCompare(b.date));

function kalOffizielle() {
  const imTeam = m => S.events.some(e => e.titel === m.titel && e.date === m.von);
  return kalEbene === 'keine' ? [] : MEISTERSCHAFTEN.filter(m => (kalEbene === 'alle' || m.ebene === kalEbene) && akPasst(m, kalAk === 'meine' ? ak(ich(), Number(m.von.slice(0, 4))).gruppe : kalAk) && !imTeam(m))
    .map(m => ({ ...m, date: m.von, offiziell: true }));
}
const zeitraumText = e => endeVon(e) !== e.date ? `${datum(e.date)} – ${datum(endeVon(e))}` : datum(e.date);

function kalZeile(e, zusatz = '') {
  if (!e.offiziell) return `<a class="zeile" href="#/termin/${e.id}"><span class="kal-punkt ${e.typ}"></span><span class="grow"><b>${esc(e.titel)}</b><br><span class="muted klein">${zeitraumText(e)}${e.time ? ' · ' + esc(e.time) + ' Uhr' : ''}${e.ort ? ' · 📍 ' + esc(e.ort) : ''}${zusatz}</span></span><span class="badge typ-${e.typ}">${TYP[e.typ]}</span></a>`;
  return `<div class="zeile"><span class="kal-punkt offiziell"></span><span class="grow"><b>${esc(e.titel)}</b><br><span class="muted klein">${zeitraumText(e)} · 📍 ${esc(e.ort)} · ${esc(akText(e))}${zusatz}</span></span>
    ${istTrainer() && tageBis(e.von) >= 0 ? `<button class="btn klein" data-act="msUebernehmen" data-titel="${esc(e.titel)}" data-von="${e.von}">+ Termin</button>` : `<span class="badge grau">${esc(EBENEN[e.ebene].name)}</span>`}</div>`;
}

function viewKalender() {
  const u = ich();
  if (kalAk === null) kalAk = u.rolle === 'athlet' ? 'meine' : 'alle';
  const offiziell = kalOffizielle(), [j, m] = kalMonat.split('-').map(Number), heuteIso = isoTag(new Date());
  const amDatum = iso => [...S.events.filter(e => amTag(e, iso)), ...offiziell.filter(e => amTag(e, iso))];
  const fristen = iso => S.events.filter(e => e.meldeschluss === iso);
  const zellen = monatsTage(kalMonat).map(iso => {
    const l = amDatum(iso), f = fristen(iso), alle = [...f.map(e => ['frist', 'Meldeschluss: ' + e.titel]), ...l.map(e => [e.offiziell ? 'offiziell' : e.typ, e.titel])];
    return `<button type="button" class="kal-tag ${iso.slice(0, 7) !== kalMonat ? 'fremd' : ''} ${iso === heuteIso ? 'heute' : ''} ${iso === kalTag ? 'aktiv' : ''}" data-act="kalTag" data-d="${iso}" aria-pressed="${iso === kalTag}" aria-label="${datum(iso)}${alle.length ? ': ' + esc(alle.map(x => x[1]).join(', ')) : ', keine Termine'}">
      <span class="nr">${Number(iso.slice(8))}</span><span class="kal-eintraege">${alle.slice(0, 3).map(([k, t]) => `<span class="kal-e ${k}">${esc(t)}</span>`).join('')}${alle.length > 3 ? `<span class="kal-mehr">+${alle.length - 3}</span>` : ''}</span></button>`;
  }).join('');
  const l = amDatum(kalTag), f = fristen(kalTag), option = (v, t, an) => `<option value="${v}" ${v === an ? 'selected' : ''}>${esc(t)}</option>`;
  return `<div class="kopf"><h1>Kalender</h1>${istTrainer() ? '<button class="btn primary" data-act="terminNeu">+ Termin</button>' : ''}</div>
    <section class="karte">
      <div class="kal-kopf"><button class="btn klein" data-act="kalMonat" data-n="-1" aria-label="Vorheriger Monat">‹</button><h2>${MONATE[m - 1]} ${j}</h2><button class="btn klein" data-act="kalMonat" data-n="1" aria-label="Nächster Monat">›</button><button class="btn klein" data-act="kalHeute">Heute</button></div>
      <div class="kal-filter"><label>Offizielle Termine <select data-act="kalEbene">${option('alle', 'Alle', kalEbene)}${Object.entries(EBENEN).filter(([k]) => MEISTERSCHAFTEN.some(x => x.ebene === k)).map(([k, v]) => option(k, v.name, kalEbene)).join('')}${option('keine', 'Ausblenden', kalEbene)}</select></label>
      <label>Altersklasse <select data-act="kalAk">${u.rolle === 'athlet' ? option('meine', 'Meine', kalAk) : ''}${AK_FILTER.map(a => option(a, a === 'alle' ? 'Alle' : a, kalAk)).join('')}</select></label></div>
      <div class="kal-wt">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(t => `<span>${t}</span>`).join('')}</div>
      <div class="kal-gitter">${zellen}</div>
      <div class="kal-legende"><span><i class="kal-punkt wettkampf"></i>Wettkampf</span><span><i class="kal-punkt training"></i>Training</span><span><i class="kal-punkt frist"></i>Meldeschluss</span><span><i class="kal-punkt offiziell"></i>Offiziell</span></div>
    </section>
    <section class="karte"><h3>${datum(kalTag)}</h3>${f.length || l.length ? `<div class="liste">${f.map(e => `<a class="zeile" href="#/termin/${e.id}"><span class="kal-punkt frist"></span><span class="grow"><b>Meldeschluss: ${esc(e.titel)}</b></span></a>`).join('')}${l.map(e => kalZeile(e)).join('')}</div>` : '<p class="muted">Keine Termine an diesem Tag.</p>'}</section>
    ${naeheKarte()}
    <section class="karte"><h3>In den eigenen Kalender</h3><p class="muted klein">Speichert deine kommenden Teamtermine samt Meldeschluss als Datei für Google, Apple oder Outlook. Abgesagte Termine fehlen. Die Datei ist eine Momentaufnahme, spätere Änderungen kommen nicht von selbst an.</p>
      <button class="btn primary" data-act="icsAlle">Kalenderdatei speichern</button></section>`;
}

function naeheKarte() {
  const n = kalNaehe; let ergebnis = '';
  if (n) {
    const { treffer, ohneOrt } = inDerNaehe([...S.events.filter(e => e.typ === 'wettkampf'), ...kalOffizielle()], n);
    ergebnis = `<h4>${treffer.length} Treffer bis ${n.km} km um ${esc(n.ort.name)}</h4>${treffer.length ? `<div class="liste">${treffer.map(t => kalZeile(t.e, ` · ca. ${t.km} km`)).join('')}</div>` : '<p class="muted">Kein passender Wettkampf. Größeren Umkreis oder andere Altersklasse probieren.</p>'}
      ${ohneOrt.length ? `<p class="muted klein">Im Zeitraum, aber Ort unbekannt: ${ohneOrt.map(e => `${esc(e.titel)} (${esc(e.ort || 'ohne Ort')})`).join(', ')}</p>` : ''}`;
  }
  return `<section class="karte"><h3>Wettkämpfe in der Nähe</h3><p class="muted klein">Zum Beispiel für die Urlaubsplanung. Entfernung per Luftlinie. Die Eingaben werden nicht gespeichert. Es gelten die Filter von oben.</p>
    <form data-form="naehe" class="formular"><div class="zwei"><label>Von<input type="date" name="von" required value="${n ? n.von : ''}"></label><label>Bis<input type="date" name="bis" required value="${n ? n.bis : ''}"></label></div>
    <div class="zwei"><label>Ort<input name="ort" list="orte" required placeholder="z. B. Stuttgart" value="${n ? esc(n.ort.name) : ''}"><datalist id="orte">${Object.keys(ORTE).sort((a, b) => a.localeCompare(b, 'de')).map(o => `<option value="${esc(o)}">`).join('')}</datalist></label>
    <label>Umkreis<select name="km">${[25, 50, 100, 200].map(k => `<option value="${k}" ${k === (n?.km || 50) ? 'selected' : ''}>${k} km</option>`).join('')}</select></label></div>
    <button class="btn primary">Suchen</button></form>${ergebnis}</section>`;
}
function naeheSuchen(fd) {
  const ort = ortFinden(fd.get('ort')), von = fd.get('von'), bis = fd.get('bis');
  if (!ort) { toast('Ort nicht bekannt, bitte aus der Liste wählen'); return; }
  if (bis < von) { toast('„Bis“ liegt vor „Von“'); return; }
  kalNaehe = { von, bis, ort, km: Number(fd.get('km')) }; ohneSprung();
}

/* Neu zeichnen, ohne an den Seitenanfang zu springen */
function ohneSprung() { const y = window.scrollY; neu(); window.scrollTo(0, y); }
const KALENDER_AKTIONEN = {
  kalTag: d => { kalTag = d.d; if (d.d.slice(0, 7) !== kalMonat) kalMonat = d.d.slice(0, 7); ohneSprung(); },
  kalMonat: d => { kalMonat = monatPlus(kalMonat, Number(d.n)); kalTag = kalMonat === isoTag(new Date()).slice(0, 7) ? isoTag(new Date()) : kalMonat + '-01'; ohneSprung(); },
  kalHeute: () => { kalTag = isoTag(new Date()); kalMonat = kalTag.slice(0, 7); ohneSprung(); },
  kalEbene: (d, el) => { kalEbene = el.value; ohneSprung(); },
  kalAk: (d, el) => { kalAk = el.value; ohneSprung(); },
  icsAlle: () => { const l = meineKommenden(); if (!l.length) { toast('Keine kommenden Termine'); return; } download('WKP_Termine.ics', icsDatei(icsTermine(l)), 'text/calendar;charset=utf-8'); },
  icsEiner: d => { const e = termin(d.id); if (e) download(`${e.titel.replace(/[^\p{L}\p{N}]+/gu, '_')}.ics`, icsDatei(icsTermine([e])), 'text/calendar;charset=utf-8'); }
};
