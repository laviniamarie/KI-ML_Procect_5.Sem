# Roadmap

Arbeits-Branch: `claude/zealous-volta-nmlccd`

## M0 – Repo-Setup
- [x] Ordnerstruktur (src/, notebooks/, data/, results/, configs/)
- [x] requirements.txt, configs/config.yaml, Makefile, src/common.py
- [x] CLAUDE.md, ROADMAP.md, README ergänzen
Fertig wenn: Struktur steht, Installation läuft, alles gepusht.

## M1 – Echte Daten
- [x] Banking77 laden (HF → Parquet-Revision → GitHub-CSV), durchgehend Intent-Namen
- [x] 5 Intents laut Config, 3 Beispielzeilen pro Intent anzeigen
- [x] `real_small.csv` (10/Intent), `test.csv` (komplettes Testset der 5 Intents), `real_train_full.csv` speichern
Fertig wenn: CSVs in data/real/ und Beispiele gezeigt.

## M2 – Generierung (Colab)
- [x] Prompts (naiv, divers) schreiben, 2–3 Beispiel-Prompts zeigen
- [x] Eigenständiges Colab-Notebook (kein Repo-Klon), 70 Roh-Sätze pro Intent und Bedingung (lokal mit 0.5B-Modell auf CPU getestet)
- [x] README-Anleitung: hochladen, GPU, ausführen, CSVs herunterladen, auf GitHub in data/synthetic/ hochladen
- [x] Nach Upload: pullen, prüfen (Anzahl, Format, 3 Beispiele pro Bedingung)
Fertig wenn: beide CSVs geprüft in data/synthetic/.

## M3 – Bereinigen
- [x] Duplikate (normalisiert) und kaputte Ausgaben entfernen, Raten loggen
- [x] Beide Synth-Sets auf gleiche Größe pro Intent samplen
Fertig wenn: bereinigte Sets in data/processed/, results/duplicate_rates.csv existiert.

## M4 – Intrinsische Metriken
- [x] Mittlere paarweise Cosine-Similarity innerhalb jedes Intents, distinct-2, mittlere Satzlänge
Fertig wenn: results/intrinsic_metrics.csv existiert.

## M5 – Downstream
- [x] TF-IDF + LogReg auf real_small, real_matched, synth_naive, synth_diverse
- [x] Macro-F1 auf identischem Testset, 5 Seeds + Bootstrap-KI
- [x] Label-Treue: Prüfer auf real_train_full ordnet Synth-Sätze zu
Fertig wenn: results/downstream_f1.csv existiert.

## M6 – Plots und Zusammenfassung Teil 1
- [x] `src/06_plots_summary.py` generisch (Bedingungen aus results-CSVs, Teil 2 läuft später mit)
- [x] UMAP (real / naiv / divers), F1-Balken mit KI, Beispieltabelle (3/Bedingung)
- [x] Konfusionsmatrix card_arrival vs. card_delivery_estimate, Streudiagramm Vielfalt vs. Realitätsnähe/Abdeckung
- [x] results/SUMMARY.md (Teil 1): Ergebnisse, Interpretation, Grenzen
Fertig wenn: folientaugliche PNGs in results/figures/ und SUMMARY Teil 1 stehen.

---
# Teil 2 – Bank-Szenario: echte Anfragen mit synthetischen anreichern
Frage: Hilft es, die Generierung an echten Beispielen zu orientieren, wenn eine Bank ihre wenigen echten
Anfragen (real_small, 10/Intent) mit synthetischen anreichert? Design 2×2: Vielfalt (naiv/divers) × echte Beispiele im Prompt (nein/ja),
plus Paraphrasierung echter Sätze als 5. Variante.
Regeln: Die Bank kennt nur real_small (Few-shot-Beispiele und Prüf-Filter nur daraus). Neue Prompts = Teil-1-Prompts + Beispiel-Block,
sonst alles identisch (auch Personas/Stile). Gleiche Beispiele für naiv/divers pro (Intent, Aufruf). Teil 1 bleibt unverändert.
Prompts werden vor dem Colab-Lauf festgelegt und nicht nachjustiert („Iteration 2“).

## M7 – Teil 2: Prompts & Notebook v2
- [x] config.yaml: `prompts.naive_fewshot`, `prompts.diverse_fewshot`, `generation.fewshot_examples: 3`, Liste der Synth-Bedingungen
- [x] `build_colab_notebook.py` verallgemeinern: Notebook v2 erzeugt nur die 2 neuen Bedingungen (real_small eingebettet)
- [x] Lokaler Smoke-Test (0.5B, CPU), 2–3 Beispiel-Prompts zeigen, README-Anleitung ergänzen
- [x] Paraphrase-Variante ergänzt (`prompts.paraphrase`, Bedingung `paraphrase`), Smoke-Test ok
- [x] Colab-Lauf durch Nutzer, Upload, `make check`
Fertig wenn: synth_naive_fewshot.csv / synth_diverse_fewshot.csv / synth_paraphrase.csv / synth_raw_outputs_v2.csv geprüft in data/synthetic/.

## M8 – Teil 2: Prüfen & Bereinigen
- [x] 02_parse / 02_check / 03_clean auf alle Bedingungen aus der Config verallgemeinern
- [x] Neuer Filter `copy_of_example` (exakte Kopie eines real_small-Satzes); Kopier- und Fast-Kopierrate loggen
- [x] Neue Sets auf 50/Intent samplen; Metriken (M4) für alle 5 Synth-Sets
Fertig wenn: data/processed/, duplicate_rates.csv und intrinsic_metrics.csv enthalten die neuen Sets.

## M9 – Teil 2: Anreicherung auswerten + Lernkurve
- [x] `src/07_augment.py` (`make augment`): real_small allein | real_small + jedes der 5 Synth-Sets | dito gefiltert (Prüfer nur auf real_small) | real_matched als Obergrenze
- [x] Macro-F1, 5 Seeds (Synth-Subsample + Klassifikator; real_small fest), Bootstrap-KI, gepaarter Bootstrap gegen real_small allein, F1 je Intent
- [x] Mischanteile: real_small (10/Intent) + 0/10/25/50 synthetische pro Intent, je Synth-Variante (Kurve)
- [x] Lernkurve echte 10/20/30/50 pro Intent → „entspricht ≈ N echten Sätzen/Intent“
Fertig wenn: augment_f1.csv, augment_seeds.csv, augment_diff.json, mix_ratios.csv, learning_curve.csv, filter_stats.csv in results/.

## M10 – Plots & Zusammenfassung Teil 2 / Gesamt
- [x] 2×2-Grafik + Paraphrase, Mischanteil-Kurven, Lernkurve mit Synth-Varianten, Kopierrate, UMAP mit allen Sets
- [x] Kompakte Storyline (1 Folie Varianten, 1 F1, 1 Datenqualität, 1 Mischanteile)
- [x] SUMMARY.md um Teil 2 + 10-min-Storyline (Teil 1 ≈ 3 Folien, Teil 2 als Höhepunkt)
Fertig wenn: alle PNGs folientauglich, SUMMARY vollständig.

## M11 – Robustheit: zweiter Klassifikator (nach Rückfrage der Nutzerin ergänzt)
- [x] `make_clf(kind="emb")`: MiniLM-Embeddings → Standardisierung → gleiche LogReg; Embeddings gecacht
- [x] 05_downstream und 07_augment mit `--clf emb` (`make emb`), Ausgaben `*_emb.csv|json`, TF-IDF-Dateien unverändert (geprüft)
- [x] Vergleichsgrafik `p2_classifier_compare.png`; SUMMARY: Abschnitt „Robustheit“, Gesamtfolgerung und Storyline angepasst
Fertig wenn: alle Teil-1/2-Auswertungen für beide Klassifikatoren vorliegen und die Folgerung beide berücksichtigt.

## Änderungen am ursprünglichen Plan
- Prompts auf **Englisch** statt Deutsch: Banking77 ist englisch; deutsche Synth-Daten wären mit TF-IDF auf englischem Testset wertlos.
- Beide Prompts erhalten dieselbe 1-Satz-Intent-Beschreibung: Intent-Namen allein sind mehrdeutig (v. a. card_arrival vs. card_delivery_estimate).
- 5 statt 10 Sätze pro Aufruf (für beide Bedingungen): mehr Persona/Stil-Kombinationen in der diversen Bedingung.
- Überproduktion (70 statt 50 roh), damit nach Dedup 50 übrig bleiben.
- Neue Referenz `real_matched` (50 echte/Intent): trennt Effekt der Datenmenge von Effekt der Herkunft.
- Cosine-Similarity innerhalb der Intents gemittelt, damit Diversität nicht mit Klassentrennung vermischt wird; Satzlänge mitberichtet (distinct-2 ist längenabhängig).
- Aus M7 vorgezogen: mehrere Seeds + Bootstrap-KI (kleines Testset → Rauschen) und Label-Treue (erklärt ggf. eine Widerlegung der Hypothese).
- Notebook wird per `make notebook` aus der Config erzeugt (statt Parameter von Hand zu duplizieren) → Config und Notebook können nicht auseinanderlaufen.
- Stil „very short and terse“ durch „neutral and matter-of-fact“ ersetzt: widersprach sonst der Längenvorgabe „long“; Kürze steuert allein die Länge.
- Zusätzlich `synth_raw_outputs.csv` (Rohausgaben pro Aufruf) zur Nachvollziehbarkeit.
- Parser robuster gemacht (`src/synth_parsing.py`, auch ins Notebook eingebettet): Qwen2.5-3B schrieb die Nummer oft allein in eine Zeile („1\nText“), der alte Parser verwarf diese Sätze (nur 30 naive Sätze). Neu geparst wird lokal aus `synth_raw_outputs.csv` (`make check`), kein neuer Colab-Lauf nötig. Zusätzlich Spalte `truncated` für durch max_new_tokens abgeschnittene letzte Sätze.
- M3: Heuristik „truncated“ (Satz ohne Schlusszeichen) entfernt – keine Ausgabe erreichte das Token-Limit (max. 333/350 Tokens, per Qwen-Tokenizer geprüft); die Heuristik traf fälschlich gültige Sätze im Stil „ohne Satzzeichen“ und hätte die diverse Bedingung benachteiligt.
- M3: Neuer Filter „gibberish“ (Vokalanteil < 0,20; Minimum echter Sätze 0,21): Tippfehler-Stil erzeugte 7 unlesbare Sätze. Fast-Duplikate (gleiche erste 5 Wörter) nur gezählt, nicht entfernt.
- M4: Zusätzliche Metrik `cos_to_real_centroid` (Nähe zu echten Trainingssätzen desselben Intents, ohne die eigenen Sätze der Bedingung) – billig und nötig, um Vielfalt von „Realitätsnähe“ zu trennen. Längenkontrolle für distinct-2 (alle Sätze auf 10 Wörter gekürzt) geprüft: Rangfolge bleibt (divers 0,72 > real 0,61 > naiv 0,42).
- M5: Neue Metrik `coverage` (Abdeckung, in M4/intrinsic_metrics.csv): für jeden echten Trainingssatz die Ähnlichkeit zum nächsten Satz der Bedingung – Gegenstück zur Nähe (`cos_to_real_centroid`), da diese breit gestreute Sets systematisch benachteiligt (Precision vs. Recall). Mit Nutzer abgestimmt.
- M5: M3 speichert zusätzlich den bereinigten Pool (`synth_*_pool.csv`); pro Seed werden Synth (50/Intent aus Pool) sowie real_small/real_matched neu gezogen. Haupt-Seed 42 = die festen Dateien. Zusätzlich gepaarter Bootstrap für die Differenz divers − naiv.
- Teil 2 ergänzt (M7–M10, Bank-Szenario, 2×2 + Lernkurve; mit Nutzer abgestimmt): Teil 1 zeigte, dass Vielfalt allein nicht reicht (mehr Abdeckung, aber weniger Label-Treue; beide Synth-Sets < 10 echte/Intent). Die alten optionalen M7-Punkte (gefiltertes Synth-Set, real_small + Synth) gehen in M9 auf. Teil 2 wird nach Kenntnis der Teil-1-Testergebnisse entworfen → transparent als „Iteration 2“.
- M6: Zusätzliche Grafiken `label_fidelity.png` und `diversity_vs_realism.png` (Zielkonflikt Vielfalt vs. Realitätsnähe); UMAP mit real_matched (50/Intent) statt real_small, damit alle drei Gruppen gleich groß sind. Farben fest pro Bedingung (blau/orange/aqua per Validator geprüft; grau = Referenz).
- M7: diverse_fewshot nutzt exakt dieselbe Persona/Stil/Länge wie Teil-1-diverse für dasselbe (Intent, Aufruf) (aus synth_raw_outputs.csv eingebettet); naive_fewshot und diverse_fewshot erhalten pro Aufruf dieselben 3 Beispiele → jede Zelle des 2×2 unterscheidet sich von ihrem Nachbarn nur in einem Faktor. 02_parse/02_check laufen über `synth_conditions` aus der Config; 02_check zeigt für Few-shot-Bedingungen die Kopierrate (Filter folgt in M8).
- Nach Rückmeldung des Dozenten (Themenfreigabe mit Hinweisen; mit Nutzer abgestimmt): (a) **Paraphrasierung** als 5. Variante in Teil 2 (pro Aufruf 1 real_small-Satz → 5 Umformulierungen; Quellen reihum, Seed-gemischt; Bank-Regel eingehalten), noch vor dem Colab-Lauf eingebaut; (b) **Mischanteile** in M9 (real_small + 0/10/25/50 synthetische pro Intent), da der Dozent gemischte Daten in verschiedenen Anteilen fordert. Übrige Hinweise (echtes Testset, Referenz nur echt, Vielfalt/Nähe/Fehlzuordnung messen, Generator/Klassifikator/Menge konstant) waren bereits abgedeckt.
- M7: Parser-Rückfall ergänzt: Im Stil „typos and no punctuation“ ließ das Modell in 3 Aufrufen (diverse_fewshot) auch die Nummerierung weg → Sätze wurden verworfen (Benachteiligung genau dieses Stils). Enthält eine Ausgabe gar keine Nummer/Aufzählung, gilt jetzt jede Zeile mit Buchstaben als Satz. Teil-1-Daten bleiben dadurch unverändert (geprüft); beide Notebooks neu gebaut (eingebetteter Parser).
- M8: Gleiche Menge pro Intent wird **je Teil** bestimmt (Teil 1 und Teil 2 haben je 50/Intent) → Teil-1-Dateien und -Ergebnisse bleiben byte-identisch (geprüft per git diff; M5-Ausgaben neu gerechnet, unverändert). `load_conditions(parts=…)`: Standard nur Teil 1 (M5/M6 unverändert), M4 rechnet über alle Teile. Neue Spalte `label_fidelity` in intrinsic_metrics.csv (gleicher Prüfer wie M5) → „Fehlzuordnung“ laut Dozent für alle Synth-Sets an einer Stelle. `make_clf` nach common.py verschoben (für M9 wiederverwendet).
- M9: (a) Obergrenze `aug_real` = real_small + 50 **weitere** echte pro Intent (gleiche Gesamtmenge 60/Intent wie die Anreicherungen) statt real_matched (50 echte ohne real_small) → fairer Vergleich; Lernkurve deshalb um 60 ergänzt (10/20/30/50/60, verschachtelt: immer real_small + weitere echte). (b) Gefilterte Sets: Prüfer nur auf real_small behält je Intent 23–70 Sätze → „bis zu 50“ pro Intent (n_train 271–294 statt 300), in filter_stats.csv dokumentiert. (c) Äquivalenz „entspricht N echten“ konservativ: interpoliert nur zwischen ansteigenden Punkten der Lernkurve (20→30 ist flach). (d) Zusätzlich augment_per_intent.csv und 2×2-Haupteffekte in augment_diff.json.
- M10: Teil-2-Grafiken in eigenem Skript `src/08_plots_part2.py` (`make plots2`, Präfix `p2_`), damit die Teil-1-Grafiken unberührt bleiben; Stil/Farben aus 06 übernommen. Statt einer Kopierraten-Einzelgrafik steckt die Kopierrate als Panel in `p2_data_quality.png` (nur 1–2 %, eigene Folie lohnt nicht); zusätzlich `p2_filter.png`. UMAP als kleine Vielfache (je Variante ein Feld, gemeinsame Projektion), weil 6 Farben in einem Bild nicht lesbar sind. In Grafiken und SUMMARY werden Δ als Seed-Mittel berichtet (KI vom Haupt-Seed), da der Haupt-Seed bei divers + Beispiele (+0,018) vom Mittel (+0,001) abweicht. Storyline: 9 Folien, 4 für Teil 1, 5 für Teil 2.
- M11 (nach OK der Nutzerin): Zweiter Klassifikator, weil TF-IDF als reiner Wortabgleich Varianten mit echtem Vokabular bevorzugen könnte. Embeddings vom selben MiniLM wie die Metriken (schlank, kein neues Modell; Überschneidung in SUMMARY benannt). Standardisierung vor der LogReg, damit C=1 ohne Tuning passt (nichts am Testset eingestellt). Ergebnis kippt die Rangfolge der Varianten (Paraphrase-Vorteil nur bei TF-IDF) → Gesamtfolgerung und Storyline angepasst; Mischanteile/Lernkurve werden Reserve-Folien.
- Präsentationsgrafiken (nach OK der Nutzerin): `make plots2-pres` erzeugt `p2_f1_augment`, `p2_data_quality` und `p2_classifier_compare` zusätzlich in `results/figures/praesentation/` – nur die 4 Generierungsarten aus den Hinweisen des Dozenten mit Fachbegriffen (Zero-Shot = naiv, Zero-Shot + Vielfalt = divers, Few-Shot = naiv + Beispiele, Paraphrase). Die Kombination divers + Beispiele (Δ ≈ 0 bei beiden Klassifikatoren) entfällt dort für die Übersicht und bleibt im Backup/in allen Ergebnisdateien. Standardgrafiken byte-identisch (geprüft).
