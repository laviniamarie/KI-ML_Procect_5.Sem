"""M4: Intrinsische Qualitaetsmetriken (ohne Training).

Pro Bedingung (real_small, real_matched und alle Synth-Sets aus config synth_conditions, Teil 1 + 2):
  cos_within_intent   mittlere paarweise Cosine-Similarity der MiniLM-Embeddings
                      INNERHALB eines Intents, dann ueber Intents gemittelt
                      (niedriger = vielfaeltiger)
  distinct2           Anteil eindeutiger Wort-Bigramme an allen Bigrammen,
                      pro Intent berechnet und gemittelt (hoeher = vielfaeltiger)
  cos_to_real_centroid mittlere Cosine-Similarity jedes Satzes zum Mittelpunkt der
                      echten Trainingssaetze desselben Intents, ohne die eigenen Saetze (hoeher = naeher an echten Daten)
  coverage            Abdeckung: fuer jeden echten Trainingssatz (ohne die eigenen Saetze) die
                      Cosine-Similarity zum AEHNLICHSTEN Satz der Bedingung im selben Intent,
                      gemittelt (hoeher = deckt die echte Vielfalt besser ab).
                      Gegenstueck zu cos_to_real_centroid (~Precision vs. Recall).
                      Haengt von der Menge ab -> real_small (10/Intent) nicht direkt vergleichbar.
  words_mean/std      Satzlaenge in Woertern
  label_fidelity      nur Synth: Anteil Saetze, die ein Pruefer (TF-IDF+LogReg auf allen echten
                      Trainingssaetzen, wie M5) dem vorgesehenen Intent zuordnet (niedrig = Fehlzuordnung)
Achtung: distinct2 haengt von der Datenmenge ab -> real_small (10/Intent) nur bedingt
mit den 50/Intent-Sets vergleichbar.
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from sentence_transformers import SentenceTransformer

from common import load_conditions, load_config, make_clf, path, set_seed


def distinct_n(texts, n: int = 2) -> float:
    grams = [tuple(t[i:i + n]) for t in (s.lower().split() for s in texts) for i in range(len(t) - n + 1)]
    return len(set(grams)) / max(len(grams), 1)


def mean_pairwise_cos(emb: np.ndarray) -> float:
    sim = emb @ emb.T
    k = len(emb)
    return float((sim.sum() - np.trace(sim)) / (k * (k - 1)))


def main() -> None:
    cfg = load_config()
    set_seed(cfg["seed"])
    intents = list(cfg["intents"])
    model = SentenceTransformer(cfg["embedding_model"], device="cpu")
    enc = lambda texts: model.encode(list(texts), batch_size=64, normalize_embeddings=True, show_progress_bar=False)

    full = pd.read_csv(path(cfg, "real_dir") / "real_train_full.csv")
    full_emb = enc(full["text"])
    # Label-Treue (wie M5): Pruefer auf allen echten Trainingssaetzen -> Anteil richtig zugeordneter Synth-Saetze
    checker = make_clf(cfg, cfg["seed"]).fit(full["text"], full["intent"])

    rows = []
    for name, df in load_conditions(cfg, parts=tuple(cfg["synth_conditions"])).items():
        # Mittelpunkt ohne die eigenen Saetze der Bedingung (sonst waeren echte Sets bevorteilt)
        own = full["text"].isin(set(df["text"])).to_numpy()
        centroids = {}
        for i in intents:
            c = full_emb[(full["intent"] == i).to_numpy() & ~own].mean(axis=0)
            centroids[i] = c / np.linalg.norm(c)
        per = []
        for i in intents:
            texts = df.loc[df.intent == i, "text"]
            e = enc(texts)
            real_i = full_emb[(full["intent"] == i).to_numpy() & ~own]
            per.append({"cos": mean_pairwise_cos(e), "d2": distinct_n(texts), "cen": float((e @ centroids[i]).mean()),
                        "cov": float((real_i @ e.T).max(axis=1).mean())})
        per = pd.DataFrame(per)
        words = df["text"].str.split().str.len()
        rows.append({
            "condition": name, "n": len(df),
            "cos_within_intent": round(per["cos"].mean(), 4),
            "distinct2": round(per["d2"].mean(), 4),
            "cos_to_real_centroid": round(per["cen"].mean(), 4),
            "coverage": round(per["cov"].mean(), 4),
            "words_mean": round(words.mean(), 1), "words_std": round(words.std(), 1),
            "label_fidelity": (round(float((checker.predict(df["text"]) == df["intent"].to_numpy()).mean()), 4)
                               if name.startswith("synth_") else np.nan),
        })

    out = pd.DataFrame(rows)
    out.to_csv(path(cfg, "results_dir") / "intrinsic_metrics.csv", index=False)
    print(out.to_string(index=False))
    print("\nGespeichert: results/intrinsic_metrics.csv")


if __name__ == "__main__":
    main()
