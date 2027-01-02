# dsh-ar-aging

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**Rein lokales Debitorenalterungs-Plugin für DeepSeek Harness: berechnet fünf feste Altersklassen ab Rechnungsdatum, Überfälligkeit ab Fälligkeitsdatum, Kundenübersichten und Top-Überfälligkeits-Rankings und exportiert SHA-256-geprüfte CSV-Dateien.**

![dsh-ar-aging Tool-Ergebniskarte in der DeepSeek Harness Web UI](docs/assets/dsh-ar-aging-tool-card-2026-12-13.png)

DSH `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · Keine Laufzeitabhängigkeiten

## Überblick

`dsh-ar-aging` verarbeitet Debitoren-CSV-Bücher in einer Einzelwährung (≤ 20 MB) vollständig offline mit drei Tools. Es trennt die Alterung nach `invoice_date` (`0-30`, `31-60`, `61-90`, `91-180`, `180+`) von der Überfälligkeit nach `due_date < as_of`, ordnet die wichtigsten überfälligen Kunden und exportiert Zusammenfassungs- oder Detail-CSVs ohne Netzwerkzugriff, Modellaufrufe oder Änderungen an Quelldateien.

> **Statushinweis**: Derzeit `alpha` und ausschließlich mit öffentlichen synthetischen Testdaten geprüft; enthält keine Kundendaten und erhebt keinen Anspruch auf Produktionsreife oder Prüfungsurteile.

## Schnellstart

1. Plugin installieren:

```sh
dsh plugin --profile <profile> add dsh-ar-aging
```

2. Registrierung prüfen und das Referenzbeispiel ausführen:

```sh
# macOS / Linux
dsh --profile <profile> --dump-config | grep dsh-ar-aging
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-ar-aging
node samples/quickstart/run.mjs --check
```

3. Den Agenten mit Ihrem Debitoren-CSV anweisen:

```text
Erstelle eine Debitorenalterungsliste zum Stichtag 2026-06-30 mit fünf Altersklassen, Kundenübersicht und Top-überfälligen Kunden und exportiere die CSV.
```

![dsh-ar-aging Schnellstart-Ausgabe](docs/assets/quickstart.png)

Zum Deinstallieren `dsh plugin --profile <profile> remove dsh-ar-aging` ausführen.

## Kernfunktionen

- **Doppeluhr-Alterung in fünf Klassen**: Berechnet das Alter ab `invoice_date` in `0-30`, `31-60`, `61-90`, `91-180` und `180+`, während die Überfälligkeit strikt aus `due_date < as_of` ermittelt wird.
- **Kundenübersichten & Top-Überfällige**: Sortiert Kunden nach offenem Saldo und listet die wichtigsten überfälligen Konten (`top_n` Standard `5`, Bereich `1–50`).
- **Zwei CSV-Export-Layouts**: Unterstützt `layout=summary` (Kunden × Altersklassen-Matrix mit `TOTAL`-Zeile) und `layout=detail` (eine Zeile pro offener Rechnung) inklusive `sha256`-Prüfsumme.
- **Keine Abhängigkeiten & klare Fehlercodes**: Unterstützt RFC-4180-CSV, chinesische Spaltenaliase, GBK-Fallback und strukturierte Fehlercodes (`E_AR_XXX`) mit Handlungsempfehlung.

## Funktionsweise

![dsh-ar-aging Architekturdiagramm](docs/assets/dsh-ar-aging-flow-v5-light.svg)

`ar_ingest` prüft CSV-Kopfzeilen, Einzelwährungs-Konsistenz und ganzzahlige Cent-Beträge (mit 5-Zeilen-Vorschau). `ar_aging` berechnet Altersklassen und Überfälligkeitsquote zum expliziten Stichtag `as_of` (beglichene Rechnungen werden ausgeschlossen). `ar_export` speichert die Ergebnis-CSV unter `$DSH_HOME/dsh-ar-aging/exports/`.

## Befehle, Tools & UI

| Tool | Risiko | Zweck |
|---|---|---|
| `ar_ingest` | R0 schreibgeschützt | Prüft und normalisiert ein AR-CSV-Buch, liefert Summen und 5-Zeilen-Vorschau |
| `ar_aging` | R0 schreibgeschützt | Berechnet fünf Altersklassen, Kundensummen, Überfälligkeitsquote und Top-Überfällige |
| `ar_export` | R1 lokaler Schreibzugriff | Exportiert `summary`- oder `detail`-CSV lokal und liefert Pfad sowie `sha256` |

## Konfiguration

Es sind keine Cordis-Konfigurationsschlüssel erforderlich; alle Optionen werden beim Tool-Aufruf übergeben. Details zu Parametern, Spaltenaliasen, Regeln und `DSH_AR_AGING_HOME` finden Sie in [docs/configuration.md](docs/configuration.md).

```yaml
- insert:
    - id: dsh-ar-aging
      name: dsh-ar-aging
```

## Sicherheitsgrenzen, Berechtigungen & bekannte Einschränkungen

- **Lese-/Schreibgrenzen**: Liest nur die angegebene CSV-Datei (≤ 20 MB) und schreibt ausschließlich in `$DSH_HOME/dsh-ar-aging/exports/`. Quell-CSVs bleiben unverändert.
- **Offline-Ausführung**: Keine Netzwerkanfragen, externen Dienste oder Modellaufrufe.
- **Funktionsgrenzen**: Nur eine Währung pro Datei (keine Währungsumrechnung); keine negativen Gutschriften, Wertberichtigungen, Abschreibungen oder direkte PDF-/Excel-Eingaben.

## Kompatibilität

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**: `^24.22.3 || >=26.13.1` (keine Laufzeitabhängigkeiten)
- **Peer Dependencies**: `@deepseek-ai/cordis`, `@deepseek-ai/dsh-tools`

## Erweiterungen & fortgeschrittene Nutzung

Überschreiben Sie das lokale Ausgabeverzeichnis in Tests über `DSH_AR_AGING_HOME`, oder führen Sie `pnpm run quickstart` aus, um gegen den 13-zeiligen synthetischen Referenzdatensatz (`samples/quickstart/expected/result.json`) zu prüfen.

## FAQ

- **Wird die Alterung ab Rechnungs- oder Fälligkeitsdatum berechnet?**
  Die Alterung nutzt `invoice_date` (`as_of - invoice_date`), die Überfälligkeit hingegen `due_date` (`due_date < as_of`). Eine 100 Tage alte, noch nicht fällige Rechnung erscheint in `91-180` mit `0` überfälligem Betrag.
- **Wie werden mehrere Währungen behandelt?**
  Eine CSV-Datei darf nur einen dreistelligen Währungscode enthalten; gemischte Währungen lösen `E_AR_CSV_ROW` aus. Teilen Sie Dateien nach Währung auf oder rechnen Sie vorab im ERP um.
- **Sind Beträge in vollen Währungseinheiten oder Cent angegeben?**
  Tool-Eingaben und JSON-Ausgaben nutzen ganzzahlige Cent (`128000000` = 1.280.000,00), während exportierte CSVs Werte mit zwei Nachkommastellen formatieren.

## Ökosystem & Interoperabilität

Arbeitet direkt mit `dsh-ar-collection`, `dsh-ap-three-way` und `dsh-bankrec` aus der PerryLink-Finanzfamilie zusammen. Den Gesamtkatalog finden Sie in [docs/family.md](docs/family.md).

## Entwicklung & Lizenz

- Lokale Prüfung: `pnpm run check` (führt `lint`, `typecheck`, `test`, `check:readmes` und `gate` aus)
- Lizenz: Apache-2.0 (siehe [LICENSE](LICENSE))

© PerryLink · Apache-2.0
