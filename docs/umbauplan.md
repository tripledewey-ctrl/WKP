# Umbauplan LA-Team: Verein, Familie, gemeinsamer Kalender

Stand: 24.12.2026 · Grundlage: Code-Stand `439d354` · Status: Vorschlag für die Besprechung

## 1. Kurzfassung

- **Schwerpunkt:** Wettkämpfe und Meldelisten in der Leichtathletik, für Trainer, Athlet und Eltern.
- **Zentrale Datenbank: ja.** Jedes Handy behält eine Kopie der Daten, die es sehen darf, und bleibt offline nutzbar.
- **Familie:** drei neue Rollen. Eltern entscheiden mit, Begleitung (z. B. Opa) fährt, Verwandte (z. B. Onkel) schauen zu.
- **Kalender:** ein gemeinsamer Kalenderkern mit eigener Schnittstelle, den LA-Team und der große Kalender nutzen.
- **Offizielle Daten:** über die LADV-Schnittstelle und geprüfte Terminpläne. Kein automatisches Auslesen von Webseiten.
- **Weitere Sportarten:** Der Kern wird neutral gebaut, gebaut wird zuerst nur Leichtathletik.

## 2. Offene Entscheidungen

| Nr. | Frage | Vorschlag | Blockiert |
|---|---|---|---|
| E1 | Zentrale Datenbank, und wer trägt die Verantwortung? | Ja, der Verein als Verantwortlicher | Stufe 1 |
| E2 | Wo läuft sie? | PostgreSQL mit Zeilenrechten bei einem Anbieter mit EU-Standort, z. B. Supabase | Stufe 1 |
| E3 | Müssen Eltern jede Meldung bestätigen? | Bei Minderjährigen die erste Meldung der Saison, danach Widerspruch bis zur internen Frist | Stufe 2 |
| E4 | Welche Gruppe testet zuerst? | Eine Trainingsgruppe U14/U16 | Probebetrieb |
| E5 | Wer baut den großen Kalender, mit welcher Technik? | Mit dem Team dort klären | Stufe 4 (nur die Anbindung) |
| E6 | Wer fragt LADV und DLV an? | Der Verein, nicht eine Privatperson | Stufe 3 |
| E7 | Wer klärt den Datenschutz? | Datenschutzkontakt des Vereins, Landessportbund | Echte Daten |

## 3. Ausgangslage im Code

Die App ist reines HTML/CSS/JavaScript in `public/`, verpackt mit Capacitor. Alle Daten liegen als ein Objekt `S` im `localStorage` (`la-team-v1`).

### Bleibt erhalten

- `altersklasse()`, `DISZIPLINEN` und `STAFFELN` in `data.js`: werden zum Regelpaket Leichtathletik
- Meldeformular mit Höchstzahl und Bestleistung, Staffelbesetzung mit Warnungen
- Bestleistungslogik (`leistungWert`, `besser`, `bestleistungen`)
- 23 Meisterschaften 2027 und 24 Quellen in `infos.js`: werden zu Startdaten

### Muss sich ändern

| Fundstelle | Problem | Lösung |
|---|---|---|
| `speichern()` / `laden()` in `app.js` | Daten nur auf einem Gerät | Datenschicht mit Server und lokaler Kopie |
| Anmeldung über `code` | Codes stehen im Klartext in den Daten, die Prüfung läuft auf dem Gerät | Anmeldung am Server |
| `erlaubt()` und `darfSehen()` | Trennt nur die Ansicht | Rechte in der Datenbank, die Oberfläche spiegelt sie nur |
| Aktion `export` | Jeder Trainer kann den vollen Datenbestand samt Admin-Code exportieren | **Behoben:** nur noch Admin. Die Zugangscodes bleiben enthalten, sonst wäre die Sicherung nach einem Gerätewechsel unbrauchbar |
| Aktion `csv` | Exportiert alle Athleten, nicht nur die eigenen Trainingsgruppen. Die README sagt etwas anderes | **Behoben:** Filter mit `darfSehen()`, auch bei Staffeln |
| `rolle` an der Person | Trainerin und Mutter zugleich geht nicht | Rolle hängt an Zuordnung und Beziehung |
| `date` und `time` als ein Tag | Mehrtägige Wettkämpfe gehen verloren, das Ende steht nur im Infotext (`msUebernehmen`) | Beginn, Ende und Zeitzone |
| `ort` als Text | Keine Suche in der Nähe | Ort mit Koordinaten |
| `meldungen` ohne Status | Unklar, ob beim Veranstalter gemeldet wurde | Statuskette mit Verlauf |
| `infos.js` und `viewInfos()` | Jahr 2027 fest im Code | Saison aus den Daten |
| `name` als ein Feld | Reicht für die offizielle Meldedatei nicht | Vor- und Nachname, Startpassnummer |

Die beiden Export-Lücken sind seit dem 24.12.2026 behoben. Eine erste Kalenderversion (Monatsansicht, mehrtägige Termine, Kalenderdatei, Suche in der Nähe) läuft lokal in der App. Abo und gemeinsamer Datenstand brauchen weiterhin den zentralen Dienst.

## 4. Zielbild

```text
LADV-Schnittstelle ─┐
Terminpläne HLV/DLV ┼─> Zentraler Dienst ─────────┬─> LA-Team (App und Web, mit Offline-Kopie)
Kalenderdateien ────┘   ├ Vereinskern             ├─> Großer Kalender (Schnittstelle)
                        ├ Kalenderkern            └─> Handy-Kalender (Abo-Link)
                        ├ Quellenabruf
                        └ PostgreSQL mit Zeilenrechten
```

Vereinskern und Kalenderkern starten als zwei Module in einem Dienst mit getrennten Tabellen. Eigene Server lohnen sich erst, wenn der große Kalender eigene Anforderungen hat.

## 5. Rollen und Rechte

| Aktion | Admin | Trainer | Athlet | Eltern | Begleitung | Verwandte |
|---|---|---|---|---|---|---|
| Wettkampf anlegen, übernehmen | ja | ja | – | – | – | – |
| Startwunsch abgeben | ja | eigene Gruppen | selbst | eigenes Kind | – | – |
| Meldung bestätigen | – | – | selbst, wenn volljährig | eigenes Kind | – | – |
| Meldung prüfen und einreichen | ja | eigene Gruppen | – | – | – | – |
| Meldeliste mit Namen sehen | ja | eigene Gruppen | eigene | eigenes Kind | – | – |
| Fahrt anlegen | ja | ja | – | eigenes Kind | – | – |
| Fahrt übernehmen | – | ja | – | ja | freigegebene | – |
| Wettkampf im Kalender sehen | ja | ja | eigene | eigenes Kind | freigegebene | freigegebene |
| Zugänge für Familie vergeben | – | – | selbst, wenn volljährig | eigenes Kind | – | – |

Regeln:

1. Jede Freigabe gilt für genau ein Kind, hat ein Ablaufdatum und ist sofort sperrbar.
2. Begleitung und Verwandte sehen nie Meldelisten, andere Kinder, Startpassnummern oder Nachrichten.
3. Der Dienst prüft jedes Recht. Die Oberfläche blendet nur aus.
4. Der Verlauf hält fest, wer eine Meldung oder Freigabe geändert hat.

## 6. Datenmodell

### Vereinskern

| Tabelle | Wichtige Felder |
|---|---|
| `verein` | Name, Vereinsnummer, Landesverband |
| `sportart` | Schlüssel, Regelpaket, Version |
| `gruppe` | Verein, Sportart, Name |
| `person` | Vorname, Nachname, Jahrgang, Geschlecht, Startpassnummer |
| `konto` | Anmeldung, Verknüpfung zur eigenen Person |
| `zuordnung` | Konto oder Person, Gruppe, Rolle (Admin, Trainer, Athlet) |
| `beziehung` | Konto, Kind, Art (Eltern, Begleitung, Verwandte), Rechte, gültig bis, freigegeben von |
| `wettkampf` | Kalenderereignis, Meldeschluss offiziell, Frist intern, Höchstzahl, Ausschreibung, Quelle |
| `wettbewerb` | Wettkampf, Disziplin-Code, Altersklasse, Einzel oder Staffel |
| `antwort` | Wettkampf, Person, Zusage, geändert von |
| `meldung` | Wettbewerb, Person, Bestleistung, Status, gemeldet am, gemeldet von |
| `meldung_verlauf` | Meldung, alter und neuer Status, Konto, Zeitpunkt |
| `staffel`, `staffel_platz` | Wettbewerb, Name, Position, Person, Ersatz |
| `ergebnis` | Meldung, Leistung, Platz, Quelle |
| `fahrt`, `fahrt_platz` | Ereignis, Treffpunkt, Zeiten, Fahrer, Mitfahrende |
| `nachricht` | Ereignis, Absender, Empfängerkreis, Text |

### Kalenderkern

| Tabelle | Wichtige Felder |
|---|---|
| `ort` | Name, Breite, Länge |
| `ereignis` | Titel, Beginn, Ende, Zeitzone, Ort, Status, führende App, Link, Version |
| `sichtbarkeit` | Ereignis, Konto oder Gruppe, Detailstufe |
| `abo` | Konto, geheimer Schlüssel (nur als Hash), Filter, gesperrt am |
| `quelle_abruf` | Quelle, Kennung dort, Abrufzeit, Prüfsumme, Fehler |

### Statuskette einer Meldung

```text
gewünscht → bestätigt (Eltern) → geprüft (Trainer) → gemeldet → vom Veranstalter bestätigt
     └──────────── zurückgezogen / abgelehnt / abgemeldet (jeweils mit Grund) ───────────┘
```

Prüfungen vor „geprüft“: Altersklasse ausgeschrieben, Höchstzahl eingehalten, Startpassnummer vorhanden, Zusage vorhanden, kein Doppelstart mit Staffel, Frist nicht vorbei.

### Übernahme der heutigen Daten

| Heute in `S` | Künftig |
|---|---|
| `team` | `verein`, `gruppe` |
| `members` | `person`, `zuordnung`, Name von Hand trennen |
| `members[].code` | Entfällt, neue Einladung |
| `events` | `ereignis`, `wettkampf`, `wettbewerb`, `ort` |
| `antworten` | `antwort` |
| `meldungen` | `meldung`, `ergebnis`, Startstatus „gewünscht“ |
| `staffeln` | `staffel`, `staffel_platz` |
| `kommentare` | `nachricht` |
| `links` | Eigene Quellen des Vereins |

Der Import liest den vorhandenen JSON-Export, zeigt eine Vorschau und schreibt erst nach Bestätigung.

## 7. Offline-Abgleich

- Lokale Kopie in IndexedDB statt `localStorage`, nur mit freigegebenen Daten
- Änderungen ohne Netz kommen in eine Warteliste mit eindeutiger Kennung, damit nichts doppelt ankommt
- Sichtbare Kennzeichnung „noch nicht übertragen“
- Beim Abmelden oder Sperren wird die lokale Kopie gelöscht, sobald das Gerät Netz hat

| Konflikt | Regel |
|---|---|
| Zu- oder Absage | Letzte Änderung gilt, Verlauf bleibt |
| Meldung nach interner Frist | Wird zur Anfrage an den Trainer |
| Staffelbesetzung | Versionsprüfung, die zweite Änderung muss bestätigt werden |
| Von offizieller Quelle geändert | Neue Frist oder Absage wird angezeigt, eigene Notizen bleiben |

## 8. Kalenderkern

**Grundregel:** Jedes Ereignis hat genau eine führende App. Alle anderen zeigen es nur an.

Entwurf der Schnittstelle, mit dem Team des großen Kalenders abzustimmen:

| Aufruf | Zweck |
|---|---|
| `GET /ereignisse?von&bis` | Alle sichtbaren Ereignisse im Zeitraum |
| `GET /ereignisse?seit=<version>` | Nur Änderungen seit dem letzten Abgleich |
| `PUT /ereignisse/{id}` | Anlegen oder ändern, nur durch die führende App |
| `GET /abo/{schluessel}.ics` | Persönliches Kalender-Abo |

**Kalender-Abo:** Es enthält Titel, Zeit, Ort, Status und Link. Der Handy-Kalender bestimmt selbst, wann er aktualisiert. Kurzfristige Absagen gehen deshalb zusätzlich als Nachricht hinaus.

**Suche „in der Nähe“ für den Onkel:**

1. Das Gerät lädt alle freigegebenen Wettkämpfe mit Koordinaten.
2. Zeitraum, Urlaubsort und Umkreis bleiben auf dem Gerät.
3. Treffer: Zeitraum überschneidet sich und Luftlinie liegt im Umkreis.
4. Sortierung: bestätigt, gemeldet, geplant, danach nach Entfernung.

Der Urlaubsort muss in Koordinaten umgewandelt werden. Dafür reicht eine mitgelieferte Ortsliste. Ein externer Kartendienst würde den Urlaubsort erfahren.

## 9. Offizielle Quellen

| Quelle | Inhalt | Weg | Stand |
|---|---|---|---|
| LADV Public API 2.014 | Ausschreibungen, Fristen, Koordinaten, Wettbewerbe, Dateien, Athletendaten | Schnittstelle mit Schlüssel | Zugang anfragen |
| HLV-Rahmenterminplan | Hessische Meisterschaften | PDF, Übernahme mit Prüfung | 2027 übernommen |
| BW-Rahmenterminplan und BW-Meisterschaftskalender | Württembergische, Baden-Württembergische und Süddeutsche Meisterschaften | PDF und Webseite, Übernahme mit Prüfung. Kalenderdatei nur je Termin, kein Abo gefunden | 2027 übernommen, Stand 17.12.2026 |
| leichtathletik.de | DM-Termine, Wettkampfkalender | Link und Übernahme von Hand | Kein Kalenderexport gefunden, DLV anfragen |
| handball.net | Spielpläne je Mannschaft | Kalender-Abo | Stufe 5 |
| Weitere Verbände | je Sportart | Kalender-Abo, falls angeboten | Einzeln prüfen |

### LADV: was dokumentiert ist

| Funktion | Nutzen für die App |
|---|---|
| `ausList` | Ausschreibungen nach Landesverband, Jahr, Monat, Disziplin, Klasse, höchstens 200 je Abruf |
| `ausDetail` | Meldeschluss (`meldDatum`), Absage (`abgesagt`), Ort mit `lat`/`lng`, Wettbewerbe, Dateien, höchstens 10 IDs je Abruf |
| `meldList` | Anstehende Veranstaltungen, für die Online-Meldungen des Vereins vorliegen |
| `athletDetail` | Meldungen und Bestleistungen eines Athleten |

### Regeln

- Die Nutzungsbedingungen von LADV (§ 5) verbieten automatisches Auslesen der Webseite ohne schriftliche Erlaubnis. Die Nutzung über die Schnittstelle ist davon ausgenommen, die Verwendung ist anzugeben.
- Die Schnittstelle ist vor allem für Webseiten von Vereinen, Kreisen und Verbänden gedacht. Für andere Anwendungen bittet LADV um vorherige Anfrage.
- Der Schlüssel liegt nur auf dem Server, nie in der App und nie im öffentlichen Repository.
- Abruf zentral und zwischengespeichert, nicht von jedem Handy.
- Jeder Termin zeigt Quelle, Link und Abrufstand. Maßgeblich bleibt die Ausschreibung.

### Meldedatei für den Veranstalter

Der DLV beschreibt das XML-Format „Meldungen Datenformat 1.2“. Dafür fehlen heute: getrennter Name, Startpassnummer, Vereinsnummer, Landesverband und DLV-Disziplin-Codes mit Gewicht oder Hürdenhöhe.

In der Dokumentation nicht beschrieben sind:

- eine Funktion zum Einreichen von Meldungen über die Schnittstelle
- eine vollständige Teilnehmerliste je Wettkampf
- ob Veranstalter die XML-Datei von einem Verein annehmen

Bis das geklärt ist, reicht der Trainer weiterhin im Meldeportal ein und setzt danach den Status.

## 10. Stufen und Arbeitspakete

### Stufe 0: Vorbereitung

- [ ] Entscheidungen E1, E2 und E4 treffen
- [ ] LADV und DLV anfragen (E6), Datenschutz anstoßen (E7)
- [x] Lücken bei `export` und `csv` schließen
- [ ] Automatische Tests für Altersklassen, Bestleistungen und Rechte anlegen

**Fertig, wenn** die Tests im GitHub-Ablauf laufen und die Anfragen verschickt sind.

### Stufe 1: Gemeinsame Daten

- [ ] Tabellen und Zeilenrechte für den Vereinskern und `ereignis`/`ort` anlegen
- [ ] Anmeldung mit persönlicher Einladung
- [ ] `app.js` aufteilen: Datenschicht, Rechte, Ansichten
- [ ] Datenschicht mit lokaler Kopie und Warteliste
- [ ] Import des JSON-Exports mit Vorschau
- [ ] Sicherung und einmal geprobte Wiederherstellung

**Fertig, wenn** zwei Geräte dieselbe Zusage zeigen, auch nach einer Offline-Phase, und ein Athlet fremde Daten auch mit direktem Serverzugriff nicht lesen kann.

### Stufe 2: Eltern und Meldeliste (Schwerpunkt)

- [ ] Elternrolle mit mehreren Kindern
- [ ] Statuskette, Verlauf und interne Frist
- [ ] Prüfungen vor dem Melden, Übersicht „was fehlt noch“
- [ ] Startpassnummer, getrennter Name, DLV-Codes
- [ ] Erinnerung vor interner und offizieller Frist
- [ ] CSV-Export mit den neuen Feldern

**Fertig, wenn** eine Meldung vom Wunsch über die Eltern bis „gemeldet“ läuft und jede Änderung im Verlauf steht.

**Probebetrieb:** eine Gruppe, möglichst vor den Hessischen Meisterschaften Block U14/U16 am 8./9. Mai 2027 in Fulda. Voraussetzung ist die Datenschutzklärung.

### Stufe 3: Offizielle Wettkämpfe

- [ ] Quellenabruf für LADV, sobald der Zugang da ist
- [ ] Vorschlagsliste für Trainer, gefiltert nach Altersklasse und Umkreis
- [ ] Übernahme mit Meldeschluss, Wettbewerben und Ausschreibung
- [ ] Hinweis bei geänderter Frist oder Absage
- [ ] XML-Meldedatei, falls sie angenommen wird

**Fertig, wenn** eine neue Ausschreibung ohne Handarbeit als Vorschlag erscheint.

**Ohne LADV-Zugang:** geprüfter Import aus den Terminplänen, Meldeschluss von Hand.

### Stufe 4: Kalender, Begleitung, Verwandte

- [ ] Freigaben durch Eltern, mit Ablauf und Sperre
- [ ] Fahrtenkarte mit „Ich fahre“ und „Ich kann nicht“, auch ohne Konto
- [ ] Persönliches Kalender-Abo
- [ ] Suche nach Zeitraum und Umkreis
- [ ] Anbindung des großen Kalenders (E5)

**Fertig, wenn** Opa eine Fahrt zusagt, der Onkel einen Treffer findet und eine Sperre sofort wirkt.

### Stufe 5: Zweite Sportart

- [ ] Regelpaket-Schnittstelle festlegen: Einteilung, Teilnahmeart, Prüfungen, Ergebnisformat
- [ ] Zweite Sportart mit einem echten Verein auswählen
- [ ] Trainingsfahrten und wiederkehrende Termine

**Fertig, wenn** das zweite Regelpaket ohne Änderung am Kern läuft.

## 11. Datenschutz und Sicherheit

Dies ist eine technische Arbeitsliste und keine Rechtsberatung.

- [ ] Verantwortlichen, Rechtsgrundlage und Zweck festlegen
- [ ] Klären, ob ein Elternteil einwilligen kann oder beide nötig sind
- [ ] Vertrag zur Auftragsverarbeitung mit dem Serveranbieter
- [ ] Löschfristen, z. B. für ausgetretene Mitglieder und alte Freigaben
- [ ] Auskunft und Löschung für eine Person als Funktion
- [ ] Keine Gesundheitsdaten, auch nicht als Grund einer Absage
- [ ] Bis zur Klärung nur Demo-Daten

Das Repository ist öffentlich. Echte Namen, Exporte und Schlüssel dürfen dort nie landen. Der Debug-Schlüssel für die APK liegt ebenfalls offen im Repository, für einen verbreiteten Echtbetrieb braucht es einen eigenen geheimen Schlüssel.

## 12. Risiken

| Risiko | Folge | Gegenmaßnahme |
|---|---|---|
| LADV gibt keinen Zugang | Stufe 3 bleibt Handarbeit | Geprüfter Terminplan-Import, Stufe 2 hängt nicht davon ab |
| Großer Kalender plant anders | Doppelte Arbeit | Aufteilung vor Stufe 4 abstimmen |
| Eltern reagieren nicht | Meldung bleibt hängen | Interne Frist, Erinnerung, Trainer kann mit Vermerk übersteuern |
| Zu viele Sportarten auf einmal | Kern wird beliebig | Zweite Sportart erst in Stufe 5 |
| Onkel bucht nach unsicherem Termin | Ärger und Kosten | Status an jedem Treffer deutlich zeigen |

## 13. Quellen

- [LADV Public API 2.014, Stand 17.07.2024](https://html.ladv.de/api/2024-07-17-LADVAPIDokumentation-V2-014.pdf)
- [DLV/LADV Meldungen Datenformat 1.2, Stand 22.12.2023](https://html.ladv.de/api/2023-12-22-LADV-Meldungen-Datenformat-1.2.pdf)
- [LADV-Nutzungsbedingungen](https://ladv.de/page/view/nutzungsbedingungen.htm)
- [DLV-Wettkampfkalender](https://www.leichtathletik.de/wettkaempfe/termine/wettkampf-kalender)
- [Handball Westfalen: Anleitung handball.net](https://handballwestfalen.de/fileadmin/user_upload/2025-01-Handballdotnet.pdf)
- [Stiftung Datenschutz: Handreichung Minderjährigendaten 2.0](https://stiftungdatenschutz.org/fileadmin/Redaktion/Dokumente/Gutachten_Schutz_personenbezogener_Daten_Minderjaehriger/Handreichung-Minderjaehrigendaten-2.0-2026-04-18.pdf) (noch nicht ausgewertet, für E7 lesen)
- Meisterschaftstermine: `public/infos.js`, Stand 21.12.2026
