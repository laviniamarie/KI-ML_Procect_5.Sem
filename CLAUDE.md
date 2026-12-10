# CLAUDE.md

## Projektziel
Uni-Experiment (DHBW, „Vertiefung KI und ML“, 10-min-Präsentation): Liefert ein auf Vielfalt ausgelegter Prompt bessere synthetische Trainingsdaten als ein naiver Prompt? Gemessen intrinsisch (Diversität) und extrinsisch (Macro-F1 auf echtem Banking77-Testset). Ein negatives Ergebnis ist gültig – dann erklären, warum.
Teil 2 („Iteration 2“, Bank-Szenario): Die Bank reichert ihre wenigen echten Anfragen (real_small) mit synthetischen an; 2×2 Vielfalt × echte Beispiele im Prompt + Paraphrasierung + Mischanteile (0/10/25/50 synth. pro Intent) + Lernkurve. Grundlage: Hinweise des Dozenten (Varianten Zero-/Few-Shot/Paraphrase/Vielfalt; echtes Testset; Referenz nur echt; gemischte Daten in Anteilen; Vielfalt/Nähe/Fehlzuordnung messen; Generator/Klassifikator/Menge konstant). Bank-Regel: Few-shot-Beispiele und Prüf-Filter nur aus real_small. Teil-1-Dateien/Ergebnisse nie überschreiben. Ziel: schlank und präsentierbar, nicht vollständig.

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
  Ergebnis: naive 350, diverse 345 Sätze (1 diverser Aufruf lieferte nur Zahlen), 0 exakte Duplikate (keine Ausgabe erreichte das Token-Limit).
  Auffällig: Synth viel länger als real (naiv 27.5, divers 21.0, real 10.5 Wörter); naiv 36 % beginnen mit Hi/Hello/Dear; 11 naive Sätze mit [Platzhalter]; gleicher Satzanfang (5 Wörter): naiv 80, divers 22.
- M3 erledigt (`make clean`): entfernt naiv 11 Platzhalter; divers 1 Platzhalter + 7 Kauderwelsch. 0 exakte Duplikate, 0 Test-Leaks. Fast-Duplikate (erste 5 Wörter): naiv 23,1 %, divers 6,7 %.
  data/processed/synth_{naive,diverse}.csv: je 250 (50/Intent). results/duplicate_rates.csv.
- M4 erledigt (`make metrics`, results/intrinsic_metrics.csv). common.load_conditions() liefert alle Bedingungen (real_matched per Seed aus real_train_full).
  cos_within_intent: divers 0,56 < real_matched 0,60 < naiv 0,73 | distinct2: divers 0,70 > real 0,63 > naiv 0,46
  cos_to_real_centroid: real 0,77 > naiv 0,70 > divers 0,64 → divers am vielfältigsten, aber am weitesten weg von echten Daten.
  coverage (M5 ergänzt): real_matched 0,86 > divers 0,74 > naiv 0,70.
- M5 erledigt (`make downstream`, ~30 s). Macro-F1 (Seed 42 / Seeds Ø±Std): real_small 0,88 / 0,82±0,02; real_matched 0,93 / 0,92±0,01; naiv 0,76 / 0,77±0,00; divers 0,78 / 0,79±0,02.
  divers − naiv = +0,023, 95%-KI [−0,03; +0,08], divers besser in 4/5 Seeds → Tendenz, nicht signifikant. Beide Synth < 10 echte/Intent.
  Label-Treue (Prüfer F1 0,95): naiv 79 %, divers 69 %; card_delivery_estimate nur 16 % (beide → als card_arrival erkannt), divers lost_or_stolen 60 % (Persona-Geschichten, Vokabular wie „misplaced/missing“).
- Roadmap um Teil 2 (M7–M10) erweitert.
- M6 erledigt (`make plots`, ~2 min wegen UMAP): 6 PNGs in results/figures/, results/examples.md, results/SUMMARY.md (Teil 1). Farben/Labels pro Bedingung in COLORS/LABELS in src/06_plots_summary.py (Teil-2-Bedingungen schon vorbelegt).
  UMAP-Befund: synthetische Sätze bilden pro Intent eigene „Inseln“ neben den echten.
- M7 erledigt: Prompts `naive_fewshot`/`diverse_fewshot`/`paraphrase` + `synth_conditions` in config.yaml; Notebook v2 (`make notebook`, build_v2). Colab-Lauf 3B, 210 Aufrufe → 1050 Sätze (je 350 bzw. 350/350), 0 % exakte Kopien echter Beispiele, 1–2 % gleicher Satzanfang wie ein Beispiel.
  Parser-Rückfall für unnummerierte Ausgaben (Tippfehler-Stil) ergänzt; Teil-1-Daten unverändert.
  Auffällig: Few-shot/Paraphrase deutlich kürzer (naive_fewshot 18,0 / diverse_fewshot ~16,5 / paraphrase 16,9 Wörter vs. Teil 1 27,5 / 21,0; echt 10,5); Hi/Hello/Dear nur noch 4–7 % (Teil 1 naiv 36 %).
  Für M8 notiert: Label-Rauschen liegt in Banking77 selbst (Prüfer auf übrigen echten Daten widerspricht nur 2/50 real_small-Sätzen; 8/40 card_arrival-Testsätze fragen nach dem Zeitpunkt) → Beispiele bewusst nicht kuratiert.
- M8 erledigt (`make clean`, `make metrics`): 03_clean über alle synth_conditions, neuer Filter copy_of_example (0 Treffer), Größe je Teil → Teil 1 byte-identisch. Alle 5 Synth-Sets je 250 in data/processed/.
  Entfernt Teil 2: naive_fewshot 1 Platzh. + 2 Dup; diverse_fewshot 1 Platzh. + 2 nicht-englisch (kyrillisch) + 1 Dup; paraphrase 1 Test-Leak + 2 Dup. Fast-Kopie (erste 5 Wörter wie real_small) 1–2 %.
  `load_conditions(cfg, seed, parts=("part1",))` – Standard Teil 1; `make_clf` jetzt in common. intrinsic_metrics.csv hat Spalte label_fidelity.
  Metriken (cos_within / distinct2 / Nähe / coverage / Label-Treue): naive_fewshot 0,66/0,50/0,71/0,75/80 %; diverse_fewshot 0,52/0,71/0,64/0,77/71 %; paraphrase 0,64/0,54/0,71/0,78/82 %.
  Few-shot hebt coverage (naiv 0,70→0,75, divers 0,74→0,77) und card_delivery_estimate-Treue (16 %→42–60 %), senkt lost_or_stolen (58–70 %).
- M9 erledigt (`make augment`, ~2 min, src/07_augment.py). real_small fest; Seeds variieren Synth-Teilmenge. Obergrenze aug_real = real_small + 50 weitere echte.
  Macro-F1 Seed-Mittel (real_small 0,876): naiv 0,844 | divers 0,872 | naive_fewshot 0,862 | diverse_fewshot 0,878 | paraphrase 0,896 (5/5 Seeds besser, ≈ 23 echte/Intent) | aug_real 0,930.
  Nur aug_real signifikant (Δ +0,059, KI [0,017; 0,104]); Paraphrase Δ +0,018 KI [−0,009; 0,047]. Naiv schadet (Mischkurve fällt mit mehr Synth), Paraphrase steigt.
  Filter (Prüfer auf real_small) hilft nicht (außer naiv leicht): wirft genau die Sätze weg, die real_small noch nicht abdeckt. 2×2: Few-shot +0,012, Vielfalt +0,022, Interaktion −0,014.
  Lernkurve echt: 10→0,876, 20→0,894, 30→0,893, 50→0,920, 60→0,930.
- M10 erledigt (`make plots2`, ~1 min, src/08_plots_part2.py): 7 PNGs `results/figures/p2_*.png`, results/examples_part2.md, SUMMARY.md mit Teil 2 + 9-Folien-Storyline.
  Δ werden als Seed-Mittel berichtet (Paraphrase +0,020, divers+Beispiele +0,001, naiv −0,032, aug_real +0,053); KI vom Haupt-Seed.
- M11 erledigt (`make emb`, ~1,5 min): zweiter Klassifikator `make_clf(cfg, seed, kind="emb")` (MiniLM → StandardScaler → LogReg C=1), Skripte 05/07 mit `--clf emb`, Dateien `*_emb`. TF-IDF-Ergebnisse unverändert.
  Teil 1 (Seeds Ø): echt10 0,90 | echt50 0,92 | naiv 0,85 | divers 0,80 (divers−naiv −0,053, 0/5).
  Teil 2 Δ zu nur echt (0,884): naiv −0,003 | divers −0,024 | naiv+Bsp +0,008 (5/5) | divers+Bsp −0,001 | Paraphrase −0,001 | +50 echte +0,052. Filter hilft hier bei naiv/divers.
  Robust: echt > synth; Vielfalt allein hilft nicht; Beispiele leicht positiv. Nicht robust: beste Variante (TF-IDF Paraphrase, Emb naiv+Bsp). Grafik p2_classifier_compare.png; SUMMARY „Robustheit“ + neue Gesamtfolgerung; Storyline Folie 8 = Robustheit.
- Alle Milestones (M0–M11) erledigt.
- Präsentation: Plan in `PRESENTATION_PLAN.md` (11 Folien, ≈ 9:15 min, Kernbotschaft, Zahlen mit Quelle, offene Fallstricke wie f1_bars mit Seed-42-Werten und veraltete p2-Titel, Diskussionsfragen). Nächster Schritt: Folien bauen (neuer Chat).- Folien gebaut: `presentation/Praesentation_synthetische_Textdaten.pptx` (12 Folien + Backup B1–B9, Sprechernotizen), Generator `presentation/build_deck.js` (pptxgenjs). Alle Zahlen gegen results/ geprüft (Seed-Mittel).
  Fallstricke behoben: f1_bars.png zeigt jetzt Seed-Mittel + Einzelseeds; p2_f1_augment/p2_mix_ratios/p2_learning_curve/p2_filter-Titel mit „TF-IDF“ (nur diese Funktionen neu gerendert, UMAP/Beispiele unverändert).
  Überarbeitet: Forschungsfrage = Titelfrage (Folie 3), Vielfalt nur Hypothese; Antwort „Verankerung statt Vielfalt“ auf Folie 10 (frei vs. verankert), 11 und 12; Klassifikator-Abhängigkeit nur Nebenbefund. PRESENTATION_PLAN.md Abschnitt 1 + Fragen 11/12 angepasst.
  Runde 2 (Nutzerin): Kapitel Experiment 1/Experiment 2/Grenzen, keine Literaturangaben auf Folien, Folien 2/3/10 entschlackt (Klassifikator-Grafik → B9), Disclaimer zum Intent-Paar auf Folie 6, positiveres Fazit (klare Intents: alle Arten brauchbar; feine Grenzen: Verankerung entscheidet).
  Runde 3: Fachbegriffe Zero-Shot / Zero-Shot + Vielfalt / Few-Shot / Paraphrase, nur 4 Generierungsarten auf Hauptfolien (Kombination nur Backup B9), Klassifikator klar eingeordnet (TF-IDF Hauptergebnis, Embeddings Gegenprobe auf Folie 10). Neue Grafiken aus results/figures/praesentation/ (vom Branch zealous-volta übernommen, alte Grafiken unverändert für Backups).
- Präsentationsgrafiken mit Fachbegriffen (4 Generierungsarten, ohne divers + Beispiele): `make plots2-pres` → results/figures/praesentation/.
- Runde 4 (Folie-für-Folie mit Nutzerin, Branch claude/modest-lovelace-ws6q4h): Änderungen direkt in der .pptx (python-pptx, Theme bleibt erhalten) UND in build_deck.js nachgezogen (APPLY_THEME-Skript fehlt im Repo, Build nur mit Stub testbar). PDF-Export: presentation/Praesentation_synthetische_Textdaten.pdf (soffice). Nach jeder .pptx-Änderung `python presentation/fix_pptx.py` laufen lassen (doppelte Shape-IDs + mehrere pPr pro Absatz aus pptxgenjs → PowerPoint will sonst „reparieren“).
  Folie 1 Name/Datum; Fazit neu: „Entscheidend ist nicht, wie vielfältig das LLM schreibt, sondern ob es echte Beispiele sieht“ + 3 Stichpunkte (Zero-Shot / Few-Shot+Paraphrase / echte Daten), Aussage „klare Intents“ entfernt (auf keiner Folie belegt); Folie 12 nur „Danke – Fragen?“; Folien 3–10 entschlackt (Folie 8: Grafik mit Verfahrensnamen, Sprechtext mit Messverfahren) (Karten → Text, Zahlen in Sprechtext); Kapitel „Grenzen“ → „Gegenprobe“; label_fidelity.png und Präsentationsfassung p2_f1_augment.png neu (Klassifikator statt Prüfer, ohne Erklärzeile).
