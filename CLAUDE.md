# CLAUDE.md

## Projektziel
Uni-Experiment (DHBW, „Vertiefung KI und ML“, 10-min-Präsentation): Liefert ein auf Vielfalt ausgelegter Prompt bessere synthetische Trainingsdaten als ein naiver Prompt? Gemessen intrinsisch (Diversität) und extrinsisch (Macro-F1 auf echtem Banking77-Testset). Ein negatives Ergebnis ist gültig – dann erklären, warum. Ziel: schlank und präsentierbar, nicht vollständig.

## Arbeitsweise (vom Nutzer vorgegeben)
- Immer nur EINEN Milestone abarbeiten → kurz testen → in ROADMAP.md abhaken → commit + push → Stichpunkt-Bericht → auf OK warten.
- Planänderungen erst nach OK umsetzen und in ROADMAP.md („Änderungen am ursprünglichen Plan“) mit Begründung festhalten.
- Aktiv auf Risiken hinweisen. Kommunikation auf Deutsch.
- Branch: `claude/zealous-volta-nmlccd`.

## Struktur
- `configs/config.yaml` – einzige Quelle für Intents (+ Beschreibung), Größen, Modell, Temperatur, Seeds, Pfade
- `src/common.py` – `load_config()`, `set_seed()`, `path(cfg, key)`
- `src/0X_*.py` – ein Skript pro Schritt, aufrufbar über `make <ziel>` (siehe Makefile)
- `notebooks/generate_synthetic_colab.ipynb` – eigenständig (Repo ist privat, kein Klon in Colab); wird per `make notebook` aus der Config generiert → nie von Hand editieren
- `data/real/`, `data/synthetic/` (manueller Upload durch Nutzer), `data/processed/`
- `results/` (CSV/JSON/SUMMARY.md), `results/figures/` (PNGs, folientauglich)

## Konventionen
- CSV-Spalten: `text, intent` (Intent immer als Name, nie als ID); Synth zusätzlich `condition, call_id, persona, style, length`
- Feste Seeds aus der Config; Ergebnisse als CSV/JSON
- Prompts und Synth-Daten auf Englisch (Banking77 ist englisch)
- Nur CPU lokal; Generierung nur in Colab; keine kostenpflichtigen APIs
- Plots: große Schrift, 16:9, PNG mit dpi ≥ 150

## Aktueller Stand
- M0 erledigt (Struktur, Config, Installation getestet mit Python 3.13).
- M1 erledigt: Banking77 über HF-Standardweg geladen. data/real/: real_train_full (604), real_small (50), test (200 = 40/Intent). Kein train/test-Overlap.
  Auffällig: card_arrival/card_delivery_estimate überlappen inhaltlich schon in den echten Labels (Label-Rauschen).
- M2 erledigt: Qwen2.5-3B-Instruct in Colab, 140 Aufrufe. Referenz = data/synthetic/synth_raw_outputs.csv; synth_naive/diverse.csv werden daraus lokal geparst (`make check` = 02_parse + 02_check; Parser src/synth_parsing.py, auch ins Notebook eingebettet).
  Ergebnis: naive 350, diverse 345 Sätze (1 diverser Aufruf lieferte nur Zahlen), 0 exakte Duplikate, 4 abgeschnitten.
  Auffällig: Synth viel länger als real (naiv 27.5, divers 21.0, real 10.5 Wörter); naiv 36 % beginnen mit Hi/Hello/Dear; 11 naive Sätze mit [Platzhalter]; gleicher Satzanfang (5 Wörter): naiv 80, divers 22.
- M3 erledigt (`make clean`): entfernt naiv 11 Platzhalter; divers 1 Platzhalter + 7 Kauderwelsch. 0 exakte Duplikate, 0 Test-Leaks. Fast-Duplikate (erste 5 Wörter): naiv 23,1 %, divers 6,7 %.
  data/processed/synth_{naive,diverse}.csv: je 250 (50/Intent). results/duplicate_rates.csv.
- Nächster Schritt: M4 (intrinsische Metriken).
