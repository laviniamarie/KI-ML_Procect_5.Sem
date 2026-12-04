"""M1: Banking77 laden, 5 Intents auswaehlen, real_small / test / real_train_full speichern.

Lade-Reihenfolge (robust):
  1. load_dataset("PolyAI/banking77")
  2. load_dataset(..., revision="refs/convert/parquet")
  3. Original-CSVs von GitHub (Intent steht dort als Text in 'category')
Ausgabe immer mit Spalten: text, intent (Intent-Name, nie ID).
"""
from __future__ import annotations

import pandas as pd

from common import load_config, path, set_seed


def _from_hf(ds) -> dict[str, pd.DataFrame]:
    out = {}
    for split in ("train", "test"):
        names = ds[split].features["label"].names
        df = ds[split].to_pandas()
        out[split] = pd.DataFrame({"text": df["text"], "intent": df["label"].map(lambda i: names[i])})
    return out


def load_banking77(cfg: dict) -> tuple[dict[str, pd.DataFrame], str]:
    d = cfg["data"]
    try:
        from datasets import load_dataset

        try:
            return _from_hf(load_dataset(d["hf_name"])), "huggingface"
        except Exception as e:  # noqa: BLE001
            print(f"[1] HF-Standard fehlgeschlagen: {type(e).__name__}: {str(e)[:120]}")
            ds = load_dataset(d["hf_name"], revision=d["hf_parquet_revision"])
            return _from_hf(ds), "huggingface-parquet"
    except Exception as e:  # noqa: BLE001
        print(f"[2] HF-Parquet fehlgeschlagen: {type(e).__name__}: {str(e)[:120]}")
        out = {}
        for split, url in d["github_csv"].items():
            df = pd.read_csv(url)
            out[split] = df.rename(columns={"category": "intent"})[["text", "intent"]]
        return out, "github-csv"


def main() -> None:
    cfg = load_config()
    seed = cfg["seed"]
    set_seed(seed)
    intents = list(cfg["intents"])
    out_dir = path(cfg, "real_dir")

    splits, source = load_banking77(cfg)
    print(f"Quelle: {source} | train={len(splits['train'])}, test={len(splits['test'])}, "
          f"Intents gesamt={splits['train']['intent'].nunique()}")

    missing = set(intents) - set(splits["train"]["intent"])
    if missing:
        raise SystemExit(f"Intents nicht in Banking77 gefunden: {missing}")

    train = splits["train"][splits["train"]["intent"].isin(intents)].reset_index(drop=True)
    test = splits["test"][splits["test"]["intent"].isin(intents)].reset_index(drop=True)
    train["text"] = train["text"].str.strip()
    test["text"] = test["text"].str.strip()

    n_small = cfg["sizes"]["real_small_per_intent"]
    real_small = (train.groupby("intent").sample(n=n_small, random_state=seed)
                  .sort_values("intent", kind="stable").reset_index(drop=True))

    train.to_csv(out_dir / "real_train_full.csv", index=False)
    real_small.to_csv(out_dir / "real_small.csv", index=False)
    test.to_csv(out_dir / "test.csv", index=False)

    counts = pd.DataFrame({
        "train_full": train["intent"].value_counts(),
        "real_small": real_small["intent"].value_counts(),
        "test": test["intent"].value_counts(),
    }).loc[intents]
    print("\nAnzahl pro Intent:\n" + counts.to_string())

    overlap = set(train["text"].str.lower()) & set(test["text"].str.lower())
    print(f"\nTexte, die in train UND test vorkommen: {len(overlap)}")

    print("\n3 Beispiele pro Intent (aus real_small):")
    for intent in intents:
        print(f"\n  [{intent}]")
        for t in real_small[real_small["intent"] == intent]["text"].head(3):
            print(f"    - {t}")


if __name__ == "__main__":
    main()
