# Rekrut-Trainer

Offline-Lern-App (PWA) für die Vorbereitung auf den Grundwehrdienst im Österreichischen Bundesheer:
Dienstgrade, Barette, Waffenfarben, Heereswissen, Waffen und das NATO-Alphabet.
Inoffiziell, keine Veröffentlichung des Bundesheeres.

## Aufs Handy (Samsung / Android)
1. Die veröffentlichte Adresse in **Chrome** öffnen.
2. Menü ⋮ → **Zum Startbildschirm hinzufügen** → **Installieren**.
3. Einmal öffnen. Danach läuft die App komplett **offline** (auch im Flugmodus).

Der Lernfortschritt wird nur auf dem Gerät gespeichert (localStorage).

## Lokal testen
```
python -m http.server 8765
```
Dann http://localhost:8765 öffnen.

## Aufbau
- `index.html`: Seite und Navigation
- `js/data.js`: alle Lerninhalte (hier Inhalte korrigieren oder ergänzen)
- `js/insignia.js`: zeichnet Dienstgradabzeichen und Barette als SVG
- `js/app.js`: Lernlogik (Leitner-System), Spiele, Nachschlagen
- `sw.js`: Offline-Cache. **Nach jeder Änderung `CACHE` hochzählen** (z. B. `v2`), damit Handys das Update laden.

## Lernmethode
Aktives Abrufen und verteiltes Wiederholen (Dunlosky et al., 2013).
Richtig beantwortete Karten kommen nach 1, 2, 4, 8, 16, 32 und 60 Tagen wieder.
Falsch beantwortete fallen in Box 1 zurück und kommen in derselben Runde nochmals.
