"""Gemeinsame Helfer: Config laden, Seeds setzen, Pfade."""
from __future__ import annotations

import random
from pathlib import Path

import numpy as np
import yaml

ROOT = Path(__file__).resolve().parents[1]
CONFIG_PATH = ROOT / "configs" / "config.yaml"


def load_config(path: Path = CONFIG_PATH) -> dict:
    with open(path, encoding="utf-8") as f:
        return yaml.safe_load(f)


def set_seed(seed: int) -> None:
    random.seed(seed)
    np.random.seed(seed)


def path(cfg: dict, key: str) -> Path:
    """Absoluter Pfad zu einem Eintrag aus cfg['paths']; Ordner wird angelegt."""
    p = ROOT / cfg["paths"][key]
    p.mkdir(parents=True, exist_ok=True)
    return p


def sample_per_intent(df, n: int, seed: int):
    """n zufaellige Zeilen pro Intent (stabil sortiert nach Intent)."""
    return (df.groupby("intent").sample(n=n, random_state=seed)
            .sort_values("intent", kind="stable").reset_index(drop=True))


def make_clf(cfg: dict, seed: int):
    """Der Klassifikator des Experiments: TF-IDF + logistische Regression (Parameter aus der Config)."""
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.linear_model import LogisticRegression
    from sklearn.pipeline import make_pipeline

    c = cfg["classifier"]
    return make_pipeline(
        TfidfVectorizer(ngram_range=tuple(c["tfidf_ngram_range"]), lowercase=True),
        LogisticRegression(C=c["logreg_C"], max_iter=c["logreg_max_iter"], random_state=seed),
    )


def synth_names(cfg: dict, parts=("part1",)) -> list[str]:
    """Synth-Bedingungen der gewuenschten Teile, z. B. ['naive', 'diverse']."""
    return [c for p in parts for c in cfg["synth_conditions"][p]]


def load_conditions(cfg: dict, seed: int | None = None, parts=("part1",)) -> dict:
    """Alle Trainingsbedingungen als DataFrames (text, intent).

    seed = cfg["seed"] (Standard): die festen Dateien aus M1/M3 (+ real_matched mit diesem Seed).
    anderer seed: real_small / real_matched neu aus real_train_full und Synth neu aus dem
    bereinigten Pool gezogen (gleiche Groessen) -> Variation fuer die Seeds in M5.
    parts: welche Synth-Bedingungen (Standard nur Teil 1; ("part1", "part2") fuer alle).
    """
    import pandas as pd

    main_seed = cfg["seed"]
    seed = main_seed if seed is None else seed
    sz = cfg["sizes"]
    real, proc = path(cfg, "real_dir"), path(cfg, "processed_dir")
    full = pd.read_csv(real / "real_train_full.csv")
    out = {"real_matched": sample_per_intent(full, sz["real_matched_per_intent"], seed)}
    if seed == main_seed:
        out["real_small"] = pd.read_csv(real / "real_small.csv")
        for c in synth_names(cfg, parts):
            out[f"synth_{c}"] = pd.read_csv(proc / f"synth_{c}.csv", keep_default_na=False)
    else:
        out["real_small"] = sample_per_intent(full, sz["real_small_per_intent"], seed)
        for c in synth_names(cfg, parts):
            pool = pd.read_csv(proc / f"synth_{c}_pool.csv", keep_default_na=False)
            out[f"synth_{c}"] = sample_per_intent(pool, sz["synth_target_per_intent"], seed)
    order = ["real_small", "real_matched"] + [f"synth_{c}" for c in synth_names(cfg, parts)]
    return {k: out[k] for k in order}


if __name__ == "__main__":
    cfg = load_config()
    print("Config geladen:", CONFIG_PATH.relative_to(ROOT))
    print("Intents:", ", ".join(cfg["intents"]))
    print("Generator:", cfg["generation"]["model"], "| T =", cfg["generation"]["temperature"])
    print("Seed:", cfg["seed"], "| Eval-Seeds:", cfg["eval_seeds"])
