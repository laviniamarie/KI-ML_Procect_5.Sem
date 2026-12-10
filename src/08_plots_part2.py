"""M10: Folientaugliche Grafiken fuer Teil 2 (Bank-Szenario). Teil-1-Grafiken bleiben unberuehrt.

Liest nur Ergebnisse aus results/ (M8/M9) und Daten aus data/ - rechnet nichts neu ausser UMAP.
Stil, Farben und Beschriftungen kommen aus 06_plots_summary (eine Quelle).

Ausgaben (results/figures/):
  p2_f1_augment.png    real_small + je Synth-Variante: Macro-F1 (Seed-Mittel), Obergrenze, Siege
  p2_grid_2x2.png      2x2 (Vielfalt x Beispiele im Prompt) + Paraphrase als Kacheln
  p2_mix_ratios.png    Mischanteile: real_small + 0/10/25/50 synthetische pro Intent
  p2_learning_curve.png Lernkurve echte Daten + "entspricht N echten Saetzen"
  p2_data_quality.png  Vielfalt, Abdeckung, Label-Treue, Kopierrate fuer alle 5 Synth-Sets
  p2_filter.png        ungefiltert vs. gefiltert (Pruefer nur auf real_small)
  p2_umap.png          UMAP: echte Saetze vs. jedes Synth-Set (kleine Vielfache)
  p2_classifier_compare.png  M11: TF-IDF vs. Embedding-Klassifikator (Teil 1 F1, Teil 2 Delta) - nur wenn *_emb.csv da
  + results/examples_part2.md  Beispielsaetze je Variante

Praesentationsfassung (`make plots2-pres` = --praesentation): nur die 4 Generierungsarten des Dozenten
(Zero-Shot, Zero-Shot + Vielfalt, Few-Shot, Paraphrase; ohne die Kombination divers + Beispiele),
Fachbegriffe statt Kurznamen, Titel mit Klassifikator. Schreibt p2_f1_augment, p2_data_quality und
p2_classifier_compare nach results/figures/praesentation/ - die Standardgrafiken bleiben unberuehrt.
"""
from __future__ import annotations

import importlib
import json
import sys
import textwrap

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

from common import load_conditions, load_config, path, synth_names

p1 = importlib.import_module("06_plots_summary")  # Stil (rcParams), COLORS, LABELS, save
COLORS, INK, INK2, GRID, FIGSIZE, save = p1.COLORS, p1.INK, p1.INK2, p1.GRID, p1.FIGSIZE, p1.save
REF = "#8a8a8a"  # Obergrenze echt = grau wie Referenz in Teil 1

SHORT = {"naive": "naiv", "diverse": "divers", "naive_fewshot": "naiv + Beispiele",
         "diverse_fewshot": "divers + Beispiele", "paraphrase": "Paraphrase"}
# Praesentation: Fachbegriffe (Hinweise des Dozenten); Kombination divers + Beispiele nur im Backup
PRES_SYNTHS = ["naive", "diverse", "naive_fewshot", "paraphrase"]
PRES_SHORT = {"naive": "Zero-Shot\n(naiv)", "diverse": "Zero-Shot\n+ Vielfalt", "naive_fewshot": "Few-Shot\n(3 echte Bsp.)",
              "paraphrase": "Paraphrase\n(1 echter Satz)"}
PRES = "--praesentation" in sys.argv
TITLES = {"f1": "Mit TF-IDF: Nur Paraphrase hebt die echten Daten (5/5 Seeds)",
          "quality": "Datenqualität der {n} Varianten",
          "clf": "Hängt das Ergebnis vom Klassifikator ab?"}
if PRES:
    SHORT = {**SHORT, **PRES_SHORT}
    TITLES = {"f1": "Mit TF-IDF: Nur Paraphrase hebt die echten Daten",
              "quality": "Datenqualität der {n} Generierungsarten",
              "clf": "Zwei Klassifikatoren: Zero-Shot hilft bei keinem"}


def tick(c: str) -> str:
    """x-Beschriftung fuer Anreicherung: Standard '+ naiv', Praesentation nur der Fachbegriff."""
    return SHORT[c] if PRES else f"+ {SHORT[c]}".replace(" + Beispiele", "\n+ Beispiele")


def ccol(c: str) -> str:
    return COLORS[f"synth_{c}"]


def fig_f1(res, synths, figdir) -> None:
    f = pd.read_csv(res / "augment_f1.csv").set_index("condition")
    seeds = pd.read_csv(res / "augment_seeds.csv")
    base = f.loc["real_small", "seeds_mean"]
    order = ["real_small"] + [f"aug_{c}" for c in synths] + ["aug_real"]
    labels = ["nur echt\n10/Intent"] + [tick(c) for c in synths] \
        + ["+ 50 echte\n(Obergrenze)" if PRES else "+ 50 weitere\nechte (Obergrenze)"]
    colors = [COLORS["real_small"]] + [ccol(c) for c in synths] + [REF]
    fig, ax = plt.subplots(figsize=FIGSIZE)
    x = np.arange(len(order))
    m = f.loc[order, "seeds_mean"].to_numpy()
    ax.bar(x, m, width=0.62, color=colors, edgecolor="white", linewidth=2)
    for xi, c in enumerate(order):  # einzelne Seeds als Punkte -> Streuung sichtbar
        v = seeds[seeds.condition == c]["macro_f1"].to_numpy()
        ax.scatter(np.full(len(v), xi) + np.linspace(-0.12, 0.12, len(v)), v, s=28, color=INK, zorder=3)
    ax.axhline(base, color=COLORS["real_small"], ls="--", lw=2, zorder=1)
    for xi, c in enumerate(order):
        d = m[xi] - base
        txt = f"{m[xi]:.3f}" if c == "real_small" else f"{d:+.3f}"
        ax.text(xi, max(m[xi], seeds[seeds.condition == c].macro_f1.max()) + 0.006, txt, ha="center", va="bottom",
                fontsize=19, fontweight="bold", color=INK if c == "real_small" or d > 0 else "#c0392b")
        if c != "real_small" and not PRES:  # Praesentation: Seed-Siege nur im Sprechtext
            w = int(f.loc[c, "seeds_wins_vs_real_small"])
            ax.text(xi, 0.812, f"{w}/5", ha="center", va="bottom", fontsize=14, color="white", fontweight="bold")
    ax.set_xticks(x, labels, fontsize=14)
    ax.set_ylim(0.80, 0.96)
    ax.set_ylabel("Macro-F1 (Mittel über 5 Seeds)")
    ax.yaxis.grid(True, color=GRID); ax.set_axisbelow(True)
    ax.set_title(TITLES["f1"], loc="left")
    if not PRES:  # Praesentation: Erklaerzeile steht im Sprechtext
      ax.text(0, -0.24, "Training: 10 echte/Intent + 50 synthetische/Intent · Zahl über Balken: Δ zu „nur echt“ · "
            "Punkte: einzelne Seeds · weiß: in wie vielen Seeds besser als „nur echt“",
            transform=ax.transAxes, fontsize=13, color=INK2)
    save(fig, "p2_f1_augment.png", figdir)


def fig_grid(res, figdir) -> None:
    f = pd.read_csv(res / "augment_f1.csv").set_index("condition")
    base = f.loc["real_small", "seeds_mean"]
    eff = json.loads((res / "augment_diff.json").read_text())["effects_2x2"]
    fig = plt.figure(figsize=FIGSIZE)
    cells = {(0, 0): "naive", (0, 1): "diverse", (1, 0): "naive_fewshot", (1, 1): "diverse_fewshot"}
    left, top, w, h, gap = 0.17, 0.80, 0.25, 0.30, 0.025
    for (r, cidx), c in cells.items():
        ax = fig.add_axes([left + cidx * (w + gap), top - (r + 1) * h - r * gap, w, h])
        tile(ax, c, f, base)
    ax = fig.add_axes([left + 2 * (w + gap) + 0.04, top - 1.5 * h - 0.5 * gap, w, h])
    tile(ax, "paraphrase", f, base)
    fig.text(left + 2 * (w + gap) + 0.04 + w / 2, top - 0.5 * h + 0.06, "dritter Weg", ha="center", fontsize=17, color=INK2)
    for cidx, t in enumerate(["Standard-Prompt", "Vielfalts-Prompt"]):
        fig.text(left + cidx * (w + gap) + w / 2, top + 0.02, t, ha="center", fontsize=18, fontweight="bold")
    for r, t in enumerate(["ohne\nBeispiele", "mit 3 echten\nBeispielen"]):
        fig.text(left - 0.02, top - r * (h + gap) - h / 2, t, ha="right", va="center", fontsize=18, fontweight="bold")
    fig.suptitle("2×2: Vielfalt × echte Beispiele im Prompt (+ Paraphrase)", x=0.02, y=0.97, ha="left",
                 fontsize=24, fontweight="bold")
    fig.text(0.02, 0.02, f"Macro-F1 von real_small + 50 synth./Intent, Mittel über 5 Seeds · Δ zu „nur echt“ ({base:.3f}) · "
             f"Haupteffekte: Vielfalt {eff['diversity_effect']:+.3f}, Beispiele {eff['fewshot_effect']:+.3f}, "
             f"Interaktion {eff['interaction']:+.3f}", fontsize=13, color=INK2)
    save(fig, "p2_grid_2x2.png", figdir)


def tile(ax, c, f, base) -> None:
    v = f.loc[f"aug_{c}", "seeds_mean"]
    d = v - base
    ax.add_patch(plt.Rectangle((0, 0), 1, 1, color=ccol(c), alpha=0.18, transform=ax.transAxes))
    ax.add_patch(plt.Rectangle((0, 0), 0.025, 1, color=ccol(c), transform=ax.transAxes))
    ax.text(0.5, 0.62, f"{v:.3f}", ha="center", va="center", fontsize=34, fontweight="bold", transform=ax.transAxes)
    ax.text(0.5, 0.30, f"{d:+.3f}", ha="center", va="center", fontsize=22, fontweight="bold",
            color="#1e8449" if d > 0 else "#c0392b", transform=ax.transAxes)
    ax.text(0.5, 0.10, SHORT[c], ha="center", va="center", fontsize=14, color=INK2, transform=ax.transAxes)
    ax.set_axis_off()


def fig_mix(res, synths, figdir) -> None:
    mix = pd.read_csv(res / "mix_ratios.csv")
    f = pd.read_csv(res / "augment_f1.csv").set_index("condition")
    fig, ax = plt.subplots(figsize=FIGSIZE)
    g = mix.groupby(["condition", "synth_per_intent"])["macro_f1"].agg(["mean", "std"]).reset_index()
    for c in synths:
        d = g[g.condition == c]
        ax.plot(d.synth_per_intent, d["mean"], "-o", color=ccol(c), lw=3.5, ms=11, label=SHORT[c])
        ax.annotate(SHORT[c], (d.synth_per_intent.iloc[-1], d["mean"].iloc[-1]), xytext=(14, 0),
                    textcoords="offset points", va="center", fontsize=15, color=ccol(c), fontweight="bold")
    top = f.loc["aug_real", "seeds_mean"]
    ax.axhline(top, color=REF, ls="--", lw=2)
    ax.text(0, top - 0.002, "  + 50 weitere echte/Intent (Obergrenze)", color=INK2, fontsize=14, va="top")
    ax.set_xticks([0, 10, 25, 50])
    ax.set_xlim(-2, 66)
    ax.set_xlabel("Synthetische Sätze pro Intent zusätzlich zu 10 echten")
    ax.set_ylabel("Macro-F1 (Mittel über 5 Seeds)")
    ax.grid(True, color=GRID); ax.set_axisbelow(True)
    ax.set_title("Mischanteile (TF-IDF): Mehr synthetisch hilft nur bei Paraphrase", loc="left")
    ax.text(0, -0.17, "Bei 0 = nur die 10 echten Sätze pro Intent (real_small) · je Punkt 5 Seeds (Teilmenge der Synth-Sätze)",
            transform=ax.transAxes, fontsize=13, color=INK2)
    save(fig, "p2_mix_ratios.png", figdir)


def fig_lc(res, synths, figdir) -> None:
    lc = pd.read_csv(res / "learning_curve.csv")
    f = pd.read_csv(res / "augment_f1.csv").set_index("condition")
    g = lc.groupby("real_per_intent")["macro_f1"].agg(["mean", "std"])
    fig, ax = plt.subplots(figsize=FIGSIZE)
    ax.fill_between(g.index, g["mean"] - g["std"], g["mean"] + g["std"], color=COLORS["real_small"], alpha=0.15)
    ax.plot(g.index, g["mean"], "-o", color=COLORS["real_small"], lw=4, ms=12, label="nur echte Sätze", zorder=3)
    for c in synths:
        v, eq = f.loc[f"aug_{c}", "seeds_mean"], f.loc[f"aug_{c}", "equiv_real_per_intent"]
        ax.axhline(v, color=ccol(c), lw=2.5, ls=":" if np.isnan(eq) else "-", xmin=0.0, xmax=1.0, zorder=2)
        eq_txt = "schadet" if np.isnan(eq) else f"≈ {eq:.0f} echte"
        ax.text(61.5, v, f"10 echte + {SHORT[c]}: {eq_txt}", va="center", fontsize=14, color=ccol(c), fontweight="bold")
    ax.set_xticks(g.index)
    ax.set_xlim(8, 61)
    ax.set_ylim(0.835, 0.945)
    ax.set_xlabel("Echte Trainingssätze pro Intent")
    ax.set_ylabel("Macro-F1 (Mittel über 5 Seeds)")
    ax.grid(True, color=GRID); ax.set_axisbelow(True)
    ax.set_title("Was sind 50 synthetische Sätze wert? (nur TF-IDF)", loc="left")
    ax.text(0, -0.17, "Blau: Lernkurve nur echte (Band ±1 Std) · Linien: 10 echte + 50 synth./Intent · "
            "Äquivalenz konservativ interpoliert (nur ansteigende Punkte)", transform=ax.transAxes, fontsize=13, color=INK2)
    save(fig, "p2_learning_curve.png", figdir)


def fig_quality(res, synths, figdir) -> None:
    m = pd.read_csv(res / "intrinsic_metrics.csv").set_index("condition")
    dup = pd.read_csv(res / "duplicate_rates.csv").set_index("condition")
    names = [f"synth_{c}" for c in synths]
    if PRES:  # Praesentation: Fachbegriffe der Verfahren, kurze Zeilennamen ohne Klammerzusatz
        t = ["Vielfalt\n(mean pairwise cosine distance)", "Abdeckung\n(nearest-neighbour cosine similarity)",
             "Label-Treue\nKorrektheit des Klassifikators", "Fast-Kopie\n(5-word prefix match)"]
        ylab = {"naive": "Zero-Shot\n(naiv)", "diverse": "Zero-Shot\n(divers)", "naive_fewshot": "Few-Shot", "paraphrase": "Paraphrase"}
    else:
        t = ["Vielfalt ↑\n1 − Ähnlichkeit im Intent", "Abdeckung ↑\nder echten Anfragen",
             "Label-Treue ↑\nPrüfer ordnet richtig zu", "Fast-Kopie ↓\nwie ein real_small-Satz"]
        ylab = SHORT
    panels = [(t[0], 1 - m.loc[names, "cos_within_intent"], 1 - m.loc["real_matched", "cos_within_intent"], "{:.2f}"),
              (t[1], m.loc[names, "coverage"], m.loc["real_matched", "coverage"], "{:.2f}"),
              (t[2], m.loc[names, "label_fidelity"], None, "{:.0%}"),
              (t[3], dup.loc[synths, "near_copy_first5_rate"].set_axis(names), None, "{:.1%}")]
    if PRES:  # Praesentation: Fast-Kopie (~1 % ueberall) nur im Sprechtext
        panels = panels[:3]
    fig, axes = plt.subplots(1, len(panels), figsize=FIGSIZE, sharey=True)
    y = np.arange(len(names))[::-1]
    for ax, (title, v, ref, fmt) in zip(axes, panels):
        ax.barh(y, v, color=[ccol(c) for c in synths], height=0.65)
        for yi, vi in zip(y, v):
            if ref is None:
                ax.text(vi, yi, " " + fmt.format(vi), va="center", fontsize=14)
            else:
                ax.text(vi - 0.01 * ref, yi, fmt.format(vi) + " ", va="center", ha="right", fontsize=14,
                        color="white", fontweight="bold")
        if ref is not None:
            ax.axvline(ref, color=REF, ls="--", lw=2)
            ax.text(ref, -0.75, f"echt {ref:.2f}", ha="center", va="top", fontsize=13, color=INK2,
                    bbox=dict(fc="white", ec="none", pad=1))
        if PRES:  # Feldname fett, Verfahren klein und umbrochen darunter
            name, sub = title.split("\n", 1)
            ax.set_title(name, fontsize=18, fontweight="bold", loc="left", pad=66)
            ax.text(0, 1.02, textwrap.fill(sub, 21), transform=ax.transAxes, fontsize=15, color=INK2, va="bottom", ha="left")
        else:
            ax.set_title(title, fontsize=16, loc="left")
        ax.set_xlim(0, v.max() * 1.35 if ref is None else max(v.max(), ref) * 1.15)
        ax.set_ylim(-1.0, len(names) - 0.5)
        ax.set_xticks([]); ax.spines["bottom"].set_visible(False)
    axes[0].set_yticks(y, [ylab[c] for c in synths], fontsize=15)
    fig.suptitle(TITLES["quality"].format(n=len(synths)), x=0.02, ha="left", fontsize=24, fontweight="bold")
    if not PRES:  # Praesentation: Erklaerung im Sprechtext
      fig.text(0.02, -0.03, "Je 50 Sätze/Intent · Abdeckung: Ähnlichkeit jedes echten Satzes zum nächsten synthetischen · "
             "Fast-Kopie: gleiche ersten 5 Wörter (exakte Kopien: 0)", fontsize=13, color=INK2)
    fig.tight_layout(rect=(0, 0, 1, 0.93))
    save(fig, "p2_data_quality.png", figdir)


def fig_filter(res, synths, figdir) -> None:
    f = pd.read_csv(res / "augment_f1.csv").set_index("condition")
    fs = pd.read_csv(res / "filter_stats.csv")
    base = f.loc["real_small", "seeds_mean"]
    fig, ax = plt.subplots(figsize=FIGSIZE)
    x = np.arange(len(synths))
    for k, (suf, alpha, lab) in enumerate([("", 1.0, "ungefiltert"), ("_filtered", 0.45, "gefiltert")]):
        v = [f.loc[f"aug_{c}{suf}", "seeds_mean"] - base for c in synths]
        ax.bar(x - 0.2 + 0.4 * k, v, width=0.38, color=[ccol(c) for c in synths], alpha=alpha,
               edgecolor=INK if k else "white", hatch="//" if k else None, linewidth=1, label=lab)
        for xi, vi in zip(x - 0.2 + 0.4 * k, v):
            ax.text(xi, vi + (0.002 if vi >= 0 else -0.002), f"{vi:+.3f}", ha="center",
                    va="bottom" if vi >= 0 else "top", fontsize=14)
    kept = fs.groupby("condition")[["kept", "pool"]].sum()
    ax.set_xticks(x, [f"{SHORT[c]}\n(behält {kept.loc[c, 'kept'] / kept.loc[c, 'pool']:.0%})" for c in synths], fontsize=14)
    ax.axhline(0, color=INK, lw=1.5)
    lo, hi = ax.get_ylim()
    ax.set_ylim(lo - 0.006, hi + 0.004)
    ax.set_ylabel("Δ Macro-F1 zu „nur echt“")
    ax.yaxis.grid(True, color=GRID); ax.set_axisbelow(True)
    ax.legend(frameon=False, loc="upper left")
    ax.set_title("Filtern mit dem real_small-Prüfer hilft nicht (TF-IDF)", loc="left")
    ax.text(0, -0.24, "Filter: behalte nur Sätze, die ein Klassifikator auf den 50 echten Sätzen richtig zuordnet → "
            "verwirft gerade das, was real_small noch nicht kennt", transform=ax.transAxes, fontsize=13, color=INK2)
    save(fig, "p2_filter.png", figdir)


def fig_clf_compare(res, synths, figdir) -> None:
    """M11: Robustheit - dieselben Auswertungen mit zweitem Klassifikator (MiniLM-Embeddings)."""
    if not (res / "augment_f1_emb.csv").exists() or not (res / "downstream_f1_emb.csv").exists():
        print("   (p2_classifier_compare.png uebersprungen: erst 'make emb')")
        return
    kinds = [("", "TF-IDF (Wörter)", 1.0, None), ("_emb", "Embeddings (Bedeutung)", 0.5, "//")]
    fig, axes = plt.subplots(1, 2, figsize=FIGSIZE, gridspec_kw={"width_ratios": [4, 6]})

    # links: Teil 1, Macro-F1 (Seed-Mittel) bei Ersatz durch Synth
    ax = axes[0]
    conds = ["real_small", "real_matched", "synth_naive", "synth_diverse"]
    names = ["echt\n10/Int.", "echt\n50/Int.", SHORT["naive"], SHORT["diverse"]]
    if PRES:
        names[2:] = ["Zero-\nShot", "Zero-Shot\n+ Vielfalt"]
    x = np.arange(len(conds))
    for k, (suf, lab, alpha, hatch) in enumerate(kinds):
        f = pd.read_csv(res / f"downstream_f1{suf}.csv").set_index("condition")
        v = f.loc[conds, "seeds_mean"].to_numpy()
        xs = x - 0.2 + 0.4 * k
        ax.bar(xs, v, width=0.38, color=[COLORS[c] for c in conds], alpha=alpha, hatch=hatch,
               edgecolor=INK if hatch else "white", linewidth=1)
        for xi, vi in zip(xs, v):
            ax.text(xi, vi + 0.004, f"{vi:.2f}", ha="center", va="bottom", fontsize=12, rotation=90)
    ax.set_xticks(x, names, fontsize=12 if PRES else 14)
    ax.set_ylim(0.70, 0.99)
    ax.set_ylabel("Macro-F1 (Mittel über 5 Seeds)")
    ax.yaxis.grid(True, color=GRID); ax.set_axisbelow(True)
    ax.set_title("Teil 1: Ersatz (je 50/Intent)", loc="left", fontsize=18)

    # rechts: Teil 2, Delta zu "nur echt" (Seed-Mittel) bei Anreicherung
    ax = axes[1]
    order = [f"aug_{c}" for c in synths] + ["aug_real"]
    names = [SHORT[c].replace(" + Beispiele", "\n+ Bsp.") for c in synths] + ["+ 50\nechte"]
    if PRES:  # kuerzer, damit 5 Gruppen nebeneinander passen
        names = [SHORT[c].split("\n")[0] if c != "diverse" else SHORT[c] for c in synths] + ["+ 50\nechte"]
    cols = [ccol(c) for c in synths] + [REF]
    x = np.arange(len(order))
    for k, (suf, lab, alpha, hatch) in enumerate(kinds):
        f = pd.read_csv(res / f"augment_f1{suf}.csv").set_index("condition")
        v = f.loc[order, "seeds_mean"].to_numpy() - f.loc["real_small", "seeds_mean"]
        w = f.loc[order, "seeds_wins_vs_real_small"].to_numpy()
        xs = x - 0.2 + 0.4 * k
        ax.bar(xs, v, width=0.38, color=cols, alpha=alpha, hatch=hatch, edgecolor=INK if hatch else "white",
               linewidth=1, label=lab)
        for xi, vi, wi in zip(xs, v, w):
            ax.text(xi, vi + (0.002 if vi >= 0 else -0.002), f"{vi:+.3f} ({wi}/5)",
                    ha="center", va="bottom" if vi >= 0 else "top", fontsize=12, rotation=90)
    ax.axhline(0, color=INK, lw=1.5)
    ax.set_xticks(x, names, fontsize=13)
    ax.set_ylim(-0.075, 0.088)
    ax.set_ylabel("Δ Macro-F1 zu „nur echt“")
    ax.yaxis.grid(True, color=GRID); ax.set_axisbelow(True)
    ax.set_title("Teil 2: Anreicherung von 10 echten/Intent", loc="left", fontsize=18)
    from matplotlib.patches import Patch
    ax.legend(handles=[Patch(facecolor="#bbbbbb", edgecolor="white", label="TF-IDF (Wörter)"),
                       Patch(facecolor="#bbbbbb", alpha=0.5, hatch="//", edgecolor=INK, label="Embeddings (Bedeutung)")],
              frameon=False, loc="upper left", fontsize=14)
    fig.suptitle(TITLES["clf"], x=0.02, ha="left", fontsize=24, fontweight="bold")
    fig.text(0.02, -0.03, "Embeddings: all-MiniLM-L6-v2 → Standardisierung → gleiche LogReg (C=1) · gleiche Daten, Seeds und Testsätze · "
             "x/5: Seeds besser als „nur echt“", fontsize=12, color=INK2)
    fig.tight_layout(rect=(0, 0, 1, 0.93))
    save(fig, "p2_classifier_compare.png", figdir)


def fig_umap(cfg, synths, figdir) -> None:
    import umap
    from sentence_transformers import SentenceTransformer

    conds = load_conditions(cfg, parts=tuple(cfg["synth_conditions"]))
    keys = ["real_matched"] + [f"synth_{c}" for c in synths]
    df = pd.concat([conds[k].assign(cond=k)[["text", "intent", "cond"]] for k in keys], ignore_index=True)
    model = SentenceTransformer(cfg["embedding_model"], device="cpu")
    emb = model.encode(df.text.tolist(), batch_size=64, normalize_embeddings=True, show_progress_bar=False)
    xy = umap.UMAP(n_neighbors=15, min_dist=0.3, metric="cosine", random_state=cfg["seed"]).fit_transform(emb)
    df["x"], df["y"] = xy[:, 0], xy[:, 1]
    real = df[df.cond == "real_matched"]
    fig, axes = plt.subplots(2, 3, figsize=FIGSIZE)
    for ax, c in zip(axes.flat, synths + [None]):
        ax.scatter(df.x, df.y, s=6, color="#eeeeee", zorder=1)  # alle Punkte als Kontext
        if c:
            d = df[df.cond == f"synth_{c}"]
            ax.scatter(d.x, d.y, s=14, color=ccol(c), alpha=0.85, zorder=2)
            ax.set_title(SHORT[c], fontsize=17, loc="left", color=ccol(c), fontweight="bold")
        else:
            for intent, d in real.groupby("intent"):
                ax.annotate(intent.replace("_", " "), (d.x.median(), d.y.median()), fontsize=10, ha="center",
                            fontweight="bold", zorder=4)
            ax.set_title("Intents", fontsize=17, loc="left")
        ax.scatter(real.x, real.y, s=14, color=COLORS["real_small"], zorder=3)
        ax.set_xticks([]); ax.set_yticks([])
        for s in ax.spines.values():
            s.set_visible(False)
    fig.suptitle("Wo liegen die Varianten? (blau = echte Sätze, 50/Intent)", x=0.02, ha="left",
                 fontsize=24, fontweight="bold")
    fig.text(0.02, -0.02, "Ein gemeinsames UMAP (MiniLM, cosine, Seed 42) für alle Sets · grau = übrige Sets · "
             "Abstände nur grob interpretierbar", fontsize=13, color=INK2)
    fig.tight_layout(rect=(0, 0, 1, 0.94))
    save(fig, "p2_umap.png", figdir)


def examples(cfg, synths, res) -> None:
    conds = load_conditions(cfg, parts=tuple(cfg["synth_conditions"]))
    md = ["# Beispielsätze Teil 2 (zufällig, Seed %d)" % cfg["seed"], ""]
    for intent in ["card_delivery_estimate", "lost_or_stolen_card"]:
        md += [f"## `{intent}`", "", "| Variante | Satz |", "|---|---|"]
        for k in ["real_small"] + [f"synth_{c}" for c in synths]:
            d = conds[k][conds[k].intent == intent].sample(2, random_state=cfg["seed"])
            name = "echt (real_small)" if k == "real_small" else SHORT[k[6:]]
            md += [f"| {name} | {t.replace('|', '/')} |" for t in d.text]
        md.append("")
    (res / "examples_part2.md").write_text("\n".join(md), encoding="utf-8")
    print("   ../examples_part2.md")


def main() -> None:
    cfg = load_config()
    res, figdir = path(cfg, "results_dir"), path(cfg, "figures_dir")
    synths = synth_names(cfg, tuple(cfg["synth_conditions"]))
    if PRES:
        figdir = figdir / "praesentation"
        figdir.mkdir(parents=True, exist_ok=True)
        synths = [c for c in PRES_SYNTHS if c in synths]
        print("Praesentationsgrafiken Teil 2 (4 Generierungsarten, Fachbegriffe):")
        fig_f1(res, synths, figdir)
        fig_quality(res, synths, figdir)
        fig_clf_compare(res, synths, figdir)
        return
    print("Grafiken Teil 2:")
    fig_f1(res, synths, figdir)
    fig_grid(res, figdir)
    fig_mix(res, synths, figdir)
    fig_lc(res, synths, figdir)
    fig_quality(res, synths, figdir)
    fig_filter(res, synths, figdir)
    fig_clf_compare(res, synths, figdir)
    examples(cfg, synths, res)
    fig_umap(cfg, synths, figdir)


if __name__ == "__main__":
    main()
