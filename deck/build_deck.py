"""
Build MindMom_CodeRed26_Round1.pptx by filling the official CodeRed'26 template.
The template file itself is never modified (we load it and save to a new path).
All numbers: services/ml/reports, tests/redteam/RESULTS.md, docs/SOURCES.md.
"""
from copy import deepcopy
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_AUTO_SIZE
from pptx.oxml.ns import qn
from lxml import etree

import json
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # repo root
TEMPLATE = f"{ROOT}/CODERED'26 PPT Template.pptx"
OUT = f"{ROOT}/MindMom_CodeRed26_Round1.pptx"
OWNER_BACKUP = f"{ROOT}/deck/MindMom_CodeRed26_Round1.owner-backup.pptx"
SCREENSHOTS = f"{ROOT}/deck/screens"
with open(f"{ROOT}/services/ml/reports/metrics.json", encoding="utf-8") as report:
    metrics = json.load(report)
epds_only = next(row for row in metrics["ablation"] if row["model"] == "EPDS only")
all_signals = metrics["ablation"][-1]
test_mothers = metrics["cohort"]["split_mothers"]["test"]

RED = RGBColor(0xED, 0x20, 0x24)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
MUTED = RGBColor(0xB8, 0xB8, 0xC2)
PANEL = RGBColor(0x16, 0x16, 0x1B)
PANEL_LINE = RGBColor(0x3A, 0x3A, 0x44)

prs = Presentation(TEMPLATE)
S = list(prs.slides)
owner = Presentation(OWNER_BACKUP)


def shape(slide, sid):
    for sh in slide.shapes:
        if sh.shape_id == sid:
            return sh
    raise KeyError(sid)


def set_bullet(p, on: bool, level_in=0.32):
    pPr = p._p.get_or_add_pPr()
    for tag in ("a:buNone", "a:buChar", "a:buAutoNum", "a:buFont", "a:buClr"):
        for el in pPr.findall(qn(tag)):
            pPr.remove(el)
    if on:
        pPr.set("marL", str(int(Inches(level_in))))
        pPr.set("indent", str(-int(Inches(level_in))))
        buClr = etree.SubElement(pPr, qn("a:buClr"))
        etree.SubElement(buClr, qn("a:srgbClr")).set("val", "ED2024")
        buFont = etree.SubElement(pPr, qn("a:buFont"))
        buFont.set("typeface", "Arial")
        bu = etree.SubElement(pPr, qn("a:buChar"))
        bu.set("char", "•")
    else:
        pPr.set("marL", "0")
        pPr.set("indent", "0")
        etree.SubElement(pPr, qn("a:buNone"))


def fill(sh, paras, font="Arial"):
    """paras: list of (runs, opts). runs: list of (text, size, bold, color). opts: bullet, before, after"""
    tf = sh.text_frame
    tf.word_wrap = True
    tf.auto_size = MSO_AUTO_SIZE.NONE
    # remove all paragraphs, then rebuild
    txBody = tf._txBody
    for p in list(txBody.findall(qn("a:p"))):
        txBody.remove(p)
    for runs, opts in paras:
        p_el = etree.SubElement(txBody, qn("a:p"))
        from pptx.text.text import _Paragraph
        p = _Paragraph(p_el, tf)
        p.line_spacing = opts.get("line", 1.05)
        if "before" in opts:
            p.space_before = Pt(opts["before"])
        p.space_after = Pt(opts.get("after", 4))
        set_bullet(p, opts.get("bullet", False))
        for text, size, bold, color in runs:
            r = p.add_run()
            r.text = text
            r.font.name = opts.get("font", font)
            r.font.size = Pt(size)
            r.font.bold = bold
            r.font.color.rgb = color


def place(sh, x, y, w, h):
    sh.left, sh.top, sh.width, sh.height = Inches(x), Inches(y), Inches(w), Inches(h)


def panel(slide, x, y, w, h, radius=0.06):
    p = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    p.adjustments[0] = radius
    p.fill.solid()
    p.fill.fore_color.rgb = PANEL
    p.line.color.rgb = PANEL_LINE
    p.line.width = Pt(1.25)
    p.shadow.inherit = False
    p.name = "MindMom panel"
    return p


def textbox(slide, x, y, w, h, paras, name):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tb.name = name
    tb.text_frame.margin_left = tb.text_frame.margin_right = Inches(0.05)
    fill(tb, paras)
    return tb


def screenshot(slide, file, caption, x, y, w):
    h = w * 900 / 1440
    picture = slide.shapes.add_picture(f"{SCREENSHOTS}/{file}.png", Inches(x), Inches(y), Inches(w), Inches(h))
    picture.name = caption
    textbox(slide, x, y + h + 0.07, w, 0.38, [
        ([(caption, SMALL, False, MUTED)], {"after": 0}),
    ], f"{caption} caption")


def owner_value(slide_index, shape_id):
    return shape(owner.slides[slide_index], shape_id).text.partition(":")[2].strip()


# Typography (slide is 20" x 11.25": these read like 14–16 pt on a 13.3" slide)
H, LBL, BODY, SMALL = 32, 18, 21, 15
head = lambda t: ([(t, H, True, WHITE)], {"after": 10})
label = lambda t, before=12: ([(t, LBL, True, RED)], {"before": before, "after": 4})
bullet = lambda *runs: ([(t, BODY, b, c) for (t, b, c) in runs], {"bullet": True, "after": 5})
W = lambda t: (t, False, WHITE)
Wb = lambda t: (t, True, WHITE)
R = lambda t: (t, True, RED)
M = lambda t: (t, False, MUTED)

# Template header "IDEA/APPROACH DETAILS": keep text, stop it wrapping onto our content.
for slide, sid in ((S[1], 110), (S[2], 119), (S[3], 130), (S[4], 141)):
    hdr = shape(slide, sid)
    hdr.text_frame.word_wrap = False
    hdr.width = Inches(11.3)  # 61pt text is ~9.8" wide; the template box (7.04") forced a wrap

# ---------------- Slide 1: title ----------------
s = S[0]
t = shape(s, 94)
place(t, 1.54, 4.05, 11.2, 3.75)
fill(t, [
    ([("MindMom AI", 110, False, WHITE)], {"font": "Spectral", "after": 6, "line": 0.95}),
    ([("Private, multimodal postpartum depression screening that catches decline between visits, and never diagnoses.", 26, False, WHITE)], {"after": 0}),
])
for sid, lab, val, y in [(95, "Track Name & Idea Number: ", "Track 5 – Unisys · PS 10: MindMom AI", 8.13),
                         (96, "Team Name: ", owner_value(0, 96), 8.62),
                         (97, "Team Leader Name: ", owner_value(0, 97), 9.11)]:
    sh = shape(s, sid)
    place(sh, 1.54, y, 11.2, 0.5)
    fill(sh, [([(lab, 24, True, WHITE), (val, 24, False, WHITE)], {"after": 0})])
screenshot(s, "landing", "MindMom landing page", 13.0, 4.2, 6.45)

# ---------------- Slide 2: idea & use cases ----------------
s = S[1]
b = shape(s, 108)
place(b, 0.43, 1.85, 11.3, 8.9)
fill(b, [
    head("Idea & use cases"),
    label("THE PROBLEM IN INDIA", 2),
    bullet(R("About 1 in 5"), W(" mothers in India experience postpartum depression (22%; Upadhyay et al., 2017)")),
    bullet(R("84.5%"), W(" of people in India living with a mental health condition got no treatment (NMHS 2015–16)")),
    label("WHAT MINDMOM DOES"),
    bullet(W("60-second daily voice or text check-in, plus the weekly EPDS questionnaire")),
    bullet(W("Compares each mother to "), Wb("her own baseline"), W(" and flags decline to her care team between visits")),
    bullet(W("Self-harm answers or crisis words go straight to help, "), Wb("outside the AI")),
    bullet(W("Screening flags for "), Wb("human review")),
    label("USE CASES"),
    bullet(Wb("Mother: "), W("private daily check-in in English, Hindi or Kannada")),
    bullet(Wb("Clinician: "), W("live triage queue that explains why each mother was flagged")),
    bullet(Wb("ASHA worker: "), W("assisted, offline screening on a shared phone in rural areas")),
])
# demo screenshot on a dark rounded panel (right side)
px, py, pw = 12.25, 2.35, 7.35
img_w = pw - 0.3
img_h = img_w * 900 / 1440
panel(s, px, py, pw, img_h + 1.05)
s.shapes.add_picture(f"{SCREENSHOTS}/meera-day27.png", Inches(px + 0.15), Inches(py + 0.15), Inches(img_w), Inches(img_h)).name = "Meera replay at the early flag"
textbox(s, px + 0.15, py + img_h + 0.22, img_w, 0.75, [
    ([("Meera's early flag. ", SMALL, True, WHITE), ("The demo room replays 8 weeks of a synthetic persona's check-ins.", SMALL, False, MUTED)], {"after": 0}),
], "Demo caption")

# ---------------- Slide 3: tech stack & show-stoppers ----------------
s = S[2]
b = shape(s, 120)
place(b, 0.43, 1.85, 11.3, 8.9)
fill(b, [
    head("Technology stack & dependencies"),
    label("STACK", 2),
    bullet(Wb("Next.js 15 PWA"), W(": mother app, ASHA mode, clinician console; works offline")),
    bullet(Wb("FastAPI ML service"), W(": LightGBM + probability calibration + SHAP reasons")),
    bullet(Wb("Drift detection"), W(" against her own baseline: BOCPD + CUSUM")),
    bullet(Wb("On-device voice features"), W(": raw audio never leaves the phone")),
    bullet(Wb("Deterministic crisis layer"), W(": English, Hindi, Hinglish, Kannada; offline")),
    bullet(Wb("PostgreSQL"), W(" (encrypted fields, tamper-evident audit log) · "), Wb("FHIR R4"), W(" export")),
    label("SHOW-STOPPERS  →  MITIGATIONS", 14),
    bullet(Wb("No real labelled postpartum data"), W(" → synthetic cohort, labelled as such everywhere; pilot to validate")),
    bullet(Wb("EPDS is © Royal College of Psychiatrists"), W(" → written permission before any deployment")),
    bullet(Wb("Hindi / Kannada wording unvalidated"), W(" → validated translations + native-speaker clinician review")),
    bullet(Wb("Not clinically validated"), W(" → prospective pilot against a blinded psychiatric interview")),
])
screenshot(s, "why-flagged", "Clinician view · why Meera was flagged", 13.05, 1.28, 5.65)
screenshot(s, "companion", "Mother app · Saathi companion", 13.05, 5.31, 5.65)

# ---------------- Slide 4: novelty / market / revenue ----------------
s = S[3]
b = shape(s, 131)
place(b, 0.43, 1.85, 11.3, 8.9)
fill(b, [
    head("Novelty · market · revenue"),
    label("WHAT IS NEW", 2),
    bullet(Wb("Personal-baseline drift: "), W("Meera flagged "), R("15 days"), W(" before her EPDS reached 13")),
    bullet(Wb("Private voice: "), W("Processed on her phone. Meera's example sent 26 numeric values.")),
    bullet(Wb("Safety outside the AI: "), W("caught "), R("17/17"), W(" crisis messages on a clean frozen holdout (lexicon + classifier)")),
    bullet(Wb("ASHA mode: "), W("shared phones, read-aloud, per-mother PIN, offline sync")),
    bullet(Wb("Explainable triage: "), W("plain-language reasons and confidence band for clinicians")),
    label("WHO PAYS", 14),
    bullet(Wb("Hospitals & maternity chains: "), W("per-mother SaaS")),
    bullet(Wb("State NHM / ASHA programmes: "), W("district-wide deployment")),
    bullet(Wb("Insurers & CSR funds: "), W("sponsored pilots")),
    ([("Market size not estimated here: no figure we could cite.", SMALL, False, MUTED)], {"before": 10, "after": 0}),
])
# evidence panel (right)
px, py, pw, ph = 12.25, 1.63, 7.35, 4.75
panel(s, px, py, pw, ph)
textbox(s, px + 0.4, py + 0.3, pw - 0.8, ph - 0.5, [
    ([("MORE THAN A QUESTIONNAIRE", LBL, True, RED)], {"after": 10}),
    ([("EPDS only", 20, True, WHITE)], {"after": 2}),
    ([("AUROC ", 20, False, MUTED), (f"{epds_only['auroc']:.3f}", 40, True, RED), ("   specificity ", 20, False, MUTED), (f"{epds_only['specificity']:.3f}", 40, True, RED)], {"after": 14}),
    ([("All signals (+ text, voice, drift)", 20, True, WHITE)], {"after": 2}),
    ([("AUROC ", 20, False, MUTED), (f"{all_signals['auroc']:.3f}", 40, True, RED), ("   specificity ", 20, False, MUTED), (f"{all_signals['specificity']:.3f}", 40, True, RED)], {"after": 14}),
    ([(f"Specificity compared at ~0.90 sensitivity on {test_mothers:,} held-out test mothers.", SMALL, False, MUTED)], {"after": 8}),
    ([("Synthetic data, not clinically validated.", SMALL, True, WHITE)], {"after": 0}),
], "Evidence panel")
screenshot(s, "evidence", "Evidence page: evaluation, fairness and safety results", 13.0, 6.7, 5.85)

# ---------------- Slide 5: flow diagram ----------------
s = S[4]
b = shape(s, 142)
place(b, 0.43, 1.85, 15.4, 1.1)
fill(b, [
    head("How MindMom works"),
    ([("Two paths: everyday screening (top) and a safety path that bypasses the AI (red).", BODY, False, MUTED)], {"after": 0}),
])
img_w = 15.4
img_h = img_w * 1640 / 3520
s.shapes.add_picture(f"{ROOT}/deck/flow.png", Inches(0.43), Inches(3.1), Inches(img_w), Inches(img_h)).name = "Flow diagram"

# ---------------- Slide 6: team ----------------
s = S[5]
for sid in (152, 155, 156, 157, 153, 154):
    sh = shape(s, sid)
    lab = shape(owner.slides[5], sid).text.partition(":")[0] + ": "
    sh.width = Inches(9.5)
    fill(sh, [([(lab, 28, True, WHITE), (owner_value(5, sid), 28, False, WHITE)], {"after": 0})])

prs.save(OUT)
print("saved", OUT)
