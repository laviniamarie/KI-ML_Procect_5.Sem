# Synthetische Trainingsdaten: naiver vs. diverser Prompt (Banking77)

Kleines ML-Experiment für das Modul „Vertiefung KI und ML“ (DHBW, 5. Semester).

**Forschungsfrage:** Erzeugt ein auf Vielfalt ausgelegter Prompt bessere synthetische Trainingsdaten (Text) als ein naiver Prompt?
**Hypothese:** Diverse synthetische Daten sind vielfältiger und führen zu einem besseren Klassifikator auf **echten** Testdaten.

## Aufbau
- Echte Daten: Banking77 (PolyAI, CC-BY-4.0), 5 Intents (inkl. ähnlichem Paar `card_arrival` / `card_delivery_estimate`)
- Bedingungen: `real_small` (10/Intent), `synth_naive` und `synth_diverse` (je 50/Intent, gleiches Modell, gleiche Temperatur, nur der Prompt unterscheidet sich), Referenz `real_matched` (50 echte/Intent)
- Generator: Qwen2.5-3B-Instruct in Google Colab (T4)
- Metriken: Cosine-Similarity (all-MiniLM-L6-v2), distinct-2, Macro-F1 (TF-IDF + Logistic Regression), Label-Treue

## Setup (lokal / CPU)
```bash
pip install -r requirements.txt
make config   # prüft, ob die Config lädt
```

## Ablauf
| Schritt | Befehl | Ergebnis |
|---|---|---|
| M1 echte Daten | `make real` | `data/real/*.csv` |
| M2 Generierung | Colab-Notebook (siehe unten), dann `make check` | `data/synthetic/*.csv` |
| M3 Bereinigen | `make clean` | `data/processed/`, `results/duplicate_rates.csv` |
| M4 Metriken | `make metrics` | `results/intrinsic_metrics.csv` |
| M5 Downstream | `make downstream` | `results/downstream_f1.csv` |
| M6 Plots | `make plots` | `results/figures/*.png`, `results/SUMMARY.md` |

Alle Parameter stehen in `configs/config.yaml`. Fortschritt: siehe `ROADMAP.md`.

## Colab-Anleitung (Generierung)
_Wird in M2 ergänzt._
