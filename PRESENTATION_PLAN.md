# Präsentationsplan (10 Minuten)

**Titel (vom Dozenten freigegeben, nicht ändern):**
*Qualität synthetischer Textdaten: Wie die Art der LLM-Generierung den Nutzen für Textklassifikation beeinflusst*
Untertitel-Vorschlag: *Ein Experiment mit Bankkunden-Anfragen (Banking77)*

Dieses Dokument ist die Übergabe an einen neuen Chat, der die Folien erstellt. Es enthält:
- Kernbotschaft und Dramaturgie
- Folie für Folie: Inhalt, Grafik, Sprechtext-Stichpunkte, Zeit
- Zuordnung zu den Bewertungskriterien
- Zahlen mit Quelle (alle aus `results/`)
- Fallstricke, die vor dem Folienbau zu klären bzw. zu beheben sind
- vorbereitete Antworten für die Diskussion

---

## 0. Auftrag an den neuen Chat

1. **Repo lesen:** `CLAUDE.md`, `ROADMAP.md`, `results/SUMMARY.md` (vollständige Ergebnisse und Interpretation), `results/examples.md`, `results/examples_part2.md`, `configs/config.yaml` (Prompts) und die Grafiken in `results/figures/`.
2. **Zahlen prüfen:** Jede Zahl auf einer Folie muss sich in einer Datei unter `results/` wiederfinden (Abschnitt 5 nennt die Quelle). Keine Zahl aus diesem Plan ungeprüft übernehmen.
3. **Vor dem Folienbau mit der Nutzerin klären:**
   - Format: PowerPoint (.pptx), Google Slides oder etwas anderes? Gibt es eine DHBW- oder Firmenvorlage?
   - **Praxisbezug zum eigenen dualen Unternehmen:** Gibt es dort einen ähnlichen Use Case (Kundenanfragen, Tickets, E-Mails klassifizieren; wenig gelabelte Daten)? Dafür ist auf Folie 2 ein Platzhalter vorgesehen.
   - Soll die Präsentation Sprechernotizen enthalten? (Empfehlung: ja.)
4. **Fallstricke aus Abschnitt 6 beheben**, vor allem uneinheitliche Zahlen und veraltete Grafiktitel.
5. **Literatur aus Abschnitt 7 vor der Verwendung prüfen**: Autoren, Jahr und Kernaussage. Nur aufnehmen, was sich bestätigen lässt.
6. **Ergebnisse und Daten nicht verändern.** Wenn eine Grafik angepasst werden muss, dann nur über die Plot-Skripte (`src/06_plots_summary.py`, `src/08_plots_part2.py`) und mit `make plots` bzw. `make plots2`. Die Teil-1-Grafiken dabei nur gezielt ändern.

---

## 1. Forschungsfrage und Kernbotschaft (überarbeitet)

**Forschungsfrage (= freigegebener Titel):** *Wie beeinflusst die Art der LLM-Generierung den Nutzen synthetischer Textdaten für die Textklassifikation?*
- „Art der Generierung“ = naiver Prompt, Vielfalts-Prompt, beide jeweils mit echten Beispielen im Prompt (Few-Shot), Paraphrase echter Sätze.
- „Nutzen“ = Macro-F1 auf echten Testdaten; ergänzend Datenqualität (Vielfalt, Nähe zu echten Daten, Label-Treue).
- **Hypothese (Startpunkt):** Vielfältigere synthetische Daten führen zu einem besseren Klassifikator. → **nicht bestätigt.**

> **Antwort (überarbeitet): Bei klar unterscheidbaren Intents liefern alle Generierungsarten brauchbare Trainingsdaten. Bei feinen Intent-Grenzen entscheidet die Art der Generierung: Verankert in echten Beispielen halten synthetische Daten mit, frei generiert nicht.**
> Belege: klare Intents (exchange_rate, top_up_failed) F1 ≥ 0,93 mit jeder Variante (Seed 42, `*_per_intent*.csv`); Label-Treue beim Paar 16 % → 42–60 %; +50 echte ≈ +0,05.

Beleg (Δ Macro-F1 zu „nur 10 echte/Intent“, Seed-Mittel; `augment_f1.csv` / `augment_f1_emb.csv`, seeds_mean − real_small):

| Generierungsart | TF-IDF | Embeddings |
|---|---|---|
| frei: naiv | −0,032 | −0,003 |
| frei: divers | −0,004 | −0,024 |
| verankert: naiv + Beispiele | −0,014 | +0,008 |
| verankert: divers + Beispiele | +0,001 | −0,001 |
| verankert: Paraphrase | +0,020 | −0,001 |
| + 50 weitere echte (Vergleich) | +0,053 | +0,052 |

Drei Aussagen, gültig bei beiden Klassifikatoren:
1. Frei generierte Daten (naiv, divers) helfen bei keinem Klassifikator (alle Werte ≤ 0).
2. Alle Gewinne kamen aus verankerten Varianten (nicht: „alle verankerten Varianten helfen“ – naiv + Beispiele ist bei TF-IDF −0,014, Paraphrase bei Embeddings ±0). Auch die Datenqualität ist mit Verankerung besser (Label-Treue beim ähnlichen Paar 16 % → 42–60 %).
3. Der Einfluss der Generierungsart ist klein gegenüber echten Daten. Kein synthetischer Gewinn ist statistisch gesichert; gesichert ist nur der Gewinn durch echte Daten.

**Nebenbefund (Robustheitsfolie):** Welche verankerte Variante am besten ist, hängt vom Klassifikator ab (TF-IDF: Paraphrase, Embeddings: naiv + Beispiele). Der Nutzen ist keine feste Eigenschaft der Daten → immer mit dem Ziel-Klassifikator testen.

## 2. Dramaturgie (roter Faden)

Die Präsentation erzählt einen **Forschungsprozess**, nicht nur Ergebnisse:

```
Problem (Praxis) → Hypothese → Experiment 1 → überraschendes Ergebnis → Erklärung
→ Iteration 2 (Bank-Szenario, verbesserter Ansatz) → scheinbarer Gewinner (Paraphrase)
→ Selbstkritik: Robustheitscheck mit 2. Klassifikator → Gewinner kippt → was wirklich bleibt → Empfehlung
```

Warum diese Reihenfolge:
- **Spannung:** Die Zuhörer erwarten zweimal ein „Happy End“ (Vielfalt, dann Paraphrase). Die Prüfung relativiert beide.
- **Kriterium „Tiefe der Analyse“:** Das eigene Ergebnis wird kritisch hinterfragt, statt nur beschrieben.
- **Kriterium „Eigenständigkeit“:** Eigenes Experiment, eigene Designentscheidungen, eigene Iteration und Selbstprüfung.
- **Zum Umgang mit dem „negativen“ Ergebnis:** Es nicht entschuldigen, sondern als Erkenntnis präsentieren („Das ist das Ergebnis, und deshalb ist es so“).

---

## 3. Folienplan (11 Folien, ≈ 9:15 min, 45 s Puffer)

**Gestaltungsregeln für alle Folien**
- Die Überschrift ist eine **Aussage**, kein Thema. Also „Vielfalt ≠ Nützlichkeit“ statt „Ergebnisse“.
- Pro Folie **eine** Botschaft und höchstens eine Grafik. Wenig Text, keine Satzblöcke.
- Folientext auf Deutsch. Beispielsätze der Kunden auf Englisch lassen, das sind Originaldaten.
- Zahlen mit 2–3 Nachkommastellen und **einheitlich** (siehe Abschnitt 6).
- Farben aus den Grafiken übernehmen: echt = blau `#257de0`, naiv = orange `#f47230`, divers = grün `#00b894`, naiv + Beispiele = gelb `#f2a600`, divers + Beispiele = rosa `#ee7fac`, Paraphrase = lila `#6a4ce2`, Referenz/echte Obergrenze = grau `#8a8a8a`.
- Folien nummerieren. Eine kleine Fortschrittsanzeige (Einleitung · Experiment 1 · Iteration 2 · Fazit) hilft beim roten Faden.

### EINLEITUNG (≈ 2:15)

**Folie 1: Titel** (0:15)
- Titel und Untertitel, Name, Kurs, Datum.

**Folie 2: Das Problem: zu wenig echte Trainingsdaten** (0:45)
- Inhalt: Ein Bank-Chatbot soll Kundenanfragen der richtigen Kategorie (Intent) zuordnen. Gelabelte echte Anfragen sind teuer und knapp, oft auch aus Datenschutzgründen. Die Idee liegt nahe, ein LLM Trainingsdaten erzeugen zu lassen.
- Aktualität: Synthetische Daten sind ein aktueller Trend beim Training von KI-Modellen. Bekannt ist aber auch, dass LLM-Texte oft eintönig sind. Daher kommt die Idee, gezielt Vielfalt zu fordern. Höchstens 1–2 geprüfte Quellen, siehe Abschnitt 7.
- **Platzhalter Praxisbezug:** 1 Satz zum eigenen Unternehmen (mit der Nutzerin klären).
- Grafik: keine. Gut passt ein einfaches Bild: Kundenfrage → Intent.

**Folie 3: Frage, Hypothese, Aufbau** (1:15)
- Forschungsfrage: Liefert ein auf Vielfalt ausgelegter Prompt bessere synthetische Trainingsdaten?
- Hypothese: Vielfältigere Daten führen zu einem besseren Klassifikator auf echten Daten.
- Aufbau als **Pipeline-Schema** (neu zeichnen, existiert noch nicht):
  `LLM (Qwen2.5-3B, Colab) → synthetische Sätze → bereinigen → Klassifikator trainieren → Test auf 200 ECHTEN Anfragen`
- Daten: Banking77 (echte Bankkunden-Anfragen), 5 Intents, darunter ein ähnliches Paar: *card_arrival* („Wo ist meine Karte?“) und *card_delivery_estimate* („Wie lange dauert die Lieferung?“).
- Gemessen wird zweifach:
  - Datenqualität: Vielfalt, Nähe zu echten Daten, Label-Treue.
  - Nutzen: Macro-F1 auf echten Testdaten.
- Fairness: Generator, Menge (50 Sätze/Intent), Bereinigung und Klassifikator sind konstant. 5 Wiederholungen (Seeds) und Konfidenzintervalle.
- Sprechtext: „Trainiert wird auf synthetischen Daten, geprüft wird nur auf echten. Nur das zählt in der Praxis.“

### HAUPTTEIL A: Experiment 1 (≈ 2:30)

**Folie 4: Zwei Prompts, zwei Arten von Daten** (0:45)
- Naiver Prompt: „Schreibe 5 Kundenanfragen zu Intent X.“ Vielfalts-Prompt: dazu zufällige Persona, Stil und Länge pro Aufruf.
- Grafik: `examples_table.png` (je 3 Beispielsätze echt, naiv, divers für *lost_or_stolen_card*).
- Botschaft: Naiv klingt eintönig (36 % beginnen mit „Hi/Hello/Dear“), divers ist abwechslungsreich, aber teils künstlich (Persona-Geschichten) und doppelt so lang wie echte Anfragen.

**Folie 5: Vielfältiger, aber nicht nützlicher** (1:15)
- Grafik: `f1_bars.png` (**vorher anpassen**, siehe Abschnitt 6), optional klein daneben `diversity_vs_realism.png`.
- Kernzahlen (TF-IDF, Mittel über 5 Seeds):
  - Vielfalt: divers 0,44 > echt 0,40 > naiv 0,27 (1 − Ähnlichkeit im Intent)
  - Nähe zu echten Daten: echt 0,77 > naiv 0,70 > divers 0,64
  - Macro-F1: echt 50/Intent **0,92**, echt 10/Intent 0,82, divers 0,79, naiv 0,77
- Botschaft:
  1. Divers ist nur +0,02 besser als naiv, das ist nicht gesichert (KI schließt 0 ein).
  2. 250 synthetische Sätze sind schlechter als 50 echte.
- Sprechtext: „Die Hypothese ist nur tendenziell bestätigt. Der größere Effekt: synthetisch ist nicht gleich echt.“

**Folie 6: Warum? Das ähnliche Intent-Paar** (0:30)
- Grafik: `confusion_pair.png` oder `label_fidelity.png`. Empfehlung: `label_fidelity.png`, weil sie leichter zu lesen ist.
- Botschaft:
  - Nur 16 % der synthetischen *card_delivery_estimate*-Sätze passen zu ihrem Label. Das LLM schreibt dort „Wo bleibt meine Karte?“, also den anderen Intent.
  - Vielfalt hilft dabei nicht.
- Überleitung: „Dem LLM fehlt der Bezug zu echten Anfragen. Was, wenn wir ihm echte Beispiele zeigen?“

### HAUPTTEIL B: Iteration 2, Bank-Szenario (≈ 3:00)

**Folie 7: Iteration 2: Anreichern statt Ersetzen** (1:00)
- Szenario: Eine Bank hat nur 10 echte Anfragen pro Intent. Sie ergänzt sie um je 50 synthetische. Regel: Beispiele kommen nur aus diesen 10 echten.
- 5 Varianten als 2×2 + Paraphrase (Schema oder Gerüst aus `p2_grid_2x2.png` **ohne** Zahlen):

  | | ohne Beispiele | mit 3 echten Beispielen |
  |---|---|---|
  | Standard-Prompt | naiv | naiv + Beispiele |
  | Vielfalts-Prompt | divers | divers + Beispiele |
  | + 5. Variante | Paraphrase: 1 echter Satz → 5 Umformulierungen | |
- Vergleich: „nur echt“ (10/Intent) und Obergrenze „+ 50 weitere echte“.
- Kurz erwähnen: Das Design folgt den Hinweisen des Dozenten (Zero-/Few-Shot, Paraphrase, Vielfalt, Anteile, echtes Testset).
- **Transparent sagen:** Iteration 2 wurde nach den Ergebnissen von Teil 1 entworfen.

**Folie 8: Echte Beispiele machen die Daten realistischer** (0:45)
- Grafik: `p2_data_quality.png`.
- Botschaft:
  - Mit Beispielen werden die Sätze kürzer, also näher an echten Anfragen (≈ 16–18 statt 20–27 Wörter; echt ≈ 11).
  - Die Abdeckung steigt (naiv 0,70 → 0,75; divers 0,74 → 0,77).
  - Das schwierige Paar wird viel häufiger richtig getroffen (16 % → 42–48 %).
  - Paraphrase hat die höchste Abdeckung (0,78) und Label-Treue (82 %).
  - Kopiert wird kaum (0 exakte Kopien, 1–2 % gleicher Satzanfang).

**Folie 9: Ergebnis mit TF-IDF: Paraphrase gewinnt?** (1:15)
- Grafik: `p2_f1_augment.png` (**Titel vorher anpassen**, siehe Abschnitt 6).
- Zahlen (Δ Macro-F1 zu „nur echt“ = 0,876; Mittel über 5 Seeds):
  - naiv −0,032 · divers −0,004 · naiv + Beispiele −0,014 · divers + Beispiele +0,001
  - **Paraphrase +0,020 (in 5/5 Seeds besser)**
  - + 50 echte **+0,053**
- Botschaft: Naiv schadet, Paraphrase hilft scheinbar. Echte Daten bringen trotzdem gut das 2,5-Fache.
- Überleitung (wichtig): „Aber TF-IDF vergleicht nur Wörter, und Paraphrasen übernehmen die Wörter echter Sätze. Liegt der Vorteil am Klassifikator?“

### HAUPTTEIL C: Selbstkritik (≈ 1:15)

**Folie 10: Robustheitscheck: zweiter Klassifikator** (1:15)
- Grafik: `p2_classifier_compare.png`.
- Erklärung in einem Satz pro Klassifikator:
  - **TF-IDF:** vergleicht Wörter. „lost“ und „misplaced“ haben nichts miteinander zu tun.
  - **Embeddings (MiniLM):** vergleicht Bedeutung. Ein vortrainiertes Sprachmodell weiß, dass „lost“ ≈ „misplaced“.
  - Optionales Mini-Beispiel: Ähnlichkeit „I lost my card“ / „I misplaced my card“ ist bei TF-IDF 0,13, bei Embeddings 0,88.
- Ergebnis mit Embeddings (Δ zu „nur echt“ = 0,884):
  - Paraphrase −0,001 (Vorteil weg)
  - divers −0,024 (schadet)
  - naiv + Beispiele +0,008 (5/5)
  - + 50 echte +0,052
- Botschaft: Welche Variante gewinnt, hängt vom Klassifikator ab. Robust bleiben echt > synthetisch, Vielfalt allein hilft nicht, Beispiele helfen leicht.
- Erklärung: Embeddings stören sich nicht an Füllwörtern, wohl aber an inhaltlichen Ausreißern wie den Persona-Geschichten des Vielfalts-Prompts. Die waren schon bei „Nähe zu echten Daten“ am schlechtesten.

### SCHLUSS (≈ 1:00)

**Folie 11: Fazit, Empfehlung, Grenzen** (1:00)
- Antwort auf die Forschungsfrage, Kernbotschaft aus Abschnitt 1. Kurz und deutlich, vielleicht als Zitatbox.
- Praxisempfehlung für die Bank bzw. das eigene Unternehmen:
  1. Wenn möglich, echte Anfragen sammeln, das bringt am meisten.
  2. Synthetische Daten höchstens als kleinen Zusatz einsetzen, verankert in echten Beispielen.
  3. Immer mit dem Klassifikator testen, der später wirklich eingesetzt wird.
- Grenzen (3 Stichpunkte):
  - kleines Testset (200 Sätze), Unterschiede liegen im Rauschen
  - ein Generator (Qwen2.5-3B), jede Variante nur einmal generiert
  - Iteration 2 nach Kenntnis der Ergebnisse von Teil 1
- Ausblick (1 Satz): größere Generatoren; das LLM direkt klassifizieren lassen; SetFit.
- Schlussfolie: „Danke, Fragen?“ Dort bleibt die Kernbotschaft stehen.

### BACKUP-FOLIEN (nur bei Nachfragen, nach der Schlussfolie)
- B1 Datenaufteilung Banking77 (Schema aus Abschnitt 5.1), für die Frage „Woher kommen die Daten, gibt es Überschneidungen?“
- B2 `diversity_vs_realism.png`: Zielkonflikt Vielfalt vs. Nähe (Teil 1)
- B3 `p2_mix_ratios.png` + `p2_learning_curve.png`: Mischanteile 0/10/25/50, Wert in echten Sätzen (nur TF-IDF)
- B4 `p2_filter.png`: Filter mit real_small-Prüfer (Ergebnis hängt vom Klassifikator ab)
- B5 `umap.png` / `p2_umap.png`: synthetische „Inseln“ neben den echten Sätzen
- B6 Die Prompts im Wortlaut (aus `configs/config.yaml`)
- B7 Statistik: Seeds, Bootstrap-KI, Macro-F1 kurz erklärt

**Zeitreserve:** Wenn es eng wird, Folie 6 in Folie 5 integrieren (1 Satz + Zahl 16 %) und Folie 4 auf 30 s kürzen.

---

## 4. Abdeckung der Bewertungskriterien

| Kriterium | Wo es erfüllt wird |
|---|---|
| **Inhaltliche Richtigkeit** | Zahlen einheitlich (Seed-Mittel), Begriffe definiert, Quellen geprüft, Unsicherheit benannt (KI, Seeds) |
| **Tiefe der Analyse** | Folie 6 (Fehleranalyse am Intent-Paar), Folie 8 (Datenqualität), Folie 10 (Robustheitscheck kippt einen Befund), Grenzen auf Folie 11 |
| **Praxisbezug** | Bank-Chatbot-Szenario (Folien 2, 7), Empfehlung (Folie 11), Platzhalter eigenes Unternehmen (Folie 2) |
| **Aktualität** | LLM-generierte Trainingsdaten als Trend (Folie 2), Embeddings/Transfer Learning (Folie 10), Ausblick SetFit/LLM-Klassifikation (Folie 11). Quellen siehe Abschnitt 7 |
| **Struktur / roter Faden** | Einleitung → Experiment 1 → Iteration 2 → Selbstkritik → Fazit; Aussage-Überschriften, Fortschrittsanzeige, Überleitungssätze |
| **Sprachliche Präzision** | Glossar (Abschnitt 8), jeder Fachbegriff beim ersten Auftreten in einem Halbsatz erklärt |
| **Visualisierung** | Eine Grafik pro Folie, einheitliche Farben je Variante, Beispielsätze, Pipeline-Schema |
| **Zeitmanagement** | Zeitplan oben (≈ 9:15), Kürzungsoption, Backup statt Überladen |
| **Körpersprache / Stimme** | Nicht planbar per Folie. Folien bewusst textarm, damit frei gesprochen wird; Probevortrag mit Stoppuhr empfohlen |
| **Publikumsorientierung** | Konkretes Beispiel „lost vs. misplaced“, echte Kundensätze, Intent-Paar als greifbares Problem; Fachbegriffe übersetzt |
| **Diskussionsfähigkeit** | Abschnitt 9 (vorbereitete Fragen), Backup-Folien, Grenzen offen benannt |
| **Eigenständigkeit** | Eigenes Experiment und eigene Pipeline, eigene Designentscheidungen (2×2, Bank-Regel, Bereinigung), eigene Iteration und Selbstprüfung |

---

## 5. Fakten und Zahlen mit Quelle

### 5.1 Daten (für Folie 3 und Backup B1)
```
Banking77 (öffentlich, ~13.000 echte Bankkunden-Anfragen, 77 Intents, fester Train-/Test-Split der Herausgeber)
├── Train-Split, nur unsere 5 Intents → 604 echte Sätze  (data/real/real_train_full.csv)
│     ├── real_small: 10 pro Intent = 50  (data/real/real_small.csv) → „was die Bank hat“
│     └── Rest: 554 → Vergleiche „mehr echte Daten“ (Teil 1: 50/Intent; Teil 2: +50/Intent, Lernkurve)
└── Test-Split, nur unsere 5 Intents → 200 echte Sätze, 40/Intent (data/real/test.csv) → NUR Bewertung
```
- 0 Überschneidungen zwischen Train und Test (geprüft, auch nach Kleinschreibung).
- Keine Prompt- oder Klassifikator-Einstellungen am Testset getunt.
- Der Prüfer für die Label-Treue ist auf allen 604 Trainingssätzen trainiert. Er ist reines Messinstrument, kein Training.
- Intents: card_arrival, card_delivery_estimate, lost_or_stolen_card, exchange_rate, top_up_failed.

### 5.2 Generierung
- Qwen2.5-3B-Instruct in Google Colab (T4-GPU), Temperatur 0,9.
- Pro Aufruf 5 Sätze, 14 Aufrufe pro Intent → 70 roh pro Intent (350 pro Variante). Nach der Bereinigung 50 pro Intent gezogen (250 pro Variante).
- Bereinigung: Platzhalter („[date]“), Meta-Sätze, Kauderwelsch, nicht-englische Sätze, Duplikate, Sätze aus dem Testset und Kopien der Beispiele entfernt.
- Quelle: `results/duplicate_rates.csv`.

### 5.3 Teil 1 (Ersatz; TF-IDF; Mittel über 5 Seeds)

| | echt 10/Int. | echt 50/Int. | naiv | divers | Quelle |
|---|---|---|---|---|---|
| Macro-F1 Seeds Ø | 0,82 | 0,92 | 0,77 | 0,79 | `downstream_f1.csv` (seeds_mean) |
| Macro-F1 Seed 42 [95 %-KI] | 0,88 [0,83; 0,92] | 0,93 [0,89; 0,96] | 0,76 [0,70; 0,81] | 0,78 [0,73; 0,84] | `downstream_f1.csv` |
| Vielfalt (1 − cos_within) | – | 0,40 | 0,27 | 0,44 | `intrinsic_metrics.csv` |
| Nähe zum echten Mittelpunkt | 0,79 | 0,77 | 0,70 | 0,64 | `intrinsic_metrics.csv` |
| Abdeckung | – | 0,86 | 0,70 | 0,74 | `intrinsic_metrics.csv` |
| Label-Treue | – | – | 79 % | 69 % | `intrinsic_metrics.csv` |
| Ø Wörter | 11,8 | 10,6 | 26,8 | 20,3 | `intrinsic_metrics.csv` |

- Divers − naiv: +0,023, 95 %-KI [−0,03; +0,08], divers besser in 4/5 Seeds (`downstream_diff.json`).
- card_delivery_estimate: Label-Treue 16 % bei beiden Prompts (`label_fidelity.csv`).
- 36 % der naiven Sätze beginnen mit „Hi/Hello/Dear“. Fast-Duplikate (gleiche ersten 5 Wörter): naiv 23 %, divers 7 %.
- Embeddings-Klassifikator, Teil 1: 0,90 / 0,92 / 0,85 / 0,80; divers − naiv = −0,053 (0/5 Seeds) (`downstream_f1_emb.csv`, `downstream_diff_emb.json`).

### 5.4 Teil 2 (Anreicherung; Δ zu „nur echt“, Mittel über 5 Seeds; „x/5“ = Seeds besser als „nur echt“)

| Training (10 echte/Intent + …) | TF-IDF | Embeddings |
|---|---|---|
| nichts („nur echt“), absolut | 0,876 | 0,884 |
| + 50 naiv | −0,032 (0/5) | −0,003 (2/5) |
| + 50 divers | −0,004 (1/5) | −0,024 (0/5) |
| + 50 naiv + Beispiele | −0,014 (0/5) | +0,008 (5/5) |
| + 50 divers + Beispiele | +0,001 (3/5) | −0,001 (2/5) |
| + 50 Paraphrase | +0,020 (5/5) | −0,001 (2/5) |
| + 50 weitere echte (Obergrenze) | +0,053 (5/5) | +0,052 (5/5) |

- Quellen: `augment_f1.csv` / `augment_f1_emb.csv` (seeds_mean minus real_small, seeds_wins_vs_real_small).
- Einziger statistisch gesicherter Gewinn: + 50 echte. TF-IDF, Seed 42: Δ +0,059, KI [+0,02; +0,10].
- Paraphrase (TF-IDF, Seed 42): KI [−0,01; +0,05].
- Datenqualität Teil 2 (`intrinsic_metrics.csv`, `duplicate_rates.csv`):

  | | Vielfalt | Abdeckung | Label-Treue | Ø Wörter | Fast-Kopie |
  |---|---|---|---|---|---|
  | naiv + Beispiele | 0,34 | 0,75 | 80 % | 18,0 | 1,1 % |
  | divers + Beispiele | 0,48 | 0,77 | 71 % | 15,9 | 2,3 % |
  | Paraphrase | 0,36 | 0,78 | 82 % | 16,7 | 1,1 % |

- card_delivery_estimate, Label-Treue: naiv + Beispiele 48 %, divers + Beispiele 42 %, Paraphrase 60 % (vorher 16 %).
- Lernkurve TF-IDF, nur echte: 10 → 0,876 · 20 → 0,894 · 30 → 0,893 · 50 → 0,920 · 60 → 0,930 (`learning_curve.csv`). 50 Paraphrasen ≈ 23 echte/Intent, also etwa +13 echte (gilt nur für TF-IDF).

---

## 6. Fallstricke, vor dem Folienbau beheben bzw. beachten

1. **Uneinheitliche Zahlen bei „echt 10/Intent“:**
   - Teil 1, Seed-Mittel: 0,82. Dort werden die 10 echten pro Seed neu gezogen.
   - Teil 1, Seed 42: 0,88.
   - Teil 2: 0,876. Die 10 echten sind dort fest („die Daten der Bank“), und sie entsprechen der Ziehung von Seed 42.

   Auf Folien durchgehend **Seed-Mittel** verwenden. Den Unterschied nur auf Nachfrage erklären.
2. **`f1_bars.png` (Teil 1) zeigt Seed-42-Werte mit KI**, nicht das Seed-Mittel. Echt 10/Intent erscheint dort mit 0,88, im Text steht 0,82. Lösung:
   - entweder die Grafik in `src/06_plots_summary.py` auf das Seed-Mittel umstellen (Balken = seeds_mean, Punkte = einzelne Seeds, wie bei `p2_f1_augment.png`),
   - oder die Folie ausdrücklich mit Seed-42-Zahlen beschriften.

   Empfehlung: umstellen, damit alle Folien dieselbe Logik haben.
3. **Veraltete Grafiktitel seit dem Robustheitscheck (M11):**
   - `p2_f1_augment.png`: Titel „Nur Paraphrase hebt real_small zuverlässig“ → umformulieren, z. B. „Mit TF-IDF: Nur Paraphrase hebt die echten Daten (5/5 Seeds)“.
   - `p2_mix_ratios.png`: Titel „Mehr synthetisch hilft nur bei Paraphrase“ → „(TF-IDF)“ ergänzen.
   - `p2_learning_curve.png` und `p2_filter.png` gelten ebenfalls nur für TF-IDF → im Untertitel kennzeichnen.
4. **`p2_grid_2x2.png`** zeigt Zahlen (TF-IDF). Für Folie 7 nur als Gerüst nutzen (Zahlen ausblenden oder als Tabelle nachbauen). Sonst wird das Ergebnis vorweggenommen.
5. **Kein „signifikant“** für Paraphrase oder andere synthetische Varianten verwenden. Richtig ist: „stabile Tendenz“ bzw. „in 5 von 5 Wiederholungen“.
6. **„Vielfalt“ messen wir mit MiniLM, und der Embedding-Klassifikator nutzt ebenfalls MiniLM.** Ehrlich benennen, falls gefragt (siehe Abschnitt 9).
7. **Pipeline-Schema (Folie 3) und Datenaufteilung (Backup B1) existieren noch nicht als Grafik** und müssen neu gezeichnet werden.

---

## 7. Literatur zur Aktualität (vor Verwendung prüfen!)

Kandidaten. Nur verwenden, was sich verifizieren lässt; maximal 2–3 Quellen auf den Folien, Rest in einer Quellenfolie:
- Casanueva et al. (2020): *Efficient Intent Detection with Dual Sentence Encoders*. Der Banking77-Datensatz, **Pflichtzitat**.
- Wang et al. (2023): *Self-Instruct*. Ein LLM erzeugt eigene Trainingsdaten (Trend).
- Gunasekar et al. (2023): *Textbooks Are All You Need* (Phi-1). Training mit überwiegend synthetischen Daten.
- Shumailov et al. (2024, Nature): *AI models collapse when trained on recursively generated data*. Risiko verarmender Vielfalt.
- Long et al. (2024): Übersichtsarbeit zu LLM-generierten synthetischen Daten (Generierung, Kuratierung, Bewertung).
- Tunstall et al. (2022): *SetFit*. Effizientes Few-Shot-Lernen mit Satz-Embeddings (Ausblick).
- Reimers & Gurevych (2019): *Sentence-BERT*. Grundlage der Satz-Embeddings (MiniLM-Modell aus dieser Familie).
- Qwen2.5 Technical Report (2024/2025). Der Generator.

---

## 8. Glossar (für Folien und Sprechtext)

| Begriff | Erklärung in einem Satz |
|---|---|
| Intent | Die Absicht hinter einer Anfrage, also die Kategorie, z. B. „Karte verloren“ |
| Synthetische Daten | Von einem LLM erzeugte, künstliche Trainingsbeispiele |
| Prompt | Die Anweisung an das LLM |
| Zero-Shot / Few-Shot | Prompt ohne bzw. mit (hier 3) echten Beispielen |
| Paraphrase | Ein echter Satz wird vom LLM mit anderen Worten neu formuliert |
| Label-Treue | Anteil synthetischer Sätze, die ein Prüfer-Klassifikator dem vorgesehenen Intent zuordnet |
| Vielfalt | Wie unterschiedlich die Sätze eines Intents sind (1 − mittlere Ähnlichkeit der Satz-Embeddings) |
| Nähe / Abdeckung | Wie nah die Sätze am typischen echten Satz liegen bzw. wie gut sie die Bandbreite echter Anfragen abdecken |
| TF-IDF | Wandelt Sätze in Wortzählungen um, seltene Wörter zählen mehr; kennt keine Bedeutung |
| Embedding | Ein vortrainiertes Sprachmodell übersetzt einen Satz in einen Bedeutungsvektor (384 Zahlen) |
| Logistische Regression | Einfaches Verfahren, das aus diesen Zahlen die Kategorie lernt |
| Macro-F1 | Trefferqualität zwischen 0 und 1, jede Kategorie zählt gleich |
| Seed | Zufallsstartwert. 5 Seeds bedeuten 5 Wiederholungen mit anderer Zufallsauswahl |
| Bootstrap-KI (95 %) | Schätzt die Schwankung durch das kleine Testset; enthält es 0, ist ein Unterschied nicht gesichert |

---

## 9. Vorbereitete Fragen für die Diskussion

1. **„Warum TF-IDF? Das ist doch nur Wortabgleich.“** Genau deshalb gibt es den zweiten Klassifikator (Folie 10). Die Rangfolge der Varianten kippt dort, die robusten Aussagen bleiben.
2. **„Woher kommen die 50 weiteren echten Sätze, gibt es Überschneidungen mit dem Testset?“** Aus dem Train-Split von Banking77. 0 Überschneidungen mit dem Test-Split. Siehe Backup B1.
3. **„Ist Iteration 2 nicht auf das Testset zugeschnitten?“** Sie wurde nach Teil 1 entworfen, das wird offen gesagt. Es gab aber keinen Prompt-Feinschliff am Testset, und jede Variante wurde genau einmal generiert.
4. **„Warum so ein kleines Modell (3B)?“** Kostenlos in Colab, keine bezahlte API, reproduzierbar. Größere Modelle könnten die feine Intent-Grenze besser treffen. Das ist eine Grenze und ein Ausblick.
5. **„Sind die Unterschiede signifikant?“** Nur der Gewinn durch echte Daten. Alles andere ist eine Tendenz, deshalb ist die Aussage vorsichtig.
6. **„Warum hat Vielfalt nicht geholfen?“** Ein Teil der Vielfalt geht in unrealistische Richtungen: Persona-Geschichten, Tippfehler-Stil, doppelt so lange Sätze. Die Nähe zu echten Daten sinkt. Bei der feinen Intent-Grenze hilft Vielfalt nicht.
7. **„Messen und klassifizieren mit demselben Modell (MiniLM), ist das nicht zirkulär?“** Teilweise ja. Es erklärt, warum „Nähe“ das Embedding-Ergebnis gut vorhersagt. TF-IDF als zweite Sicht hängt nicht von MiniLM ab.
8. **„Hätte man die Labels in Banking77 bereinigen sollen?“** Das ähnliche Paar überschneidet sich schon in den echten Daten (z. B. fragen 8 von 40 card_arrival-Testsätzen nach dem Zeitpunkt). Bewusst nicht kuratiert, weil das Testset realistisch bleiben soll.
9. **„Was würdest du in der Praxis tun?“** Echte Daten sammeln, synthetische höchstens als verankerten Zusatz einsetzen und mit dem Ziel-Klassifikator prüfen. Alternative: ein LLM direkt klassifizieren lassen.
10. **„Warum filtert ihr die synthetischen Daten nicht einfach?“** Getestet (Backup B4): Ein Prüfer, der nur 50 echte Sätze kennt, wirft bei TF-IDF gerade die neue Information weg. Bei Embeddings hilft er teilweise. Kein einheitliches Bild.

11. **„Ist ‚hängt vom Klassifikator ab‘ nicht eine Ausweich-Antwort auf deine Forschungsfrage?“** Nein. Die Antwort lautet: Verankerung statt Vielfalt. Vom Klassifikator hängt nur ab, welche verankerte Variante am besten ist. Hätte ich nur TF-IDF getestet, hätte ich fälschlich „Paraphrase ist am besten“ verkündet.
12. **„War deine Frage nicht eigentlich naiv vs. divers?“** Das war meine Ausgangshypothese. Die Forschungsfrage war breiter: wie die Art der Generierung den Nutzen beeinflusst. Weil Vielfalt allein nicht half, habe ich in Iteration 2 weitere Generierungsarten getestet, nach den Hinweisen des Dozenten (Few-Shot, Paraphrase, Mischung mit echten Daten).

---

## 10. Reproduzierbarkeit (für eine Folie oder die Diskussion)

```bash
pip install -r requirements.txt
make real && make check && make clean && make metrics && make downstream && make plots && make augment && make emb && make plots2
```
- Alles läuft auf der CPU. Die Generierung steckt in `notebooks/generate_synthetic_colab*.ipynb` (Colab, GPU).
- Rohausgaben in `data/synthetic/`.
- Feste Seeds stehen in `configs/config.yaml`.
