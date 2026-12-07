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

## M6 – Plots und Zusammenfassung
- [ ] UMAP (real / naiv / divers), Balkendiagramm F1, Beispieltabelle, ggf. Confusion Matrix ähnliches Paar
- [ ] results/SUMMARY.md
Fertig wenn: folientaugliche PNGs in results/figures/.

## M7 – Optional
- [ ] synth_diverse_filtered (vom Prüfer falsch zugeordnete Sätze entfernen)
- [ ] real_small + synth kombiniert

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
