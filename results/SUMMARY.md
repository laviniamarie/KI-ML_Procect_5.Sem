# Zusammenfassung

## Teil 1: Naiver vs. diverser Prompt

**Frage:** Erzeugt ein auf Vielfalt ausgelegter Prompt bessere synthetische Trainingsdaten als ein naiver Prompt?
**Hypothese:** Diverse synthetische Daten sind vielfältiger und führen zu einem besseren Klassifikator auf echten Testdaten.

**Aufbau**
- **Daten:** Banking77, 5 Intents, darunter das ähnliche Paar `card_arrival` / `card_delivery_estimate`. Getestet wird auf allen 200 echten Testsätzen dieser Intents (40 pro Intent).
- **Generierung:** Qwen2.5-3B-Instruct (Colab T4), Temperatur 0,9. Pro Intent und Prompt 14 Aufrufe mit je 5 Sätzen. Danach bereinigt und auf 50 Sätze pro Intent gezogen.
- **Einziger Unterschied:** Der diverse Prompt wählt pro Aufruf zufällig Persona (8), Stil (6) und Länge (3) und verlangt unterschiedliche Formulierungen.
- **Klassifikator:** TF-IDF (1–2-Gramme) + logistische Regression. 5 Seeds und 95-%-Bootstrap-KI.

### Kernergebnisse

| | Echt 10/Intent | Echt 50/Intent (Referenz) | Synth. naiv | Synth. divers |
|---|---|---|---|---|
| Ähnlichkeit im Intent ↓ (Vielfalt) | 0,64 | 0,60 | **0,73** | **0,56** |
| distinct-2 ↑ | 0,86¹ | 0,63 | 0,46 | 0,70 |
| Fast-Duplikate (gleiche ersten 5 Wörter) | – | – | 23 % | 7 % |
| Abdeckung der echten Daten ↑ | 0,80¹ | 0,86 | 0,70 | 0,74 |
| Nähe zum echten Intent-Mittelpunkt ↑ | 0,79 | 0,77 | 0,70 | 0,64 |
| Ø Wörter pro Satz (echt ≈ 10,5) | 11,8 | 10,6 | 26,8 | 20,3 |
| Label-Treue (Prüfer auf allen echten Daten) | – | – | 79 % | 69 % |
| **Macro-F1, Seed 42 [95 %-KI]** | 0,88 [0,83; 0,92] | 0,93 [0,89; 0,96] | 0,76 [0,70; 0,81] | 0,78 [0,73; 0,84] |
| **Macro-F1, 5 Seeds Ø ± Std** | 0,82 ± 0,02 | 0,92 ± 0,01 | 0,77 ± 0,00 | 0,79 ± 0,02 |

¹ Nur 10 Sätze pro Intent. Diese Werte hängen von der Menge ab und sind nicht direkt mit den anderen vergleichbar.

**Divers − naiv:** +0,023 Macro-F1, 95-%-KI [−0,03; +0,08]. Divers ist in 4 von 5 Seeds besser.

### Interpretation

1. **Der Vielfalts-Prompt wirkt.** Der diverse Prompt erzeugt deutlich vielfältigere Sätze, nach Embedding-Maß sogar vielfältiger als echte Kundenanfragen. Der naive Prompt ist sehr gleichförmig: 36 % beginnen mit „Hi/Hello/Dear“, 23 % beginnen wie ein anderer Satz.
2. **Mehr Vielfalt bringt mehr Abdeckung, aber nicht mehr Realitätsnähe.** Die diversen Sätze decken die echten Anfragen besser ab (0,74 vs. 0,70). Sie liegen aber im Mittel weiter vom typischen echten Satz entfernt und tragen häufiger ein falsches Label (Label-Treue 69 % vs. 79 %). Ein Teil der Vielfalt geht in unrealistische Richtungen: Persona-Geschichten („Mrs. Smith here, I'm 82 years old …“), entgleister Tippfehler-Stil und Sätze doppelt so lang wie echte.
3. **Unterm Strich ein kleiner, nicht gesicherter Vorteil.** Divers liegt bei F1 um gut 2 Punkte vorn, das KI schließt 0 aber ein. Die Hypothese ist damit **tendenziell, aber nicht statistisch bestätigt**.
4. **Der größere Effekt: synthetisch ist nicht gleich echt.** 250 synthetische Sätze sind schlechter als 50 echte (0,77–0,79 vs. 0,82). Mit 250 echten Sätzen erreicht man 0,92.
5. **Hauptfehlerquelle ist das ähnliche Intent-Paar.** Nur 16 % der synthetischen `card_delivery_estimate`-Sätze ordnet der Prüfer korrekt zu, bei beiden Prompts. Das LLM schreibt dort überwiegend „Wo bleibt meine Karte?“-Sätze, also nach Banking77-Logik `card_arrival`. Der naiv trainierte Klassifikator ordnet deshalb 22 von 40 echten `card_arrival`-Testsätzen als `card_delivery_estimate` ein. Keiner der beiden Prompts vermittelt diese feine Grenze, weil eine Ein-Satz-Beschreibung dafür nicht reicht.
6. **Die UMAP-Grafik zeigt eigene „Synthetik-Inseln“.** Pro Intent liegen die synthetischen Sätze (naiv und divers) in einem eigenen Bereich neben den echten Sätzen. Divers streut breiter, trifft den echten Bereich aber nur teilweise.

**Folgerung für Teil 2:** Vielfalt allein reicht nicht. Die Generierung braucht einen Anker in echten Daten. Daraus entsteht das Bank-Szenario: echte Beispiele im Prompt und Anreicherung statt Ersatz.

### Grenzen
- **Kleines Testset** (200 Sätze, 5 Klassen): Unterschiede von wenigen F1-Punkten liegen im Rauschen. Seed 42 von real_small (0,88) liegt über dem Seed-Mittel (0,82); für Vergleiche das Seed-Mittel nutzen.
- **Ein Generator, eine Temperatur, ein Lauf:** Die Ergebnisse gelten für Qwen2.5-3B mit diesen Prompts. Größere Modelle könnten die Intent-Grenzen besser treffen.
- **Wortbasierter Prüfer** für die Label-Treue: Er stuft ungewöhnliche Formulierungen eher als falsch ein. Die Label-Treue der diversen Daten ist daher vermutlich etwas unterschätzt.
- **Faustregel-Filter** (Platzhalter, Vokalanteil < 0,20): Stark verfremdete, aber noch lesbare Sätze bleiben im Datensatz.
- **Label-Rauschen in Banking77:** `card_arrival` und `card_delivery_estimate` überschneiden sich schon in den echten Daten.
- **Einfacher Klassifikator** (TF-IDF): In M11 mit einem zweiten Klassifikator geprüft (Embeddings, siehe Abschnitt „Robustheit“). Dort profitiert Vielfalt **nicht** stärker, divers liegt sogar hinter naiv.
- **Abdeckung und distinct-2 hängen von der Menge ab.** Verglichen werden deshalb nur Sets gleicher Größe (50 pro Intent).

### Grafiken (results/figures/)
| Datei | Aussage |
|---|---|
| `f1_bars.png` | F1 je Trainingsdaten (Seed-Mittel, Punkte = Seeds): synthetisch < echt, divers ≈ naiv (+2 Punkte) |
| `diversity_vs_realism.png` | Vielfalt vs. Abdeckung bzw. Nähe: der Zielkonflikt |
| `label_fidelity.png` | Label-Treue je Intent: der Einbruch bei card_delivery_estimate |
| `confusion_pair.png` | Verwechslung im ähnlichen Intent-Paar |
| `umap.png` | Synthetische Sätze bilden eigene Inseln neben den echten |
| `examples_table.png` / `../examples.md` | 3 Beispielsätze je Bedingung (lost_or_stolen_card) |

### Reproduktion
```bash
make real && make check && make clean && make metrics && make downstream && make plots
```
Nur CPU. Die Generierung ist in `notebooks/generate_synthetic_colab.ipynb` (Colab, GPU) dokumentiert. Ihre Rohausgaben liegen als Referenz in `data/synthetic/synth_raw_outputs.csv`.

## Teil 2: Bank-Szenario („Iteration 2“)

**Frage:** Eine Bank hat nur wenige echte Kundenanfragen (10 pro Intent). Lohnt es sich, diese mit LLM-generierten Sätzen anzureichern, und welche Art der Generierung hilft dabei?
**Warum eine zweite Iteration:** Teil 1 zeigte, dass Vielfalt allein nicht reicht und synthetische Daten echte nicht ersetzen. Teil 2 wurde **nach** Kenntnis der Teil-1-Ergebnisse entworfen und ist deshalb als Iteration gekennzeichnet, nicht als vorab geplanter Test. Grundlage sind die Hinweise des Dozenten: Zero-/Few-Shot, Paraphrase und Vielfalt vergleichen, gemischte Daten in Anteilen testen, Qualität direkt messen und Generator, Klassifikator und Menge konstant halten.

**Aufbau**
- **5 Varianten:** Sie bilden ein 2×2-Design aus *Vielfalt* (Standard- vs. Vielfalts-Prompt) und *echten Beispielen im Prompt* (keine vs. 3 Sätze aus real_small). Die 5. Variante ist **Paraphrase**: ein echter Satz wird in 5 Umformulierungen umgeschrieben.
- **Gepaarter Aufbau:** Die Zellen des 2×2 unterscheiden sich jeweils nur in einem Faktor. Persona, Stil und Länge sind dieselben wie in Teil 1, und die Varianten mit und ohne Vielfalt bekommen pro Aufruf dieselben Beispiele.
- **Bank-Regel:** Beispiele und Filter stammen nur aus real_small. Das übrige Banking77 ist für die Bank „unbekannt“.
- **Konstant gehalten:** Generator (Qwen2.5-3B), Temperatur, Bereinigung, Menge (50 synthetische Sätze pro Intent) und Klassifikator (TF-IDF + LogReg).
- **Training:** real_small (10/Intent, fest) **+** 50 synthetische Sätze pro Intent. Obergrenze: real_small + 50 *weitere echte* pro Intent.
- **Auswertung:**
  - echtes Testset (200 Sätze)
  - 5 Seeds (neue Teilmenge der synthetischen Sätze)
  - 95-%-Bootstrap-KI und gepaarter Bootstrap gegen real_small
  - Mischanteile mit 0/10/25/50 synthetischen Sätzen pro Intent
  - Lernkurve nur mit echten Daten

### Kernergebnisse

| | nur echt (10/Intent) | + naiv | + divers | + naiv + Beispiele | + divers + Beispiele | **+ Paraphrase** | + 50 echte (Obergrenze) |
|---|---|---|---|---|---|---|---|
| Vielfalt (1 − Ähnlichkeit) ↑, echt 0,40 | – | 0,27 | 0,44 | 0,34 | **0,48** | 0,36 | – |
| Abdeckung der echten Anfragen ↑, echt 0,86 | – | 0,70 | 0,74 | 0,75 | 0,77 | **0,78** | – |
| Label-Treue ↑ | – | 79 % | 69 % | 80 % | 71 % | **82 %** | – |
| Ø Wörter (echt ≈ 10,5) | 11,8 | 26,8 | 20,3 | 18,0 | 15,9 | 16,7 | – |
| **Macro-F1, 5 Seeds Ø** | 0,876 | 0,844 | 0,872 | 0,862 | 0,878 | **0,896** | 0,930 |
| **Δ zu „nur echt“ (Seeds Ø)** | – | −0,032 | −0,004 | −0,014 | +0,001 | **+0,020** | +0,053 |
| 95-%-KI des Δ (Seed 42, gepaarter Bootstrap) | – | [−0,07; +0,01] | [−0,05; +0,02] | [−0,05; +0,02] | [−0,02; +0,05] | [−0,01; +0,05] | **[+0,02; +0,10]** |
| besser als „nur echt“ in … Seeds | – | 0/5 | 1/5 | 0/5 | 3/5 | **5/5** | 5/5 |
| entspricht ≈ … echten Sätzen/Intent | 10 | schadet | schadet | schadet | ≈ 11 | **≈ 23** | 60 |

**Lernkurve, nur echte Daten:** 10 → 0,876 · 20 → 0,894 · 30 → 0,893 · 50 → 0,920 · 60 → 0,930 (pro Intent).
**2×2-Haupteffekte (Seeds Ø):** Vielfalt +0,022, Beispiele +0,012, Interaktion −0,013.
**Filter:** Ein Prüfer auf real_small behält 66–81 % der Sätze. Danach ist das Ergebnis bei divers, divers + Beispiele und Paraphrase schlechter (−0,02 bis −0,03 gegenüber ungefiltert), bei den beiden naiven Varianten etwas besser (+0,004 bzw. +0,007).

### Interpretation

1. **Nur Paraphrase hilft zuverlässig.** Sie ist in allen 5 Seeds besser als „nur echt“: 50 Paraphrasen pro Intent sind etwa so viel wert wie 13 weitere echte Sätze. Je mehr Paraphrasen dazukommen, desto besser wird das Ergebnis (Mischkurve steigt). Statistisch gesichert ist der Gewinn nicht, das KI schließt 0 knapp ein. Gesichert ist nur der Gewinn durch echte Daten.
2. **Naiv generierte Daten schaden aktiv.** Je mehr naive Sätze dazukommen, desto schlechter wird der Klassifikator (0,876 → 0,844). Der Grund sind gleichförmige, lange Sätze mit falschem Schwerpunkt beim card-Paar. Gerade wenn kaum echte Daten vorhanden sind, verdrängen sie das echte Signal.
3. **Beide Hebel helfen, ihre Wirkung addiert sich aber nicht.** Sowohl Vielfalt als auch echte Beispiele heben das F1 leicht. Mit Beispielen werden die Sätze kürzer und realistischer, die Abdeckung steigt (0,70 → 0,75 bzw. 0,74 → 0,77), und die Label-Treue bei `card_delivery_estimate` steigt von 16 % auf 42–48 %. Zusammen bringen sie aber nur das Niveau von „nur echt“ (+0,001). Der Vielfalts-Prompt erzeugt weiter unrealistische Ausreißer: Personas, Tippfehler-Stil und 2 kyrillische Sätze.
4. **Warum Paraphrase gewinnt:** Sie ist am nächsten an echten Daten. Sie hat die höchste Abdeckung (0,78) und Label-Treue (82 %), und das ähnliche Intent-Paar trifft sie am besten (60 % bei `card_delivery_estimate`). Jede Paraphrase gehört garantiert zur richtigen Absicht, weil der Ausgangssatz echt ist. Ihre Vielfalt ist geringer, aber an der richtigen Stelle.
5. **Filtern mit wenig Wissen hilft nicht.** Ein Prüfer, der nur 50 echte Sätze kennt, behält vor allem die Sätze, die real_small ohnehin schon abdeckt. Er wirft genau die neue Information weg. Nur die schwachen naiven Daten werden durch den Filter etwas weniger schädlich.
6. **Synthetisch ist nicht gleich echt, auch in Teil 2.** 50 weitere echte Sätze bringen +0,053, die beste synthetische Variante +0,020. Die UMAP-Grafik zeigt weiterhin eigene „Synthetik-Inseln“. Paraphrase und die Varianten mit Beispielen liegen enger an den echten Punkten.

**Folgerung mit TF-IDF:** Vielfalt ist nur dann nützlich, wenn sie *an echten Daten verankert* ist. Paraphrase ist hier die beste Variante. **Achtung:** Der Vorsprung von Paraphrase hält dem zweiten Klassifikator nicht stand, siehe „Robustheit“ unten. Die belastbare Gesamtfolgerung steht dort.

### Grenzen (zusätzlich zu Teil 1)
- **Iteration nach Kenntnis der Testergebnisse:** Das Testset wurde in Teil 1 schon angesehen, die Gefahr der Überanpassung ist aber klein. Es gab keinen Prompt-Feinschliff am Testset, und jede Variante wurde genau einmal generiert.
- **real_small ist fest:** Die Seeds bilden nur die Auswahl der synthetischen Sätze ab. Mit 10 anderen echten Sätzen pro Intent könnte das Ergebnis anders ausfallen.
- **Seed-Mittel und Hauptseed weichen teils ab:** Bei divers + Beispiele ist das Δ +0,018 für Seed 42, aber +0,001 im Mittel. Für Aussagen deshalb die Seed-Mittel nutzen.
- **Gefilterte Sets sind etwas kleiner** (271–294 statt 300 Sätze), weil der Filter nicht pro Intent auffüllen kann.
- **Die Äquivalenz „≈ N echte“ ist grob:** Die Lernkurve ist zwischen 20 und 30 flach. Die Umrechnung interpoliert konservativ, nur zwischen ansteigenden Punkten.

### Grafiken Teil 2 (results/figures/)
| Datei | Aussage |
|---|---|
| `p2_f1_augment.png` | Anreicherung je Variante mit Seeds und Siegen: mit TF-IDF hebt nur Paraphrase real_small zuverlässig (5/5) |
| `p2_grid_2x2.png` | 2×2 (Vielfalt × Beispiele) + Paraphrase als Kacheln |
| `p2_mix_ratios.png` | Mischanteile 0/10/25/50: naiv fällt, Paraphrase steigt |
| `p2_learning_curve.png` | Was 50 synthetische Sätze wert sind, gemessen in echten Sätzen |
| `p2_data_quality.png` | Vielfalt, Abdeckung, Label-Treue, Kopierrate der 5 Varianten |
| `p2_filter.png` | Filter mit real_small-Prüfer hilft nicht |
| `p2_umap.png` | Wo die Varianten relativ zu echten Sätzen liegen |
| `../examples_part2.md` | Beispielsätze je Variante (card_delivery_estimate, lost_or_stolen_card) |

### Reproduktion Teil 2
```bash
make check && make clean && make metrics && make augment && make plots2
```
Generierung: `notebooks/generate_synthetic_colab_v2.ipynb` (Colab, GPU). Die Rohausgaben liegen in `data/synthetic/synth_raw_outputs_v2.csv`.

## Robustheit: zweiter Klassifikator (M11)

**Warum:** TF-IDF vergleicht nur Wörter. Es könnte Varianten bevorzugen, die echtes Vokabular übernehmen (Paraphrase, Beispiele im Prompt), und Vielfalt benachteiligen. Deshalb wurden **alle Auswertungen aus Teil 1 und 2** mit einem zweiten Klassifikator wiederholt.

**Wie der zweite Klassifikator funktioniert:**
- Jeder Satz wird mit dem vortrainierten Satzmodell all-MiniLM-L6-v2 in einen Bedeutungsvektor (384 Zahlen) übersetzt.
- Danach werden die Werte standardisiert und dieselbe logistische Regression (C = 1) trainiert.
- Daten, Seeds, Testsätze und Filter-Regel sind identisch. Am Testset wurde nichts eingestellt.
- Der Klassifikator erkennt Synonyme und Umformulierungen, z. B. „lost“ ≈ „misplaced“.

### Ergebnisse im Vergleich (Seeds Ø)

| | TF-IDF | Embeddings |
|---|---|---|
| **Teil 1:** echt 10 / echt 50 / naiv / divers (Ersatz) | 0,82 / 0,92 / 0,77 / 0,79 | 0,90 / 0,92 / 0,85 / 0,80 |
| **Teil 1:** divers − naiv (Seed 42, KI) | +0,023 [−0,03; +0,08], 4/5 Seeds | **−0,053 [−0,11; +0,00], 0/5 Seeds** |
| **Teil 2:** „nur echt“ (10/Intent) | 0,876 | 0,884 |
| Δ + naiv | −0,032 (0/5) | −0,003 (2/5) |
| Δ + divers | −0,004 (1/5) | **−0,024 (0/5)** |
| Δ + naiv + Beispiele | −0,014 (0/5) | **+0,008 (5/5)** |
| Δ + divers + Beispiele | +0,001 (3/5) | −0,001 (2/5) |
| Δ + Paraphrase | **+0,020 (5/5)** | −0,001 (2/5) |
| Δ + 50 weitere echte | **+0,053 (5/5)** | **+0,052 (5/5)** |
| 2×2-Effekt Beispiele / Vielfalt | +0,012 / +0,022 | +0,017 / −0,015 |
| Filter (Prüfer auf real_small) | schadet meist | hilft bei naiv (+0,011) und divers (+0,034), schadet bei divers + Beispiele |

(x/5 = in wie vielen Seeds besser als „nur echt“)

### Was bleibt, was kippt

**Robust, gilt bei beiden Klassifikatoren:**
1. **Echte Daten schlagen synthetische deutlich.** 50 weitere echte Sätze bringen bei beiden +0,05, die beste synthetische Variante höchstens +0,02 bzw. +0,008.
2. **Der Vielfalts-Prompt allein hilft nicht.** Bei TF-IDF bringt er ±0, bei Embeddings schadet er (−0,024, in Teil 1 sogar schlechter als naiv).
3. **Echte Beispiele im Prompt helfen leicht** (Effekt +0,012 bzw. +0,017).
4. **Kein Gewinn durch synthetische Daten ist statistisch gesichert.**

**Nicht robust, hängt vom Klassifikator ab:**
- *Welche* Variante am besten ist: Bei TF-IDF ist es Paraphrase, bei Embeddings naiv + Beispiele.
- Wie sehr naive Daten schaden: bei TF-IDF deutlich, bei Embeddings kaum.
- Ob der Filter hilft.

### Warum die Klassifikatoren so unterschiedlich reagieren
- **TF-IDF belohnt Wortgleichheit.** Paraphrasen übernehmen das Vokabular echter Sätze und helfen deshalb. Naive Sätze enthalten viel Füllmaterial („Hi, I hope you're well …“), das als falsches Wortsignal stört.
- **Embeddings bestrafen Bedeutungs-Ausreißer.** Füllwörter stören sie kaum, das erklärt, warum naiv hier kaum schadet. Die Persona-Geschichten und der Tippfehler-Stil des Vielfalts-Prompts liegen aber im Bedeutungsraum weit weg von echten Anfragen (Nähe zum Mittelpunkt 0,64, die niedrigste aller Varianten). Sie verschieben die Entscheidungsgrenzen in die falsche Richtung. Dazu passt, dass der Filter, der solche Ausreißer entfernt, bei Embeddings gerade divers hilft.
- **Weniger Spielraum:** Der Embedding-Klassifikator bringt Sprachwissen mit. Schon mit 10 echten Sätzen pro Intent erreicht er 0,88–0,90 (TF-IDF: 0,82–0,88). Synthetische Daten können dann wenig ergänzen.
- **Hinweis:** Embeddings und die Vielfalts-/Nähe-Metriken nutzen dasselbe Modell (MiniLM). Messung und Klassifikator teilen also einen „Blickwinkel“. Das erklärt, warum „Nähe“ hier das Abschneiden gut vorhersagt.

### Belastbare Gesamtfolgerung (nach M11)
> **Ein Vielfalts-Prompt macht synthetische Daten vielfältiger, aber nicht nützlicher. Vielfalt ohne Bezug zu echten Daten hilft bei keinem der beiden Klassifikatoren und schadet bei einem davon. Echte Beispiele im Prompt helfen leicht. Welche Generierungsart am meisten bringt, hängt aber vom Klassifikator ab, und kein Gewinn ist gesichert. Klar ist nur: Mehr echte Daten bringen mehr als jede synthetische Variante.**

Für die Bank heißt das: Synthetische Daten sind höchstens ein kleiner Zusatz. Wenn überhaupt, dann verankert in echten Beispielen, und immer mit dem Klassifikator getestet, der später eingesetzt wird. Wer echte Anfragen sammeln kann, sollte das tun.

**Grafik:** `p2_classifier_compare.png`. Reproduktion: `make emb && make plots2`. Die Dateien `results/*_emb.csv|json` haben dieselbe Struktur wie die TF-IDF-Dateien.

## Storyline für 10 Minuten (≈ 9 Folien)

| # | Folie | Grafik | Kernsatz |
|---|---|---|---|
| 1 | Frage & Aufbau | – (Schema: Prompt → LLM → Klassifikator → echtes Testset) | „Bringt ein Vielfalts-Prompt bessere Trainingsdaten?“ Banking77, 5 Intents, Qwen2.5-3B, TF-IDF + LogReg. |
| 2 | Teil 1: Was kommt raus? | `examples_table.png` | Naiv klingt gleichförmig („Hi, …“), divers vielfältig, aber teils künstlich. |
| 3 | Teil 1: Vielfalt vs. Realität | `diversity_vs_realism.png` | Mehr Vielfalt → mehr Abdeckung, aber weiter weg vom typischen echten Satz. |
| 4 | Teil 1: Ergebnis | `f1_bars.png` (+ `confusion_pair.png` mündlich) | Divers +2 Punkte (nicht signifikant), beide klar schlechter als 50 echte Sätze. Hauptfehler: das ähnliche Intent-Paar. |
| 5 | Iteration 2: Bank-Szenario | `p2_grid_2x2.png` (zuerst nur Gerüst) | Ersatz → Anreicherung. 5 Varianten nach Dozenten-Hinweisen; nur real_small als Wissen. |
| 6 | Datenqualität | `p2_data_quality.png` | Beispiele machen Sätze realistischer; Paraphrase hat die höchste Abdeckung und Label-Treue, divers + Beispiele die höchste Vielfalt. |
| 7 | **Ergebnis (Höhepunkt)** | `p2_f1_augment.png` | Mit TF-IDF hilft nur Paraphrase (5/5 Seeds, +0,020), naiv schadet (−0,032), echte Daten bleiben vorn (+0,053). Überleitung: „Liegt das am Klassifikator?“ |
| 8 | **Robustheit: zweiter Klassifikator** | `p2_classifier_compare.png` | Mit Embeddings kippt die Rangfolge: Paraphrase-Vorteil weg, divers schadet. Robust bleibt: echte > synthetisch, Vielfalt allein hilft nicht, Beispiele helfen leicht. |
| 9 | Fazit & Grenzen | – | Vielfalt macht Daten vielfältiger, nicht nützlicher. Synthetische Daten höchstens als kleiner, verankerter Zusatz, immer mit dem Ziel-Klassifikator prüfen. Grenzen: 200 Testsätze, ein Generator, Iteration nach Teil 1. |

Reserve-Folien (bei Nachfragen): `p2_mix_ratios.png` / `p2_learning_curve.png` (Mischanteile, Wert in echten Sätzen; TF-IDF), `p2_filter.png` (Filter; Ergebnis hängt vom Klassifikator ab), `p2_umap.png` / `umap.png` (Synthetik-Inseln), `label_fidelity.png` (card_delivery_estimate 16 %).
