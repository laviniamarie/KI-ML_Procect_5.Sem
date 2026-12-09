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
- **Einfacher Klassifikator** (TF-IDF): Ein Embedding-basierter Klassifikator könnte stärker von Vielfalt profitieren und weniger unter der Länge leiden.
- **Abdeckung und distinct-2 hängen von der Menge ab.** Verglichen werden deshalb nur Sets gleicher Größe (50 pro Intent).

### Grafiken (results/figures/)
| Datei | Aussage |
|---|---|
| `f1_bars.png` | F1 je Trainingsdaten mit KI: synthetisch < echt, divers ≈ naiv (+2 Punkte) |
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

**Gesamtfolgerung:** Vielfalt ist nur dann nützlich, wenn sie *an echten Daten verankert* ist. Für die Bank heißt das: echte Anfragen paraphrasieren lassen statt frei zu generieren, und nie naiv generierte Daten untermischen. Den Ersatz für echte Daten liefert keine Variante.

### Grenzen (zusätzlich zu Teil 1)
- **Iteration nach Kenntnis der Testergebnisse:** Das Testset wurde in Teil 1 schon angesehen, die Gefahr der Überanpassung ist aber klein. Es gab keinen Prompt-Feinschliff am Testset, und jede Variante wurde genau einmal generiert.
- **real_small ist fest:** Die Seeds bilden nur die Auswahl der synthetischen Sätze ab. Mit 10 anderen echten Sätzen pro Intent könnte das Ergebnis anders ausfallen.
- **Seed-Mittel und Hauptseed weichen teils ab:** Bei divers + Beispiele ist das Δ +0,018 für Seed 42, aber +0,001 im Mittel. Für Aussagen deshalb die Seed-Mittel nutzen.
- **Gefilterte Sets sind etwas kleiner** (271–294 statt 300 Sätze), weil der Filter nicht pro Intent auffüllen kann.
- **Die Äquivalenz „≈ N echte“ ist grob:** Die Lernkurve ist zwischen 20 und 30 flach. Die Umrechnung interpoliert konservativ, nur zwischen ansteigenden Punkten.

### Grafiken Teil 2 (results/figures/)
| Datei | Aussage |
|---|---|
| `p2_f1_augment.png` | Anreicherung je Variante mit Seeds und Siegen: nur Paraphrase hebt real_small zuverlässig |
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

## Storyline für 10 Minuten (≈ 9 Folien)

| # | Folie | Grafik | Kernsatz |
|---|---|---|---|
| 1 | Frage & Aufbau | – (Schema: Prompt → LLM → Klassifikator → echtes Testset) | „Bringt ein Vielfalts-Prompt bessere Trainingsdaten?“ Banking77, 5 Intents, Qwen2.5-3B, TF-IDF + LogReg. |
| 2 | Teil 1: Was kommt raus? | `examples_table.png` | Naiv klingt gleichförmig („Hi, …“), divers vielfältig, aber teils künstlich. |
| 3 | Teil 1: Vielfalt vs. Realität | `diversity_vs_realism.png` | Mehr Vielfalt → mehr Abdeckung, aber weiter weg vom typischen echten Satz. |
| 4 | Teil 1: Ergebnis | `f1_bars.png` (+ `confusion_pair.png` mündlich) | Divers +2 Punkte (nicht signifikant), beide klar schlechter als 50 echte Sätze. Hauptfehler: das ähnliche Intent-Paar. |
| 5 | Iteration 2: Bank-Szenario | `p2_grid_2x2.png` (zuerst nur Gerüst) | Ersatz → Anreicherung. 5 Varianten nach Dozenten-Hinweisen; nur real_small als Wissen. |
| 6 | Datenqualität | `p2_data_quality.png` | Beispiele machen Sätze realistischer; Paraphrase hat die höchste Abdeckung und Label-Treue, divers + Beispiele die höchste Vielfalt. |
| 7 | **Ergebnis (Höhepunkt)** | `p2_f1_augment.png` | Nur Paraphrase hilft in 5/5 Seeds (+0,020); naiv schadet (−0,032); echte Daten bleiben vorn (+0,053). |
| 8 | Mischanteile & Wert | `p2_mix_ratios.png` (+ `p2_learning_curve.png`) | Mehr naive Sätze → schlechter, mehr Paraphrasen → besser. 50 Paraphrasen ≈ 13 zusätzliche echte Sätze. |
| 9 | Fazit & Grenzen | – | Vielfalt hilft nur verankert in echten Daten. Grenzen: 200 Testsätze, ein Generator, Iteration nach Teil 1. |

Reserve-Folien (bei Nachfragen): `p2_filter.png` (Filtern hilft nicht), `p2_umap.png` / `umap.png` (Synthetik-Inseln), `label_fidelity.png` (card_delivery_estimate 16 %).
