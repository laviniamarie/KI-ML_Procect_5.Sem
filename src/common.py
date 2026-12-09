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


_EMB_MODEL = None
_EMB_CACHE: dict[str, "object"] = {}


def embed(cfg: dict, texts) -> "object":
    """MiniLM-Satz-Embeddings (normiert), mit Cache pro Text -> jeder Satz wird nur einmal kodiert."""
    import numpy as np

    global _EMB_MODEL
    texts = [str(t) for t in texts]
    new = [t for t in dict.fromkeys(texts) if t not in _EMB_CACHE]
    if new:
        if _EMB_MODEL is None:
            from sentence_transformers import SentenceTransformer
            _EMB_MODEL = SentenceTransformer(cfg["embedding_model"], device="cpu")
        vecs = _EMB_MODEL.encode(new, batch_size=64, normalize_embeddings=True, show_progress_bar=False)
        _EMB_CACHE.update(zip(new, vecs))
    return np.stack([_EMB_CACHE[t] for t in texts])


def make_clf(cfg: dict, seed: int, kind: str = "tfidf"):
    """Der Klassifikator des Experiments (Parameter aus der Config).

    kind="tfidf": TF-IDF (Wort-1/2-Gramme) + logistische Regression (Hauptklassifikator, M5/M9).
    kind="emb":   MiniLM-Satz-Embeddings + Standardisierung + dieselbe logistische Regression (M11).
    """
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.linear_model import LogisticRegression
    from sklearn.pipeline import make_pipeline
    from sklearn.preprocessing import FunctionTransformer, StandardScaler

    c = cfg["classifier"]
    logreg = LogisticRegression(C=c["logreg_C"], max_iter=c["logreg_max_iter"], random_state=seed)
    if kind == "tfidf":
        return make_pipeline(TfidfVectorizer(ngram_range=tuple(c["tfidf_ngram_range"]), lowercase=True), logreg)
    if kind == "emb":
        steps = [FunctionTransformer(lambda x: embed(cfg, x))]
        if c.get("emb_standardize", True):
            steps.append(StandardScaler())
        return make_pipeline(*steps, logreg)
    raise ValueError(f"unbekannter Klassifikator: {kind}")


def clf_kind_from_argv() -> tuple[str, str]:
    """'--clf emb' auf der Kommandozeile -> ("emb", "_emb"); sonst ("tfidf", "") (Dateinamen unveraendert)."""
    import sys

    kind = sys.argv[sys.argv.index("--clf") + 1] if "--clf" in sys.argv else "tfidf"
    return kind, ("" if kind == "tfidf" else f"_{kind}")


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
