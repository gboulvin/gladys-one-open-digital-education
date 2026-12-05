# ONE / Open Digital Education

Schulportal für Grundschulen in Frankreich: Mitteilungsheft (cahier de liaison), Nachrichten und Kalender, gelesen von der Plattform ONE / Open Digital Education. Nur Cloud.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **ONE / Open Digital Education** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und tragen Sie ein:

- **Portaladresse**: die Adresse Ihres Schulportals, beginnend mit `https://`.
- **Benutzername** und **Passwort**: die des Elternkontos. Das Passwort wird von Gladys gespeichert und nie in die Logs geschrieben.
- **Aktualisierungsintervall**: wie oft das Portal gelesen wird (mindestens 5 Minuten, standardmäßig 15).

Klicken Sie auf **Verbindung testen**: Eine Erfolgsmeldung zeigt die Zähler.

## Verwendung

Legen Sie das Gerät **ONE school portal** im Tab Erkennung an. Es hat vier schreibgeschützte Werte: ungelesene Nachrichten, ungelesene Mitteilungen, Termine heute und der nächste Termin.

## Szenen und Dashboards

- **Auslöser**: _Neue Mitteilung im Mitteilungsheft_ (Filter nach Autor; Variablen: Titel, Autor, Datum) und _Neue ungelesene Nachricht_ (Variable: Anzahl). Beim Start vorhandene Mitteilungen lösen nichts aus.
- **Aktion**: _Schuldaten aktualisieren_ liest das Portal sofort und liefert die drei Zähler.
- **Widget**: _Schulübersicht_ zeigt Live-Zähler, die nächsten Termine und eine Schaltfläche zum Aktualisieren.

## Gut zu wissen

Die Plattform wird über dieselben Webseiten wie die Elternseite gelesen. Nicht jede Schule aktiviert jede Anwendung: Eine fehlende zählt als null. Lehnt das Portal die Anmeldung ab, wird das Verbindungssymbol rot.
