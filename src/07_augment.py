"""M9: Teil 2 - Bank-Szenario: echte Daten (real_small) mit synthetischen anreichern.

Die Bank hat nur real_small (10 echte Saetze pro Intent). Sie bleibt in allen Bedingungen FEST.
Bedingungen (Trainingsdaten; Test immer das echte Testset):
  real_small               nur die 10 echten pro Intent (Ausgangslage)
  aug_<synth>              real_small + 50 synthetische pro Intent (5 Synth-Varianten)
  aug_<synth>_filtered     dito, aber nur Synth-Saetze, die ein Pruefer auf real_small (!) dem
                           vorgesehenen Intent zuordnet (Bank-Regel: kein Wissen ausser real_small);
                           bis zu 50 pro Intent (weniger, wenn der Filter weniger uebrig laesst)
  aug_real                 real_small + 50 WEITERE echte pro Intent (Obergrenze, gleiche Menge)

Auswertung:
  1. Seeds (cfg eval_seeds): Synth-Teilmenge (bzw. weitere echte) neu gezogen, real_small fest.
  2. Haupt-Seed: feste Dateien aus M3, Bootstrap-95%-KI, gepaarter Bootstrap gegen real_small, F1 je Intent.
  3. Mischanteile: real_small + 0/10/25/50 synthetische pro Intent je Variante (Seeds).
  4. Lernkurve: nur echte Daten, real_small + weitere echte (10/20/30/50/60 pro Intent, Seeds)
     -> jede Anreicherung wird in "entspricht ~N echten Saetzen pro Intent" uebersetzt.

Ausgaben (results/):
  augment_f1.csv          je Bedingung: F1 Haupt-Seed + KI, Seed-Mittel/Std, Delta zu real_small (+KI), Aequivalent
  augment_seeds.csv       je Bedingung und Seed
  augment_per_intent.csv  F1 je Intent (Haupt-Seed)
  augment_diff.json       gepaarte Differenzen gegen real_small + 2x2-Effekte
  mix_ratios.csv          Mischanteile (Seeds)
  learning_curve.csv      Lernkurve echte Daten (Seeds)
  filter_stats.csv        wie viel der Pruefer je Variante/Intent behaelt
"""
from __future__ import annotations

import json

import numpy as np
import pandas as pd
from sklearn.metrics import f1_score

from common import load_config, make_clf, clf_kind_from_argv, path, set_seed, synth_names

N_BOOT = 2000


def macro_f1(y, p, labels) -> float:
    return f1_score(y, p, labels=labels, average="macro", zero_division=0)


def sample_upto(df: pd.DataFrame, n: int, seed: int, intents: list[str]) -> pd.DataFrame:
    """Bis zu n zufaellige Zeilen pro Intent (alle, wenn weniger vorhanden)."""
    parts = [g.sample(n=min(n, len(g)), random_state=seed) for i in intents if len(g := df[df.intent == i])]
    return pd.concat(parts).reset_index(drop=True) if parts else df.iloc[:0]


def equivalent_real(f1: float, curve: pd.Series) -> float:
    """F1 -> 'entspricht N echten pro Intent' durch lineare Interpolation auf der Lernkurve (Seed-Mittel).
    Nur Punkte, an denen die Kurve neu ansteigt (flache/rauschende Stellen wuerden sonst die Aequivalenz
    nach oben verzerren -> konservativ). Unter real_small: NaN (Anreicherung schadet)."""
    keep = curve[curve > curve.cummax().shift(fill_value=-1)]  # nur neue Hoechstwerte
    x, y = keep.index.to_numpy(float), keep.to_numpy()
    if f1 < y[0]:
        return float("nan")
    if f1 >= y[-1]:
        return float(x[-1])
    return round(float(np.interp(f1, y, x)), 1)


def main() -> None:
    cfg = load_config()
    kind, suf = clf_kind_from_argv()  # M11: '--clf emb' -> zweiter Klassifikator, Dateien mit _emb
    main_seed = cfg["seed"]
    set_seed(main_seed)
    intents = list(cfg["intents"])
    sz = cfg["sizes"]
    n_syn = sz["synth_target_per_intent"]
    real, proc, res = path(cfg, "real_dir"), path(cfg, "processed_dir"), path(cfg, "results_dir")

    test = pd.read_csv(real / "test.csv")
    y_test = test["intent"].to_numpy()
    real_small = pd.read_csv(real / "real_small.csv")[["text", "intent"]]
    full = pd.read_csv(real / "real_train_full.csv")
    rest = full[~full["text"].isin(set(real_small["text"]))][["text", "intent"]]  # echte Saetze, die die Bank NICHT hat

    synths = synth_names(cfg, ("part1", "part2"))
    fixed = {c: pd.read_csv(proc / f"synth_{c}.csv", keep_default_na=False)[["text", "intent"]] for c in synths}
    pools = {c: pd.read_csv(proc / f"synth_{c}_pool.csv", keep_default_na=False)[["text", "intent"]] for c in synths}

    # --- Filter: Pruefer NUR auf real_small (Bank-Regel) -------------------
    checker = make_clf(cfg, main_seed, kind).fit(real_small["text"], real_small["intent"])
    filt_pools, fstats = {}, []
    for c in synths:
        p = pools[c]
        ok = checker.predict(p["text"]) == p["intent"].to_numpy()
        filt_pools[c] = p[ok].reset_index(drop=True)
        for i in intents:
            m = (p["intent"] == i).to_numpy()
            kept = int(ok[m].sum())
            fstats.append({"condition": c, "intent": i, "pool": int(m.sum()), "kept": kept,
                           "kept_share": round(kept / m.sum(), 4), "n_used": min(kept, n_syn)})
    fstats = pd.DataFrame(fstats)
    fstats.to_csv(res / f"filter_stats{suf}.csv", index=False)

    def train_sets(seed: int | None) -> dict[str, pd.DataFrame]:
        """Trainingsmengen; seed=None -> Haupt-Seed mit den festen Dateien aus M3."""
        s = main_seed if seed is None else seed
        out = {"real_small": real_small}
        for c in synths:
            syn = fixed[c] if seed is None else sample_upto(pools[c], n_syn, s, intents)
            out[f"aug_{c}"] = pd.concat([real_small, syn], ignore_index=True)
            out[f"aug_{c}_filtered"] = pd.concat([real_small, sample_upto(filt_pools[c], n_syn, s, intents)],
                                                 ignore_index=True)
        out["aug_real"] = pd.concat([real_small, sample_upto(rest, n_syn, s, intents)], ignore_index=True)
        return out

    def fit_pred(df: pd.DataFrame, s: int) -> np.ndarray:
        return make_clf(cfg, s, kind).fit(df["text"], df["intent"]).predict(test["text"])

    # --- 1. Seeds ----------------------------------------------------------
    seed_rows = []
    for s in cfg["eval_seeds"]:
        for name, df in train_sets(s).items():
            seed_rows.append({"condition": name, "seed": s, "n_train": len(df),
                              "macro_f1": round(macro_f1(y_test, fit_pred(df, s), intents), 4)})
    seeds = pd.DataFrame(seed_rows)
    seeds.to_csv(res / f"augment_seeds{suf}.csv", index=False)

    # --- 4. Lernkurve (vor 2., fuer die Aequivalenz) -----------------------
    lc_rows = []
    for k in sz["learning_curve_real_per_intent"]:
        for s in cfg["eval_seeds"]:
            df = pd.concat([real_small, sample_upto(rest, k - sz["real_small_per_intent"], s, intents)]) \
                if k > sz["real_small_per_intent"] else real_small
            lc_rows.append({"real_per_intent": k, "seed": s, "n_train": len(df),
                            "macro_f1": round(macro_f1(y_test, fit_pred(df, s), intents), 4)})
    lc = pd.DataFrame(lc_rows)
    lc.to_csv(res / f"learning_curve{suf}.csv", index=False)
    curve = lc.groupby("real_per_intent")["macro_f1"].mean()

    # --- 2. Haupt-Seed + Bootstrap -----------------------------------------
    rng = np.random.default_rng(main_seed)
    boot_idx = rng.integers(0, len(test), size=(N_BOOT, len(test)))
    boot = lambda p: np.array([macro_f1(y_test[b], p[b], intents) for b in boot_idx])
    sets = train_sets(None)
    preds = {n: fit_pred(df, main_seed) for n, df in sets.items()}
    base_boot = boot(preds["real_small"])
    rows, per_intent, diffs = [], [], {}
    for name, df in sets.items():
        p = preds[name]
        b = boot(p)
        d = b - base_boot
        sd = seeds[seeds.condition == name]
        base_sd = seeds[seeds.condition == "real_small"].set_index("seed")["macro_f1"]
        wins = int((sd.set_index("seed")["macro_f1"] > base_sd).sum())
        f1 = macro_f1(y_test, p, intents)
        rows.append({"condition": name, "n_train": len(df),
                     "macro_f1": round(f1, 4),
                     "ci95_low": round(np.percentile(b, 2.5), 4), "ci95_high": round(np.percentile(b, 97.5), 4),
                     "seeds_mean": round(sd["macro_f1"].mean(), 4), "seeds_std": round(sd["macro_f1"].std(ddof=1), 4),
                     "delta_vs_real_small": round(f1 - macro_f1(y_test, preds["real_small"], intents), 4),
                     "delta_ci95_low": round(np.percentile(d, 2.5), 4), "delta_ci95_high": round(np.percentile(d, 97.5), 4),
                     "seeds_wins_vs_real_small": wins,
                     "equiv_real_per_intent": equivalent_real(sd["macro_f1"].mean(), curve)})
        f1s = f1_score(y_test, p, labels=intents, average=None, zero_division=0)
        per_intent += [{"condition": name, "intent": i, "f1": round(f, 4)} for i, f in zip(intents, f1s)]
        if name != "real_small":
            diffs[name] = {"delta": rows[-1]["delta_vs_real_small"], "ci95": [rows[-1]["delta_ci95_low"], rows[-1]["delta_ci95_high"]],
                           "share_boot_better": round(float((d > 0).mean()), 4), "seeds_wins": wins}
    out = pd.DataFrame(rows)
    out.to_csv(res / f"augment_f1{suf}.csv", index=False)
    pd.DataFrame(per_intent).to_csv(res / f"augment_per_intent{suf}.csv", index=False)

    # 2x2-Haupteffekte auf Seed-Mitteln (ungefiltert): Few-shot-Effekt und Vielfalt-Effekt
    m = seeds.groupby("condition")["macro_f1"].mean()
    g = lambda c: m[f"aug_{c}"]
    effects = {k: float(v) if not isinstance(v, str) else v for k, v in {
        "fewshot_effect": round(((g("naive_fewshot") + g("diverse_fewshot")) - (g("naive") + g("diverse"))) / 2, 4),
        "diversity_effect": round(((g("diverse") + g("diverse_fewshot")) - (g("naive") + g("naive_fewshot"))) / 2, 4),
        "interaction": round((g("diverse_fewshot") - g("naive_fewshot")) - (g("diverse") - g("naive")), 4),
        "note": "auf Seed-Mittel der ungefilterten aug_*-Bedingungen (Macro-F1-Punkte)",
    }.items()}
    (res / f"augment_diff{suf}.json").write_text(json.dumps({"vs_real_small": diffs, "effects_2x2": effects,
                                                       "n_seeds": len(cfg["eval_seeds"]), "n_boot": N_BOOT}, indent=1))

    # --- 3. Mischanteile ---------------------------------------------------
    mix_rows = []
    for c in synths:
        for k in sz["mix_synth_per_intent"]:
            for s in cfg["eval_seeds"]:
                df = pd.concat([real_small, sample_upto(pools[c], k, s, intents)]) if k else real_small
                mix_rows.append({"condition": c, "synth_per_intent": k, "seed": s, "n_train": len(df),
                                 "macro_f1": round(macro_f1(y_test, fit_pred(df, s), intents), 4)})
    mix = pd.DataFrame(mix_rows)
    mix.to_csv(res / f"mix_ratios{suf}.csv", index=False)

    # --- Ausgabe -----------------------------------------------------------
    pd.set_option("display.width", 200)
    checker_f1 = macro_f1(y_test, checker.predict(test["text"]), intents)
    print(f"Filter: Pruefer auf real_small (Test-Macro-F1 {checker_f1:.3f}) behaelt:")
    print(fstats.pivot(index="intent", columns="condition", values="kept").loc[intents, synths].to_string())
    print("\nAnreicherung (Haupt-Seed + Seeds):")
    print(out.drop(columns=["ci95_low", "ci95_high"]).to_string(index=False))
    print("\nLernkurve (nur echte, Seed-Mittel):\n" + curve.round(4).to_string())
    print("\n2x2-Effekte:", effects)
    print("\nMischanteile (Seed-Mittel):")
    print(mix.groupby(["condition", "synth_per_intent"])["macro_f1"].mean().unstack().loc[synths].round(4).to_string())
    print("\nF1 je Intent (Haupt-Seed):")
    print(pd.DataFrame(per_intent).pivot(index="intent", columns="condition", values="f1").loc[intents].round(2).T.to_string())


if __name__ == "__main__":
    main()
