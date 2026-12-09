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
| M9 Anreicherung (Teil 2) | `make augment` (~2 min) | `results/augment_f1.csv`, `mix_ratios.csv`, `learning_curve.csv`, `filter_stats.csv` |
| M11 Zweiter Klassifikator | `make emb` (~1,5 min) | `results/*_emb.csv`, `*_emb.json` |
| M10 Plots Teil 2 | `make plots2` (~1 min) | `results/figures/p2_*.png`, `results/SUMMARY.md` (Teil 2 + Storyline) |

Alle Parameter stehen in `configs/config.yaml`. Fortschritt: siehe `ROADMAP.md`.

## Colab-Anleitung (Generierung)
Das Notebook `notebooks/generate_synthetic_colab.ipynb` ist eigenständig (kein Repo-Klon nötig). Es wird mit `make notebook` aus `configs/config.yaml` erzeugt.

1. **Notebook herunterladen:** auf GitHub (Branch `claude/zealous-volta-nmlccd`) → `notebooks/generate_synthetic_colab.ipynb` → Download-Button („Download raw file“).
2. **In Colab öffnen:** https://colab.research.google.com → *Datei → Notebook hochladen* → Datei auswählen.
3. **GPU aktivieren:** *Laufzeit → Laufzeittyp ändern → T4 GPU → Speichern*.
4. **Ausführen:** *Laufzeit → Alle ausführen*. Die Warnung „nicht von Google erstellt“ mit *Trotzdem ausführen* bestätigen.
   Dauer: ca. 2–3 min Modell-Download + ca. 5–15 min Generierung. Abschnitt 3 zeigt die Beispiel-Prompts, Abschnitt 6 Anzahlen und Beispiele.
   Optional zuerst `QUICK_TEST = True` in Zelle 1 für einen Probelauf (ca. 2 min).
5. **CSVs herunterladen:** Zelle 7 lädt `synth_naive.csv`, `synth_diverse.csv` und `synth_raw_outputs.csv` automatisch herunter (Browser-Popup ggf. erlauben). Alternativ links im Ordner-Symbol per Rechtsklick → Herunterladen.
6. **Auf GitHub hochladen:** Repo öffnen → Branch-Auswahl oben links auf **`claude/zealous-volta-nmlccd`** stellen → in den Ordner `data/synthetic/` wechseln → *Add file → Upload files* → alle drei CSVs hineinziehen → *Commit directly to the `claude/zealous-volta-nmlccd` branch* → *Commit changes*.
7. Claude Bescheid geben; dann `git pull` und `make check`.

### Teil 2 (Bank-Szenario): zweiter Colab-Lauf
Gleicher Ablauf wie oben, nur mit anderem Notebook und anderen Dateien:

1. Notebook herunterladen: https://github.com/laviniamarie/KI-ML_Procect_5.Sem/blob/claude/zealous-volta-nmlccd/notebooks/generate_synthetic_colab_v2.ipynb → Download-Symbol („Download raw file“).
2. In Colab: *Datei → Notebook hochladen* → `generate_synthetic_colab_v2.ipynb`.
3. *Laufzeit → Laufzeittyp ändern → T4 GPU → Speichern*.
4. *Laufzeit → Alle ausführen* → „Trotzdem ausführen“. Abschnitt 2 muss `device: cuda` zeigen.
5. Am Ende werden **`synth_naive_fewshot.csv`, `synth_diverse_fewshot.csv`, `synth_paraphrase.csv`, `synth_raw_outputs_v2.csv`** heruntergeladen (Mehrfach-Download erlauben). Abschnitt 3 zeigt `210 Aufrufe`.
6. Hochladen nach https://github.com/laviniamarie/KI-ML_Procect_5.Sem/tree/claude/zealous-volta-nmlccd/data/synthetic (Branch **`claude/zealous-volta-nmlccd`**) → *Add file → Upload files* → alle vier Dateien → *Commit directly to the `claude/zealous-volta-nmlccd` branch* → *Commit changes*.
7. Claude Bescheid geben → `git pull` und `make check`.

Wichtig: Die Teil-1-Dateien (`synth_naive.csv`, `synth_diverse.csv`, `synth_raw_outputs.csv`) bitte **nicht** erneut hochladen oder überschreiben.

**Falls etwas schiefgeht:** „CUDA out of memory“ → Notebook lädt automatisch das 1.5B-Fallback-Modell. Keine GPU verfügbar (Colab-Kontingent) → später erneut versuchen; auf CPU dauert es zu lange.
