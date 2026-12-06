"""M2: Pruefung der hochgeladenen Synth-CSVs (Anzahl, Format, Beispiele).

Aufruf: python src/02_check_synthetic.py [ordner]   (Standard: data/synthetic)
"""
from __future__ import annotations

import sys
from pathlib import Path

import pandas as pd

from common import load_config, path

REQUIRED = ["text", "intent", "condition", "call_id", "persona", "style", "length"]


def main() -> None:
    cfg = load_config()
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else path(cfg, "synthetic_dir")
    intents = list(cfg["intents"])
    raw_target = cfg["sizes"]["synth_raw_per_intent"]
    target = cfg["sizes"]["synth_target_per_intent"]
    ok = True

    for cond in ("naive", "diverse"):
        f = folder / f"synth_{cond}.csv"
        print(f"\n=== {f.name} ===")
        if not f.exists():
            print("  FEHLT"); ok = False; continue
        df = pd.read_csv(f, keep_default_na=False)
        missing_cols = [c for c in REQUIRED if c not in df.columns]
        if missing_cols:
            print("  Fehlende Spalten:", missing_cols); ok = False; continue
        print(f"  Zeilen: {len(df)} | Modell: {', '.join(df['model'].unique()) if 'model' in df else '?'}")
        if set(df["condition"]) != {cond}:
            print("  WARNUNG: unerwartete condition-Werte:", set(df["condition"])); ok = False
        unknown = set(df["intent"]) - set(intents)
        if unknown:
            print("  WARNUNG: unbekannte Intents:", unknown); ok = False

        counts = df["intent"].value_counts().reindex(intents, fill_value=0)
        dup = df["text"].str.lower().str.strip().duplicated().groupby(df["intent"]).sum().reindex(intents, fill_value=0).astype(int)
        print(pd.DataFrame({"saetze": counts, "davon_duplikate": dup,
                            f"ok (>= {target} unique)": (counts - dup) >= target}).to_string())
        print(f"  (Soll roh: {raw_target} pro Intent)")
        if ((counts - dup) < target).any():
            print(f"  WARNUNG: mind. ein Intent hat < {target} eindeutige Saetze"); ok = False
        empty = (df["text"].str.strip() == "").sum()
        if empty:
            print(f"  Leere Texte: {empty}")
        print(f"  Mittlere Laenge: {df['text'].str.split().str.len().mean():.1f} Woerter")
        if cond == "diverse":
            print("  Personas genutzt:", df.drop_duplicates(["intent", "call_id"])["persona"].nunique(),
                  "| Stile:", df.drop_duplicates(["intent", "call_id"])["style"].nunique())
        print("  3 Beispiele:")
        for _, r in df.sample(3, random_state=cfg["seed"]).iterrows():
            extra = f"  [{r.persona} | {r.style} | {r['length']}]" if cond == "diverse" else ""
            print(f"    - ({r.intent}) {r.text}{extra}")

    print("\nERGEBNIS:", "OK" if ok else "bitte Warnungen pruefen")


if __name__ == "__main__":
    main()
