"""M6: Folientaugliche Grafiken fuer Teil 1 (16:9, 150 dpi, grosse Schrift).

Liest nur Ergebnisse aus results/ und Daten aus data/ - rechnet nichts neu ausser UMAP.
Bedingungen werden aus den CSVs gelesen; neue (Teil 2) bekommen ihre feste Farbe aus COLORS.

Ausgaben (results/figures/):
  f1_bars.png              Macro-F1 je Bedingung (Mittel ueber 5 Seeds, Punkte = einzelne Seeds)
  diversity_vs_realism.png Vielfalt vs. Abdeckung / Naehe zu echten Daten
  label_fidelity.png       Label-Treue je Intent (naiv vs. divers)
  confusion_pair.png       Verwechslung card_arrival <-> card_delivery_estimate
  umap.png                 UMAP der Embeddings: echt vs. naiv vs. divers
  examples_table.png       3 Beispielsaetze je Bedingung (gleicher Intent)
  + results/examples.md    dieselbe Tabelle als Markdown
"""
from __future__ import annotations

import json
import textwrap

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

from common import load_conditions, load_config, path

# feste Farbe pro Bedingung (validiert: blau/orange/aqua bestehen alle CVD-Checks paarweise)
COLORS = {
    "real_small": "#257de0", "real_matched": "#8a8a8a",
    "synth_naive": "#f47230", "synth_diverse": "#00b894",
    "synth_naive_fewshot": "#f2a600", "synth_diverse_fewshot": "#ee7fac", "synth_paraphrase": "#6a4ce2",
}
LABELS = {
    "real_small": "Echt, 10/Intent", "real_matched": "Echt, 50/Intent\n(Referenz)",
    "synth_naive": "Synth. naiv", "synth_diverse": "Synth. divers",
    "synth_naive_fewshot": "Synth. naiv\n+ Beispiele", "synth_diverse_fewshot": "Synth. divers\n+ Beispiele", "synth_paraphrase": "Synth.\nParaphrase",
}
INK, INK2, GRID = "#191919", "#666666", "#e6e6e6"
PAIR = ["card_arrival", "card_delivery_estimate"]

plt.rcParams.update({
    "font.size": 18, "axes.titlesize": 24, "axes.titleweight": "bold", "axes.labelsize": 18,
    "xtick.labelsize": 16, "ytick.labelsize": 16, "legend.fontsize": 16,
    "axes.edgecolor": INK2, "axes.labelcolor": INK, "xtick.color": INK2, "ytick.color": INK2,
    "text.color": INK, "axes.spines.top": False, "axes.spines.right": False,
    "figure.facecolor": "white", "axes.facecolor": "white", "savefig.dpi": 150,
})
FIGSIZE = (12.8, 7.2)  # 1920x1080 bei 150 dpi


def save(fig, name: str, figdir) -> None:
    fig.savefig(figdir / name, dpi=150, bbox_inches="tight", pad_inches=0.3)
    plt.close(fig)
    print("  ", name)


def lbl(c: str) -> str:
    return LABELS.get(c, c)


def col(c: str) -> str:
    return COLORS.get(c, "#6a4ce2")


def fig_f1(res, figdir) -> None:
    """Balken = Mittel ueber die 5 Eval-Seeds (wie p2_f1_augment), Punkte = einzelne Seeds."""
    df = pd.read_csv(res / "downstream_f1.csv")
    seeds = pd.read_csv(res / "downstream_seeds.csv")
    fig, ax = plt.subplots(figsize=FIGSIZE)
    x = np.arange(len(df))
    ax.bar(x, df["seeds_mean"], width=0.6, color=[col(c) for c in df.condition], edgecolor="white", linewidth=2)
    for xi, c in enumerate(df.condition):  # einzelne Seeds als Punkte -> Streuung sichtbar
        v = seeds[seeds.condition == c]["macro_f1"].to_numpy()
        ax.scatter(np.full(len(v), xi) + np.linspace(-0.12, 0.12, len(v)), v, s=36, color=INK, zorder=3)
    for xi, (c, m, n) in enumerate(zip(df.condition, df.seeds_mean, df.n_train)):
        top = max(m, seeds[seeds.condition == c].macro_f1.max())
        ax.text(xi, top + 0.02, f"{m:.2f}", ha="center", va="bottom", fontsize=22, fontweight="bold")
        ax.text(xi, 0.03, f"n={n}", ha="center", va="bottom", fontsize=14, color="white", fontweight="bold")
    ax.set_xticks(x, [lbl(c) for c in df.condition])
    ax.set_ylim(0, 1.08)
    ax.set_ylabel("Macro-F1 auf echtem Testset")
    ax.yaxis.grid(True, color=GRID); ax.set_axisbelow(True)
    ax.set_title("Klassifikator-Qualität je Trainingsdaten", loc="left")
    ax.text(0, -0.2, "TF-IDF + Logistische Regression · 200 echte Testsätze · Balken: Mittel über 5 Seeds · "
            "Punkte: einzelne Seeds", transform=ax.transAxes, fontsize=14, color=INK2)
    save(fig, "f1_bars.png", figdir)


def fig_div_real(res, figdir) -> None:
    m = pd.read_csv(res / "intrinsic_metrics.csv")
    m = m[m.condition != "real_small"]  # 10/Intent: Abdeckung/Vielfalt mengenabhaengig, nicht vergleichbar
    m["diversity"] = 1 - m["cos_within_intent"]
    fig, axes = plt.subplots(1, 2, figsize=FIGSIZE, sharex=True)
    for ax, ycol, title in [(axes[0], "coverage", "Abdeckung der echten Daten"),
                            (axes[1], "cos_to_real_centroid", "Nähe zu echten Daten")]:
        for _, r in m.iterrows():
            ax.scatter(r.diversity, r[ycol], s=500, color=col(r.condition), edgecolor="white", linewidth=2, zorder=3)
            ax.annotate(lbl(r.condition).replace("\n", " "), (r.diversity, r[ycol]), xytext=(0, 22),
                        textcoords="offset points", ha="center", fontsize=15)
        ax.set_title(title, loc="left", fontsize=20)
        ax.set_xlabel("Vielfalt  (1 − Ähnlichkeit im Intent)")
        ax.grid(True, color=GRID); ax.set_axisbelow(True)
        lo, hi = m[ycol].min(), m[ycol].max()
        ax.set_ylim(lo - 0.05, hi + 0.06)
    axes[0].set_ylabel("Cosine-Similarity (MiniLM)")
    xlo, xhi = m.diversity.min(), m.diversity.max()
    axes[0].set_xlim(xlo - 0.06, xhi + 0.06)
    fig.suptitle("Mehr Vielfalt → mehr Abdeckung, aber weiter weg vom Typischen", x=0.02, ha="left",
                 fontsize=24, fontweight="bold")
    fig.text(0.02, -0.04, "Je 50 Sätze/Intent · Abdeckung: Ähnlichkeit jedes echten Satzes zum nächsten Satz der Bedingung "
             "· Nähe: Ähnlichkeit zum Mittelpunkt der echten Sätze", fontsize=13, color=INK2)
    fig.tight_layout()
    save(fig, "diversity_vs_realism.png", figdir)


def fig_fidelity(res, intents, figdir) -> None:
    f = pd.read_csv(res / "label_fidelity.csv")
    conds = list(dict.fromkeys(f.condition))
    order = ["ALL"] + intents
    fig, ax = plt.subplots(figsize=FIGSIZE)
    w = 0.8 / len(conds)
    x = np.arange(len(order))
    for k, c in enumerate(conds):
        v = f[f.condition == c].set_index("intent").loc[order, "share_correct"]
        xs = x - 0.4 + w * (k + 0.5)
        ax.bar(xs, v, width=w * 0.92, color=col(c), label=lbl(c).replace("\n", " "), edgecolor="white", linewidth=2)
        for xi, vi in zip(xs, v):
            ax.text(xi, vi + 0.015, f"{vi:.0%}", ha="center", va="bottom", fontsize=14)
    ax.set_xticks(x, ["Gesamt"] + [textwrap.fill(i.replace("_", " "), 12) for i in intents], fontsize=14)
    ax.set_ylim(0, 1.12)
    ax.yaxis.set_major_formatter(matplotlib.ticker.PercentFormatter(1.0))
    ax.set_ylabel("Vom Klassifikator korrekt zugeordnet")
    ax.yaxis.grid(True, color=GRID); ax.set_axisbelow(True)
    ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.17), ncol=len(conds), frameon=False)
    ax.set_title("Label-Treue: Passt der synthetische Satz zu seinem Intent?", loc="left")
    chk = f.checker_test_macro_f1.iloc[0]
    ax.text(0, -0.32, f"Klassifikator: TF-IDF + LogReg, trainiert auf allen 604 echten Trainingssätzen (Test-Macro-F1 {chk:.2f})",
            transform=ax.transAxes, fontsize=13, color=INK2)
    save(fig, "label_fidelity.png", figdir)


def fig_confusion(res, figdir) -> None:
    cm = json.loads((res / "confusion_matrices.json").read_text())
    labels, mats = cm["labels"], cm["matrices"]
    idx = [labels.index(p) for p in PAIR]
    conds = [c for c in ["real_matched", "synth_naive", "synth_diverse"] if c in mats]
    fig, axes = plt.subplots(1, len(conds), figsize=(12.8, 5.6))
    short = ["arrival", "delivery\nestimate"]
    for ax, c in zip(axes, conds):
        sub = np.array(mats[c])[np.ix_(idx, idx)]
        ax.imshow(sub, cmap="Blues", vmin=0, vmax=40)
        for i in range(2):
            for j in range(2):
                ax.text(j, i, sub[i, j], ha="center", va="center", fontsize=28, fontweight="bold",
                        color="white" if sub[i, j] > 22 else INK)
        ax.set_xticks([0, 1], short, fontsize=14); ax.set_yticks([0, 1], short, fontsize=14)
        ax.set_xlabel("vorhergesagt", fontsize=15)
        ax.set_title(lbl(c).replace("\n", " "), fontsize=18, loc="left")
        for s in ax.spines.values():
            s.set_visible(False)
        ax.tick_params(length=0)
    axes[0].set_ylabel("wahr (je 40 Testsätze)", fontsize=15)
    fig.suptitle("Das ähnliche Intent-Paar: card_arrival vs. card_delivery_estimate", x=0.02, ha="left",
                 fontsize=24, fontweight="bold")
    fig.text(0.02, -0.07, "Ausschnitt der Konfusionsmatrix (Seed 42); Zählung ohne Verwechslungen mit den anderen 3 Intents",
             fontsize=13, color=INK2)
    fig.tight_layout(rect=(0, 0, 1, 0.92))
    save(fig, "confusion_pair.png", figdir)


def fig_umap(cfg, figdir) -> None:
    import umap
    from sentence_transformers import SentenceTransformer

    conds = load_conditions(cfg)
    show = {"real_matched": "Echt (50/Intent)", "synth_naive": "Synth. naiv", "synth_diverse": "Synth. divers"}
    color = {"real_matched": COLORS["real_small"], "synth_naive": COLORS["synth_naive"],
             "synth_diverse": COLORS["synth_diverse"]}
    df = pd.concat([conds[c].assign(cond=c)[["text", "intent", "cond"]] for c in show], ignore_index=True)
    model = SentenceTransformer(cfg["embedding_model"], device="cpu")
    emb = model.encode(df.text.tolist(), batch_size=64, normalize_embeddings=True, show_progress_bar=False)
    xy = umap.UMAP(n_neighbors=15, min_dist=0.3, metric="cosine", random_state=cfg["seed"]).fit_transform(emb)
    df["x"], df["y"] = xy[:, 0], xy[:, 1]

    fig, ax = plt.subplots(figsize=FIGSIZE)
    for c in ["synth_naive", "synth_diverse", "real_matched"]:  # echte Punkte oben
        d = df[df.cond == c]
        ax.scatter(d.x, d.y, s=70, color=color[c], label=show[c], edgecolor="white", linewidth=1, alpha=0.9,
                   zorder=3 if c == "real_matched" else 2)
    xmid = (df.x.min() + df.x.max()) / 2
    for intent, d in df.groupby("intent"):
        right = d.x.median() > xmid
        px, py = (d.x.max(), d.y.median()) if right else (d.x.min(), d.y.median())
        ax.annotate(intent, (px, py), xytext=(25 if right else -25, 0), textcoords="offset points",
                    fontsize=15, fontweight="bold", ha="left" if right else "right", va="center", zorder=4)
    xr = df.x.max() - df.x.min()
    ax.set_xlim(df.x.min() - 0.35 * xr, df.x.max() + 0.45 * xr)
    ax.set_xticks([]); ax.set_yticks([])
    for s in ax.spines.values():
        s.set_visible(False)
    ax.legend(loc="upper center", bbox_to_anchor=(0.5, -0.02), ncol=3, frameon=False, markerscale=1.6)
    fig.suptitle("Wo liegen die synthetischen Sätze? (UMAP der Satz-Embeddings)", x=0.02, ha="left",
                 fontsize=24, fontweight="bold")
    fig.text(0.02, -0.04, "all-MiniLM-L6-v2 · UMAP (cosine, Seed 42) · Intent-Namen neben dem jeweiligen Cluster · "
             "Abstände in UMAP nur grob interpretierbar", fontsize=13, color=INK2)
    save(fig, "umap.png", figdir)


def examples(cfg, res, figdir) -> None:
    conds = load_conditions(cfg)
    intent = "lost_or_stolen_card"
    show = ["real_small", "synth_naive", "synth_diverse"]
    rows = []
    for c in show:
        d = conds[c][conds[c].intent == intent].sample(3, random_state=cfg["seed"])
        rows += [(c, t) for t in d.text]
    md = [f"# Beispielsätze (Intent `{intent}`, zufällig, Seed {cfg['seed']})", "",
          "| Bedingung | Satz |", "|---|---|"]
    md += [f"| {lbl(c).replace(chr(10), ' ')} | {t.replace('|', '/')} |" for c, t in rows]
    (res / "examples.md").write_text("\n".join(md) + "\n", encoding="utf-8")

    fig, ax = plt.subplots(figsize=FIGSIZE)
    ax.axis("off")
    y = 0.97
    for k, c in enumerate(show):
        ax.text(0.0, y, lbl(c).replace("\n", " "), fontsize=20, fontweight="bold", va="top", transform=ax.transAxes)
        ax.add_patch(plt.Rectangle((-0.02, y - 0.035), 0.008, 0.035, color=col(c), transform=ax.transAxes, clip_on=False))
        y -= 0.065
        for _, t in [r for r in rows if r[0] == c]:
            wrapped = textwrap.fill(f"„{t}“", 105)
            ax.text(0.02, y, wrapped, fontsize=15, va="top", transform=ax.transAxes, color=INK)
            y -= 0.052 * (wrapped.count("\n") + 1) + 0.012
        y -= 0.03
    fig.suptitle(f"Beispielsätze für den Intent „{intent}“", x=0.02, ha="left", fontsize=24, fontweight="bold")
    save(fig, "examples_table.png", figdir)


def main() -> None:
    cfg = load_config()
    res, figdir = path(cfg, "results_dir"), path(cfg, "figures_dir")
    intents = list(cfg["intents"])
    print("Grafiken:")
    fig_f1(res, figdir)
    fig_div_real(res, figdir)
    fig_fidelity(res, intents, figdir)
    fig_confusion(res, figdir)
    examples(cfg, res, figdir)
    fig_umap(cfg, figdir)


if __name__ == "__main__":
    main()
