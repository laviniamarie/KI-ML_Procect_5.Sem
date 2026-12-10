PY ?= python

.PHONY: install notebook config real check clean metrics downstream plots augment plots2 plots2-pres emb all

install:
	pip install -r requirements.txt

notebook:   ## M2/M7: Colab-Notebooks (Teil 1 + Teil 2) aus der Config erzeugen
	$(PY) src/build_colab_notebook.py
	$(PY) src/build_colab_notebook.py --part 2

config:
	$(PY) src/common.py

real:        ## M1: echte Daten laden und speichern
	$(PY) src/01_prepare_real.py

check:       ## M2: Rohausgaben parsen + Synth-CSVs pruefen
	$(PY) src/02_parse_synthetic.py
	$(PY) src/02_check_synthetic.py

clean:       ## M3: Duplikate/kaputte Ausgaben entfernen, gleich gross samplen
	$(PY) src/03_clean.py

metrics:     ## M4: intrinsische Metriken
	$(PY) src/04_intrinsic_metrics.py

downstream:  ## M5: TF-IDF + LogReg, Macro-F1
	$(PY) src/05_downstream.py

plots:       ## M6: Plots und SUMMARY.md
	$(PY) src/06_plots_summary.py

augment:     ## M9: Teil 2 - real_small + Synth, Filter, Mischanteile, Lernkurve
	$(PY) src/07_augment.py

plots2:      ## M10: Grafiken Teil 2
	$(PY) src/08_plots_part2.py

plots2-pres: ## Praesentationsfassung: 3 Grafiken, 4 Generierungsarten mit Fachbegriffen -> results/figures/praesentation/
	$(PY) src/08_plots_part2.py --praesentation

emb:         ## M11: Teil 1 + 2 mit zweitem Klassifikator (MiniLM-Embeddings), Dateien *_emb
	$(PY) src/05_downstream.py --clf emb
	$(PY) src/07_augment.py --clf emb

all: real check clean metrics downstream plots augment emb plots2
