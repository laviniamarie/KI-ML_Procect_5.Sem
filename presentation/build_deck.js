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
const SECTIONS = ["Einleitung", "Experiment 1", "Iteration 2", "Selbstkritik", "Fazit"];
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
};
function img(slide, file, x, y, maxW, maxH, alt, align = "left") {
  const [pw, ph] = SIZES[file];
  let w = maxW, h = (maxW * ph) / pw;
  if (h > maxH) { h = maxH; w = (maxH * pw) / ph; }
  const xx = align === "center" ? x + (maxW - w) / 2 : x;
  slide.addImage({ path: FIG(file), x: xx, y, w, h, altText: alt, objectName: file });
  return { x: xx, y, w, h };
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
  s.addText("[Name] · Vertiefung KI und ML · DHBW [Kurs] · [Datum]", { x: 0.8, y: 6.2, w: 11.7, h: 0.4, fontSize: 16, color: "CADCFC", margin: 0, isTextBox: true, objectName: "Autorin Kurs Datum" });
  s.addNotes(
    "[0:15] Begrüßung. Titel vorlesen.\n" +
    "Ich zeige ein eigenes Experiment: Ein Sprachmodell erzeugt Trainingsdaten für einen Klassifikator – und ich prüfe, ob die Art der Generierung einen Unterschied macht."
  );
}

// Folie 2: Problem
{
  const s = content("Das Problem: Zu wenig echte Trainingsdaten", "Einleitung", "Einleitung");
  // Bild: Kundenfrage -> Intent
  card(s, 0.6, 1.85, 5.4, 1.35, "Kundenfrage", "FFFFFF");
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 1.85, w: 5.4, h: 1.35, rectRadius: 0.1, fill: { color: "FFFFFF" }, line: { color: V.echt, width: 2 }, objectName: "Kundenfrage Rahmen" });
  s.addText([
    { text: "Kundin im Chat", options: { fontSize: 12, color: MUTED, breakLine: true } },
    { text: "„Where is my new card? I have been waiting a week!“", options: { fontSize: 18, italic: true, color: C.text1 } },
  ], { x: 0.85, y: 1.95, w: 5.0, h: 1.15, margin: 0, valign: "middle", isTextBox: true, objectName: "Kundenfrage Text" });
  s.addShape(pres.shapes.RIGHT_ARROW, { x: 6.2, y: 2.3, w: 0.9, h: 0.45, fill: { color: THEME.colors.dk2 }, line: { color: THEME.colors.dk2 }, objectName: "Pfeil" });
  s.addText("Klassifikator", { x: 6.0, y: 2.8, w: 1.3, h: 0.3, fontSize: 11, color: MUTED, align: "center", margin: 0, isTextBox: true, objectName: "Pfeil Text" });
  s.addText([
    { text: "Intent (Kategorie)", options: { fontSize: 12, color: "CADCFC", breakLine: true } },
    { text: "card_arrival", options: { fontSize: 22, bold: true, color: "FFFFFF" } },
  ], { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: 7.3, y: 1.85, w: 3.4, h: 1.35, fill: { color: THEME.colors.dk2 }, margin: 14, valign: "middle", objectName: "Intent" });

  // Drei Gedanken
  const cols = [
    { h: "Gelabelte echte Anfragen sind knapp", t: "teuer zu beschriften, oft aus Datenschutzgründen nicht nutzbar" },
    { h: "Naheliegende Idee: ein LLM erzeugt sie", t: "synthetische Trainingsdaten sind ein aktueller Trend (Long et al., 2024)" },
    { h: "Bekanntes Risiko: Eintönigkeit", t: "LLM-Texte ähneln sich – Daten können „verarmen“ (Shumailov et al., 2024). Also gezielt Vielfalt fordern?" },
  ];
  cols.forEach((c, i) => {
    const x = 0.6 + i * 4.1;
    card(s, x, 3.65, 3.85, 1.85, `Gedanke ${i + 1}`);
    s.addText([
      { text: c.h, options: { bold: true, fontSize: 16, color: C.text2, breakLine: true } },
      { text: c.t, options: { fontSize: 14, color: C.text1 } },
    ], { x: x + 0.25, y: 3.8, w: 3.35, h: 1.55, margin: 0, valign: "top", paraSpaceAfter: 6, isTextBox: true, objectName: `Gedanke ${i + 1} Text` });
  });
  // Platzhalter Praxisbezug
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 5.8, w: 12.1, h: 0.75, rectRadius: 0.1, fill: { color: "FFF6E0" }, line: { color: V.naivB, width: 1.5, dashType: "dash" }, objectName: "Praxisbezug Rahmen" });
  s.addText("Praxisbezug: [1 Satz zum eigenen Unternehmen – z. B. Tickets/E-Mails automatisch zuordnen, wenig gelabelte Daten]", { x: 0.85, y: 5.85, w: 11.6, h: 0.65, fontSize: 15, color: C.text1, margin: 0, valign: "middle", isTextBox: true, objectName: "Praxisbezug Text" });
  s.addNotes(
    "[0:45] Szenario: Ein Bank-Chatbot soll Kundenanfragen der richtigen Kategorie, dem Intent, zuordnen. Beispiel auf der Folie: echte Anfrage aus Banking77 → card_arrival.\n" +
    "Problem: Gelabelte echte Anfragen sind teuer und knapp, oft auch aus Datenschutzgründen.\n" +
    "Idee: Ein LLM soll Trainingsdaten erzeugen – das ist gerade ein großer Trend (Übersicht: Long et al., 2024).\n" +
    "Bekannt ist aber: LLM-Texte sind oft eintönig; wer Modelle immer wieder auf generierten Daten trainiert, verliert die Vielfalt der echten Verteilung (Shumailov et al., Nature 2024). Daher die naheliegende Idee: gezielt Vielfalt fordern.\n" +
    "PRAXISBEZUG: Hier 1 Satz zum eigenen dualen Unternehmen einfügen (Platzhalter auf der Folie)."
  );
}

// Folie 3: Forschungsfrage, Hypothese, Aufbau
{
  const s = content("Forschungsfrage, Hypothese und Aufbau", "Einleitung", "Einleitung");
  s.addText([
    { text: "FORSCHUNGSFRAGE", options: { fontSize: 12, bold: true, color: "CADCFC", charSpacing: 1, breakLine: true } },
    { text: "Wie beeinflusst die Art der LLM-Generierung den Nutzen synthetischer Textdaten für die Textklassifikation?", options: { fontFace: THEME.headFontFace, fontSize: 20, bold: true, color: "FFFFFF" } },
  ], { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: 0.6, y: 1.55, w: 12.1, h: 1.12, fill: { color: THEME.colors.dk2 }, valign: "middle", margin: [6, 20, 6, 20], objectName: "Forschungsfrage" });
  s.addText([
    { text: "Hypothese (Startpunkt): ", options: { bold: true, color: C.text2 } },
    { text: "Vielfältigere synthetische Daten führen zu einem besseren Klassifikator." },
  ], { x: 0.6, y: 2.78, w: 12.1, h: 0.4, fontSize: 17, margin: 0, isTextBox: true, objectName: "Hypothese" });

  // Pipeline
  const steps = [
    ["LLM", "Qwen2.5-3B (Colab)"],
    ["Synthetische Sätze", "50 pro Intent"],
    ["Bereinigen", "Duplikate, Platzhalter, Testsatz-Kopien raus"],
    ["Klassifikator trainieren", "TF-IDF + log. Regression"],
    ["Test auf 200 ECHTEN Anfragen", "Macro-F1"],
  ];
  const bw = 2.15, gap = 0.34, y = 3.38;
  steps.forEach(([a, b], i) => {
    const x = 0.6 + i * (bw + gap);
    const last = i === steps.length - 1;
    s.addText([
      { text: a, options: { bold: true, fontSize: 14, breakLine: true, color: last ? "FFFFFF" : C.text2 } },
      { text: b, options: { fontSize: 11, color: last ? "E6F0FC" : MUTED } },
    ], { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x, y, w: bw, h: 0.9, fill: { color: last ? V.echt : THEME.colors.lt2 }, align: "center", valign: "middle", margin: 4, objectName: `Pipeline ${i + 1}` });
    if (!last) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + bw + 0.05, y: y + 0.3, w: gap - 0.1, h: 0.3, fill: { color: MUTED }, line: { color: MUTED }, objectName: `Pipeline Pfeil ${i + 1}` });
  });

  // drei Spalten: Art der Generierung / Nutzen / Daten und Fairness
  const cols = [
    { h: "„Art der Generierung“ = verglichene Varianten", items: [
      { text: "naiver Prompt", options: { color: V.naiv, bold: true } },
      { text: "Vielfalts-Prompt", options: { color: V.divers, bold: true } },
      { text: "beide + 3 echte Beispiele im Prompt (Few-Shot)", options: { color: "B07A00", bold: true } },
      { text: "Paraphrase echter Sätze", options: { color: V.para, bold: true } },
    ] },
    { h: "„Nutzen“ = Macro-F1 auf echten Testdaten", items: ["Trefferqualität 0–1, jede Kategorie zählt gleich", "ergänzend Datenqualität: Vielfalt, Nähe zu echten Daten, Label-Treue"] },
    { h: "Daten und fairer Vergleich", items: ["Banking77: echte Bankkunden-Anfragen, 5 Intents, darunter ein ähnliches Paar (card_arrival / card_delivery_estimate)", "konstant: Generator, Menge, Bereinigung, Klassifikator · 5 Seeds + 95-%-KI"] },
  ];
  cols.forEach((c, i) => {
    const x = 0.6 + i * 4.1;
    card(s, x, 4.48, 3.85, 2.17, `Aufbau ${i + 1}`);
    s.addText([{ text: c.h, options: { bold: true, fontSize: 15, color: C.text2, breakLine: true, paraSpaceAfter: 6 } }, ...bullets(c.items, { fontSize: 13, paraSpaceAfter: 4 })],
      { x: x + 0.2, y: 4.58, w: 3.45, h: 1.97, margin: 0, valign: "top", color: C.text1, isTextBox: true, objectName: `Aufbau ${i + 1} Text` });
  });
  s.addNotes(
    "[1:15] Forschungsfrage – zugleich mein Titel: Wie beeinflusst die Art der LLM-Generierung den Nutzen synthetischer Textdaten für die Textklassifikation?\n" +
    "Startpunkt war eine Hypothese: Vielfältigere synthetische Daten führen zu einem besseren Klassifikator. Das teste ich zuerst (naiv vs. Vielfalts-Prompt).\n" +
    "„Art der Generierung“ heißt konkret: naiver Prompt, Vielfalts-Prompt, beide jeweils mit echten Beispielen im Prompt (Few-Shot) und Paraphrase echter Sätze. Die drei letzten kommen in Iteration 2 dazu.\n" +
    "„Nutzen“ heißt: Macro-F1 eines Klassifikators auf echten Testdaten – Trefferqualität zwischen 0 und 1, jede Kategorie zählt gleich. Ergänzend messe ich die Datenqualität: Vielfalt, Nähe zu echten Daten, Label-Treue.\n" +
    "Pipeline: Qwen2.5-3B in Google Colab erzeugt Sätze, ich bereinige sie, trainiere einen Klassifikator und teste NUR auf 200 echten Anfragen, 40 pro Intent.\n" +
    "Kernsatz: „Trainiert wird auf synthetischen Daten, geprüft wird nur auf echten. Nur das zählt in der Praxis.“\n" +
    "Daten: Banking77 (Casanueva et al., 2020), rund 13.000 echte Bankkunden-Anfragen mit 77 Intents. Ich nutze 5, darunter ein bewusst ähnliches Paar.\n" +
    "Fairness: Generator, Menge (50 Sätze pro Intent), Bereinigung und Klassifikator sind konstant. Alles mit 5 Seeds wiederholt, plus Bootstrap-Konfidenzintervalle."
  );
}

// =====================================================================
// EXPERIMENT 1
// =====================================================================
pres.addSection({ title: "Experiment 1" });

// Folie 4: Zwei Prompts
{
  const s = content("Zwei Prompts, zwei Arten von Daten", "Experiment 1", "Experiment 1");
  const pc = [
    { name: "Naiver Prompt", color: V.naiv, t: "„Schreibe 5 Kundenanfragen zu Intent X.“", stat: "36 %", sl: "beginnen mit „Hi / Hello / Dear“" },
    { name: "Vielfalts-Prompt", color: V.divers, t: "dazu pro Aufruf zufällig: Persona, Stil, Länge", stat: "≈ 2×", sl: "so lang wie echte Anfragen" },
  ];
  pc.forEach((p, i) => {
    const y = 1.75 + i * 2.55;
    card(s, 0.6, y, 4.3, 2.3, p.name);
    s.addShape(pres.shapes.OVAL, { x: 0.85, y: y + 0.27, w: 0.26, h: 0.26, fill: { color: p.color }, line: { color: p.color }, objectName: p.name + " Farbe" });
    s.addText(p.name, { x: 1.25, y: y + 0.18, w: 3.4, h: 0.45, fontSize: 18, bold: true, color: C.text2, margin: 0, isTextBox: true, objectName: p.name + " Titel" });
    s.addText(p.t, { x: 0.85, y: y + 0.65, w: 3.85, h: 0.7, fontSize: 14, color: C.text1, margin: 0, valign: "top", isTextBox: true, objectName: p.name + " Text" });
    s.addText([
      { text: p.stat + " ", options: { fontFace: THEME.headFontFace, fontSize: 26, bold: true, color: p.color } },
      { text: p.sl, options: { fontSize: 13, color: C.text1 } },
    ], { x: 0.85, y: y + 1.4, w: 3.85, h: 0.75, margin: 0, valign: "middle", isTextBox: true, objectName: p.name + " Kennzahl" });
  });
  img(s, "examples_table.png", 5.2, 1.75, 7.5, 4.85, "Je drei Beispielsätze für den Intent lost_or_stolen_card: echt, naiv generiert, divers generiert");
  caption(s, "Quelle: results/examples.md, duplicate_rates.csv, intrinsic_metrics.csv", 5.2, 6.62, 7.5);
  s.addNotes(
    "[0:45] Zwei Prompts, sonst alles gleich. Der naive Prompt: „Schreibe 5 Kundenanfragen zu diesem Thema.“ Der Vielfalts-Prompt bekommt zusätzlich pro Aufruf eine zufällige Persona, einen Stil und eine Länge – z. B. „ältere Person, nicht technikaffin, mit Tippfehlern“.\n" +
    "Rechts Beispiele für den Intent lost_or_stolen_card (Kundensätze bleiben englisch, das sind Originaldaten).\n" +
    "Naiv klingt eintönig: 36 % der Rohsätze beginnen mit „Hi“, „Hello“ oder „Dear“.\n" +
    "Divers ist abwechslungsreich, aber teils künstlich – Persona-Geschichten – und etwa doppelt so lang wie echte Anfragen (20,3 vs. 10,6 Wörter)."
  );
}

// Folie 5: Vielfältiger, aber nicht nützlicher
{
  const s = content("Vielfältiger, aber nicht nützlicher", "Experiment 1", "Experiment 1");
  img(s, "f1_bars.png", 0.6, 1.65, 6.9, 5.0, "Balkendiagramm Macro-F1 (Mittel über 5 Seeds): echt 10 pro Intent 0,82; echt 50 pro Intent 0,92; synthetisch naiv 0,77; synthetisch divers 0,79");
  const x = 7.85, w = 4.85;
  card(s, x, 1.65, w, 1.55, "Vielfalt");
  s.addText([
    { text: "Vielfalt ↑ ", options: { bold: true, color: C.text2, fontSize: 15 } },
    { text: "(1 − Ähnlichkeit im Intent)", options: { color: MUTED, fontSize: 12, breakLine: true } },
    { text: "divers 0,44", options: { bold: true, color: V.divers, fontSize: 18 } },
    { text: "  >  echt 0,40  >  ", options: { fontSize: 16 } },
    { text: "naiv 0,27", options: { bold: true, color: V.naiv, fontSize: 18 } },
  ], { x: x + 0.25, y: 1.75, w: w - 0.5, h: 1.35, margin: 0, valign: "middle", color: C.text1, isTextBox: true, objectName: "Vielfalt Text" });
  card(s, x, 3.35, w, 1.55, "Naehe");
  s.addText([
    { text: "Nähe zu echten Daten ↑", options: { bold: true, color: C.text2, fontSize: 15, breakLine: true } },
    { text: "echt 0,77  >  ", options: { fontSize: 16 } },
    { text: "naiv 0,70", options: { bold: true, color: V.naiv, fontSize: 18 } },
    { text: "  >  ", options: { fontSize: 16 } },
    { text: "divers 0,64", options: { bold: true, color: V.divers, fontSize: 18 } },
  ], { x: x + 0.25, y: 3.45, w: w - 0.5, h: 1.35, margin: 0, valign: "middle", color: C.text1, isTextBox: true, objectName: "Naehe Text" });
  card(s, x, 5.05, w, 1.6, "Botschaft");
  s.addText(bullets([
    "divers nur +0,02 vor naiv – nicht gesichert (KI [−0,03; +0,08])",
    "250 synthetische Sätze < 50 echte",
  ], { fontSize: 15 }), { x: x + 0.25, y: 5.15, w: w - 0.5, h: 1.4, margin: 0, valign: "middle", color: C.text1, isTextBox: true, objectName: "Botschaft Text" });
  caption(s, "TF-IDF + log. Regression · Mittel über 5 Seeds · Quelle: downstream_f1.csv, downstream_diff.json, intrinsic_metrics.csv", 0.6, 6.7, 12.1);
  s.addNotes(
    "[1:15] Links der Nutzen, rechts die Datenqualität.\n" +
    "Der Vielfalts-Prompt wirkt: Seine Daten sind am vielfältigsten (0,44), sogar vielfältiger als echte (0,40); naiv ist sehr gleichförmig (0,27).\n" +
    "Aber: Divers liegt am weitesten weg vom typischen echten Satz (Nähe 0,64 vs. 0,70 naiv und 0,77 echt).\n" +
    "Nutzen (Macro-F1, Mittel über 5 Seeds): echt 50/Intent 0,92, echt 10/Intent 0,82, divers 0,79, naiv 0,77.\n" +
    "Zwei Botschaften: 1) Divers ist nur 0,02 besser als naiv – das Konfidenzintervall schließt 0 ein, also nicht gesichert. 2) 250 synthetische Sätze sind schlechter als 50 echte.\n" +
    "Kernsatz: „Für die Hypothese gibt es hier höchstens eine Tendenz – gesichert ist sie nicht. Der größere Effekt: synthetisch ist nicht gleich echt.“\n" +
    "(Falls gefragt: Seed 42 allein ergibt für echt 10/Intent 0,88; ich zeige durchgehend Seed-Mittel.)"
  );
}

// Folie 6: Warum? Intent-Paar
{
  const s = content("Warum? Das LLM verfehlt die feine Intent-Grenze", "Experiment 1", "Experiment 1");
  img(s, "label_fidelity.png", 0.6, 1.65, 7.0, 5.0, "Label-Treue je Intent für naiv und divers: card_delivery_estimate nur 16 Prozent bei beiden Prompts");
  const x = 7.95, w = 4.75;
  stat(s, x, 1.65, w, 2.0, "16 %", "der synthetischen card_delivery_estimate-Sätze passen zu ihrem Label – bei beiden Prompts", V.naiv, "Kennzahl 16");
  card(s, x, 3.8, w, 1.5, "Beispiel");
  s.addText([
    { text: "Das LLM schreibt dort „Wo bleibt meine Karte?“", options: { fontSize: 15, breakLine: true } },
    { text: "→ das ist der andere Intent (card_arrival)", options: { fontSize: 15, bold: true, color: C.text2 } },
  ], { x: x + 0.25, y: 3.9, w: w - 0.5, h: 1.3, margin: 0, valign: "middle", color: C.text1, isTextBox: true, objectName: "Beispiel Text" });
  s.addText("Vielfalt allein hilft nicht.\nWelche andere Art der Generierung hilft?", { x, y: 5.5, w, h: 1.1, fontSize: 17, italic: true, bold: true, color: C.text2, margin: 0, valign: "middle", isTextBox: true, objectName: "Ueberleitung" });
  caption(s, "Label-Treue: Prüfer (TF-IDF + LogReg auf 604 echten Trainingssätzen) ordnet den Satz seinem Intent zu · Quelle: label_fidelity.csv", 0.6, 6.7, 12.1);
  s.addNotes(
    "[0:30] Woran liegt es? Am ähnlichen Intent-Paar.\n" +
    "Label-Treue heißt: Ein Prüfer-Klassifikator, trainiert auf allen echten Trainingssätzen, ordnet den synthetischen Satz seinem vorgesehenen Intent zu.\n" +
    "Bei card_delivery_estimate passen nur 16 % – bei beiden Prompts. Das LLM schreibt dort „Wo bleibt meine Karte?“, also nach Banking77-Logik den anderen Intent.\n" +
    "Vielfalt hilft dabei nicht.\n" +
    "Überleitung zur Forschungsfrage: „Vielfalt allein hat nicht geholfen. Dem LLM fehlt der Bezug zu echten Anfragen. Welche ANDERE Art der Generierung hilft – zum Beispiel eine, die in echten Daten verankert ist?“"
  );
}

// =====================================================================
// ITERATION 2
// =====================================================================
pres.addSection({ title: "Iteration 2" });

// Folie 7: Anreichern statt ersetzen
{
  const s = content("Iteration 2: Anreichern statt Ersetzen", "Iteration 2", "Iteration 2");
  s.addText([
    { text: "Bank-Szenario: ", options: { bold: true, color: C.text2 } },
    { text: "10 echte Anfragen pro Intent + je 50 synthetische. Beispiele im Prompt nur aus diesen 10." },
  ], { x: 0.6, y: 1.55, w: 12.1, h: 0.5, fontSize: 17, margin: 0, isTextBox: true, objectName: "Szenario" });

  // 2x2-Gerüst ohne Zahlen
  const gx = 2.55, gy = 2.65, cw = 3.0, ch = 1.15, g = 0.12;
  s.addText("ohne Beispiele", { x: gx, y: gy - 0.45, w: cw, h: 0.4, fontSize: 14, bold: true, color: MUTED, align: "center", margin: 0, isTextBox: true, objectName: "Spalte 1" });
  s.addText("mit 3 echten Beispielen", { x: gx + cw + g, y: gy - 0.45, w: cw, h: 0.4, fontSize: 14, bold: true, color: MUTED, align: "center", margin: 0, isTextBox: true, objectName: "Spalte 2" });
  s.addText("Standard-Prompt", { x: 0.6, y: gy, w: 1.85, h: ch, fontSize: 14, bold: true, color: MUTED, align: "right", valign: "middle", margin: 0, isTextBox: true, objectName: "Zeile 1" });
  s.addText("Vielfalts-Prompt", { x: 0.6, y: gy + ch + g, w: 1.85, h: ch, fontSize: 14, bold: true, color: MUTED, align: "right", valign: "middle", margin: 0, isTextBox: true, objectName: "Zeile 2" });
  [["naiv", V.naiv, 0, 0], ["naiv + Beispiele", V.naivB, 1, 0], ["divers", V.divers, 0, 1], ["divers + Beispiele", V.diversB, 1, 1]].forEach(([t, c, i, j]) => {
    s.addText(t, { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: gx + i * (cw + g), y: gy + j * (ch + g), w: cw, h: ch, fill: { color: c }, color: "FFFFFF", fontSize: 20, bold: true, align: "center", valign: "middle", margin: 0, objectName: "Zelle " + t });
  });
  s.addText([
    { text: "Paraphrase", options: { fontSize: 20, bold: true, breakLine: true } },
    { text: "1 echter Satz → 5 Umformulierungen", options: { fontSize: 14 } },
  ], { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: gx, y: gy + 2 * (ch + g) + 0.05, w: 2 * cw + g, h: 0.95, fill: { color: V.para }, color: "FFFFFF", align: "center", valign: "middle", margin: 0, objectName: "Zelle Paraphrase" });

  // Vergleichsgrößen
  const x = 9.0, w = 3.7;
  card(s, x, 2.2, w, 1.35, "Vergleich nur echt");
  s.addText([{ text: "Vergleich", options: { fontSize: 12, color: MUTED, breakLine: true } }, { text: "„nur echt“ (10/Intent)", options: { fontSize: 17, bold: true, color: V.echt } }],
    { x: x + 0.25, y: 2.3, w: w - 0.5, h: 1.15, margin: 0, valign: "middle", isTextBox: true, objectName: "Vergleich nur echt Text" });
  card(s, x, 3.7, w, 1.35, "Vergleich Obergrenze");
  s.addText([{ text: "Obergrenze", options: { fontSize: 12, color: MUTED, breakLine: true } }, { text: "+ 50 weitere echte / Intent", options: { fontSize: 17, bold: true, color: "6B6B6B" } }],
    { x: x + 0.25, y: 3.8, w: w - 0.5, h: 1.15, margin: 0, valign: "middle", isTextBox: true, objectName: "Vergleich Obergrenze Text" });
  card(s, x, 5.2, w, 1.4, "Transparenz", "FFF6E0");
  s.addText("Iteration 2 wurde nach den Ergebnissen von Teil 1 entworfen – nach den Hinweisen des Dozenten.", { x: x + 0.25, y: 5.3, w: w - 0.5, h: 1.2, fontSize: 14, color: C.text1, margin: 0, valign: "middle", isTextBox: true, objectName: "Transparenz Text" });
  s.addNotes(
    "[1:00] Iteration 2 ist die logische Fortsetzung der Forschungsfrage: Vielfalt allein hat nicht geholfen – welche andere Art der Generierung hilft? Neu sind Varianten, die in echten Daten verankert sind.\n" +
    "Zugleich vom Ersetzen zum Anreichern. Realistisches Szenario: Eine Bank hat nur 10 echte Anfragen pro Intent und ergänzt sie um je 50 synthetische. Regel: Beispiele im Prompt kommen nur aus diesen 10 echten – den Rest von Banking77 „kennt“ die Bank nicht.\n" +
    "5 Varianten: ein 2×2 aus Vielfalt (Standard- vs. Vielfalts-Prompt) und echten Beispielen (keine vs. 3 echte Beispiele im Prompt). Dazu Paraphrase: Ein echter Satz wird fünfmal umformuliert.\n" +
    "Verglichen wird mit „nur echt“ (die 10 echten pro Intent) und mit der Obergrenze: 50 weitere ECHTE Sätze pro Intent.\n" +
    "Das Design folgt den Hinweisen des Dozenten: Zero-/Few-Shot, Paraphrase, Vielfalt, Mischanteile, echtes Testset.\n" +
    "Offen sagen: Iteration 2 wurde nach den Ergebnissen von Teil 1 entworfen. Jede Variante wurde aber genau einmal generiert, ohne Feinschliff am Testset."
  );
}

// Folie 8: Datenqualität
{
  const s = content("Echte Beispiele machen die Daten realistischer", "Iteration 2", "Iteration 2");
  img(s, "p2_data_quality.png", 0.6, 1.6, 8.15, 5.05, "Datenqualität der 5 Varianten: Vielfalt, Abdeckung, Label-Treue, Fast-Kopie");
  const x = 9.05, w = 3.65;
  stat(s, x, 1.6, w, 1.6, "42–48 %", "Label-Treue beim schwierigen Paar card_delivery_estimate (vorher 16 %)", V.naivB, "Kennzahl Paar");
  stat(s, x, 3.32, w, 1.6, "16–18 Wörter", "statt 20–27 ohne Beispiele (echt ≈ 11)", V.diversB, "Kennzahl Laenge");
  stat(s, x, 5.04, w, 1.6, "0,78 · 82 %", "Paraphrase: höchste Abdeckung und Label-Treue", V.para, "Kennzahl Paraphrase");
  caption(s, "Quelle: intrinsic_metrics.csv, duplicate_rates.csv · Fast-Kopie = gleiche erste 5 Wörter wie ein Beispielsatz", 0.6, 6.7, 12.1);
  s.addNotes(
    "[0:45] Zuerst die Datenqualität.\n" +
    "Mit echten Beispielen werden die Sätze kürzer, also näher an echten Anfragen: rund 16–18 statt 20–27 Wörter; echte haben etwa 11.\n" +
    "Die Abdeckung der echten Anfragen steigt: naiv 0,70 → 0,75, divers 0,74 → 0,77.\n" +
    "Das schwierige Paar wird viel häufiger richtig getroffen: card_delivery_estimate von 16 % auf 42–48 %.\n" +
    "Paraphrase hat die höchste Abdeckung (0,78) und Label-Treue (82 %).\n" +
    "Und kopiert wird kaum: 0 exakte Kopien, 1–2 % gleicher Satzanfang wie ein Beispiel."
  );
}

// Folie 9: Ergebnis TF-IDF
{
  const s = content("Mit TF-IDF: Paraphrase gewinnt?", "Iteration 2", "Iteration 2");
  img(s, "p2_f1_augment.png", 0.6, 1.6, 8.9, 5.05, "Macro-F1 bei Anreicherung, TF-IDF: nur echt 0,876; Delta naiv −0,032, divers −0,004, naiv plus Beispiele −0,014, divers plus Beispiele +0,001, Paraphrase +0,020, 50 weitere echte +0,053");
  const x = 9.75, w = 2.95;
  stat(s, x, 1.6, w, 1.55, "+0,020", "Paraphrase – besser in 5 von 5 Seeds", V.para, "Kennzahl Paraphrase");
  stat(s, x, 3.27, w, 1.55, "+0,053", "50 weitere echte – gut das 2,5-Fache", "6B6B6B", "Kennzahl echt");
  s.addText("Aber: TF-IDF vergleicht nur Wörter – Paraphrasen übernehmen sie. Hält das Ergebnis mit einem zweiten Klassifikator?", {
    shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x, y: 4.95, w, h: 1.7, fill: { color: THEME.colors.dk2 }, color: "FFFFFF", fontSize: 14, bold: true, valign: "middle", margin: 12, objectName: "Ueberleitung",
  });
  caption(s, "Δ Macro-F1 zu „nur echt“ (0,876), Mittel über 5 Seeds · Quelle: augment_f1.csv", 0.6, 6.7, 12.1);
  s.addNotes(
    "[1:15] Das Ergebnis mit dem ersten Klassifikator, TF-IDF. Ausgangspunkt „nur echt“: 0,876 Macro-F1.\n" +
    "Naiv schadet (−0,032), divers bringt praktisch nichts (−0,004), naiv + Beispiele −0,014, divers + Beispiele +0,001.\n" +
    "Paraphrase: +0,020, und zwar in 5 von 5 Wiederholungen. Wichtig: Das ist eine stabile Tendenz, aber nicht statistisch gesichert – das Konfidenzintervall schließt 0 knapp ein.\n" +
    "50 weitere echte Sätze bringen +0,053 – gut das 2,5-Fache des besten synthetischen Gewinns. Nur dieser Gewinn ist gesichert.\n" +
    "Zwischenstand für die Forschungsfrage: Frei generierte Daten (naiv, divers) helfen nicht; die Gewinne kommen aus verankerten Varianten.\n" +
    "Überleitung (wichtig): „Aber TF-IDF vergleicht nur Wörter, und Paraphrasen übernehmen die Wörter echter Sätze. Hält dieses Bild mit einem zweiten Klassifikator?“"
  );
}

// =====================================================================
// SELBSTKRITIK
// =====================================================================
pres.addSection({ title: "Selbstkritik" });

// Beleg-Tabelle: Δ Macro-F1 zu „nur 10 echte/Intent“, Seed-Mittel (augment_f1.csv / augment_f1_emb.csv)
const BELEG = [
  ["frei", "naiv", "−0,032", "−0,003"],
  ["frei", "divers", "−0,004", "−0,024"],
  ["verankert", "naiv + Beispiele", "−0,014", "+0,008"],
  ["verankert", "divers + Beispiele", "+0,001", "−0,001"],
  ["verankert", "Paraphrase", "+0,020", "−0,001"],
  ["echt", "+ 50 weitere echte", "+0,053", "+0,052"],
];
function belegTable(slide, x, y, w, fontSize, name) {
  const fills = { frei: "FDEEE6", verankert: "EEEAFC", echt: "EDEDED" };
  const val = (v, fill) => ({ text: v, options: { align: "right", bold: v.startsWith("+"), color: v.startsWith("+") ? "1B7F3B" : "B03A2E", fill: { color: fill } } });
  const rows = [[
    { text: "Generierungsart", options: { bold: true, color: "FFFFFF", fill: { color: THEME.colors.dk2 } } },
    { text: "TF-IDF", options: { bold: true, color: "FFFFFF", align: "right", fill: { color: THEME.colors.dk2 } } },
    { text: "Embeddings", options: { bold: true, color: "FFFFFF", align: "right", fill: { color: THEME.colors.dk2 } } },
  ]];
  BELEG.forEach(([g, n, a, b]) => {
    const f = fills[g];
    rows.push([
      { text: [{ text: g === "echt" ? "Vergleich: " : g + ": ", options: { color: MUTED } }, { text: n, options: { bold: true, color: C.text1 } }], options: { fill: { color: f } } },
      val(a, f), val(b, f),
    ]);
  });
  slide.addTable(rows, { x, y, w, colW: [w - 2.3, 1.05, 1.25], fontSize, rowH: 0.36, valign: "middle", border: { type: "solid", pt: 1, color: "FFFFFF" }, margin: [2, 7, 2, 7], objectName: name });
}

// Folie 10: Robustheitscheck
{
  const s = content("Robust: Frei generiert hilft nie, Gewinne nur mit Verankerung", "Selbstkritik", "Selbstkritik");
  s.addText([
    { text: "Nebenbefund: ", options: { bold: true, color: C.text2 } },
    { text: "Welche verankerte Variante gewinnt, hängt vom Klassifikator ab (TF-IDF: Paraphrase · Embeddings: naiv + Beispiele)." },
  ], { x: 0.6, y: 1.5, w: 12.1, h: 0.4, fontSize: 15, color: C.text1, margin: 0, isTextBox: true, objectName: "Nebenbefund" });
  img(s, "p2_classifier_compare.png", 0.6, 2.05, 7.2, 4.55, "Vergleich TF-IDF und Embedding-Klassifikator; Teil 2: Paraphrase-Vorteil verschwindet mit Embeddings, divers schadet, 50 weitere echte helfen bei beiden um etwa 0,05");
  const x = 8.05, w = 4.65;
  s.addText("Δ Macro-F1 zu „nur 10 echte/Intent“ (Seed-Mittel)", { x, y: 2.05, w, h: 0.3, fontSize: 12, bold: true, color: C.text2, margin: 0, isTextBox: true, objectName: "Tabelle Titel" });
  belegTable(s, x, 2.4, w, 12, "Tabelle frei vs verankert");
  // Mini-Beispiel lost vs misplaced
  card(s, x, 5.1, w, 1.5, "Mini-Beispiel");
  s.addText("„I lost my card“  vs.  „I misplaced my card“", { x: x + 0.2, y: 5.17, w: w - 0.4, h: 0.32, fontSize: 12, italic: true, color: C.text1, margin: 0, isTextBox: true, objectName: "Mini-Beispiel Saetze" });
  s.addText([{ text: "0,13 ", options: { fontFace: THEME.headFontFace, fontSize: 24, bold: true, color: MUTED, breakLine: true } }, { text: "TF-IDF: vergleicht Wörter", options: { fontSize: 12, color: C.text1 } }],
    { x: x + 0.2, y: 5.5, w: (w - 0.5) / 2, h: 1.0, margin: 0, valign: "top", isTextBox: true, objectName: "Aehnlichkeit TF-IDF" });
  s.addText([{ text: "0,88", options: { fontFace: THEME.headFontFace, fontSize: 24, bold: true, color: V.echt, breakLine: true } }, { text: "Embeddings: vergleicht Bedeutung", options: { fontSize: 12, color: C.text1 } }],
    { x: x + 0.3 + (w - 0.5) / 2, y: 5.5, w: (w - 0.5) / 2, h: 1.0, margin: 0, valign: "top", isTextBox: true, objectName: "Aehnlichkeit Embeddings" });
  caption(s, "Quelle: augment_f1.csv, augment_f1_emb.csv (seeds_mean − real_small), downstream_f1_emb.csv · Kosinus-Ähnlichkeit: TF-IDF auf 604 echten Trainingssätzen, all-MiniLM-L6-v2", 0.6, 6.7, 12.1);
  s.addNotes(
    "[1:15] Selbstkritik: Ich habe alle Auswertungen mit einem zweiten Klassifikator wiederholt.\n" +
    "TF-IDF vergleicht Wörter: „lost“ und „misplaced“ haben nichts miteinander zu tun – Ähnlichkeit 0,13. Embeddings: Ein vortrainiertes Sprachmodell (MiniLM) übersetzt jeden Satz in einen Bedeutungsvektor und weiß, dass „lost“ ≈ „misplaced“ – Ähnlichkeit 0,88. Danach dieselbe logistische Regression.\n" +
    "Die Tabelle rechts ist der Beleg für die Antwort auf die Forschungsfrage – sie gilt für BEIDE Klassifikatoren:\n" +
    "1) Frei generierte Daten (naiv, divers) helfen bei keinem Klassifikator – alle Werte ≤ 0. Divers schadet bei Embeddings sogar (−0,024).\n" +
    "2) Alle Gewinne kamen aus verankerten Varianten: bei TF-IDF Paraphrase +0,020, bei Embeddings naiv + Beispiele +0,008 (5 von 5 Seeds). Vorsicht: Nicht jede verankerte Variante hilft – naiv + Beispiele ist bei TF-IDF negativ, Paraphrase bei Embeddings ±0.\n" +
    "3) Echte Daten bringen bei beiden rund +0,05 – deutlich mehr als jede Generierungsart. Nur dieser Gewinn ist statistisch gesichert.\n" +
    "Nebenbefund: WELCHE verankerte Variante am besten ist, hängt vom Klassifikator ab. Der Nutzen synthetischer Daten ist also keine feste Eigenschaft der Daten, sondern hängt vom Modell ab. Hätte ich nur TF-IDF getestet, hätte ich fälschlich „Paraphrase ist am besten“ verkündet.\n" +
    "Erklärung: Embeddings stören sich nicht an Füllwörtern, wohl aber an inhaltlichen Ausreißern wie den Persona-Geschichten des Vielfalts-Prompts – die waren schon bei „Nähe zu echten Daten“ am schlechtesten."
  );
}

// =====================================================================
// FAZIT
// =====================================================================
pres.addSection({ title: "Fazit" });

const ANTWORT = "Nicht Vielfalt, sondern die Verankerung in echten Daten bestimmt den Nutzen. Frei generierte Daten, ob naiv oder vielfältig, helfen nicht. Mit echten Beispielen oder als Paraphrase helfen sie höchstens leicht. Mehr echte Daten bringen deutlich mehr als jede Generierungsart.";
const FRAGE = "Wie beeinflusst die Art der LLM-Generierung den Nutzen für die Textklassifikation?";

// Folie 11: Fazit
{
  const s = content("Fazit: Verankerung statt Vielfalt", "Fazit", "Fazit");
  s.addText([
    { text: "Forschungsfrage: ", options: { bold: true, color: C.text2 } },
    { text: FRAGE, options: { italic: true, color: C.text1 } },
  ], { x: 0.6, y: 1.5, w: 12.1, h: 0.4, fontSize: 16, margin: 0, isTextBox: true, objectName: "Frage" });
  s.addText([
    { text: "ANTWORT", options: { fontSize: 12, bold: true, color: "CADCFC", charSpacing: 1, breakLine: true } },
    { text: ANTWORT, options: { fontFace: THEME.headFontFace, fontSize: 17, color: "FFFFFF" } },
  ], { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: 0.6, y: 2.0, w: 12.1, h: 1.35, fill: { color: THEME.colors.dk2 }, valign: "middle", margin: [6, 20, 6, 20], objectName: "Antwort" });
  s.addText([
    { text: "Hypothese „Vielfalt → besserer Klassifikator“: nicht bestätigt. ", options: { bold: true, color: "8A4B00" } },
    { text: "Der Vielfalts-Prompt macht die Daten vielfältiger, aber nicht nützlicher.", options: { color: C.text1 } },
  ], { shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.1, x: 0.6, y: 3.5, w: 12.1, h: 0.5, fill: { color: "FFF6E0" }, fontSize: 14, valign: "middle", margin: [4, 20, 4, 20], objectName: "Hypothese" });

  // links: drei Aussagen
  card(s, 0.6, 4.15, 6.4, 2.45, "Drei Aussagen");
  s.addText([
    { text: "Gilt für beide Klassifikatoren", options: { bold: true, fontSize: 15, color: C.text2, breakLine: true, paraSpaceAfter: 6 } },
    { text: "Frei generiert (naiv, divers) hilft nie: alle Δ ≤ 0", options: { bullet: { type: "number" }, breakLine: true, paraSpaceAfter: 5 } },
    { text: "Alle Gewinne kamen aus verankerten Varianten – auch die Datenqualität steigt (Label-Treue beim ähnlichen Paar 16 % → 42–60 %)", options: { bullet: { type: "number" }, breakLine: true, paraSpaceAfter: 5 } },
    { text: "Klein gegenüber echten Daten: max. +0,020 vs. +0,05; kein synthetischer Gewinn statistisch gesichert", options: { bullet: { type: "number" } } },
  ], { x: 0.8, y: 4.25, w: 6.0, h: 2.25, fontSize: 13, color: C.text1, margin: 0, valign: "top", isTextBox: true, objectName: "Drei Aussagen Text" });
  // rechts: Praxis + Grenzen
  card(s, 7.2, 4.15, 5.5, 1.3, "Praxis", "E6F0FC");
  s.addText([
    { text: "Für die Praxis", options: { bold: true, fontSize: 15, color: C.text2, breakLine: true, paraSpaceAfter: 4 } },
    ...bullets(["Echte Anfragen sammeln; synthetische höchstens verankert als Zusatz", "Immer mit dem Ziel-Klassifikator testen"], { fontSize: 13, paraSpaceAfter: 2 }),
  ], { x: 7.4, y: 4.22, w: 5.1, h: 1.16, margin: 0, valign: "top", color: C.text1, isTextBox: true, objectName: "Praxis Text" });
  card(s, 7.2, 5.55, 5.5, 1.05, "Grenzen");
  s.addText([
    { text: "Grenzen: ", options: { bold: true, color: C.text2 } },
    { text: "200 Testsätze · ein Generator (Qwen2.5-3B), je Variante ein Lauf · Iteration 2 nach Teil 1 entworfen" },
  ], { x: 7.4, y: 5.62, w: 5.1, h: 0.91, fontSize: 13, margin: 0, valign: "middle", color: C.text1, isTextBox: true, objectName: "Grenzen Text" });
  s.addNotes(
    "[1:00] Zurück zur Forschungsfrage: Wie beeinflusst die Art der LLM-Generierung den Nutzen für die Textklassifikation?\n" +
    "Antwort: Nicht Vielfalt, sondern die Verankerung in echten Daten bestimmt den Nutzen. Frei generierte Daten, ob naiv oder vielfältig, helfen nicht. Mit echten Beispielen oder als Paraphrase helfen sie höchstens leicht. Mehr echte Daten bringen deutlich mehr als jede Generierungsart.\n" +
    "Meine Ausgangshypothese – Vielfalt führt zu einem besseren Klassifikator – ist damit nicht bestätigt: Der Vielfalts-Prompt macht die Daten vielfältiger, aber nicht nützlicher.\n" +
    "Drei Aussagen, die für beide Klassifikatoren gelten: 1) Frei generiert hilft nie, alle Werte ≤ 0. 2) Alle Gewinne kamen aus verankerten Varianten – Achtung, nicht jede verankerte Variante hilft. Auch die Datenqualität ist mit Verankerung besser, z. B. Label-Treue beim ähnlichen Paar von 16 % auf 42–60 %. 3) Der Effekt ist klein gegenüber echten Daten (+0,020 bzw. +0,008 vs. rund +0,05); gesichert ist nur der Gewinn durch echte Daten.\n" +
    "Welche verankerte Variante am besten ist, hängt vom Klassifikator ab – deshalb für die Praxis [Bank bzw. eigenes Unternehmen]: echte Anfragen sammeln, synthetische Daten höchstens als verankerten Zusatz und immer mit dem Ziel-Klassifikator testen.\n" +
    "Grenzen: kleines Testset, ein Generator, Iteration 2 nach Teil 1. Ausblick in einem Satz: größere Generatoren, das LLM direkt klassifizieren lassen oder SetFit (Tunstall et al., 2022)."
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
  s.addText("Nicht Vielfalt, sondern die Verankerung in echten Daten bestimmt den Nutzen. Frei generierte Daten helfen nicht, verankerte höchstens leicht. Mehr echte Daten bringen deutlich mehr als jede Generierungsart.", {
    x: 0.8, y: 4.6, w: 11.7, h: 1.2, fontFace: THEME.headFontFace, fontSize: 20, color: "FFFFFF", margin: 0, valign: "top", isTextBox: true, objectName: "Antwort",
  });
  s.addText("Hypothese „Vielfalt → besserer Klassifikator“: nicht bestätigt.", { x: 0.8, y: 5.95, w: 11.7, h: 0.4, fontSize: 15, italic: true, color: "F2C46B", margin: 0, isTextBox: true, objectName: "Hypothese" });
  s.addNotes(
    "Antwort auf die Forschungsfrage bleibt während der Diskussion stehen. Backup-Folien B1–B9 folgen für Nachfragen.\n\n" +
    "Vorbereitete Fragen (Auswahl, vollständig in PRESENTATION_PLAN.md, Abschnitt 9):\n" +
    "• „Ist ‚hängt vom Klassifikator ab‘ nicht eine Ausweich-Antwort auf deine Forschungsfrage?“ – Nein. Die Antwort lautet: Verankerung statt Vielfalt. Vom Klassifikator hängt nur ab, welche verankerte Variante am besten ist. Hätte ich nur TF-IDF getestet, hätte ich fälschlich ‚Paraphrase ist am besten‘ verkündet.\n" +
    "• „War deine Frage nicht eigentlich naiv vs. divers?“ – Das war meine Ausgangshypothese. Die Forschungsfrage war breiter: wie die Art der Generierung den Nutzen beeinflusst. Weil Vielfalt allein nicht half, habe ich in Iteration 2 weitere Generierungsarten getestet, nach den Hinweisen des Dozenten (Few-Shot, Paraphrase, Mischung mit echten Daten).\n" +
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
  box("Rest: 554", "„mehr echte Daten“: Teil 1 50/Intent, Teil 2 +50/Intent, Lernkurve", 3.8, 4.65, 3.4, THEME.colors.lt2, C.text1, "Rest");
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
  const s = backup("B2 · Zielkonflikt: Vielfalt vs. Nähe zu echten Daten (Teil 1)");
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
  caption(s, "Quelle: mix_ratios.csv, learning_curve.csv, augment_f1.csv (equiv_real_per_intent)", 0.6, 6.7, 12.1);
}

// B4 Filter
{
  const s = backup("B4 · Filtern mit dem real_small-Prüfer: kein einheitliches Bild");
  img(s, "p2_filter.png", 0.6, 1.6, 8.2, 5.0, "Ungefiltert gegen gefiltert, TF-IDF: Filter schadet meist");
  card(s, 9.1, 1.6, 3.6, 5.0, "Filter Erklaerung");
  s.addText(bullets([
    "Prüfer kennt nur 50 echte Sätze",
    "TF-IDF: wirft gerade die neue Information weg – schadet meist",
    "Embeddings: hilft bei naiv (+0,011) und divers (+0,034), schadet bei divers + Beispiele",
  ], { fontSize: 15, paraSpaceAfter: 10 }), { x: 9.3, y: 1.8, w: 3.2, h: 4.6, margin: 0, valign: "top", color: C.text1, isTextBox: true, objectName: "Filter Text" });
  caption(s, "Quelle: augment_f1.csv, augment_f1_emb.csv, filter_stats.csv · Effekt = gefiltert minus ungefiltert (Seed-Mittel)", 0.6, 6.7, 12.1);
}

// B5 UMAP
{
  const s = backup("B5 · Synthetische „Inseln“ neben den echten Sätzen");
  img(s, "umap.png", 0.6, 1.7, 5.9, 4.8, "UMAP Teil 1: synthetische Sätze bilden eigene Bereiche neben den echten");
  img(s, "p2_umap.png", 6.7, 1.7, 6.0, 4.8, "UMAP Teil 2: Paraphrase und Varianten mit Beispielen liegen enger an den echten Sätzen");
  caption(s, "UMAP der MiniLM-Satz-Embeddings · links Teil 1, rechts Teil 2", 0.6, 6.7, 12.1);
}

// B6 Prompts im Wortlaut
{
  const s = backup("B6 · Die Prompts im Wortlaut (configs/config.yaml)");
  const mono = { fontFace: "Courier New", fontSize: 11, color: C.text1 };
  const blocks = [
    { h: "Naiv", c: V.naiv, t: "Write {n} customer requests to a bank about the following topic: {description}\n\nWrite in English. Return only a numbered list with one request per line, nothing else." },
    { h: "Divers (zusätzlich)", c: V.divers, t: "The customer is {persona}.\nWriting style: {style}.\nLength of each request: {length}.\nMake the {n} requests clearly different from each other in wording and sentence structure, and do not start them all the same way." },
    { h: "+ Beispiele (zusätzlich)", c: V.naivB, t: "Here are some real messages that customers sent about this topic:\n{examples}\nUse them only as orientation for what real requests look like. Do not copy them; write new ones." },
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
  ]), { x: 0.6, y: 1.65, w: 12.1, colW: [3.0, 9.1], fontSize: 14, rowH: 0.62, valign: "middle", border: { type: "none" }, margin: [3, 10, 3, 10], objectName: "Glossar" });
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

// B9 Quellen
{
  const s = backup("B9 · Quellen");
  s.addText(bullets([
    "Casanueva, I., Temčinas, T., Gerz, D., Henderson, M. & Vulić, I. (2020). Efficient Intent Detection with Dual Sentence Encoders. NLP4ConvAI Workshop (ACL), 38–45. – Banking77",
    "Long, L. et al. (2024). On LLMs-Driven Synthetic Data Generation, Curation, and Evaluation: A Survey. Findings of ACL 2024, 11065–11082.",
    "Shumailov, I. et al. (2024). AI models collapse when trained on recursively generated data. Nature 631, 755–759.",
    "Reimers, N. & Gurevych, I. (2019). Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks. EMNLP-IJCNLP 2019. – Grundlage der MiniLM-Satz-Embeddings",
    "Tunstall, L. et al. (2022). Efficient Few-Shot Learning Without Prompts (SetFit). arXiv:2209.11055.",
    "Qwen Team (2024). Qwen2.5 Technical Report. arXiv:2412.15115. – Generator",
  ], { fontSize: 14, paraSpaceAfter: 12 }), { x: 0.6, y: 1.7, w: 12.1, h: 4.9, margin: 0, valign: "top", color: C.text1, isTextBox: true, objectName: "Quellen" });
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  const { applyTheme } = require(process.env.APPLY_THEME);
  await applyTheme(OUT, THEME);
  console.log("geschrieben:", OUT);
})();
