"""M2: synth_naive.csv / synth_diverse.csv (neu) aus synth_raw_outputs.csv erzeugen.

Die Rohausgaben aus Colab sind die Referenz; geparst wird lokal mit
src/synth_parsing.py (dieselbe Funktion steckt im Notebook).
"""
from __future__ import annotations

import pandas as pd

from common import load_config, path
from synth_parsing import parse_items


def main() -> None:
    cfg = load_config()
    folder = path(cfg, "synthetic_dir")
    n = cfg["generation"]["sentences_per_call"]
    raw = pd.read_csv(folder / "synth_raw_outputs.csv", keep_default_na=False)

    rows = []
    for _, j in raw.iterrows():
        for k, (t, trunc) in enumerate(parse_items(j["raw_output"], n)):
            rows.append({"text": t, "intent": j["intent"], "condition": j["condition"], "call_id": j["call_id"],
                         "item_idx": k, "persona": j["persona"], "style": j["style"], "length": j["length"],
                         "truncated": trunc, "model": j["model"]})
    df = pd.DataFrame(rows)
    for cond in ("naive", "diverse"):
        df[df.condition == cond].to_csv(folder / f"synth_{cond}.csv", index=False)

    empty_calls = sum(1 for r in raw["raw_output"] if not parse_items(r, n))
    print(f"{len(raw)} Aufrufe -> {len(df)} Saetze | Aufrufe ohne Saetze: {empty_calls}")
    print("Saetze pro Aufruf:", df.groupby(["condition", "intent", "call_id"]).size().groupby("condition").mean().round(2).to_dict())
    print("Abgeschnitten (truncated):", df.groupby("condition")["truncated"].sum().to_dict())


if __name__ == "__main__":
    main()
