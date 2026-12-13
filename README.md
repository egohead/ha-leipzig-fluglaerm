<img src="custom_components/leipzig_fluglaerm/brand/icon.png" width="96" alt="Flugzeug mit Schallwellen">

# Fluglärm Leipzig

Eigene Integration für Home Assistant. Sie liest alle 15 Minuten die öffentlichen Tagesstatistiken für [Schloss Gundorf](https://www.dfld.de/Mess.php?R=9&S=53) und [Ökobad Lindenthal](https://www.dfld.de/Mess.php?R=9&S=55) beim Deutschen Fluglärmdienst. Jede Station wird unabhängig aktualisiert.

## Installation mit HACS

1. In HACS im Menü „Benutzerdefinierte Repositories“ öffnen.
2. `https://github.com/egohead/ha-leipzig-fluglaerm` als **Integration** hinzufügen.
3. „Fluglärm Leipzig“ herunterladen und Home Assistant Core neu starten.
4. Unter **Einstellungen → Geräte & Dienste → Integration hinzufügen** nach „Fluglärm Leipzig“ suchen und bestätigen.

Das Projekt ist eine unabhängige Community-Integration. Ein DFLD-Konto oder ein Standortzugriff ist nicht erforderlich. Die Integration ruft je ausgewähltem Messpunkt alle 15 Minuten eine öffentliche Webseite ab. Änderungen am Tabellenformat können die Auswertung unterbrechen.

## Manuelle Installation

Den Ordner `custom_components/leipzig_fluglaerm` unterhalb des Konfigurationsverzeichnisses ablegen, Core neu starten und „Fluglärm Leipzig“ unter Geräte & Dienste hinzufügen. Entfernen über Geräte & Dienste beendet die Abrufe.

## Dashboard

**Fluglärm** erscheint automatisch in der Seitenleiste. Die Vergleichsspalten zeigen den heutigen Stand und die letzte abgeschlossene Nacht (22 bis 06 Uhr in Leipzig). Vor 06 Uhr ist das die Nacht davor. Der Tag umfasst 06 bis 22 Uhr. Der Nacht-Sensor in der Entitätenliste folgt hingegen den DFLD-Zeiträumen eines Kalendertags.

Im Balkendiagramm einen Tag auswählen, um Ereigniszeiten, Maxima und die Verteilung pro Stunde zu sehen. Bei mehreren Ereignissen pro Stunde liefert die Quelle nur das höchste Ergebnis der Stunde. In diesem Fall bleibt der Einzelpegel des letzten Ereignisses unbekannt. Die Zahlen der beiden Stationen lassen sich nicht zu einer Zahl eindeutiger Flüge addieren.

Die gleiche Ansicht kann in ein vorhandenes Dashboard eingebunden werden. Dazu eine manuelle Karte in einer Panel-Ansicht anlegen und folgenden Inhalt einsetzen.

```yaml
type: custom:leipzig-noise-card
```

Die Integration registriert das JavaScript-Modul selbst. Nach Installation oder Update Core neu starten und die Oberfläche neu laden. Wer die Integration entfernt, sollte die manuell ergänzte Karte ebenfalls entfernen.

## Messpunkte und Hinweise

Über **Geräte & Dienste → Fluglärm Leipzig → Konfigurieren** mindestens eine Station auswählen. Voreingestellt sind die beiden städtischen Stationen. Zusätzlich stehen Böhlitz-Ehrenberg, Stahmeln 1 und 2 sowie Bad Lauchstädt 1 zur Verfügung. Die Auswahl bestimmt, welche Daten Home Assistant abruft. Unter **Messpunkte** blendet jeder Benutzer eine Teilmenge in seinem Browser ein oder aus. Das Ausblenden ändert keine Benachrichtigungen.

Im Wochenvergleich zwischen Überflügen, Spitzenpegel und Lden umschalten. Das Tagesprofil zeigt die gemeldeten Stundenmaxima in dB(A). In den Nachtstunden ist der Hintergrund heller. Lücken sind keine Stille.

Standardmäßig erzeugt die Integration oberhalb von 70 dB(A) am Tag oder 60 dB(A) in der Nacht einen dauerhaften Hinweis in Home Assistant. Die Prüfwerte lassen sich ändern, die Benachrichtigungen abschalten. Je Station und Tag wird eine Meldung aktualisiert. Der Archivvergleich bleibt im Dashboard verfügbar. Mit „E-Mail entwerfen“ öffnet sich ein Entwurf im Mailprogramm an den [Fluglärmschutzbeauftragten](https://www.mobilitaet.sachsen.de/fluglaermschutzbeauftragter-4146.html). Bitte Zeiten, Beobachtung und Empfänger prüfen. Die Integration sendet keine E-Mails.

## Rechtliche Einordnung

Die persönlichen Prüfwerte sagen nichts darüber aus, ob ein Flug rechtmäßig war. Für bestehende zivile Flughäfen wie Leipzig/Halle beschreibt [§ 2 FluLärmG](https://www.gesetze-im-internet.de/flul_rmg/__2.html) Schutzzonen. Tagsüber gelten für den berechneten Dauerschallpegel außen 65 bzw. 60 dB(A) als Zonengrenzen. Nachts gelten 55 dB(A) außen und eine zusätzliche Häufigkeitskontur von sechs Überschreitungen von 57 dB(A) innen je Nacht im Mittel. Die [Anlage zu § 3](https://www.gesetze-im-internet.de/flul_rmg/anlage.html) definiert die Zeiträume und die Berechnung über die sechs verkehrsreichsten Prognosemonate. Die [sächsischen Schutzkarten](https://www.umwelt.sachsen.de/larmschutz-durch-siedlungssteuerung-20231.html) und mögliche [weitergehende Vorgaben](https://www.gesetze-im-internet.de/flul_rmg/__13.html) sind für die Einordnung eines Grundstücks wichtig. Stand 13. Dezember 2026.

## Verlauf lesen

Jede Station liefert acht Sensoren. Der Messtag folgt der Ortszeit in Leipzig. Die Überflugzahl, die Summe aus Nacht und Kernnacht und der Maximalpegel gelten für den jeweiligen DFLD-Kalendertag. Uhrzeit und Pegel des letzten erkannten Überflugs beziehen sich ebenfalls auf diesen Tag. Der Fluglärm Lden enthält Zuschläge für Abend und Nacht. Der Gesamtlärm Leq3 umfasst alle Geräusche. Beide Pegel sind kumulierte Werte der Tagesstatistik.

Kein erkannter Überflug ergibt bei vorliegenden Messdaten die Anzahl null und unbekannte Ereignispegel. Fehlen Messdaten oder passt die Tabelle nicht zum angefragten Tag, wird die Station als nicht verfügbar angezeigt. Der nächste Abruf versucht es erneut.

Home Assistant zeichnet die Zustände ab Einrichtung gemäß Recorder-Konfiguration auf. Für Tageszahlen im Statistikdiagramm das Maximum pro Tag wählen. Einzelne Überflüge zwischen zwei Abrufen sind in der Tageszahl enthalten, im Sensor für den letzten Überflug erscheint jeweils nur das jüngste Ereignis. Das Dashboard ruft zusätzlich die sieben zurückliegenden Kalendertage direkt beim DFLD ab und speichert sie lokal zwischen. Fehlende Tage werden stündlich erneut angefragt. Das Archiv schreibt keine rückdatierten Zustände in den Recorder.

Die [Stadt Leipzig](https://www.leipzig.de/leben-in-leipzig/natur-und-umwelt/umwelt-und-naturschutz/laermschutz/fluglaerm) beschreibt die Messungen als Orientierung. Die automatische Erkennung kann Überflüge übersehen und andere Geräusche als Überflug einstufen.

## Tests

Mit installiertem Home Assistant Core 2026.12.2 im Projektverzeichnis `python -m unittest discover -s tests` ausführen. Die Zeitgrenzen im Dashboard lassen sich mit `node tests/dashboard.cjs` prüfen.

## Lizenz

Der Quellcode steht unter der MIT-Lizenz. Die Messdaten stammen vom DFLD und sind nicht Bestandteil der Softwarelizenz.

Die Gestaltung orientiert sich an [Unslop von Damir Sokolovsky](https://github.com/heydamir/unslop) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Die Messansicht ist eigens für diese Integration umgesetzt.
