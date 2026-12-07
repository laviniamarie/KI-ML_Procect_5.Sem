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


def load_conditions(cfg: dict, seed: int | None = None) -> dict:
    """Alle Trainingsbedingungen als DataFrames (text, intent).

    real_matched wird mit `seed` aus real_train_full gezogen (gleiche Groesse wie Synth).
    """
    import pandas as pd

    seed = cfg["seed"] if seed is None else seed
    real, proc = path(cfg, "real_dir"), path(cfg, "processed_dir")
    full = pd.read_csv(real / "real_train_full.csv")
    return {
        "real_small": pd.read_csv(real / "real_small.csv"),
        "real_matched": sample_per_intent(full, cfg["sizes"]["real_matched_per_intent"], seed),
        "synth_naive": pd.read_csv(proc / "synth_naive.csv", keep_default_na=False),
        "synth_diverse": pd.read_csv(proc / "synth_diverse.csv", keep_default_na=False),
    }


if __name__ == "__main__":
    cfg = load_config()
    print("Config geladen:", CONFIG_PATH.relative_to(ROOT))
    print("Intents:", ", ".join(cfg["intents"]))
    print("Generator:", cfg["generation"]["model"], "| T =", cfg["generation"]["temperature"])
    print("Seed:", cfg["seed"], "| Eval-Seeds:", cfg["eval_seeds"])
