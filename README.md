# LA-Team – Termine, Meldungen, Staffeln

Eine Teamseite für Leichtathletik, angelehnt an Spond: Termine mit Zu-/Absage, Meldefristen, Disziplin-Meldungen und Staffelbesetzung. Reines HTML/CSS/JavaScript ohne Build-Schritt, die Seite liegt in `public/`.

## Funktionen

- **Termine** (Wettkampf, Training, Sonstiges) mit Ort, Uhrzeit, Infos und Zu-/Absage (Dabei / Vielleicht / Nein)
- **Meldefristen** mit Countdown (grün → gelb → rot). Nach Meldeschluss können Athleten nichts mehr ändern, Trainer schon.
- **Disziplin-Meldung** pro Wettkampf aus einem Katalog (Sprint, Hürden, Lauf, Sprung, Wurf, Mehrkampf, Gehen), mit Höchstzahl pro Person und optionaler Bestleistung
- **Altersklassen** nach DLV, automatisch aus Jahrgang, Geschlecht und Wettkampfjahr
- **Staffelbesetzung** (4×100, 4×400, 3×800, Schwedenstaffel …) mit Laufpositionen, Ersatzleuten und Warnungen: fehlende Zusage, falsche Altersklasse/Geschlecht, Doppelstarts, freie Positionen
- **Meldeliste als CSV** (Excel-tauglich, Semikolon) für die Meldung beim Veranstalter
- **Chat pro Termin**
- **„Meine“-Übersicht**: offene Antworten, offene Meldefristen, eigene Starts; für Trainer eine Wettkampfübersicht

## Rollen und Sichtbarkeit

Anmeldung per persönlichem **Zugangscode** (vergibt der Admin unter *Team*).

| | Admin | Trainer | Athlet/in |
|---|---|---|---|
| Termine anlegen/ändern, Staffeln besetzen, für andere melden | ✓ | ✓ | – |
| Mitglieder und Zugangscodes verwalten, Einstellungen, Import | ✓ | – | – |
| Sieht Athleten | alle | nur seine Trainingsgruppen (leer = alle) | nur sich selbst |
| Teilnehmerliste | Namen | Namen (eigene Gruppen) | nur Anzahl + Trainer |
| Meldeliste | komplett | eigene Gruppen | nur eigene Meldung |
| Staffeln | alle | alle | nur eigene; Partnernamen nur, wenn der Admin das erlaubt |
| Chat | alles | alles | eigene Nachrichten + Trainer-Nachrichten (Athleten schreiben nur an die Trainer) |

**Wichtig:** Die Seite läuft komplett im Browser, die Daten liegen im `localStorage` des jeweiligen Geräts. Die Rollen trennen die Ansicht, sind aber kein Schutz gegen jemanden, der die Daten-Datei oder die Browser-Entwicklertools öffnet. Für echte Trennung zwischen mehreren Geräten braucht es ein Backend (z. B. Supabase oder Firebase mit Zeilen-Rechten). Den JSON-Export nur an Trainer weitergeben, er enthält alle Zugangscodes.

## Demo

Beim ersten Öffnen werden Demo-Daten geladen. Zugangscodes: `ADMIN`, `SPRINT` (Trainer Sprint), `LAUF` (Trainerin Lauf & Wurf), `LENA15`, `HANNAH15`, `JONAS16` (Athleten). Unter *Mehr → Alles löschen & neu starten* beginnt man mit einem leeren Team.

## Lokal starten

`public/index.html` im Browser öffnen, oder `python3 -m http.server -d public`.

## Veröffentlichen

- **GitHub Pages:** `.github/workflows/pages.yml` veröffentlicht `public/` bei jedem Push auf den Standard-Branch. Einmalig unter *Settings → Pages → Source* „GitHub Actions“ wählen.
- **GitLab Pages:** `.gitlab-ci.yml` veröffentlicht `public/` vom Standard-Branch.
