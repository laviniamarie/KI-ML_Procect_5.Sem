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


if __name__ == "__main__":
    cfg = load_config()
    print("Config geladen:", CONFIG_PATH.relative_to(ROOT))
    print("Intents:", ", ".join(cfg["intents"]))
    print("Generator:", cfg["generation"]["model"], "| T =", cfg["generation"]["temperature"])
    print("Seed:", cfg["seed"], "| Eval-Seeds:", cfg["eval_seeds"])
