# WKP – Termine, Meldungen, Staffeln

Eine Teamseite für Leichtathletik, angelehnt an Spond: Termine mit Zu-/Absage, Meldefristen, Disziplin-Meldungen und Staffelbesetzung. Reines HTML/CSS/JavaScript ohne Build-Schritt, die Seite liegt in `public/`.

## Funktionen

- **Termine** (Wettkampf, Training, Sonstiges) mit Ort, Uhrzeit, Infos und Zu-/Absage (Dabei / Vielleicht / Nein)
- **Meldefristen** mit Countdown (grün → gelb → rot). Nach Meldeschluss können Athleten nichts mehr ändern, Trainer schon.
- **Disziplin-Meldung** pro Wettkampf aus einem Katalog (Sprint, Hürden, Lauf, Sprung, Wurf, Mehrkampf, Gehen), mit Höchstzahl pro Person und optionaler Bestleistung
- **Altersklassen** nach DLV, automatisch aus Jahrgang, Geschlecht und Wettkampfjahr
- **Staffelbesetzung** (4×100, 4×400, 3×800, Schwedenstaffel …) mit Laufpositionen, Ersatzleuten und Warnungen: fehlende Zusage, falsche Altersklasse/Geschlecht, Doppelstarts, freie Positionen
- **Vereine und Startgemeinschaften**: Fremdmeldung für Athleten von Partnervereinen, Prüfung gemischter Staffeln (`public/vereine.js`)
- **Meisterschaftsplanung**: Unter *Meine* zeigt die App passende Meisterschaften nach Altersklasse und Hauptdisziplinen, einzeln oder alle auf einmal vormerkbar, mit Erinnerung in der App und als Kalenderdatei mit Alarm (`public/planung.js`). Vormerken ist keine Anmeldung beim Veranstalter.
- **Persönliche Betreuung**: Trainer planen die Meisterschaften der Athleten, die sie betreuen.
- **Meldeliste als CSV** (Excel-tauglich, Semikolon) für die Meldung beim Veranstalter
- **Chat pro Termin**
- **„Meine“-Übersicht**: offene Antworten, offene Meldefristen, eigene Starts; für Trainer eine Wettkampfübersicht

- **Kalender**: Monatsansicht mit Teamterminen, Meldeschluss und offiziellen Meisterschaften, filterbar nach Verband und Altersklasse. Mehrtägige Wettkämpfe erscheinen an jedem Tag.
- **Kalenderdatei (ICS)**: einzelne oder alle kommenden Termine für Google, Apple oder Outlook. Die Datei enthält nur eigene Meldungen, keine Namen anderer. Sie ist eine Momentaufnahme, ein Abo mit automatischen Änderungen braucht einen Server.
- **Wettkämpfe in der Nähe**: Zeitraum, Ort und Umkreis eingeben, z. B. für die Urlaubsplanung. Gerechnet wird auf dem Gerät per Luftlinie mit der Ortsliste in `public/kalender.js`.
- **Infos & Ergebnisse**: die wichtigsten Seiten für Wiesbaden (Wiesbadener Leichtathletik Verein, TV Waldstraße, LC Olympia, Kreis), Hessen (HLV, LADV), Deutschland (DLV) und DLV-Jugend mit Kurzbeschreibung, dazu Vereinstermine sowie Hessische, Süddeutsche und Deutsche Meisterschaften 2027 mit Filter nach Altersklasse. Trainer übernehmen eine Meisterschaft mit einem Tipp als Termin und können eigene Links ergänzen. Die Daten stehen in `public/infos.js` (Stand 21.12.2026, Wiesbadener Vereine 24.12.2026) und lassen sich dort pflegen.
- **Ergebnisse**: Nach dem Wettkampf tragen Trainer Leistung und Platz ein. Athleten sehen ihre Ergebnisse und automatisch ihre Bestleistungen. Pro Termin lassen sich Links zur Ausschreibung und zur offiziellen Ergebnisliste hinterlegen.

## Rollen und Sichtbarkeit

Anmeldung per persönlichem **Zugangscode** (vergibt der Admin unter *Team*).

| | Admin | Trainer | Athlet/in |
|---|---|---|---|
| Termine anlegen/ändern, Staffeln besetzen, für andere melden | ✓ | ✓ | – |
| Mitglieder und Zugangscodes verwalten, Einstellungen, Export und Import | ✓ | – | – |
| Sieht Athleten | alle | eigener Verein und Partnervereine einer StG | nur sich selbst |
| Teilnehmerliste | Namen | Namen (eigener Verein, Partner) | nur Anzahl + Trainer |
| Meldeliste (auch als CSV) | komplett | eigener Verein, Partner | nur eigene Meldung |
| Staffeln | alle | alle | nur eigene; Partnernamen nur, wenn der Admin das erlaubt |
| Chat | alles | alles | eigene Nachrichten + Trainer-Nachrichten (Athleten schreiben nur an die Trainer) |

**Wichtig:** Die Seite läuft komplett im Browser, die Daten liegen im `localStorage` des jeweiligen Geräts. Die Rollen trennen die Ansicht, sind aber kein Schutz gegen jemanden, der die Daten-Datei oder die Browser-Entwicklertools öffnet. Für echte Trennung zwischen mehreren Geräten braucht es ein Backend (z. B. Supabase oder Firebase mit Zeilen-Rechten). Den JSON-Export kann nur der Admin erstellen. Er enthält alle Zugangscodes und sollte nicht weitergegeben werden.

## Demo

Beim ersten Öffnen werden Demo-Daten geladen. Zugangscodes: `ADMIN`, `TRAINER`, `NINJA` (Trainer, betreut zwei Springer), `NILS14` (Weit- und Mehrfachsprung), `TIM15` (Sprung, mit Jahresplan), `LENA15`, `HANNAH15`, `JONAS16` (Athleten). Unter *Mehr → Alles löschen & neu starten* beginnt man mit einem leeren Team.

## Lokal starten

`public/index.html` im Browser öffnen, oder `python3 -m http.server -d public`. Tests: `npm test`.

## iPhone (Web-App)

Mac, App Store und Apple-Entwicklerkonto sind nicht nötig: Seite in Safari öffnen, **Teilen → Zum Home-Bildschirm**. Die Anleitung steht auch in der App (Anmeldeseite auf dem iPhone und *Mehr*).

- `public/manifest.webmanifest` und `public/icons/`: Name, Farbe und Logo „WKP“
- `public/sw.js`: Start ohne Netz. Mit Netz kommt immer die neueste Fassung. Neue Dateien dort in `DATEIEN` eintragen, `npm test` prüft das.
- `public/pwa.js`: Installationshilfe und Teilen-Menü für CSV, Kalenderdatei und JSON auf dem iPhone
- Die installierte App hat auf dem iPhone einen eigenen Datenspeicher, getrennt von Safari. Umzug: *Mehr → Daten exportieren*, dann in der App importieren.

## Android-App (APK)

**Download:** [WKP.apk (neueste Version)](https://github.com/tripledewey-ctrl/WKP/releases/latest/download/WKP.apk)
Auf dem Handy herunterladen, öffnen und „Installation aus unbekannten Quellen“ erlauben. Neue Versionen lassen sich einfach drüber installieren, die Daten bleiben erhalten.

Die App ist mit [Capacitor](https://capacitorjs.com) gebaut: Der Ordner `public/` ist die komplette App, `android/` ist ein normales Android-Studio-Projekt drumherum. Exporte (CSV, JSON) öffnen in der App das Teilen-Menü.

### Weiterentwickeln

1. Änderungen an der App immer in `public/` machen (HTML, CSS, JS). Zum schnellen Testen im Browser: `npm run serve` und `http://localhost:8080` öffnen.
2. Push auf den Standard-Branch: GitHub Actions (`.github/workflows/android.yml`) baut automatisch eine neue APK und legt sie als Release ab. Jede Version bekommt eine höhere Versionsnummer.
3. Lokal bauen (Node 24, JDK 21, Android SDK): `npm ci`, dann `npm run apk`. Die APK liegt in `android/app/build/outputs/apk/debug/`. Mit `npx cap open android` öffnet sich das Projekt in Android Studio.
4. Native Funktionen (Push-Benachrichtigungen, Kamera, Kalender …) kommen als Capacitor-Plugins dazu: `npm i @capacitor/<plugin>` und `npx cap sync android`.

Die APK ist mit einem festen Entwicklungs-Schlüssel (`android/keystore/debug.keystore`, Passwort `android`) signiert, damit Updates sich drüber installieren lassen. Für den Play Store braucht es einen eigenen, geheimen Release-Schlüssel.

## Veröffentlichen

- **GitHub Pages:** `.github/workflows/pages.yml` veröffentlicht `public/` bei jedem Push auf den Standard-Branch. Einmalig unter *Settings → Pages → Source* „GitHub Actions“ wählen.
- **GitLab Pages:** `.gitlab-ci.yml` veröffentlicht `public/` vom Standard-Branch.
