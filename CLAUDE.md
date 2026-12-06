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
- M2 teilweise: Prompts in config.yaml (`prompts:`), Notebook via `make notebook` (src/build_colab_notebook.py), Prüfskript `make check`.
  Wartet auf Upload von synth_naive.csv / synth_diverse.csv / synth_raw_outputs.csv in data/synthetic/ durch den Nutzer → dann pullen + `make check`.
