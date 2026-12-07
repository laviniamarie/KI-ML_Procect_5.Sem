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

## Teil 2: Bank-Szenario
_Folgt in M7–M10._
