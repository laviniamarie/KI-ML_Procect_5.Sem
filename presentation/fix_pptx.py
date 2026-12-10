"""Repariert XML-Fehler in der .pptx, die PowerPoint (nicht aber LibreOffice) zum „Reparieren“ zwingen.

1. Mehrere <a:pPr> in einem Absatz (entsteht durch pptxgenjs bei mehreren Läufen pro Absatz):
   nur das erste behalten, und zwar als erstes Kind des Absatzes.
2. Doppelte Shape-IDs auf einer Folie (entstehen beim Kopieren von Shapes): neu durchnummerieren.
3. <a:endParaRPr> muss das letzte Kind eines Absatzes sein.

Aufruf: python presentation/fix_pptx.py [datei.pptx]   (Standard: Praesentation_synthetische_Textdaten.pptx)
Danach --check zeigt, ob noch Probleme übrig sind.
"""
import sys
from collections import Counter
from pathlib import Path

from pptx import Presentation

A = "{http://schemas.openxmlformats.org/drawingml/2006/main}"


def problems(prs):
    out = []
    for i, s in enumerate(prs.slides, 1):
        trees = [s.shapes._spTree]
        if s.has_notes_slide:
            trees.append(s.notes_slide.shapes._spTree)
        for t in trees:
            ids = [e.get("id") for e in t.iter() if e.tag.endswith("}cNvPr")]
            dup = [k for k, v in Counter(ids).items() if v > 1]
            if dup:
                out.append(f"Folie {i}: doppelte IDs {dup}")
            for p in t.iter(A + "p"):
                pprs = p.findall(A + "pPr")
                if len(pprs) > 1 or (pprs and p[0] is not pprs[0]):
                    out.append(f"Folie {i}: pPr falsch")
                end = p.find(A + "endParaRPr")
                if end is not None and p[-1] is not end:
                    out.append(f"Folie {i}: endParaRPr nicht am Ende")
    return out


def fix(prs):
    for s in prs.slides:
        trees = [s.shapes._spTree]
        if s.has_notes_slide:
            trees.append(s.notes_slide.shapes._spTree)
        for t in trees:
            for p in t.iter(A + "p"):
                pprs = p.findall(A + "pPr")
                for extra in pprs[1:]:
                    p.remove(extra)
                if pprs and p[0] is not pprs[0]:
                    p.remove(pprs[0])
                    p.insert(0, pprs[0])
                end = p.find(A + "endParaRPr")
                if end is not None and p[-1] is not end:
                    p.remove(end)
                    p.append(end)
            cnv = [e for e in t.iter() if e.tag.endswith("}cNvPr")]
            seen, nxt = set(), max(int(e.get("id")) for e in cnv) + 1
            for e in cnv:
                if e.get("id") in seen:
                    e.set("id", str(nxt))
                    nxt += 1
                seen.add(e.get("id"))


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    f = Path(args[0]) if args else Path(__file__).with_name("Praesentation_synthetische_Textdaten.pptx")
    prs = Presentation(f)
    if "--check" not in sys.argv:
        fix(prs)
        prs.save(f)
    rest = problems(Presentation(f))
    print("\n".join(rest) if rest else f"ok: {f.name} ohne bekannte XML-Fehler")
