/* Meisterschaftsplanung: passende Termine je Athlet/in vormerken und erinnern. Vormerken ist noch keine Meldung beim Veranstalter. */
'use strict';

const DISZ_GRUPPE = d => Object.keys(DISZIPLINEN).find(g => DISZIPLINEN[g].includes(d)) || '';
const msKey = m => `${m.von}|${m.titel}`;

/* null = passt nicht. Sonst die Disziplinen der Person, die dort sicher im Programm sind ([] = Programm noch offen).
   m.nur = nur diese Disziplingruppen, m.sprung = Horizontalsprünge je Alter in der U16, m.mannschaft = keine Einzelplanung */
function msFuer(m, a) {
  const jahr = Number(m.von.slice(0, 4)), alter = jahr - Number(a.jahrgang), klasse = altersklasse(Number(a.jahrgang), a.geschlecht, jahr).gruppe;
  const eigene = a.disziplinen || [];
  if (m.mannschaft || !m.ak.includes(klasse)) return null;
  if (m.nur && eigene.length && !eigene.some(d => m.nur.includes(DISZ_GRUPPE(d)))) return null;
  if (!m.sprung || klasse !== 'U16') return [];
  if (!m.sprung[alter]) return null;
  const weite = ['Weitsprung', 'Dreisprung', 'Mehrfachsprung'], treffer = eigene.filter(d => m.sprung[alter].includes(d));
  return eigene.length && !treffer.length && eigene.every(d => weite.includes(d)) ? null : treffer;
}
const msPassend = (a, heute) => MEISTERSCHAFTEN.filter(m => m.von > heute && msFuer(m, a)).sort((x, y) => x.von.localeCompare(y.von));

/* Meldeschluss 2027 ist noch nicht bekannt. 2026 lag er in Hessen 11 Tage vor dem Wettkampf, deshalb früh genug erinnern. */
const erinnerungAm = m => plusTage(m.von, m.ebene === 'hessen' ? -21 : -28);

/* Weg nach oben. alter = Alter im Wettkampfjahr, takt: 0 = jedes Jahr, 1 = ungerade, 2 = gerade Jahre. Stand 25.12.2026.
   Quellen: DLV-Ausschreibungen 2026 (DM U16, DM U18/U23, DM U20), Startregel der U18-EM (16 oder 17 Jahre am 31.12.),
   DLV-Nominierung EYOF 2025 (beide U18-Jahrgänge), european-athletics.com (Austragungsorte) */
const STUFEN = [
  { titel: 'Deutsche Meisterschaften U16', alter: [15, 15], takt: 0, wie: 'Norm und Meldung über den Verein' },
  { titel: 'Deutsche Meisterschaften U18', alter: [16, 17], takt: 0, wie: 'Norm und Meldung über den Verein' },
  { titel: 'Europäisches Olympisches Jugendfestival (EYOF)', alter: [16, 17], takt: 1, orte: { 2027: 'Lignano' }, wie: 'Nominierung durch den DOSB auf Vorschlag des DLV' },
  { titel: 'U18-Europameisterschaften', alter: [16, 17], takt: 2, orte: { 2028: 'Tallinn', 2030: 'Karlstad' }, wie: 'Norm und Nominierung durch den DLV' },
  { titel: 'Deutsche Meisterschaften U20', alter: [18, 19], takt: 0, wie: 'Norm und Meldung über den Verein' },
  { titel: 'U20-Europameisterschaften', alter: [18, 19], takt: 1, orte: { 2027: 'Bydgoszcz' }, wie: 'Norm und Nominierung durch den DLV' }
];
function ausblick(a, abJahr) {
  return STUFEN.flatMap(s => {
    for (let j = Math.max(abJahr, Number(a.jahrgang) + s.alter[0]); j <= Number(a.jahrgang) + s.alter[1]; j++)
      if (!s.takt || j % 2 === s.takt % 2) return [{ ...s, jahr: j, ort: s.orte?.[j] || '' }];
    return [];
  }).sort((x, y) => x.jahr - y.jahr);
}

/* Kalendereinträge: Erinnerung (mit Alarm um 9 Uhr) und der Wettkampf selbst. kuerzel statt Name, damit die Datei keine Namen anderer enthält */
function planIcs(liste, a, heute, kuerzel = '') {
  const zusatz = kuerzel ? ` (${kuerzel})` : '';
  return liste.flatMap(m => {
    const uid = `vm-${a.id}-${m.von}-${m.titel.replace(/[^A-Za-z0-9]+/g, '')}`, am = erinnerungAm(m), disz = msFuer(m, a) || [];
    const url = m.url || EBENEN[m.ebene].ausschreibungen;
    return [
      { uid: uid + '-erinnerung', titel: `Meldung prüfen: ${m.titel}${zusatz}`, date: am > heute ? am : plusTage(heute, 1), url, sicher: true, alarm: 'PT9H',
        text: 'Ausschreibung und Meldeschluss prüfen und den Verein melden lassen.' },
      { uid, titel: m.titel + zusatz, date: m.von, bis: m.bis, ort: m.ort === 'n. n.' ? '' : m.ort, url, sicher: false, text: disz.length ? `Geplant: ${disz.join(', ')}` : '' }];
  });
}

/* ---------- Ansicht (nutzt S, esc, ich usw. aus app.js) ---------- */
const vorgemerkt = (mid, m) => (S.vormerkungen[mid] || []).includes(msKey(m));
const imTeamKalender = m => S.events.find(e => e.titel === m.titel && e.date === m.von);
const vorgemerkte = a => MEISTERSCHAFTEN.filter(m => m.von > isoTag(new Date()) && vorgemerkt(a.id, m)).sort((x, y) => x.von.localeCompare(y.von));
/* fällig = Erinnerungstag erreicht und die Person ist noch nicht gemeldet */
const istFaellig = (a, m) => erinnerungAm(m) <= isoTag(new Date()) && !(S.meldungen[imTeamKalender(m)?.id]?.[a.id] || []).length;
const betreute = u => S.members.filter(m => m.rolle === 'athlet' && m.betreuer === u.id).sort(nachName);
const planPersonen = u => u.rolle === 'athlet' ? [u] : betreute(u);
const faelligAnzahl = u => planPersonen(u).reduce((n, a) => n + vorgemerkte(a).filter(m => istFaellig(a, m)).length, 0);

function planKarte(a) {
  const heute = isoTag(new Date()), selbst = a.id === S.currentUser, liste = [...new Set([...msPassend(a, heute), ...vorgemerkte(a)])].sort((x, y) => x.von.localeCompare(y.von));
  const offen = liste.filter(m => !vorgemerkt(a.id, m)), trainer = mitglied(a.betreuer), alter = liste.length ? Number(liste[0].von.slice(0, 4)) - a.jahrgang : 0;
  const weg = ausblick(a, Math.max(S.team.saisonJahr, Number(heute.slice(0, 4))));
  const cup = (a.disziplinen || []).includes('Mehrfachsprung') && alter >= 13 && alter <= 15;
  return `<section class="karte plan"><h3>${selbst ? 'Meine Meisterschaften' : `Betreuung: ${esc(a.name)}`}</h3>
    <p class="muted klein">${esc(ak(a).einzel)} · ${a.disziplinen?.length ? esc(a.disziplinen.join(', ')) : 'keine Disziplinen eingetragen'}${selbst && trainer ? ` · betreut von ${esc(trainer.name)}` : ''}</p>
    ${liste.length ? `<div class="liste">${liste.map(m => {
      const an = vorgemerkt(a.id, m), e = imTeamKalender(m), t = tageBis(erinnerungAm(m)), disz = msFuer(m, a) || [];
      const info = !an ? '' : istFaellig(a, m) ? '<span class="badge rot">⏰ Meldung jetzt prüfen</span>' : (S.meldungen[e?.id]?.[a.id] || []).length ? '<span class="badge gruen">✓ in der App gemeldet</span>' : `<span class="badge gelb">⏰ Erinnerung in ${t} ${t === 1 ? 'Tag' : 'Tagen'}</span>`;
      return `<div class="zeile"><span class="grow"><b>${esc(m.titel)}</b> ${info}<br><span class="muted klein">${zeitraumText({ date: m.von, bis: m.bis })} · 📍 ${esc(m.ort)}<br>${disz.length ? esc(disz.join(', ')) : 'Disziplinen laut Ausschreibung'} · ${e ? `<a href="#/termin/${e.id}/meldungen">zum Teamtermin</a>` : `<a href="${esc(m.url || EBENEN[m.ebene].ausschreibungen)}" target="_blank" rel="noopener">Ausschreibungen ↗</a>`}</span></span>
        <button class="btn klein${an ? ' primary' : ''}" data-act="vormerken" data-m="${a.id}" data-k="${esc(msKey(m))}" aria-pressed="${an}">${an ? '✓ Vorgemerkt' : 'Vormerken'}</button></div>`;
    }).join('')}</div>` : '<p class="muted">Keine passenden Termine gefunden.</p>'}
    <div class="knoepfe">${offen.length ? `<button class="btn primary" data-act="vormerkenAlle" data-m="${a.id}">Alle passenden vormerken (${offen.length})</button>` : ''}
      ${vorgemerkte(a).length ? `<button class="btn" data-act="planIcs" data-m="${a.id}">Erinnerungen in den Kalender</button>` : ''}</div>
    ${cup ? '<div class="hinweis"><b>Mehrsprungcup:</b> Für 2027 ist noch kein Termin veröffentlicht. 2026 war der hessische Cup am 21. November in Frankfurt-Kalbach und das Finale am 20. Dezember in Leverkusen.</div>' : ''}
    ${weg.length ? `<details class="ausblick"><summary>Der Weg bis zur DM und nach Europa</summary><div class="liste">${weg.map(s => `<div class="zeile"><b>${s.jahr}</b><span class="grow">${esc(s.titel)}${s.ort ? ` · ${esc(s.ort)}` : ''}<br><span class="muted klein">${esc(s.wie)}</span></span></div>`).join('')}</div>
      <p class="muted klein">Gezeigt ist das früheste Jahr, in dem das Alter passt. Weit- und Dreisprung gehören dort zum Programm, der Mehrfachsprung nicht. Stand 25.12.2026.</p></details>` : ''}
    <p class="muted klein">Vormerken ist noch keine Anmeldung. Gemeldet wird über den Verein laut Ausschreibung. Die Disziplinen der U16 folgen den Ausschreibungen 2026, für 2027 bitte prüfen. Qualifikationsnormen prüft die App nicht.</p></section>`;
}

const PLANUNG_AKTIONEN = {
  vormerken: d => {
    const l = S.vormerkungen[d.m] ??= [], i = l.indexOf(d.k);
    if (i >= 0) l.splice(i, 1); else l.push(d.k);
    speichern(); planNeu();
  },
  vormerkenAlle: d => {
    const a = mitglied(d.m), l = S.vormerkungen[a.id] ??= [], neue = msPassend(a, isoTag(new Date())).map(msKey).filter(k => !l.includes(k));
    l.push(...neue); speichern(); planNeu(); toast(`${neue.length} Termine vorgemerkt`);
  },
  planIcs: d => {
    const a = mitglied(d.m), selbst = a.id === S.currentUser;
    download('WKP_Erinnerungen.ics', icsDatei(planIcs(vorgemerkte(a), a, isoTag(new Date()), selbst ? '' : initialen(a.name))), 'text/calendar;charset=utf-8');
  }
};
/* neu zeichnen, ohne nach oben zu springen */
function planNeu() { const y = scrollY; neu(); scrollTo(0, y); }

/* Wird aus einer Meisterschaft ein Teamtermin, kommen die Vorgemerkten mit: Zusage und bekannte Disziplinen */
function vormerkungenUebernehmen(m, e) {
  Object.keys(S.vormerkungen).map(mitglied).filter(a => a && vorgemerkt(a.id, m)).forEach(a => {
    const disz = msFuer(m, a) || [];
    (S.antworten[e.id] ??= {})[a.id] = 'ja';
    e.disziplinen = [...new Set([...e.disziplinen, ...disz])];
    if (disz.length) (S.meldungen[e.id] ??= {})[a.id] = disz.map(x => ({ d: x, best: '' }));
  });
}
