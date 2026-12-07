"""Erzeugt die Colab-Notebooks aus configs/config.yaml.

  python src/build_colab_notebook.py          -> Teil 1: notebooks/generate_synthetic_colab.ipynb
  python src/build_colab_notebook.py --part 2 -> Teil 2: notebooks/generate_synthetic_colab_v2.ipynb

Das Notebook ist eigenstaendig (kein Repo-Klon in Colab): alle Parameter und
Prompts werden hier als Python-Literale eingebettet. Nach jeder Aenderung an
config.yaml: `make notebook` und das neue Notebook in Colab hochladen.
"""
from __future__ import annotations

import json
import pprint

from common import ROOT, load_config

NB_PATH = ROOT / "notebooks" / "generate_synthetic_colab.ipynb"
NB_PATH_V2 = ROOT / "notebooks" / "generate_synthetic_colab_v2.ipynb"
# Parser woertlich aus src/synth_parsing.py einbetten (identisch zu lokal)
PARSE_SRC = (ROOT / "src" / "synth_parsing.py").read_text(encoding="utf-8") + "\n\n"


def md(src: str) -> dict:
    return {"cell_type": "markdown", "metadata": {}, "source": src.strip("\n").splitlines(keepends=True)}


def code(src: str) -> dict:
    return {"cell_type": "code", "metadata": {}, "execution_count": None, "outputs": [],
            "source": src.strip("\n").splitlines(keepends=True)}


def build(cfg: dict) -> dict:
    g = cfg["generation"]
    params = {
        "SEED": cfg["seed"],
        "MODEL": g["model"],
        "FALLBACK_MODEL": g["fallback_model"],
        "TEMPERATURE": g["temperature"],
        "TOP_P": g["top_p"],
        "MAX_NEW_TOKENS": g["max_new_tokens"],
        "SENTENCES_PER_CALL": g["sentences_per_call"],
        "CALLS_PER_INTENT": g["calls_per_intent"],
        "BATCH_SIZE": g["batch_size"],
        "INTENTS": cfg["intents"],
        "PERSONAS": g["diverse"]["personas"],
        "STYLES": g["diverse"]["styles"],
        "LENGTHS": g["diverse"]["lengths"],
        "SYSTEM_PROMPT": cfg["prompts"]["system"],
        "PROMPT_NAIVE": cfg["prompts"]["naive"],
        "PROMPT_DIVERSE": cfg["prompts"]["diverse"],
    }
    param_src = "\n".join(f"{k} = {pprint.pformat(v, width=110, sort_dicts=False)}" for k, v in params.items())

    cells = [
        md("""
# Synthetische Trainingsdaten: naiver vs. diverser Prompt

Erzeugt `synth_naive.csv` und `synth_diverse.csv` (+ `synth_raw_outputs.csv` zur Nachvollziehbarkeit).

**Ablauf:** *Laufzeit → Laufzeittyp ändern → T4 GPU*, dann *Laufzeit → Alle ausführen*.
Am Ende werden die CSVs automatisch heruntergeladen (ggf. Browser-Popup erlauben).

Fairness: Beide Bedingungen nutzen dasselbe Modell, dieselbe Temperatur, denselben System-Prompt,
dieselbe Intent-Beschreibung, dieselbe Anzahl Aufrufe und Sätze pro Aufruf. **Nur der User-Prompt unterscheidet sich.**

_Automatisch erzeugt aus `configs/config.yaml` (`make notebook`) – Parameter nicht hier, sondern in der Config ändern._
"""),
        md("## 1. Parameter"),
        code("# Kurzer Testlauf (2 Aufrufe pro Intent) statt vollem Lauf?\nQUICK_TEST = False\n\n" + param_src),
        md("## 2. Setup"),
        code("""
import random, re, time
import pandas as pd
import torch
import transformers
from packaging import version
from transformers import AutoModelForCausalLM, AutoTokenizer

DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
print("transformers", transformers.__version__, "| torch", torch.__version__, "| device:", DEVICE)
if DEVICE == "cuda":
    print("GPU:", torch.cuda.get_device_name(0))
else:
    print("WARNUNG: keine GPU! Laufzeit -> Laufzeittyp ändern -> T4 GPU. Auf CPU dauert es sehr lange.")

random.seed(SEED)
torch.manual_seed(SEED)
calls_per_intent = 2 if QUICK_TEST else CALLS_PER_INTENT
"""),
        md("## 3. Prompts bauen"),
        code("""
def build_prompt(condition, description, rng):
    meta = {"persona": "", "style": "", "length": ""}
    if condition == "naive":
        user = PROMPT_NAIVE.format(n=SENTENCES_PER_CALL, description=description)
    else:
        meta = {"persona": rng.choice(PERSONAS), "style": rng.choice(STYLES), "length": rng.choice(LENGTHS)}
        user = PROMPT_DIVERSE.format(n=SENTENCES_PER_CALL, description=description, **meta)
    return user, meta

rng = random.Random(SEED)
jobs = []
for intent, description in INTENTS.items():
    for call_id in range(calls_per_intent):
        for condition in ("naive", "diverse"):  # verschraenkt -> gleiche Bedingungen auf der GPU
            user, meta = build_prompt(condition, description, rng)
            jobs.append({"condition": condition, "intent": intent, "call_id": call_id, "prompt": user, **meta})

print(f"{len(jobs)} Aufrufe -> max. {len(jobs) * SENTENCES_PER_CALL} Sätze")
for j in [jobs[0], jobs[1], jobs[3]]:
    print(f"\\n===== {j['condition']} | {j['intent']} =====\\n{j['prompt']}")
"""),
        md("## 4. Modell laden"),
        code("""
def load(name):
    dtype = torch.float16 if DEVICE == "cuda" else torch.float32
    kw = {"dtype": dtype} if version.parse(transformers.__version__) >= version.parse("4.56") else {"torch_dtype": dtype}
    tok = AutoTokenizer.from_pretrained(name, padding_side="left")
    mdl = AutoModelForCausalLM.from_pretrained(name, **kw).to(DEVICE).eval()
    return tok, mdl

try:
    tokenizer, model = load(MODEL)
    USED_MODEL = MODEL
except Exception as e:  # z. B. Speicher voll
    print("Hauptmodell fehlgeschlagen:", repr(e)[:200], "-> Fallback", FALLBACK_MODEL)
    torch.cuda.empty_cache()
    tokenizer, model = load(FALLBACK_MODEL)
    USED_MODEL = FALLBACK_MODEL
if tokenizer.pad_token is None:
    tokenizer.pad_token = tokenizer.eos_token
print("Modell:", USED_MODEL)
"""),
        md("## 5. Generieren (T4, 3B: ca. 5–15 Minuten)"),
        code("""
def chat_text(user):
    msgs = [{"role": "system", "content": SYSTEM_PROMPT}, {"role": "user", "content": user}]
    return tokenizer.apply_chat_template(msgs, tokenize=False, add_generation_prompt=True)

t0 = time.time()
for start in range(0, len(jobs), BATCH_SIZE):
    batch = jobs[start:start + BATCH_SIZE]
    enc = tokenizer([chat_text(j["prompt"]) for j in batch], return_tensors="pt", padding=True).to(DEVICE)
    with torch.no_grad():
        out = model.generate(**enc, do_sample=True, temperature=TEMPERATURE, top_p=TOP_P,
                             max_new_tokens=MAX_NEW_TOKENS, pad_token_id=tokenizer.pad_token_id)
    texts = tokenizer.batch_decode(out[:, enc["input_ids"].shape[1]:], skip_special_tokens=True)
    for j, t in zip(batch, texts):
        j["raw_output"] = t
    print(f"{min(start + BATCH_SIZE, len(jobs))}/{len(jobs)} Aufrufe, {time.time() - t0:.0f}s")
"""),
        md("## 6. Ausgaben parsen und prüfen"),
        code(PARSE_SRC + """
rows = []
for j in jobs:
    for k, t in enumerate(parse_items(j["raw_output"], SENTENCES_PER_CALL)):
        rows.append({"text": t, "intent": j["intent"], "condition": j["condition"], "call_id": j["call_id"],
                     "item_idx": k, "persona": j["persona"], "style": j["style"], "length": j["length"]})
df = pd.DataFrame(rows)
df["model"] = USED_MODEL

print("Sätze pro Intent und Bedingung:")
print(df.groupby(["intent", "condition"]).size().unstack())
print("\\nAufrufe ohne parsebare Sätze:", sum(1 for j in jobs if not parse_items(j["raw_output"], SENTENCES_PER_CALL)))
for cond in ("naive", "diverse"):
    print(f"\\n--- 3 Beispiele {cond} ---")
    for t in df[df.condition == cond].sample(3, random_state=SEED)["text"]:
        print("  -", t)
"""),
        md("## 7. Speichern und herunterladen"),
        code("""
df[df.condition == "naive"].to_csv("synth_naive.csv", index=False)
df[df.condition == "diverse"].to_csv("synth_diverse.csv", index=False)
pd.DataFrame(jobs).assign(model=USED_MODEL).to_csv("synth_raw_outputs.csv", index=False)
print("Gespeichert: synth_naive.csv, synth_diverse.csv, synth_raw_outputs.csv")

try:
    from google.colab import files
    for f in ("synth_naive.csv", "synth_diverse.csv", "synth_raw_outputs.csv"):
        files.download(f)
except ImportError:
    print("Nicht in Colab - Dateien liegen im aktuellen Ordner.")
"""),
    ]
    return {
        "cells": cells,
        "metadata": {
            "accelerator": "GPU",
            "colab": {"provenance": [], "gpuType": "T4"},
            "kernelspec": {"display_name": "Python 3", "name": "python3"},
            "language_info": {"name": "python"},
        },
        "nbformat": 4,
        "nbformat_minor": 0,
    }


def build_v2(cfg: dict) -> dict:
    """Teil 2 (Bank-Szenario): naive_fewshot / diverse_fewshot / paraphrase.

    Wiederverwendet Setup-, Modell- und Generierungszellen von Teil 1 unveraendert; ersetzt Parameter,
    Prompt-Bau, Auswertung und Speichern. Eingebettet: real_small-Saetze (einzige Beispielquelle,
    Bank-Regel) und die Persona/Stil/Laenge der Teil-1-diverse-Aufrufe je (Intent, call_id).
    """
    import pandas as pd

    from common import path

    g = cfg["generation"]
    conds = cfg["synth_conditions"]["part2"]
    real_small = pd.read_csv(path(cfg, "real_dir") / "real_small.csv")
    raw1 = pd.read_csv(path(cfg, "synthetic_dir") / "synth_raw_outputs.csv", keep_default_na=False)
    attrs = {}
    for _, r in raw1[raw1.condition == "diverse"].sort_values(["intent", "call_id"]).iterrows():
        attrs.setdefault(r.intent, []).append([r.persona, r["style"], r["length"]])
    intents = list(cfg["intents"])
    params = {
        "SEED": cfg["seed"],
        "MODEL": g["model"],
        "FALLBACK_MODEL": g["fallback_model"],
        "TEMPERATURE": g["temperature"],
        "TOP_P": g["top_p"],
        "MAX_NEW_TOKENS": g["max_new_tokens"],
        "SENTENCES_PER_CALL": g["sentences_per_call"],
        "CALLS_PER_INTENT": g["calls_per_intent"],
        "BATCH_SIZE": g["batch_size"],
        "N_EXAMPLES": g["fewshot_examples"],
        "CONDITIONS": conds,
        "INTENTS": cfg["intents"],
        "SYSTEM_PROMPT": cfg["prompts"]["system"],
        "PROMPT_NAIVE_FEWSHOT": cfg["prompts"]["naive_fewshot"],
        "PROMPT_DIVERSE_FEWSHOT": cfg["prompts"]["diverse_fewshot"],
        "PROMPT_PARAPHRASE": cfg["prompts"]["paraphrase"],
        "REAL_SMALL": {i: real_small.loc[real_small.intent == i, "text"].tolist() for i in intents},
        "DIVERSE_ATTRS": {i: attrs[i] for i in intents},
    }
    param_src = "\n".join(f"{k} = {pprint.pformat(v, width=110, sort_dicts=False)}" for k, v in params.items())

    v1 = build(cfg)["cells"]  # 4=Setup, 8=Modell laden, 10=Generieren
    cells = [
        md("""
# Teil 2 (Bank-Szenario): synthetische Daten mit echten Beispielen im Prompt

Erzeugt `synth_naive_fewshot.csv`, `synth_diverse_fewshot.csv` und `synth_paraphrase.csv` (+ `synth_raw_outputs_v2.csv`).

**Ablauf wie in Teil 1:** *Laufzeit → Laufzeittyp ändern → T4 GPU*, dann *Laufzeit → Alle ausführen*.
Am Ende werden die vier CSVs automatisch heruntergeladen.

Design: Die Prompts sind die Teil-1-Prompts plus **genau ein Block mit 3 echten Beispielen**
(nur aus den 10 echten Sätzen pro Intent, die „die Bank“ hat). Pro Aufruf bekommen naiv und divers dieselben Beispiele;
divers nutzt dieselbe Persona/Stil/Länge wie Teil 1 für denselben Aufruf. Modell, Temperatur usw. wie Teil 1.
Zusätzlich **Paraphrasierung**: pro Aufruf wird ein echter Satz auf 5 Arten umformuliert.

_Automatisch erzeugt aus `configs/config.yaml` (`make notebook`) – Parameter nicht hier ändern._
"""),
        md("## 1. Parameter"),
        code("# Kurzer Testlauf (2 Aufrufe pro Intent) statt vollem Lauf?\nQUICK_TEST = False\n\n" + param_src),
        md("## 2. Setup"),
        v1[4],
        md("## 3. Prompts bauen"),
        code("""
rng = random.Random(SEED + 1)        # Beispiele fuer die Few-shot-Bedingungen
rng_para = random.Random(SEED + 2)   # Reihenfolge der Paraphrase-Quellen
jobs = []
for intent, description in INTENTS.items():
    order = rng_para.sample(REAL_SMALL[intent], len(REAL_SMALL[intent]))
    for call_id in range(calls_per_intent):
        ex = rng.sample(REAL_SMALL[intent], N_EXAMPLES)          # gleiche Beispiele fuer beide Few-shot-Bedingungen
        examples = "\\n".join(f"- {e}" for e in ex)
        for condition in CONDITIONS:                               # verschraenkt
            if condition == "paraphrase":
                src = order[call_id % len(order)]                  # reihum, manche Saetze zweimal
                meta = {"persona": "", "style": "", "length": ""}
                user = PROMPT_PARAPHRASE.format(n=SENTENCES_PER_CALL, description=description, source=src)
                jobs.append({"condition": condition, "intent": intent, "call_id": call_id, "prompt": user,
                             "examples": src, **meta})
                continue
            if condition == "naive_fewshot":
                meta = {"persona": "", "style": "", "length": ""}
                user = PROMPT_NAIVE_FEWSHOT.format(n=SENTENCES_PER_CALL, description=description, examples=examples)
            else:
                persona, style, length = DIVERSE_ATTRS[intent][call_id]  # wie Teil 1
                meta = {"persona": persona, "style": style, "length": length}
                user = PROMPT_DIVERSE_FEWSHOT.format(n=SENTENCES_PER_CALL, description=description,
                                                     examples=examples, **meta)
            jobs.append({"condition": condition, "intent": intent, "call_id": call_id, "prompt": user,
                         "examples": " || ".join(ex), **meta})

print(f"{len(jobs)} Aufrufe -> max. {len(jobs) * SENTENCES_PER_CALL} Sätze")
for j in jobs[:3] + [jobs[4]]:
    print(f"\\n===== {j['condition']} | {j['intent']} =====\\n{j['prompt']}")
"""),
        md("## 4. Modell laden"),
        v1[8],
        md("## 5. Generieren (T4, 3B: ca. 5–15 Minuten)"),
        v1[10],
        md("## 6. Ausgaben parsen und prüfen"),
        code(PARSE_SRC + """
rows = []
for j in jobs:
    for k, t in enumerate(parse_items(j["raw_output"], SENTENCES_PER_CALL)):
        rows.append({"text": t, "intent": j["intent"], "condition": j["condition"], "call_id": j["call_id"],
                     "item_idx": k, "persona": j["persona"], "style": j["style"], "length": j["length"]})
df = pd.DataFrame(rows)
df["model"] = USED_MODEL

print("Sätze pro Intent und Bedingung:")
print(df.groupby(["intent", "condition"]).size().unstack())
print("\\nAufrufe ohne parsebare Sätze:", sum(1 for j in jobs if not parse_items(j["raw_output"], SENTENCES_PER_CALL)))
real = {e.lower().strip() for v in REAL_SMALL.values() for e in v}
print("Exakte Kopien echter Beispiele:", df.groupby("condition")["text"].apply(lambda s: s.str.lower().str.strip().isin(real).sum()).to_dict())
for cond in CONDITIONS:
    print(f"\\n--- 3 Beispiele {cond} ---")
    for t in df[df.condition == cond].sample(3, random_state=SEED)["text"]:
        print("  -", t)
"""),
        md("## 7. Speichern und herunterladen"),
        code("""
files_out = [f"synth_{c}.csv" for c in CONDITIONS] + ["synth_raw_outputs_v2.csv"]
for c in CONDITIONS:
    df[df.condition == c].to_csv(f"synth_{c}.csv", index=False)
pd.DataFrame(jobs).assign(model=USED_MODEL).to_csv("synth_raw_outputs_v2.csv", index=False)
print("Gespeichert:", ", ".join(files_out))

try:
    from google.colab import files
    for f in files_out:
        files.download(f)
except ImportError:
    print("Nicht in Colab - Dateien liegen im aktuellen Ordner.")
"""),
    ]
    nb = build(cfg)
    nb["cells"] = cells
    return nb


if __name__ == "__main__":
    import sys

    part = sys.argv[sys.argv.index("--part") + 1] if "--part" in sys.argv else "1"
    target, nb = (NB_PATH_V2, build_v2(load_config())) if part == "2" else (NB_PATH, build(load_config()))
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(nb, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print("Notebook geschrieben:", target.relative_to(ROOT))
