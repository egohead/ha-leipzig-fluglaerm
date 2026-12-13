<img src="custom_components/leipzig_fluglaerm/brand/icon.png" width="96" alt="Flugzeug mit Schallwellen">

# Fluglärm Leipzig

Eigene Integration für Home Assistant. Sie liest alle 15 Minuten die öffentlichen Tagesstatistiken für [Schloss Gundorf](https://www.dfld.de/Mess.php?R=9&S=53) und [Ökobad Lindenthal](https://www.dfld.de/Mess.php?R=9&S=55) beim Deutschen Fluglärmdienst. Jede Station wird unabhängig aktualisiert.

## Installation mit HACS

1. In HACS im Menü „Benutzerdefinierte Repositories“ öffnen.
2. `https://github.com/egohead/ha-leipzig-fluglaerm` als **Integration** hinzufügen.
3. „Fluglärm Leipzig“ herunterladen und Home Assistant Core neu starten.
4. Unter **Einstellungen → Geräte & Dienste → Integration hinzufügen** nach „Fluglärm Leipzig“ suchen und bestätigen.

Das Projekt ist eine unabhängige Community-Integration. Die Stationsauswahl ist fest. Ein DFLD-Konto oder ein Standortzugriff ist nicht erforderlich. Alle 15 Minuten werden zwei öffentliche Webseiten abgerufen. Änderungen am Tabellenformat können die Auswertung unterbrechen.

## Manuelle Installation

Den Ordner `custom_components/leipzig_fluglaerm` unterhalb des Konfigurationsverzeichnisses ablegen, Core neu starten und „Fluglärm Leipzig“ unter Geräte & Dienste hinzufügen. Entfernen über Geräte & Dienste beendet die Abrufe.

## Verlauf lesen

Jede Station liefert acht Sensoren. Der Messtag folgt der Ortszeit in Leipzig. Die Überflugzahl, die Summe aus Nacht und Kernnacht und der Maximalpegel gelten für den jeweiligen DFLD-Kalendertag. Uhrzeit und Pegel des letzten erkannten Überflugs beziehen sich ebenfalls auf diesen Tag. Der Fluglärm Lden enthält Zuschläge für Abend und Nacht. Der Gesamtlärm Leq3 umfasst alle Geräusche. Beide Pegel sind kumulierte Werte der Tagesstatistik.

Kein erkannter Überflug ergibt bei vorliegenden Messdaten die Anzahl null und unbekannte Ereignispegel. Fehlen Messdaten oder passt die Tabelle nicht zum angefragten Tag, wird die Station als nicht verfügbar angezeigt. Der nächste Abruf versucht es erneut.

Home Assistant zeichnet die Zustände ab Einrichtung gemäß Recorder-Konfiguration auf. Für Tageszahlen im Statistikdiagramm das Maximum pro Tag wählen. Einzelne Überflüge zwischen zwei Abrufen sind in der Tageszahl enthalten, im Sensor für den letzten Überflug erscheint jeweils nur das jüngste Ereignis. Es erfolgt kein historischer Import.

Die [Stadt Leipzig](https://www.leipzig.de/leben-in-leipzig/natur-und-umwelt/umwelt-und-naturschutz/laermschutz/fluglaerm) beschreibt die Messungen als Orientierung. Die automatische Erkennung kann Überflüge übersehen und andere Geräusche als Überflug einstufen.

## Tests

Mit installiertem Home Assistant Core 2026.12.2 im Projektverzeichnis `python -m unittest discover -s tests` ausführen.

## Lizenz

Der Quellcode steht unter der MIT-Lizenz. Die Messdaten stammen vom DFLD und sind nicht Bestandteil der Softwarelizenz.
