"""Robustes Parsen der LLM-Ausgaben in einzelne Saetze.

Wird lokal (02_parse_synthetic.py) genutzt UND per build_colab_notebook.py
woertlich ins Colab-Notebook eingebettet (keine Imports ausser re hier!).
Erkannte Formate pro Eintrag:  "1. Text" | "1) Text" | "1: Text" | "1" (Nummer allein, Text in Folgezeile) | "- Text"
Folgezeilen ohne neue Nummer werden an den aktuellen Eintrag angehaengt.
"""
import re

_NUM_ONLY = re.compile(r"^\**(\d{1,2})\s*[.):]?\**\s*$")
_NUM_TEXT = re.compile(r"^\**(\d{1,2})\s*[.):]\**\s+(.+)$")
_BULLET = re.compile(r"^[-*•]\s+(.+)$")
_END_PUNCT = tuple(".?!)\"'”")


def parse_items(raw, n):
    """Gibt die ersten n erkannten Eintraege als Liste von Strings zurueck."""
    items, cur = [], None
    for line in str(raw).splitlines():
        s = line.strip()
        if not s:
            continue
        m_only, m_text, m_bul = _NUM_ONLY.match(s), _NUM_TEXT.match(s), _BULLET.match(s)
        if m_only or m_text or m_bul:
            if cur is not None:
                items.append(cur)
            cur = (m_text.group(2) if m_text else m_bul.group(1) if m_bul else "")
        elif cur is not None:
            cur = (cur + " " + s).strip()
    if cur is not None:
        items.append(cur)
    items = [t.strip().strip('"“”').strip() for t in items]
    items = [t for t in items if t]
    return items[:n]
