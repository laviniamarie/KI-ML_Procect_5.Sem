// Baut presentation/Praesentation_synthetische_Textdaten.pptx aus PRESENTATION_PLAN.md.
// Alle Zahlen stammen aus results/ (Seed-Mittel, siehe PRESENTATION_PLAN.md Abschnitt 5).
// Aufruf: NODE_PATH=<ordner mit pptxgenjs>/node_modules node presentation/build_deck.js
const path = require("path");
const fs = require("fs");
const pptxgen = require("pptxgenjs");

const ROOT = path.resolve(__dirname, "..");
const FIG = (f) => path.join(ROOT, "results", "figures", f);
const OUT = path.join(__dirname, "Praesentation_synthetische_Textdaten.pptx");

// Farben der Varianten = Farben der Grafiken (src/06_plots_summary.py)
const V = { echt: "257DE0", naiv: "F47230", divers: "00B894", naivB: "F2A600", diversB: "EE7FAC", para: "6A4CE2", ref: "8A8A8A" };
const THEME = {
  name: "Synthetische Textdaten",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1F2328", lt1: "FFFFFF", dk2: "1B2A41", lt2: "EEF2F7",
    accent1: V.echt, accent2: V.naiv, accent3: V.divers, accent4: V.para, accent5: V.naivB, accent6: V.diversB,
    hlink: "257DE0", folHlink: "6A4CE2",
  },
};
const MUTED = "5F6B7A"; // Bildunterschriften, Fußzeile

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
pres.title = "Qualität synthetischer Textdaten";
pres.subject = "Wie die Art der LLM-Generierung den Nutzen für Textklassifikation beeinflusst";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const W = 13.333, H = 7.5;

// ---------- Layouts ----------
pres.defineSlideMaster({
  title: "TITEL_DUNKEL",
  background: { color: THEME.colors.dk2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 1.7, w: 11.7, h: 2.1, fontFace: THEME.headFontFace, fontSize: 38, bold: true, color: C.background1, valign: "bottom", align: "left", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.8, y: 4.0, w: 11.7, h: 0.8, fontSize: 22, color: "CADCFC", italic: true, margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "INHALT",
  background: { color: THEME.colors.lt1 },
  margin: [0.5, 0.6, 0.6, 0.6],
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.62, w: 12.1, h: 0.85, fontFace: THEME.headFontFace, fontSize: 30, bold: true, color: C.text2, valign: "middle", align: "left", margin: 0 }, text: "" } },
    { text: { text: "Qualität synthetischer Textdaten · Banking77", options: { x: 0.6, y: 7.0, w: 8, h: 0.3, fontSize: 10, color: MUTED, margin: 0 } } },
  ],
  slideNumber: { x: 12.2, y: 7.0, w: 0.5, h: 0.3, fontSize: 10, color: MUTED, align: "right" },
});

// ---------- Helfer ----------
const SECTIONS = ["Einleitung", "Experiment 1", "Experiment 2", "Grenzen", "Fazit"];
function progress(slide, active) {
  // Kleine Fortschrittsanzeige oben rechts
  const w = 1.42, gap = 0.08, y = 0.22;
  let x = W - 0.6 - SECTIONS.length * w - (SECTIONS.length - 1) * gap;
  SECTIONS.forEach((s, i) => {
    const on = s === active;
    slide.addText(s, {
      shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.12, x, y, w, h: 0.28,
      fill: { color: on ? THEME.colors.dk2 : THEME.colors.lt2 }, color: on ? THEME.colors.lt1 : MUTED,
      fontSize: 10, bold: on, align: "center", valign: "middle", margin: 0, objectName: `Fortschritt ${s}`,
    });
    x += w + gap;
  });
}
function content(title, section, sectionTitle) {
  const s = pres.addSlide({ masterName: "INHALT", sectionTitle });
  s.addText(title, { placeholder: "title" });
  if (section) progress(s, section);
  return s;
}
const SIZES = {
  "examples_table.png": [1877, 1029], "f1_bars.png": [1711, 1155], "label_fidelity.png": [1734, 1255],
  "p2_classifier_compare.png": [1931, 1186], "p2_data_quality.png": [2004, 1187], "p2_f1_augment.png": [2243, 1188],
  "p2_filter.png": [2078, 1188], "p2_learning_curve.png": [2293, 1130], "p2_mix_ratios.png": [1793, 1130],
  "p2_umap.png": [1916, 1176], "umap.png": [1812, 1198], "diversity_vs_realism.png": [2046, 1198],
  // Präsentationsgrafiken mit den 4 Generierungsarten (Branch claude/zealous-volta-nmlccd, results/figures/praesentation/)
  "praesentation/p2_f1_augment.png": [2243, 1188], "praesentation/p2_data_quality.png": [2004, 1187], "praesentation/p2_classifier_compare.png": [1931, 1186],
};
function img(slide, file, x, y, maxW, maxH, alt, align = "left") {
  const [pw, ph] = SIZES[file];
  let w = maxW, h = (maxW * ph) / pw;
  if (h > maxH) { h = maxH; w = (maxH * pw) / ph; }
  const xx = align === "center" ? x + (maxW - w) / 2 : x;
  slide.addImage({ path: FIG(file), x: xx, y, w, h, altText: alt, objectName: file });
  return { x: xx, y, w, h };
}
// Dezente Markierung, welcher Klassifikator die Zahlen der Folie liefert
function clfTag(slide, text) {
  slide.addText(text, { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.12, x: W - 0.6 - 2.3, y: 0.95, w: 2.3, h: 0.32, fill: { color: "FFFFFF" }, line: { color: MUTED, width: 0.75 }, color: MUTED, fontSize: 11, align: "center", valign: "middle", margin: 0, objectName: "Klassifikator-Markierung" });
}
function card(slide, x, y, w, h, name, fill = THEME.colors.lt2) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.1, fill: { color: fill }, line: { color: fill }, objectName: name });
}
// Große Zahl + Beschriftung auf einer Karte
function stat(slide, x, y, w, h, big, label, color, name) {
  card(slide, x, y, w, h, name);
  slide.addText(big, { x: x + 0.25, y: y + 0.15, w: w - 0.5, h: 0.75, fontFace: THEME.headFontFace, fontSize: 36, bold: true, color, margin: 0, valign: "middle", isTextBox: true, objectName: name + " Zahl" });
  slide.addText(label, { x: x + 0.25, y: y + 0.92, w: w - 0.5, h: h - 1.05, fontSize: 14, color: C.text1, margin: 0, valign: "top", isTextBox: true, objectName: name + " Text" });
}
function bullets(items, base = {}) {
  return items.map((t, i) => {
    const runs = typeof t === "string" ? { text: t } : t;
    return { text: runs.text, options: { bullet: { indent: 16 }, breakLine: i < items.length - 1, paraSpaceAfter: 6, ...(runs.options || {}), ...base } };
  });
}
function caption(slide, text, x, y, w) {
  // keine Quellenangaben auf den Folien: Segmente mit "Quelle" oder Dateinamen fallen weg
  text = text.split(" · ").filter((t) => !/Quelle|\.csv|et al\./.test(t)).join(" · ");
  if (!text.trim()) return;
  slide.addText(text, { x, y, w, h: 0.3, fontSize: 11, color: MUTED, italic: true, margin: 0, isTextBox: true, objectName: "Quelle" });
}

// =====================================================================
// EINLEITUNG
// =====================================================================
pres.addSection({ title: "Einleitung" });

// Folie 1: Titel
{
  const s = pres.addSlide({ masterName: "TITEL_DUNKEL", sectionTitle: "Einleitung" });
  s.addText("Qualität synthetischer Textdaten: Wie die Art der LLM-Generierung den Nutzen für Textklassifikation beeinflusst", { placeholder: "title" });
  s.addText("Ein Experiment mit Bankkunden-Anfragen (Banking77)", { placeholder: "body" });
  s.addText("Lavinia Lauer · Vertiefung KI und ML · DHBW · 11.12.2026", { x: 0.8, y: 6.2, w: 11.7, h: 0.4, fontSize: 16, color: "CADCFC", margin: 0, isTextBox: true, objectName: "Autorin Kurs Datum" });
  s.addNotes(
    "[0:15] Begrüßung. Titel vorlesen.\n" +
    "Ich zeige ein eigenes Experiment: Ein Sprachmodell erzeugt Trainingsdaten für einen Klassifikator – und ich prüfe, ob die Art der Generierung einen Unterschied macht."
  );
}

// Folie 2: Problem
{
  const s = content("Das Problem: Zu wenig echte Trainingsdaten", "Einleitung", "Einleitung");
  // Bild: Kundenfrage -> Intent
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 1.9, w: 5.6, h: 1.45, rectRadius: 0.1, fill: { color: "FFFFFF" }, line: { color: V.echt, width: 2 }, objectName: "Kundenfrage Rahmen" });
  s.addText([
    { text: "Kundin im Chat", options: { fontSize: 12, color: MUTED, breakLine: true } },
    { text: "„Where is my new card? I have been waiting a week!“", options: { fontSize: 19, italic: true, color: C.text1 } },
  ], { x: 0.85, y: 2.0, w: 5.2, h: 1.25, margin: 0, valign: "middle", isTextBox: true, objectName: "Kundenfrage Text" });
  s.addShape(pres.shapes.RIGHT_ARROW, { x: 6.45, y: 2.4, w: 1.0, h: 0.45, fill: { color: THEME.colors.dk2 }, line: { color: THEME.colors.dk2 }, objectName: "Pfeil" });
  s.addText("Klassifikator", { x: 6.25, y: 2.9, w: 1.4, h: 0.3, fontSize: 12, color: MUTED, align: "center", margin: 0, isTextBox: true, objectName: "Pfeil Text" });
  s.addText([
    { text: "Intent (Kategorie)", options: { fontSize: 12, color: "CADCFC", breakLine: true } },
    { text: "card_arrival", options: { fontSize: 24, bold: true, color: "FFFFFF" } },
  ], { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: 7.7, y: 1.9, w: 3.6, h: 1.45, fill: { color: THEME.colors.dk2 }, margin: 14, valign: "middle", objectName: "Intent" });

  // Drei Gedanken
  const cols = [
    { h: "Echte Anfragen sind knapp", t: "teuer zu beschriften, oft aus Datenschutzgründen nicht nutzbar" },
    { h: "Idee: ein LLM erzeugt sie", t: "synthetische Trainingsdaten sind ein aktueller Trend" },
    { h: "Risiko: Eintönigkeit", t: "LLM-Texte ähneln sich stark – also gezielt Vielfalt fordern?" },
  ];
  cols.forEach((c, i) => {
    const x = 0.6 + i * 4.1;
    card(s, x, 4.0, 3.85, 1.6, `Gedanke ${i + 1}`);
    s.addText([
      { text: c.h, options: { bold: true, fontSize: 18, color: C.text2, breakLine: true } },
      { text: c.t, options: { fontSize: 15, color: C.text1 } },
    ], { x: x + 0.25, y: 4.15, w: 3.35, h: 1.35, margin: 0, valign: "top", paraSpaceAfter: 8, isTextBox: true, objectName: `Gedanke ${i + 1} Text` });
  });
  s.addNotes(
    "[0:45] Szenario: Ein Bank-Chatbot soll Kundenanfragen der richtigen Kategorie, dem Intent, zuordnen. Beispiel auf der Folie: echte Anfrage aus Banking77 → card_arrival.\n" +
    "Problem: Gelabelte echte Anfragen sind teuer und knapp, oft auch aus Datenschutzgründen.\n" +
    "Idee: Ein LLM soll Trainingsdaten erzeugen – das ist gerade ein großer Trend.\n" +
    "Bekannt ist aber: LLM-Texte sind oft eintönig. Daher die naheliegende Idee: gezielt Vielfalt fordern.\n" +
    "Optional, falls passend: 1 Satz zum eigenen dualen Unternehmen (ähnlicher Use Case, z. B. Tickets oder E-Mails zuordnen)."
  );
}

// Folie 3: Forschungsfrage, Hypothese, Aufbau
{
  const s = content("Forschungsfrage und Aufbau", "Einleitung", "Einleitung");
  s.addText([
    { text: "Wie beeinflusst die Art der LLM-Generierung den Nutzen synthetischer Textdaten für die Textklassifikation?", options: { fontFace: THEME.headFontFace, fontSize: 20, bold: true, color: "FFFFFF" } },
  ], { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: 0.6, y: 1.6, w: 12.1, h: 1.12, fill: { color: THEME.colors.dk2 }, valign: "middle", margin: [7, 29, 7, 29], objectName: "Forschungsfrage" });
  // Hypothese steht nur im Sprechtext

  // Pipeline (ohne Untertitel, nur Kernschritte)
  const steps = ["LLM erzeugt Sätze", "Bereinigen", "Klassifikator trainieren", "Test auf 200 ECHTEN Anfragen"];
  const bw = 2.75, gap = 0.37, y = 3.15;
  steps.forEach((a, i) => {
    const x = 0.6 + i * (bw + gap);
    const last = i === steps.length - 1;
    s.addText(a, { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x, y, w: bw, h: 0.75, fill: { color: THEME.colors.lt2 }, color: C.text2, fontSize: 15, bold: true, align: "center", valign: "middle", margin: 4, objectName: `Pipeline ${i + 1}` });
    if (!last) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + bw + 0.06, y: y + 0.24, w: gap - 0.12, h: 0.27, fill: { color: MUTED }, line: { color: MUTED }, objectName: `Pipeline Pfeil ${i + 1}` });
  });

  // zwei Textspalten (ohne Kartenhintergrund): Nutzen / Daten und fairer Vergleich
  const cols = [
    { h: "Nutzen = Macro-F1 auf echten Testdaten", items: ["ergänzend: Vielfalt, Nähe zu echten Daten, Label-Treue"] },
    { h: "Daten und fairer Vergleich", items: ["Banking77: echte Bankkunden-Anfragen, 5 Intents", "Klassifikator: TF-IDF + log. Regression · Gegenprobe mit zweitem Klassifikator"] },
  ];
  cols.forEach((c, i) => {
    const x = 0.6 + i * 6.15;
    s.addText([{ text: c.h, options: { bold: true, fontSize: 16, color: C.text2, breakLine: true, paraSpaceAfter: 6 } }, ...bullets(c.items, { fontSize: 15, paraSpaceAfter: 4 })],
      { x, y: 4.35, w: 5.95, h: 1.6, margin: 0, valign: "top", color: C.text1, isTextBox: true, objectName: `Aufbau ${i + 1} Text` });
  });
  s.addNotes(
    "[1:15] Forschungsfrage – zugleich mein Titel: Wie beeinflusst die Art der LLM-Generierung den Nutzen synthetischer Textdaten für die Textklassifikation?\n" +
    "Hypothese (steht nicht auf der Folie, nur sagen): „Vielfältigere synthetische Daten führen zu einem besseren Klassifikator.“ Das teste ich in Experiment 1 (Zero-Shot vs. Zero-Shot mit Vielfaltsvorgaben). In Experiment 2 kommen weitere Generierungsarten dazu.\n" +
    "Pipeline: Qwen2.5-3B in Google Colab erzeugt Sätze, ich bereinige sie (Duplikate, Platzhalter, Kopien von Testsätzen), trainiere einen Klassifikator (TF-IDF + logistische Regression) und teste NUR auf 200 echten Anfragen, 40 pro Intent.\n" +
    "Als Klassifikator nehme ich bewusst ein einfaches, durchschaubares Verfahren: TF-IDF mit logistischer Regression. Damit zeige ich alle Ergebnisse. Am Ende prüfe ich mit einem zweiten Klassifikator, ob sie halten.\n" +
    "Kernsatz: „Trainiert wird auf synthetischen Daten, geprüft wird nur auf echten. Nur das zählt in der Praxis.“\n" +
    "„Nutzen“ heißt: Macro-F1 auf echten Testdaten – also wie gut der trainierte Klassifikator echte Testdaten in die vorgesehenen Kategorien einordnet (0 bis 1, jede Kategorie zählt gleich). Ergänzend messe ich die Datenqualität: Vielfalt, Nähe zu echten Daten, Label-Treue.\n" +
    "Daten: Banking77, rund 13.000 echte Bankkunden-Anfragen mit 77 Intents. Ich nutze 5, darunter bewusst ein schwer unterscheidbares Paar – dazu gleich mehr.\n" +
    "Fairness: Generator, Menge (50 Sätze pro Intent), Bereinigung und Klassifikator sind konstant. Alles mit 5 Seeds wiederholt, plus Bootstrap-Konfidenzintervalle."
  );
}

// =====================================================================
// EXPERIMENT 1
// =====================================================================
pres.addSection({ title: "Experiment 1" });

// Folie 4: Zwei Prompts
{
  const s = content("Zwei Zero-Shot-Prompts, zwei Arten von Daten", "Experiment 1", "Experiment 1");
  const pc = [
    { name: "Zero-Shot (naiv)", color: V.naiv, t: "„Schreibe 5 Kundenanfragen zu Intent X.“", stat: "36 %", sl: "beginnen mit „Hi / Hello / Dear“" },
    { name: "Zero-Shot + Vielfalt (divers)", color: V.divers, t: "dazu pro Aufruf zufällig: Persona, Stil, Länge", stat: "≈ 2×", sl: "so lang wie echte Anfragen" },
  ];
  pc.forEach((p, i) => {
    const y = 1.75 + i * 2.55;
    card(s, 0.6, y, 4.3, 2.3, p.name);
    s.addShape(pres.shapes.OVAL, { x: 0.85, y: y + 0.27, w: 0.26, h: 0.26, fill: { color: p.color }, line: { color: p.color }, objectName: p.name + " Farbe" });
    s.addText(p.name, { x: 1.25, y: y + 0.18, w: 3.55, h: 0.45, fontSize: 17, bold: true, color: C.text2, margin: 0, isTextBox: true, objectName: p.name + " Titel" });
    s.addText(p.t, { x: 0.85, y: y + 0.65, w: 3.85, h: 0.7, fontSize: 14, color: C.text1, margin: 0, valign: "top", isTextBox: true, objectName: p.name + " Text" });
    s.addText([
      { text: p.stat + " ", options: { fontFace: THEME.headFontFace, fontSize: 26, bold: true, color: p.color } },
      { text: p.sl, options: { fontSize: 13, color: C.text1 } },
    ], { x: 0.85, y: y + 1.4, w: 3.85, h: 0.75, margin: 0, valign: "middle", isTextBox: true, objectName: p.name + " Kennzahl" });
  });
  // Beispielsätze als Text (2 je Datenart, aus results/examples.md)
  const q = (t) => ({ text: `„${t}“`, options: { italic: true, fontSize: 15, color: C.text1, bullet: { indent: 16 }, paraSpaceAfter: 3, breakLine: true } });
  const h = (t, color) => ({ text: t, options: { bold: true, fontSize: 16, color, paraSpaceBefore: 8, paraSpaceAfter: 3, breakLine: true } });
  s.addText([
    { text: "Beispielsätze für den Intent „lost_or_stolen_card“", options: { bold: true, fontSize: 18, color: C.text2, paraSpaceAfter: 6, breakLine: true } },
    h("Echt (10 pro Intent)", V.echt),
    q("My card was stolen. What do I need to do?"), q("My card is missing. Please help."),
    h("Zero-Shot (naiv)", V.naiv),
    q("Hello, I’ve reported my card missing and suspect it may have been compromised. Is it possible for you to block my card details now, while we go through the formal reporting process?"),
    q("I have misplaced my bank card. Could you please assist me in blocking it right away?"),
    h("Zero-Shot + Vielfalt (divers)", V.divers),
    q("Just found out my card was stolen. Need this done quick."),
    { ...q("I’ve had a hard time finding your website. How can I block my lost card, please?"), options: { ...q("").options, breakLine: false } },
  ], { x: 5.3, y: 1.75, w: 7.4, h: 4.85, margin: 0, valign: "top", isTextBox: true, objectName: "Beispielsaetze" });
  s.addNotes(
    "[0:45] Zwei Prompts, sonst alles gleich. Beide sind Zero-Shot: Das Modell sieht keinen einzigen echten Satz, nur das Thema. Der erste, Zero-Shot (naiv): „Schreibe 5 Kundenanfragen zu diesem Thema.“ Der zweite bekommt zusätzlich Vorgaben zur Vielfalt: pro Aufruf eine zufällige Persona, einen Stil und eine Länge – z. B. „ältere Person, nicht technikaffin, mit Tippfehlern“.\n" +
    "Rechts Beispiele für den Intent lost_or_stolen_card (Kundensätze bleiben englisch, das sind Originaldaten). In der Grafik heißen die beiden Varianten kurz „naiv“ und „divers“.\n" +
    "Zero-Shot klingt eintönig: 36 % der Rohsätze beginnen mit „Hi“, „Hello“ oder „Dear“.\n" +
    "Zero-Shot + Vielfalt ist abwechslungsreich, aber teils künstlich – Persona-Geschichten – und etwa doppelt so lang wie echte Anfragen (20,3 vs. 10,6 Wörter)."
  );
}

// Folie 5: Vielfältiger, aber nicht nützlicher
{
  const s = content("Vielfältiger, aber nicht nützlicher", "Experiment 1", "Experiment 1");
  clfTag(s, "Klassifikator: TF-IDF");
  img(s, "f1_bars.png", 0.6, 1.65, 6.9, 5.0, "Balkendiagramm Macro-F1 (Mittel über 5 Seeds): echt 10 pro Intent 0,82; echt 50 pro Intent 0,92; Zero-Shot (naiv) 0,77; Zero-Shot mit Vielfalt (divers) 0,79");
  // rechts: zwei Karten in Worten statt Kennzahlen (Zahlen stehen im Sprechtext)
  const x = 7.85, w = 4.85;
  const T = (t) => ({ text: t, options: { fontSize: 15 } });
  const B = (t, color) => ({ text: t, options: { fontSize: 15, bold: true, color } });
  const cards5 = [
    { name: "Grafik Aussage", y: 1.65, h: "Was zeigt die Grafik?", items: [
      [T("Synthetische Daten bleiben unter echten: 250 synthetische Sätze sind schlechter als 50 echte")],
      [B("+ Vielfalt", V.divers), T(" liegt nur knapp vor "), B("naiv", V.naiv), T(" – der Unterschied ist nicht gesichert")],
    ] },
    { name: "Warum", y: 4.2, h: "Warum hilft Vielfalt kaum?", items: [
      [T("Die Vorgaben wirken: Die Sätze werden abwechslungsreicher – sogar mehr als echte")],
      [T("Aber sie klingen weniger wie echte Kundenanfragen – sie entfernen sich vom echten Testset")],
    ] },
  ];
  cards5.forEach((c) => {
    card(s, x, c.y, w, 2.4, c.name);
    const runs = [{ text: c.h, options: { bold: true, fontSize: 17, color: C.text2, paraSpaceAfter: 8, breakLine: true } }];
    // pptxgenjs schreibt pro Lauf ein eigenes <a:pPr> und verliert so den Aufzählungspunkt bei
    // mehrfarbigen Punkten -> hier ein Lauf je Punkt; die farbigen Wörter („+ Vielfalt“, „naiv“)
    // wurden in der .pptx nachträglich gesetzt.
    c.items.forEach((parts, k) => {
      runs.push({ text: parts.map((r) => r.text).join(""), options: { fontSize: 15, bullet: { indent: 16 }, paraSpaceAfter: 6, breakLine: k < c.items.length - 1 } });
    });
    s.addText(runs, { x: x + 0.25, y: c.y + 0.15, w: w - 0.5, h: 2.1, margin: 0, valign: "top", color: C.text1, isTextBox: true, objectName: c.name + " Text" });
  });
  caption(s, "TF-IDF + log. Regression · Mittel über 5 Seeds · Quelle: downstream_f1.csv, downstream_diff.json, intrinsic_metrics.csv", 0.6, 6.7, 12.1);
  s.addNotes(
    "[1:15] Links der Nutzen, rechts in Worten, was die Grafik zeigt und warum (Zahlen nur hier im Sprechtext). Klassifikator auf dieser Folie: TF-IDF.\n" +
    "Die Vielfaltsvorgaben wirken: Zero-Shot + Vielfalt ist am vielfältigsten (0,44), sogar vielfältiger als echte Daten (0,40); Zero-Shot (naiv) ist sehr gleichförmig (0,27).\n" +
    "Aber: Zero-Shot + Vielfalt liegt am weitesten weg vom typischen echten Satz (Nähe 0,64 vs. 0,70 bei Zero-Shot und 0,77 bei echten Daten).\n" +
    "Nutzen (Macro-F1, Mittel über 5 Seeds): echt 50/Intent 0,92, echt 10/Intent 0,82, Zero-Shot + Vielfalt 0,79, Zero-Shot 0,77. In der Grafik heißen sie „Synth. divers“ und „Synth. naiv“.\n" +
    "Zwei Botschaften: 1) Die Vielfaltsvorgaben bringen nur +0,02 – das Konfidenzintervall schließt 0 ein, also nicht gesichert. 2) 250 synthetische Sätze sind schlechter als 50 echte.\n" +
    "Kernsatz: „Für die Hypothese gibt es hier höchstens eine Tendenz – gesichert ist sie nicht. Der größere Effekt: synthetisch ist nicht gleich echt.“\n" +
    "(Falls gefragt: Seed 42 allein ergibt für echt 10/Intent 0,88; ich zeige durchgehend Seed-Mittel.)"
  );
}

// Folie 6: Warum? Intent-Paar
{
  const s = content("Warum? Das LLM verfehlt die feine Intent-Grenze", "Experiment 1", "Experiment 1");
  img(s, "label_fidelity.png", 0.6, 1.65, 7.0, 5.0, "Label-Treue je Intent für Zero-Shot (naiv) und Zero-Shot mit Vielfalt (divers): card_delivery_estimate nur 16 Prozent bei beiden");
  const x = 7.95, w = 4.75;
  card(s, x, 1.65, w, 2.35, "Kennzahl 16");
  s.addText("16 %", { x: x + 0.25, y: 1.75, w: w - 0.5, h: 0.7, fontFace: THEME.headFontFace, fontSize: 36, bold: true, color: V.naiv, margin: 0, valign: "middle", isTextBox: true, objectName: "Kennzahl 16 Zahl" });
  s.addText([
    { text: "der card_delivery_estimate-Sätze passen zu ihrem Label – bei beiden Zero-Shot-Prompts.", options: { breakLine: true } },
    { text: "Das LLM schreibt „Wo bleibt meine Karte?“ – den anderen Intent.", options: { bold: true, color: C.text2 } },
  ], { x: x + 0.25, y: 2.5, w: w - 0.5, h: 1.4, fontSize: 14, color: C.text1, margin: 0, valign: "top", paraSpaceAfter: 6, isTextBox: true, objectName: "Kennzahl 16 Text" });
  card(s, x, 4.15, w, 1.45, "Disclaimer", "FFF6E0");
  s.addText([
    { text: "Bewusst gewählt: ", options: { bold: true, color: "8A4B00" } },
    { text: "Ein ähnliches Intent-Paar macht die Aufgabe realistisch schwer – genau solche Grenzfälle verursachen in echten Chatbots die meisten Fehler." },
  ], { x: x + 0.25, y: 4.22, w: w - 0.5, h: 1.31, fontSize: 14, color: C.text1, margin: 0, valign: "middle", isTextBox: true, objectName: "Disclaimer Text" });
  s.addText("Vielfalt allein hilft nicht.\nHilft es, wenn das Modell echte Beispiele sieht?", { x, y: 5.75, w, h: 0.85, fontSize: 17, italic: true, bold: true, color: C.text2, margin: 0, valign: "middle", isTextBox: true, objectName: "Ueberleitung" });
  s.addNotes(
    "[0:30] Woran liegt es? Am ähnlichen Intent-Paar.\n" +
    "Bewusst gewählt, als Härtetest: card_arrival heißt „Ich habe eine Karte bestellt, sie ist noch nicht da – wo ist sie?“, card_delivery_estimate heißt „Wie lange dauert die Lieferung, wann kommt sie?“. Beide drehen sich um eine Karte, die noch nicht da ist; der Unterschied ist fein. Genau solche Grenzfälle verursachen in echten Chatbots die meisten Fehler.\n" +
    "Label-Treue heißt: Ein Prüfmodell, trainiert auf allen echten Trainingssätzen, ordnet den synthetischen Satz seinem vorgesehenen Intent zu.\n" +
    "Bei card_delivery_estimate passen nur 16 % – bei beiden Zero-Shot-Prompts. Das LLM schreibt dort „Wo bleibt meine Karte?“, also nach Banking77-Logik den anderen Intent. Vielfalt hilft dabei nicht.\n" +
    "Falls gefragt: Auch in den echten Daten überschneiden sich die beiden Intents (z. B. fragen 8 von 40 echten card_arrival-Testsätzen eigentlich nach dem Zeitpunkt). Dieses Label-Rauschen habe ich bewusst nicht bereinigt, damit das Testset realistisch bleibt.\n" +
    "Überleitung: „Vielfalt allein hat nicht geholfen. Dem LLM fehlt der Bezug zu echten Anfragen. Hilft es, wenn das Modell echte Beispiele sieht?“"
  );
}

// =====================================================================
// ITERATION 2
// =====================================================================
pres.addSection({ title: "Experiment 2" });

// Folie 7: Anreichern statt ersetzen
{
  const s = content("Experiment 2: Anreichern statt Ersetzen", "Experiment 2", "Experiment 2");
  s.addText([
    { text: "Bank-Szenario: ", options: { bold: true, color: C.text2 } },
    { text: "10 echte Anfragen pro Intent + je 50 synthetische. Beispiele im Prompt nur aus diesen 10." },
  ], { x: 0.6, y: 1.55, w: 12.1, h: 0.5, fontSize: 17, margin: 0, isTextBox: true, objectName: "Szenario" });

  // Verglichene Generierungsarten (4 Zeilen)
  const arten = [
    ["Zero-Shot", "nein", "naiv", V.naiv],
    ["Zero-Shot + Vielfalt", "nein, dafür Persona / Stil / Länge", "divers", V.divers],
    ["Few-Shot", "ja, 3 echte Beispiele im Prompt", "–", V.naivB],
    ["Paraphrase", "ja, 1 echter Satz wird umformuliert", "–", V.para],
  ];
  const hdr = (t, al = "left") => ({ text: t, options: { bold: true, color: "FFFFFF", align: al, fill: { color: THEME.colors.dk2 } } });
  const rows = [[hdr("Generierungsart"), hdr("Sieht das Modell echte Sätze?"), hdr("Kurzname", "center")]];
  arten.forEach(([n, e, k, c]) => rows.push([
    { text: n, options: { bold: true, color: "FFFFFF", fill: { color: c } } },
    { text: e, options: { color: C.text1, bold: e.startsWith("ja"), fill: { color: THEME.colors.lt2 } } },
    { text: k, options: { color: MUTED, align: "center", fill: { color: THEME.colors.lt2 } } },
  ]));
  s.addText("Verglichene Generierungsarten", { x: 0.6, y: 2.2, w: 8.0, h: 0.35, fontSize: 15, bold: true, color: C.text2, margin: 0, isTextBox: true, objectName: "Tabelle Titel" });
  s.addTable(rows, { x: 0.6, y: 2.65, w: 8.0, colW: [2.6, 4.1, 1.3], fontSize: 16, rowH: 0.68, valign: "middle", border: { type: "solid", pt: 2, color: "FFFFFF" }, margin: [3, 10, 3, 10], objectName: "Tabelle Generierungsarten" });
  s.addText("Kombination Few-Shot + Vielfalt ebenfalls getestet, Ergebnis ≈ 0 → Backup", { x: 0.6, y: 6.2, w: 8.0, h: 0.35, fontSize: 12, italic: true, color: MUTED, margin: 0, isTextBox: true, objectName: "Fussnote Kombination" });

  // Vergleichsgrößen
  const x = 9.0, w = 3.7;
  card(s, x, 2.2, w, 1.35, "Vergleich nur echt");
  s.addText([{ text: "Vergleich", options: { fontSize: 12, color: MUTED, breakLine: true } }, { text: "„nur echt“ (10/Intent)", options: { fontSize: 17, bold: true, color: V.echt } }],
    { x: x + 0.25, y: 2.3, w: w - 0.5, h: 1.15, margin: 0, valign: "middle", isTextBox: true, objectName: "Vergleich nur echt Text" });
  card(s, x, 3.7, w, 1.35, "Vergleich Obergrenze");
  s.addText([{ text: "Obergrenze", options: { fontSize: 12, color: MUTED, breakLine: true } }, { text: "+ 50 weitere echte / Intent", options: { fontSize: 17, bold: true, color: "6B6B6B" } }],
    { x: x + 0.25, y: 3.8, w: w - 0.5, h: 1.15, margin: 0, valign: "middle", isTextBox: true, objectName: "Vergleich Obergrenze Text" });
  card(s, x, 5.2, w, 1.4, "Transparenz", "FFF6E0");
  s.addText("Experiment 2 wurde nach den Ergebnissen von Experiment 1 entworfen – nach den Hinweisen des Dozenten.", { x: x + 0.25, y: 5.3, w: w - 0.5, h: 1.2, fontSize: 14, color: C.text1, margin: 0, valign: "middle", isTextBox: true, objectName: "Transparenz Text" });
  s.addNotes(
    "[1:00] Experiment 2 ist die logische Fortsetzung der Forschungsfrage: Vielfalt allein hat nicht geholfen – hilft es, wenn das Modell echte Sätze sieht?\n" +
    "Zugleich vom Ersetzen zum Anreichern. Realistisches Szenario: Eine Bank hat nur 10 echte Anfragen pro Intent und ergänzt sie um je 50 synthetische. Regel: Beispiele im Prompt kommen nur aus diesen 10 echten – den Rest von Banking77 „kennt“ die Bank nicht.\n" +
    "Ich vergleiche die vier Generierungsarten aus der Aufgabenstellung: Zero-Shot, Zero-Shot mit Vielfaltsvorgaben, Few-Shot mit echten Beispielen und Paraphrase. Die beiden ersten kennen wir aus Experiment 1, neu sind die zwei, bei denen das Modell echte Sätze sieht: Few-Shot bekommt 3 echte Beispiele im Prompt, bei Paraphrase wird ein echter Satz fünfmal umformuliert.\n" +
    "Die Kombination Few-Shot + Vielfalt habe ich ebenfalls getestet; sie bringt praktisch nichts und steht im Backup.\n" +
    "Verglichen wird mit „nur echt“ (die 10 echten pro Intent) und mit der Obergrenze: 50 weitere ECHTE Sätze pro Intent.\n" +
    "Das Design folgt den Hinweisen des Dozenten: Zero-/Few-Shot, Paraphrase, Vielfaltsvorgaben, Mischanteile, echtes Testset.\n" +
    "Offen sagen: Experiment 2 wurde nach den Ergebnissen von Experiment 1 entworfen. Jede Variante wurde aber genau einmal generiert, ohne Feinschliff am Testset."
  );
}

// Folie 8: Datenqualität
{
  const s = content("Echte Beispiele machen die Daten realistischer", "Experiment 2", "Experiment 2");
  img(s, "praesentation/p2_data_quality.png", 0.6, 1.6, 8.15, 5.05, "Datenqualität der 4 Generierungsarten Zero-Shot, Zero-Shot mit Vielfalt, Few-Shot und Paraphrase: Vielfalt, Abdeckung, Label-Treue, Fast-Kopie");
  const x = 9.05, w = 3.65;
  stat(s, x, 1.6, w, 1.6, "48–60 %", "Label-Treue beim schwierigen Paar mit echten Beispielen (Zero-Shot: 16 %)", V.naivB, "Kennzahl Paar");
  stat(s, x, 3.32, w, 1.6, "17–18 Wörter", "statt 20–27 bei Zero-Shot (echt ≈ 11)", V.naivB, "Kennzahl Laenge");
  stat(s, x, 5.04, w, 1.6, "0,78 · 82 %", "Paraphrase: höchste Abdeckung und Label-Treue", V.para, "Kennzahl Paraphrase");
  caption(s, "Quelle: intrinsic_metrics.csv, duplicate_rates.csv · Fast-Kopie = gleiche erste 5 Wörter wie ein Beispielsatz", 0.6, 6.7, 12.1);
  s.addNotes(
    "[0:45] Zuerst die Datenqualität – sie hängt nicht vom Klassifikator ab.\n" +
    "Mit echten Beispielen werden die Sätze kürzer, also näher an echten Anfragen: rund 17–18 statt 20–27 Wörter bei Zero-Shot; echte haben etwa 11.\n" +
    "Die Abdeckung der echten Anfragen steigt: Zero-Shot 0,70 → Few-Shot 0,75, Paraphrase 0,78 (echt 0,86).\n" +
    "Das schwierige Paar wird viel häufiger richtig getroffen: card_delivery_estimate von 16 % bei Zero-Shot auf 48–60 % (Few-Shot 48 %, Paraphrase 60 %).\n" +
    "Paraphrase hat die höchste Abdeckung (0,78) und Label-Treue (82 %).\n" +
    "Und kopiert wird kaum: 0 exakte Kopien, rund 1 % gleicher Satzanfang wie ein echter Beispielsatz."
  );
}

// Folie 9: Ergebnis TF-IDF
{
  const s = content("Mit TF-IDF: Paraphrase gewinnt?", "Experiment 2", "Experiment 2");
  img(s, "praesentation/p2_f1_augment.png", 0.6, 1.6, 8.9, 5.05, "Macro-F1 bei Anreicherung, TF-IDF: nur echt 0,876; Delta Zero-Shot −0,032, Zero-Shot mit Vielfalt −0,004, Few-Shot −0,014, Paraphrase +0,020, 50 weitere echte +0,053");
  const x = 9.75, w = 2.95;
  stat(s, x, 1.6, w, 1.55, "+0,020", "Paraphrase – besser in 5 von 5 Seeds", V.para, "Kennzahl Paraphrase");
  stat(s, x, 3.27, w, 1.55, "+0,053", "50 weitere echte – gut das 2,5-Fache", "6B6B6B", "Kennzahl echt");
  s.addText("Aber: TF-IDF vergleicht nur Wörter – Paraphrasen übernehmen sie. Hält das Ergebnis mit einem zweiten Klassifikator?", {
    shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x, y: 4.95, w, h: 1.7, fill: { color: THEME.colors.dk2 }, color: "FFFFFF", fontSize: 14, bold: true, valign: "middle", margin: 12, objectName: "Ueberleitung",
  });
  caption(s, "Δ Macro-F1 zu „nur echt“ (0,876), Mittel über 5 Seeds · Quelle: augment_f1.csv", 0.6, 6.7, 12.1);
  s.addNotes(
    "[1:15] Das Ergebnis mit dem ersten Klassifikator, TF-IDF. Ausgangspunkt „nur echt“: 0,876 Macro-F1.\n" +
    "Die Achse beginnt bei 0,80. Die Unterschiede sehen deshalb größer aus, als sie sind – es geht um Hundertstel.\n" +
    "Zero-Shot −0,032, Zero-Shot + Vielfalt −0,004, Few-Shot −0,014.\n" +
    "Paraphrase: +0,020, und zwar in 5 von 5 Wiederholungen. Wichtig: Das ist eine stabile Tendenz, aber nicht statistisch gesichert – das Konfidenzintervall schließt 0 knapp ein.\n" +
    "50 weitere echte Sätze bringen +0,053 – gut das 2,5-Fache des besten synthetischen Gewinns. Nur dieser Gewinn ist gesichert.\n" +
    "Zwischenstand: Zero-Shot-Daten helfen nicht; der einzige stabile Gewinn kommt aus Paraphrase, also mit echten Sätzen.\n" +
    "Überleitung als geplanter Schritt: „Aber TF-IDF vergleicht nur Wörter, und Paraphrasen übernehmen die Wörter echter Sätze. Genau dafür hatte ich den zweiten Klassifikator eingeplant.“"
  );
}

// =====================================================================
// SELBSTKRITIK
// =====================================================================
pres.addSection({ title: "Grenzen" });

// Beleg-Tabelle: Δ Macro-F1 zu „nur 10 echte/Intent“, Seed-Mittel (augment_f1.csv / augment_f1_emb.csv)
const BELEG = [
  ["zs", "Zero-Shot", "−0,032", "−0,003"],
  ["zs", "Zero-Shot + Vielfalt", "−0,004", "−0,024"],
  ["bsp", "Few-Shot", "−0,014", "+0,008"],
  ["bsp", "Paraphrase", "+0,020", "−0,001"],
  ["echt", "+ 50 weitere echte", "+0,053", "+0,052"],
];
function belegTable(slide, x, y, w, fontSize, name, rowH = 0.36) {
  const fills = { zs: "FDEEE6", bsp: "EEEAFC", echt: "EDEDED" };
  const prefix = { zs: "", bsp: "mit echten Bsp.: ", echt: "Vergleich: " };
  const val = (v, fill) => ({ text: v, options: { align: "right", bold: v.startsWith("+"), color: v.startsWith("+") ? "1B7F3B" : "B03A2E", fill: { color: fill } } });
  const rows = [[
    { text: "Generierungsart", options: { bold: true, color: "FFFFFF", fill: { color: THEME.colors.dk2 } } },
    { text: "TF-IDF", options: { bold: true, color: "FFFFFF", align: "right", fill: { color: THEME.colors.dk2 } } },
    { text: "Embeddings", options: { bold: true, color: "FFFFFF", align: "right", fill: { color: THEME.colors.dk2 } } },
  ]];
  BELEG.forEach(([g, n, a, b]) => {
    const f = fills[g];
    rows.push([
      { text: [{ text: prefix[g], options: { color: MUTED } }, { text: n, options: { bold: true, color: C.text1 } }], options: { fill: { color: f } } },
      val(a, f), val(b, f),
    ]);
  });
  slide.addTable(rows, { x, y, w, colW: [w - 3.0, 1.4, 1.6], fontSize, rowH, valign: "middle", border: { type: "solid", pt: 1, color: "FFFFFF" }, margin: [2, 7, 2, 7], objectName: name });
}

// Folie 10: Robustheitscheck
{
  const s = content("Robust: Zero-Shot hilft nie, Gewinne nur mit echten Beispielen", "Grenzen", "Grenzen");
  s.addText("Δ Macro-F1 zu „nur 10 echte/Intent“ – Experiment 2, Mittel über 5 Seeds", { x: 0.6, y: 1.6, w: 7.6, h: 0.35, fontSize: 14, bold: true, color: C.text2, margin: 0, isTextBox: true, objectName: "Tabelle Titel" });
  belegTable(s, 0.6, 2.05, 7.6, 16, "Tabelle Zero-Shot vs mit echten Beispielen", 0.62);
  const x = 8.6, w = 4.1;
  card(s, x, 1.6, w, 2.15, "Zweiter Klassifikator");
  s.addText([
    { text: "Zweiter Klassifikator", options: { bold: true, fontSize: 16, color: C.text2, breakLine: true, paraSpaceAfter: 6 } },
    { text: "TF-IDF: ", options: { bold: true } }, { text: "vergleicht Wörter", options: { breakLine: true } },
    { text: "Embeddings: ", options: { bold: true } }, { text: "vergleicht Bedeutung („lost“ ≈ „misplaced“)" },
  ], { x: x + 0.25, y: 1.72, w: w - 0.5, h: 1.9, fontSize: 15, color: C.text1, margin: 0, valign: "top", isTextBox: true, objectName: "Zweiter Klassifikator Text" });
  card(s, x, 3.9, w, 1.95, "Was sich unterscheidet");
  s.addText([
    { text: "Was sich unterscheidet", options: { bold: true, fontSize: 16, color: C.text2, breakLine: true, paraSpaceAfter: 6 } },
    { text: "Nur die Rangfolge innerhalb der Varianten mit echten Beispielen: TF-IDF → Paraphrase vorn, Embeddings → Few-Shot vorn. Die Kernaussage bleibt gleich." },
  ], { x: x + 0.25, y: 4.02, w: w - 0.5, h: 1.7, fontSize: 15, color: C.text1, margin: 0, valign: "top", isTextBox: true, objectName: "Was sich unterscheidet Text" });
  s.addText([
    { text: "Weitere Grenzen: ", options: { bold: true, color: C.text2 } },
    { text: "nur 200 Testsätze · ein Generator (Qwen2.5-3B), je Variante ein Lauf · Experiment 2 nach Experiment 1 entworfen" },
  ], { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: 0.6, y: 6.05, w: 12.1, h: 0.55, fill: { color: THEME.colors.lt2 }, fontSize: 14, color: C.text1, valign: "middle", margin: [4, 16, 4, 16], objectName: "Weitere Grenzen" });
  s.addNotes(
    "[1:15] Jetzt die angekündigte Gegenprobe: Ich habe alles mit einem zweiten Klassifikator wiederholt, der Bedeutung statt Wörter vergleicht. Die Kernaussage hält.\n" +
    "TF-IDF vergleicht Wörter: „lost“ und „misplaced“ haben nichts miteinander zu tun (Ähnlichkeit 0,13). Embeddings: Ein vortrainiertes Sprachmodell (MiniLM) übersetzt jeden Satz in einen Bedeutungsvektor und weiß, dass „lost“ ≈ „misplaced“ (Ähnlichkeit 0,88). Danach dieselbe logistische Regression.\n" +
    "Die Tabelle gilt für BEIDE Klassifikatoren:\n" +
    "1) Zero-Shot (mit und ohne Vielfalt) hilft bei keinem Klassifikator – alle Werte ≤ 0.\n" +
    "2) Alle Gewinne kamen aus Varianten mit echten Beispielen: TF-IDF Paraphrase +0,020 (5/5 Seeds), Embeddings Few-Shot +0,008 (5/5). Vorsicht: Nicht jede dieser Varianten hilft – Few-Shot ist bei TF-IDF negativ, Paraphrase bei Embeddings ±0.\n" +
    "3) Echte Daten bringen bei beiden rund +0,05. Nur dieser Gewinn ist statistisch gesichert.\n" +
    "Was sich unterscheidet: nur die Rangfolge innerhalb der Varianten mit echten Beispielen. Hätte ich nur TF-IDF getestet, hätte ich fälschlich „Paraphrase ist am besten“ verkündet. Für die Praxis heißt das: immer mit dem Ziel-Klassifikator testen. (Details als Grafik: Backup B9.)\n" +
    "Weitere Grenzen: nur 200 Testsätze, d. h. kleine Unterschiede liegen im Rauschen; ein Generator, jede Variante einmal generiert; Experiment 2 wurde nach Kenntnis von Experiment 1 entworfen."
  );
}

// =====================================================================
// FAZIT
// =====================================================================
pres.addSection({ title: "Fazit" });

const ANTWORT = "Bei klar unterscheidbaren Intents liefern alle Generierungsarten brauchbare Trainingsdaten. Bei feinen Intent-Grenzen entscheidet die Art der Generierung: Mit echten Beispielen (Few-Shot, Paraphrase) halten synthetische Daten mit, Zero-Shot nicht.";
const FRAGE = "Wie beeinflusst die Art der LLM-Generierung den Nutzen für die Textklassifikation?";

// Folie 11: Fazit
{
  const s = content("Fazit: Echte Beispiele statt Vielfalt", "Fazit", "Fazit");
  s.addText([
    { text: "Forschungsfrage: ", options: { bold: true, color: C.text2 } },
    { text: FRAGE, options: { italic: true, color: C.text1 } },
  ], { x: 0.6, y: 1.55, w: 12.1, h: 0.4, fontSize: 16, margin: 0, isTextBox: true, objectName: "Frage" });
  s.addText([
    { text: "ANTWORT", options: { fontSize: 12, bold: true, color: "CADCFC", charSpacing: 1, breakLine: true } },
    { text: ANTWORT, options: { fontFace: THEME.headFontFace, fontSize: 19, color: "FFFFFF" } },
  ], { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: 0.6, y: 2.05, w: 12.1, h: 1.45, fill: { color: THEME.colors.dk2 }, valign: "middle", margin: [6, 20, 6, 20], objectName: "Antwort" });

  // drei Kennzahl-Karten
  const k = [
    { big: "≥ 0,93", color: V.divers, t: "F1 bei klaren Intents (Wechselkurs, Aufladen) – mit jeder Generierungsart" },
    { big: "48–60 %", color: V.para, t: "Label-Treue beim schwierigen Paar mit echten Beispielen (Zero-Shot: 16 %)" },
    { big: "+0,05", color: "6B6B6B", t: "durch 50 weitere echte Sätze – echte Daten bleiben der stärkste Hebel" },
  ];
  k.forEach((c, i) => {
    const x = 0.6 + i * 4.1;
    card(s, x, 3.7, 3.85, 1.75, "Kennzahl " + i);
    s.addText(c.big, { x: x + 0.25, y: 3.8, w: 3.35, h: 0.65, fontFace: THEME.headFontFace, fontSize: 30, bold: true, color: c.color, margin: 0, valign: "middle", isTextBox: true, objectName: "Kennzahl " + i + " Zahl" });
    s.addText(c.t, { x: x + 0.25, y: 4.48, w: 3.35, h: 0.9, fontSize: 14, color: C.text1, margin: 0, valign: "top", isTextBox: true, objectName: "Kennzahl " + i + " Text" });
  });
  s.addText([
    { text: "Hypothese „Vielfalt → besserer Klassifikator“: nicht bestätigt. ", options: { bold: true, color: "8A4B00" } },
    { text: "Für die Praxis: synthetische Daten mit echten Beispielen erzeugen (Few-Shot oder Paraphrase) – und mit dem Ziel-Klassifikator testen." },
  ], { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: 0.6, y: 5.65, w: 12.1, h: 0.9, fill: { color: "FFF6E0" }, fontSize: 15, color: C.text1, valign: "middle", margin: [4, 20, 4, 20], objectName: "Hypothese und Praxis" });
  s.addNotes(
    "[1:00] Zurück zur Forschungsfrage: Wie beeinflusst die Art der LLM-Generierung den Nutzen für die Textklassifikation?\n" +
    "Antwort: Bei klar unterscheidbaren Intents liefern alle Generierungsarten brauchbare Trainingsdaten. Bei feinen Intent-Grenzen entscheidet die Art der Generierung: Mit echten Beispielen (Few-Shot, Paraphrase) halten synthetische Daten mit, Zero-Shot nicht.\n" +
    "Belege: 1) Klare Intents wie Wechselkurs oder fehlgeschlagenes Aufladen erreichen mit jeder Generierungsart F1 ≥ 0,93 – sogar mit rein synthetischen Daten. 2) Beim schwierigen Paar steigt die Label-Treue mit echten Beispielen von 16 % auf 48–60 %; Zero-Shot-Daten helfen bei keinem Klassifikator (alle Δ ≤ 0), Daten mit echten Beispielen liegen etwa auf dem Niveau von „nur echt“ oder leicht darüber. 3) 50 weitere echte Sätze bringen rund +0,05 – echte Daten bleiben der stärkste Hebel, nur dieser Gewinn ist statistisch gesichert.\n" +
    "Meine Ausgangshypothese – Vielfalt führt zu einem besseren Klassifikator – ist nicht bestätigt: Die Vielfaltsvorgaben machen die Daten vielfältiger, aber nicht nützlicher. Entscheidend ist nicht Vielfalt, sondern dass das Modell echte Beispiele sieht.\n" +
    "Für die Praxis [Bank bzw. eigenes Unternehmen]: synthetische Daten mit echten Beispielen erzeugen (Few-Shot oder Paraphrase), echte Anfragen sammeln, wo möglich, und immer mit dem Klassifikator testen, der später eingesetzt wird.\n" +
    "Ausblick in einem Satz: größere Generatoren, das LLM direkt klassifizieren lassen oder Few-Shot-Verfahren wie SetFit."
  );
}

// Folie 12: Danke
{
  const s = pres.addSlide({ masterName: "TITEL_DUNKEL", sectionTitle: "Fazit" });
  s.addText("Danke – Fragen?", { placeholder: "title" });
  s.addText([
    { text: "Forschungsfrage: ", options: { bold: true, color: "CADCFC" } },
    { text: FRAGE, options: { italic: true, color: "CADCFC" } },
  ], { x: 0.8, y: 4.05, w: 11.7, h: 0.45, fontSize: 16, margin: 0, isTextBox: true, objectName: "Frage" });
  s.addText(ANTWORT, { x: 0.8, y: 4.6, w: 11.7, h: 1.25, fontFace: THEME.headFontFace, fontSize: 20, color: "FFFFFF", margin: 0, valign: "top", isTextBox: true, objectName: "Antwort" });
  s.addText("Hypothese „Vielfalt → besserer Klassifikator“: nicht bestätigt – entscheidend sind echte Beispiele.", { x: 0.8, y: 6.0, w: 11.7, h: 0.4, fontSize: 15, italic: true, color: "F2C46B", margin: 0, isTextBox: true, objectName: "Hypothese" });
  s.addNotes(
    "Antwort auf die Forschungsfrage bleibt während der Diskussion stehen. Backup-Folien B1–B9 folgen für Nachfragen.\n\n" +
    "Vorbereitete Fragen (Auswahl, vollständig in PRESENTATION_PLAN.md, Abschnitt 9):\n" +
    "• „Ist ‚hängt vom Klassifikator ab‘ nicht eine Ausweich-Antwort auf deine Forschungsfrage?“ – Nein. Die Antwort lautet: echte Beispiele statt Vielfalt. Vom Klassifikator hängt nur ab, welche Variante mit echten Beispielen am besten ist. Hätte ich nur TF-IDF getestet, hätte ich fälschlich ‚Paraphrase ist am besten‘ verkündet.\n" +
    "• „War deine Frage nicht eigentlich Zero-Shot vs. Vielfalt?“ – Das war meine Ausgangshypothese. Die Forschungsfrage war breiter: wie die Art der Generierung den Nutzen beeinflusst. Weil Vielfalt allein nicht half, habe ich in Experiment 2 weitere Generierungsarten getestet, nach den Hinweisen des Dozenten (Few-Shot, Paraphrase, Mischung mit echten Daten).\n" +
    "• „Warum ein so ähnliches Intent-Paar?“ – Bewusst als Härtetest: Solche Grenzfälle verursachen in echten Chatbots die meisten Fehler. Bei klaren Intents funktionieren alle Varianten.\n" +
    "• „Warum nicht gleich Embeddings?“ – TF-IDF ist der übliche, nachvollziehbare Ausgangspunkt bei wenig Daten. Embeddings sind die strengere Prüfung, weil sie nicht von übernommenen Wörtern profitieren – deshalb als Gegenprobe.\n" +
    "• „Welcher Klassifikator stimmt denn?“ – Beide, sie messen Verschiedenes. Wo sie übereinstimmen, bin ich sicher: Zero-Shot hilft nicht, echte Beispiele schon, echte Daten am meisten. Wo sie sich unterscheiden, geht es um ein bis zwei Hundertstel – im Rauschen.\n" +
    "• „Gilt Experiment 1 dann noch?“ – Ja, sogar deutlicher: Auch mit Embeddings ist synthetisch schlechter als echt, und Vielfalt bringt keinen Vorteil (Zero-Shot 0,85, + Vielfalt 0,80).\n" +
    "• „Warum fehlt die Kombination Few-Shot + Vielfalt?“ – Getestet, Ergebnis bei beiden Klassifikatoren praktisch null (+0,001 / −0,001); für die Übersicht im Backup.\n" +
    "• „Sind die Unterschiede signifikant?“ – Nur der Gewinn durch echte Daten. Alles andere ist eine Tendenz."
  );
}

// =====================================================================
// BACKUP
// =====================================================================
pres.addSection({ title: "Backup" });
function backup(title) {
  const s = content(title, null, "Backup");
  s.addText("BACKUP", { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.12, x: W - 0.6 - 1.42, y: 0.22, w: 1.42, h: 0.28, fill: { color: THEME.colors.lt2 }, color: MUTED, fontSize: 10, bold: true, align: "center", valign: "middle", margin: 0, objectName: "Backup Marke" });
  return s;
}

// B1 Datenaufteilung
{
  const s = backup("B1 · Datenaufteilung: kein Überlapp zwischen Training und Test");
  const box = (t, sub, x, y, w, fill, color = C.text1, name) => s.addText([{ text: t, options: { bold: true, fontSize: 15, breakLine: true } }, { text: sub, options: { fontSize: 12 } }],
    { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x, y, w, h: 1.0, fill: { color: fill }, color, align: "center", valign: "middle", margin: 6, objectName: name });
  box("Banking77", "≈ 13.000 echte Anfragen · 77 Intents · fester Train/Test-Split", 3.9, 1.65, 5.5, THEME.colors.dk2, "FFFFFF", "Banking77");
  box("Train-Split, 5 Intents", "604 echte Sätze", 1.3, 3.15, 4.6, THEME.colors.lt2, C.text1, "Train");
  box("Test-Split, 5 Intents", "200 echte Sätze (40/Intent) → NUR Bewertung", 7.4, 3.15, 4.6, V.echt, "FFFFFF", "Test");
  box("real_small", "10/Intent = 50 → „was die Bank hat“", 0.6, 4.65, 3.0, "E6F0FC", C.text1, "real_small");
  box("Rest: 554", "„mehr echte Daten“: Experiment 1: 50/Intent, Experiment 2: +50/Intent, Lernkurve", 3.8, 4.65, 3.4, THEME.colors.lt2, C.text1, "Rest");
  s.addShape(pres.shapes.LINE, { x: 3.6, y: 2.65, w: 3.05, h: 0.5, line: { color: MUTED, width: 1.5 }, flipH: true, objectName: "Linie Train" });
  s.addShape(pres.shapes.LINE, { x: 6.65, y: 2.65, w: 3.05, h: 0.5, line: { color: MUTED, width: 1.5 }, objectName: "Linie Test" });
  s.addShape(pres.shapes.LINE, { x: 2.1, y: 4.15, w: 1.5, h: 0.5, line: { color: MUTED, width: 1.5 }, flipH: true, objectName: "Linie a" });
  s.addShape(pres.shapes.LINE, { x: 3.6, y: 4.15, w: 1.9, h: 0.5, line: { color: MUTED, width: 1.5 }, objectName: "Linie b" });
  s.addText(bullets([
    "0 Überschneidungen zwischen Train und Test (geprüft, auch nach Kleinschreibung)",
    "Keine Prompt- oder Klassifikator-Einstellung am Testset getunt",
    "Prüfer für die Label-Treue: auf allen 604 Trainingssätzen – reines Messinstrument",
  ], { fontSize: 14 }), { x: 7.5, y: 4.65, w: 5.2, h: 1.9, margin: 0, valign: "top", color: C.text1, isTextBox: true, objectName: "Hinweise" });
  caption(s, "Quelle: data/real/real_train_full.csv, real_small.csv, test.csv · Casanueva et al. (2020)", 0.6, 6.7, 12.1);
}

// B2 Zielkonflikt
{
  const s = backup("B2 · Zielkonflikt: Vielfalt vs. Nähe zu echten Daten (Experiment 1)");
  img(s, "diversity_vs_realism.png", 0.6, 1.6, 12.1, 5.0, "Vielfalt gegen Abdeckung und Nähe zu echten Daten: divers am vielfältigsten, aber am weitesten vom typischen echten Satz", "center");
  caption(s, "Quelle: intrinsic_metrics.csv", 0.6, 6.7, 12.1);
}

// B3 Mischanteile + Lernkurve
{
  const s = backup("B3 · Mischanteile und Wert in echten Sätzen (nur TF-IDF)");
  img(s, "p2_mix_ratios.png", 0.6, 1.7, 5.6, 4.2, "Mischanteile 0, 10, 25, 50 synthetische Sätze pro Intent: naiv fällt, Paraphrase steigt");
  img(s, "p2_learning_curve.png", 6.4, 1.7, 6.3, 4.2, "Lernkurve nur echte Daten und Äquivalenz der synthetischen Varianten in echten Sätzen");
  s.addText("Lernkurve nur echt: 10 → 0,876 · 20 → 0,894 · 30 → 0,893 · 50 → 0,920 · 60 → 0,930.  50 Paraphrasen ≈ 23 echte/Intent, also ≈ +13 echte (nur TF-IDF).",
    { x: 0.6, y: 6.0, w: 12.1, h: 0.6, fontSize: 14, color: C.text1, margin: 0, isTextBox: true, objectName: "Lernkurve Text" });
  caption(s, "Legende alte Grafiken: naiv = Zero-Shot · divers = Zero-Shot + Vielfalt · naiv + Beispiele = Few-Shot · divers + Beispiele = Kombination Few-Shot + Vielfalt", 0.6, 6.7, 12.1);
}

// B4 Filter
{
  const s = backup("B4 · Filtern mit dem real_small-Prüfer: kein einheitliches Bild");
  img(s, "p2_filter.png", 0.6, 1.6, 8.2, 5.0, "Ungefiltert gegen gefiltert, TF-IDF: Filter schadet meist");
  card(s, 9.1, 1.6, 3.6, 5.0, "Filter Erklaerung");
  s.addText(bullets([
    "Prüfer kennt nur 50 echte Sätze",
    "TF-IDF: wirft gerade die neue Information weg – schadet meist",
    "Embeddings: hilft bei Zero-Shot (+0,011) und Zero-Shot + Vielfalt (+0,034), schadet bei der Kombination Few-Shot + Vielfalt",
  ], { fontSize: 15, paraSpaceAfter: 10 }), { x: 9.3, y: 1.8, w: 3.2, h: 4.6, margin: 0, valign: "top", color: C.text1, isTextBox: true, objectName: "Filter Text" });
  caption(s, "Legende alte Grafiken: naiv = Zero-Shot · divers = Zero-Shot + Vielfalt · naiv + Beispiele = Few-Shot · divers + Beispiele = Kombination Few-Shot + Vielfalt", 0.6, 6.7, 12.1);
}

// B5 UMAP
{
  const s = backup("B5 · Synthetische „Inseln“ neben den echten Sätzen");
  img(s, "umap.png", 0.6, 1.7, 5.9, 4.8, "UMAP Experiment 1: synthetische Sätze bilden eigene Bereiche neben den echten");
  img(s, "p2_umap.png", 6.7, 1.7, 6.0, 4.8, "UMAP Experiment 2: Paraphrase und Varianten mit Beispielen liegen enger an den echten Sätzen");
  caption(s, "UMAP der MiniLM-Satz-Embeddings · links Experiment 1, rechts Experiment 2", 0.6, 6.45, 12.1);
  caption(s, "Legende alte Grafiken: naiv = Zero-Shot · divers = Zero-Shot + Vielfalt · naiv + Beispiele = Few-Shot · divers + Beispiele = Kombination Few-Shot + Vielfalt", 0.6, 6.7, 12.1);
}

// B6 Prompts im Wortlaut
{
  const s = backup("B6 · Die Prompts im Wortlaut (configs/config.yaml)");
  const mono = { fontFace: "Courier New", fontSize: 11, color: C.text1 };
  const blocks = [
    { h: "Zero-Shot (naiv)", c: V.naiv, t: "Write {n} customer requests to a bank about the following topic: {description}\n\nWrite in English. Return only a numbered list with one request per line, nothing else." },
    { h: "+ Vielfalt (zusätzlich)", c: V.divers, t: "The customer is {persona}.\nWriting style: {style}.\nLength of each request: {length}.\nMake the {n} requests clearly different from each other in wording and sentence structure, and do not start them all the same way." },
    { h: "Few-Shot: + Beispiele (zusätzlich)", c: V.naivB, t: "Here are some real messages that customers sent about this topic:\n{examples}\nUse them only as orientation for what real requests look like. Do not copy them; write new ones." },
    { h: "Paraphrase", c: V.para, t: "Rewrite the following real customer message to a bank in {n} different ways. Keep the meaning and the intent exactly the same, but change the wording. [...]\nMessage: \"{source}\"" },
  ];
  blocks.forEach((b, i) => {
    const x = 0.6 + (i % 2) * 6.15, y = 1.6 + Math.floor(i / 2) * 2.55;
    card(s, x, y, 5.95, 2.4, "Prompt " + b.h);
    s.addShape(pres.shapes.OVAL, { x: x + 0.22, y: y + 0.2, w: 0.22, h: 0.22, fill: { color: b.c }, line: { color: b.c }, objectName: "Prompt Farbe " + b.h });
    s.addText(b.h, { x: x + 0.55, y: y + 0.12, w: 5.1, h: 0.38, fontSize: 15, bold: true, color: C.text2, margin: 0, isTextBox: true, objectName: "Prompt Titel " + b.h });
    s.addText(b.t, { x: x + 0.22, y: y + 0.55, w: 5.5, h: 1.75, margin: 0, valign: "top", isTextBox: true, objectName: "Prompt Text " + b.h, ...mono });
  });
  caption(s, "System-Prompt (alle): „You write realistic messages that customers send to the support chat of their bank.“ · Qwen2.5-3B-Instruct, Temperatur 0,9, 5 Sätze pro Aufruf", 0.6, 6.7, 12.1);
}

// B7 Statistik & Begriffe
{
  const s = backup("B7 · Statistik und Begriffe");
  const rows = [
    ["Zero-Shot", "Prompt ohne echte Beispiele – das Modell kennt nur das Thema (mit oder ohne Vielfaltsvorgaben)"],
    ["Few-Shot", "Prompt mit 3 echten Beispielsätzen als Orientierung"],
    ["Paraphrase", "ein echter Satz wird vom LLM fünfmal mit anderen Worten umformuliert"],
    ["Macro-F1", "Trefferqualität zwischen 0 und 1; jede Kategorie zählt gleich"],
    ["Seed", "Zufallsstartwert; 5 Seeds = 5 Wiederholungen mit anderer Zufallsauswahl"],
    ["Bootstrap-KI (95 %)", "schätzt die Schwankung durch das kleine Testset; enthält es 0, ist ein Unterschied nicht gesichert"],
    ["Vielfalt", "1 − mittlere Ähnlichkeit der Satz-Embeddings innerhalb eines Intents"],
    ["Nähe / Abdeckung", "Ähnlichkeit zum typischen echten Satz bzw. wie gut die Bandbreite echter Anfragen abgedeckt wird"],
    ["Label-Treue", "Anteil synthetischer Sätze, die ein Prüfer dem vorgesehenen Intent zuordnet"],
    ["TF-IDF / Embedding", "Wortzählungen (seltene Wörter zählen mehr) / Bedeutungsvektor mit 384 Zahlen (MiniLM)"],
  ];
  s.addTable(rows.map(([a, b], i) => [
    { text: a, options: { bold: true, color: C.text2, fill: { color: i % 2 ? "FFFFFF" : THEME.colors.lt2 } } },
    { text: b, options: { color: C.text1, fill: { color: i % 2 ? "FFFFFF" : THEME.colors.lt2 } } },
  ]), { x: 0.6, y: 1.65, w: 12.1, colW: [3.0, 9.1], fontSize: 13, rowH: 0.48, valign: "middle", border: { type: "none" }, margin: [3, 10, 3, 10], objectName: "Glossar" });
  caption(s, "Klassifikator: log. Regression (C = 1) auf TF-IDF (1–2-Gramme) bzw. standardisierten MiniLM-Embeddings", 0.6, 6.7, 12.1);
}

// B8 Reproduzierbarkeit
{
  const s = backup("B8 · Reproduzierbarkeit");
  s.addText("pip install -r requirements.txt\nmake real && make check && make clean && make metrics && make downstream\nmake plots && make augment && make emb && make plots2", {
    shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: 0.6, y: 1.7, w: 12.1, h: 1.6, fill: { color: THEME.colors.dk2 }, color: "FFFFFF", fontFace: "Courier New", fontSize: 15, valign: "middle", margin: 20, objectName: "Befehle",
  });
  s.addText(bullets([
    "Alles läuft auf der CPU; nur die Generierung in Google Colab (T4-GPU): notebooks/generate_synthetic_colab*.ipynb",
    "Rohausgaben des LLM in data/synthetic/, feste Seeds in configs/config.yaml",
    "Pro Intent und Variante 14 Aufrufe × 5 Sätze = 70 roh → bereinigt → 50 gezogen (250 pro Variante)",
    "Keine kostenpflichtige API: Qwen2.5-3B-Instruct, offen verfügbar",
  ], { fontSize: 16, paraSpaceAfter: 10 }), { x: 0.6, y: 3.6, w: 12.1, h: 2.9, margin: 0, valign: "top", color: C.text1, isTextBox: true, objectName: "Hinweise" });
}

// B9 Klassifikatoren im Detail
{
  const s = backup("B9 · Zweiter Klassifikator im Detail");
  img(s, "praesentation/p2_classifier_compare.png", 0.6, 1.6, 8.2, 4.75, "Zwei Klassifikatoren im Vergleich: Zero-Shot hilft bei keinem; Teil 1 Ersatz und Teil 2 Anreicherung mit Zero-Shot, Zero-Shot mit Vielfalt, Few-Shot, Paraphrase und 50 weiteren echten");
  s.addText([{ text: "Kombination Few-Shot + Vielfalt (divers + Beispiele): ", options: { bold: true, color: C.text2 } }, { text: "TF-IDF +0,001 · Embeddings −0,001 – kein Effekt" }], { x: 0.6, y: 6.4, w: 8.2, h: 0.3, fontSize: 13, color: C.text1, margin: 0, isTextBox: true, objectName: "Kombination" });
  card(s, 9.1, 1.6, 3.6, 5.0, "Mini-Beispiel");
  s.addText([
    { text: "„I lost my card“ vs. „I misplaced my card“", options: { italic: true, fontSize: 14, breakLine: true, paraSpaceAfter: 10 } },
    { text: "0,13", options: { fontFace: THEME.headFontFace, fontSize: 30, bold: true, color: MUTED, breakLine: true } },
    { text: "Ähnlichkeit mit TF-IDF (Wörter)", options: { fontSize: 14, breakLine: true, paraSpaceAfter: 12 } },
    { text: "0,88", options: { fontFace: THEME.headFontFace, fontSize: 30, bold: true, color: V.echt, breakLine: true } },
    { text: "Ähnlichkeit mit Embeddings (Bedeutung, all-MiniLM-L6-v2)", options: { fontSize: 14 } },
  ], { x: 9.3, y: 1.8, w: 3.2, h: 4.6, margin: 0, valign: "top", color: C.text1, isTextBox: true, objectName: "Mini-Beispiel Text" });
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  const { applyTheme } = require(process.env.APPLY_THEME);
  await applyTheme(OUT, THEME);
  console.log("geschrieben:", OUT);
})();
