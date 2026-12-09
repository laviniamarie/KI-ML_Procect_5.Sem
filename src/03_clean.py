"""M3: Synth-Sets bereinigen und auf gleiche Groesse pro Intent samplen.

Entfernt (in dieser Reihenfolge, jeder Satz zaehlt nur fuer den ersten Grund):
  placeholder   enthaelt [Platzhalter] wie "[Bank's Name]"
  meta          Meta-Text des Modells ("Here are ...", "Sure ...")
  length        < 2 oder > 80 Woerter
  non_english   < 95 % ASCII-Zeichen
  gibberish     Vokalanteil der Buchstaben < 0.20 (entgleister Tippfehler-Stil;
                Minimum in echten Banking77-Saetzen: 0.21)
  test_leak     identisch mit einem Satz im echten Testset
  copy_of_example identisch mit einem real_small-Satz (Teil 2: abgeschriebenes Beispiel)
  exact_dup     exaktes Duplikat (nach Normalisierung) innerhalb der Bedingung
Zusaetzlich (nur gezaehlt, nicht entfernt): near_dup_first5 = Anteil Saetze,
deren erste 5 Woerter schon in einem anderen Satz derselben Bedingung vorkommen;
near_copy_first5 = Anteil Saetze mit denselben ersten 5 Woertern wie ein real_small-Satz.
Gleiche Groesse pro Intent wird JE TEIL bestimmt (Teil-1-Ergebnisse bleiben unveraendert).
"""
from __future__ import annotations

import re

import pandas as pd

from common import load_config, path, set_seed

META_RE = re.compile(r"^(here (are|is)|sure\b|certainly\b|of course\b|below are)", re.I)
REASONS = ["placeholder", "meta", "length", "non_english", "gibberish", "test_leak", "copy_of_example", "exact_dup"]


def norm(t: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^\w\s]", "", t.lower())).strip()


def first5(t: str) -> str:
    return " ".join(norm(t).split()[:5])


def vowel_ratio(t: str) -> float:
    letters = [c for c in t.lower() if c.isalpha()]
    return sum(c in "aeiou" for c in letters) / max(len(letters), 1)


def flag(df: pd.DataFrame, test_keys: set[str], example_keys: set[str]) -> pd.Series:
    reason = pd.Series("", index=df.index)
    words = df["text"].str.split().str.len()
    ascii_ratio = df["text"].map(lambda t: sum(c.isascii() for c in t) / max(len(t), 1))
    keys = df["text"].map(norm)
    checks = {
        "placeholder": df["text"].str.contains(r"\[[^\]]*\]", regex=True),
        "meta": df["text"].str.match(META_RE),
        "length": (words < 2) | (words > 80),
        "non_english": ascii_ratio < 0.95,
        "gibberish": df["text"].map(vowel_ratio) < 0.20,
        "test_leak": keys.isin(test_keys),
        "copy_of_example": keys.isin(example_keys),
    }
    for r, mask in checks.items():
        reason[(reason == "") & mask] = r
    ok = reason == ""
    reason[ok & keys.where(ok).duplicated(keep="first") & ok] = "exact_dup"
    return reason


def main() -> None:
    cfg = load_config()
    seed = cfg["seed"]
    set_seed(seed)
    intents = list(cfg["intents"])
    syn_dir, out_dir, res_dir = path(cfg, "synthetic_dir"), path(cfg, "processed_dir"), path(cfg, "results_dir")
    test_keys = set(pd.read_csv(path(cfg, "real_dir") / "test.csv")["text"].map(norm))

    real_small = pd.read_csv(path(cfg, "real_dir") / "real_small.csv")
    example_keys = set(real_small["text"].map(norm))
    example_first5 = set(real_small["text"].map(first5))
    target = cfg["sizes"]["synth_target_per_intent"]
    stats = []
    for part, conds in cfg["synth_conditions"].items():
        clean = {}
        for cond in conds:
            f = syn_dir / f"synth_{cond}.csv"
            if not f.exists():
                print(f"[{cond}] fehlt - uebersprungen")
                continue
            df = pd.read_csv(f, keep_default_na=False)
            df["reason"] = flag(df, test_keys, example_keys)
            kept = df[df["reason"] == ""].copy()
            clean[cond] = kept
            row = {"condition": cond, "part": part, "n_raw": len(df)}
            row.update({f"removed_{r}": int((df["reason"] == r).sum()) for r in REASONS})
            row["exact_dup_rate"] = round(row["removed_exact_dup"] / len(df), 4)
            row["near_dup_first5_rate"] = round(df["text"].map(first5).duplicated().mean(), 4)
            row["near_copy_first5_rate"] = round(df["text"].map(first5).isin(example_first5).mean(), 4)
            row["n_clean"] = len(kept)
            stats.append(row)
            removed = df[df["reason"] != ""]
            if len(removed):
                print(f"\n[{cond}] Beispiele entfernt:")
                for _, r in removed.groupby("reason").head(2).iterrows():
                    print(f"  {r.reason:15s} | {r.text}")
        if not clean:
            continue

        # gleiche Groesse pro Intent innerhalb des Teils: Ziel 50, sonst Minimum der Bedingungen
        avail = pd.DataFrame({c: d["intent"].value_counts() for c, d in clean.items()}).reindex(intents).fillna(0)
        per_intent = avail.min(axis=1).clip(upper=target).astype(int)
        if (per_intent < target).any():
            print(f"\nWARNUNG [{part}]: weniger als", target, "pro Intent:", per_intent[per_intent < target].to_dict())
        print(f"\n[{part}] verfuegbar pro Intent nach Bereinigung:\n" + avail.astype(int).to_string())

        for cond, d in clean.items():
            d.drop(columns="reason").to_csv(out_dir / f"synth_{cond}_pool.csv", index=False)  # fuer Seeds
            parts_ = [d[d["intent"] == i].sample(n=per_intent[i], random_state=seed) for i in intents]
            final = pd.concat(parts_).drop(columns="reason").reset_index(drop=True)
            final.to_csv(out_dir / f"synth_{cond}.csv", index=False)
            next(s for s in stats if s["condition"] == cond)["n_final"] = len(final)

    stats_df = pd.DataFrame(stats)
    stats_df.to_csv(res_dir / "duplicate_rates.csv", index=False)
    print("\n" + stats_df.T.to_string(header=False))
    print(f"\nGespeichert: {out_dir.name}/synth_*.csv (+ _pool) | results/duplicate_rates.csv")


if __name__ == "__main__":
    main()
