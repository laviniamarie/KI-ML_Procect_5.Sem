"""M5: Downstream-Test - TF-IDF + Logistic Regression, Macro-F1 auf dem echten Testset.

1. Pro Seed (cfg['eval_seeds']) werden die Trainingsmengen neu gezogen (common.load_conditions)
   -> Mittelwert und Standardabweichung des Macro-F1 ueber die Seeds.
2. Fuer die festen Sets (Haupt-Seed) zusaetzlich: Bootstrap-95%-KI ueber das Testset und
   gepaarter Bootstrap fuer die Differenz divers - naiv.
3. Label-Treue: Pruefer (TF-IDF+LogReg auf ALLEN echten Trainingsdaten der 5 Intents)
   ordnet die synthetischen Saetze zu -> Anteil korrekt.

Ausgaben (results/):
  downstream_f1.csv          F1 je Bedingung: Haupt-Seed + KI, Seed-Mittel/Std
  downstream_seeds.csv       F1 je Bedingung und Seed
  downstream_per_intent.csv  F1 je Intent (Haupt-Seed)
  downstream_diff.json       divers - naiv: Differenz + KI
  confusion_matrices.json    Konfusionsmatrizen (Haupt-Seed)
  label_fidelity.csv         Label-Treue je Bedingung und Intent
"""
from __future__ import annotations

import json

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix, f1_score
from sklearn.pipeline import make_pipeline

from common import load_conditions, load_config, path, set_seed

N_BOOT = 2000


def make_clf(cfg: dict, seed: int):
    c = cfg["classifier"]
    return make_pipeline(
        TfidfVectorizer(ngram_range=tuple(c["tfidf_ngram_range"]), lowercase=True),
        LogisticRegression(C=c["logreg_C"], max_iter=c["logreg_max_iter"], random_state=seed),
    )


def macro_f1(y, p, labels) -> float:
    return f1_score(y, p, labels=labels, average="macro", zero_division=0)


def main() -> None:
    cfg = load_config()
    main_seed = cfg["seed"]
    set_seed(main_seed)
    intents = list(cfg["intents"])
    res = path(cfg, "results_dir")
    test = pd.read_csv(path(cfg, "real_dir") / "test.csv")
    y_test = test["intent"].to_numpy()

    # --- 1. Seeds -----------------------------------------------------------
    seed_rows = []
    for s in cfg["eval_seeds"]:
        for name, df in load_conditions(cfg, seed=s).items():
            pred = make_clf(cfg, s).fit(df["text"], df["intent"]).predict(test["text"])
            seed_rows.append({"condition": name, "seed": s, "n_train": len(df), "macro_f1": macro_f1(y_test, pred, intents)})
    seeds = pd.DataFrame(seed_rows)
    seeds.round(4).to_csv(res / "downstream_seeds.csv", index=False)

    # --- 2. Feste Sets + Bootstrap -----------------------------------------
    rng = np.random.default_rng(main_seed)
    boot_idx = rng.integers(0, len(test), size=(N_BOOT, len(test)))
    preds, rows, per_intent, cms = {}, [], [], {}
    for name, df in load_conditions(cfg).items():
        p = make_clf(cfg, main_seed).fit(df["text"], df["intent"]).predict(test["text"])
        preds[name] = p
        boots = np.array([macro_f1(y_test[b], p[b], intents) for b in boot_idx])
        sd = seeds[seeds.condition == name]["macro_f1"]
        rows.append({"condition": name, "n_train": len(df),
                     "macro_f1": round(macro_f1(y_test, p, intents), 4),
                     "ci95_low": round(np.percentile(boots, 2.5), 4), "ci95_high": round(np.percentile(boots, 97.5), 4),
                     "seeds_mean": round(sd.mean(), 4), "seeds_std": round(sd.std(ddof=1), 4)})
        f1s = f1_score(y_test, p, labels=intents, average=None, zero_division=0)
        per_intent += [{"condition": name, "intent": i, "f1": round(f, 4)} for i, f in zip(intents, f1s)]
        cms[name] = confusion_matrix(y_test, p, labels=intents).tolist()
    out = pd.DataFrame(rows)
    out.to_csv(res / "downstream_f1.csv", index=False)
    pd.DataFrame(per_intent).to_csv(res / "downstream_per_intent.csv", index=False)
    (res / "confusion_matrices.json").write_text(json.dumps({"labels": intents, "matrices": cms}, indent=1))

    d = np.array([macro_f1(y_test[b], preds["synth_diverse"][b], intents) - macro_f1(y_test[b], preds["synth_naive"][b], intents)
                  for b in boot_idx])
    diff = {"diff_diverse_minus_naive": round(macro_f1(y_test, preds["synth_diverse"], intents)
                                              - macro_f1(y_test, preds["synth_naive"], intents), 4),
            "ci95_low": round(float(np.percentile(d, 2.5)), 4), "ci95_high": round(float(np.percentile(d, 97.5)), 4),
            "share_boot_diverse_better": round(float((d > 0).mean()), 4),
            "seeds_wins_diverse": int(sum(
                seeds[(seeds.condition == "synth_diverse") & (seeds.seed == s)]["macro_f1"].iloc[0]
                > seeds[(seeds.condition == "synth_naive") & (seeds.seed == s)]["macro_f1"].iloc[0]
                for s in cfg["eval_seeds"])),
            "n_seeds": len(cfg["eval_seeds"])}
    (res / "downstream_diff.json").write_text(json.dumps(diff, indent=1))

    # --- 3. Label-Treue ----------------------------------------------------
    full = pd.read_csv(path(cfg, "real_dir") / "real_train_full.csv")
    checker = make_clf(cfg, main_seed).fit(full["text"], full["intent"])
    checker_f1 = macro_f1(y_test, checker.predict(test["text"]), intents)
    fid = []
    for name in ("synth_naive", "synth_diverse"):
        df = load_conditions(cfg)[name]
        ok = checker.predict(df["text"]) == df["intent"].to_numpy()
        fid.append({"condition": name, "intent": "ALL", "share_correct": round(ok.mean(), 4)})
        fid += [{"condition": name, "intent": i, "share_correct": round(ok[(df["intent"] == i).to_numpy()].mean(), 4)}
                for i in intents]
    fid = pd.DataFrame(fid)
    fid["checker_test_macro_f1"] = round(checker_f1, 4)
    fid.to_csv(res / "label_fidelity.csv", index=False)

    # --- Ausgabe -----------------------------------------------------------
    print("Macro-F1 auf echtem Testset (n=%d):" % len(test))
    print(out.to_string(index=False))
    print("\nF1 je Intent (Haupt-Seed):")
    print(pd.DataFrame(per_intent).pivot(index="intent", columns="condition", values="f1").loc[intents].to_string())
    print("\nDivers - naiv:", diff)
    print(f"\nLabel-Treue (Pruefer auf allen {len(full)} echten Trainingssaetzen, Test-Macro-F1 = {checker_f1:.3f}):")
    print(fid.pivot(index="intent", columns="condition", values="share_correct").to_string())


if __name__ == "__main__":
    main()
