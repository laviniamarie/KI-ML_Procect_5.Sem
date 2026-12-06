"""Erzeugt notebooks/generate_synthetic_colab.ipynb aus configs/config.yaml.

Das Notebook ist eigenstaendig (kein Repo-Klon in Colab): alle Parameter und
Prompts werden hier als Python-Literale eingebettet. Nach jeder Aenderung an
config.yaml: `make notebook` und das neue Notebook in Colab hochladen.
"""
from __future__ import annotations

import json
import pprint

from common import ROOT, load_config

NB_PATH = ROOT / "notebooks" / "generate_synthetic_colab.ipynb"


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
        code("""
ITEM_RE = re.compile(r"^\\s*(?:\\d+\\s*[.):]|[-*\\u2022])\\s*(.+?)\\s*$")

def parse_items(raw):
    items = []
    for line in raw.splitlines():
        m = ITEM_RE.match(line)
        if m:
            t = m.group(1).strip().strip('"\\u201c\\u201d').strip()
            if t:
                items.append(t)
    return items[:SENTENCES_PER_CALL]

rows = []
for j in jobs:
    for k, t in enumerate(parse_items(j["raw_output"])):
        rows.append({"text": t, "intent": j["intent"], "condition": j["condition"], "call_id": j["call_id"],
                     "item_idx": k, "persona": j["persona"], "style": j["style"], "length": j["length"]})
df = pd.DataFrame(rows)
df["model"] = USED_MODEL

print("Sätze pro Intent und Bedingung:")
print(df.groupby(["intent", "condition"]).size().unstack())
print("\\nAufrufe ohne parsebare Sätze:", sum(1 for j in jobs if not parse_items(j["raw_output"])))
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


if __name__ == "__main__":
    NB_PATH.parent.mkdir(parents=True, exist_ok=True)
    NB_PATH.write_text(json.dumps(build(load_config()), indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print("Notebook geschrieben:", NB_PATH.relative_to(ROOT))
