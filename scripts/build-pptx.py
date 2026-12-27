from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt

ROOT = Path(__file__).resolve().parent.parent
OUT = Path.home() / "Downloads" / "Yojana-Setu_IMPERIAL-X.pptx"
REPO_OUT = ROOT / "docs" / "Yojana-Setu_IMPERIAL-X.pptx"
UI_PNG = ROOT / "docs" / "ui.png"

INK = RGBColor(0x17, 0x17, 0x1C)
BODY = RGBColor(0x21, 0x21, 0x21)
MUTED = RGBColor(0x61, 0x61, 0x61)
SLATE = RGBColor(0x75, 0x75, 0x8A)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
BLACK = RGBColor(0x00, 0x00, 0x00)
GREEN = RGBColor(0x00, 0x3C, 0x33)
PALE_GREEN = RGBColor(0xED, 0xFC, 0xE9)
STONE = RGBColor(0xEE, 0xEC, 0xE7)
HAIRLINE = RGBColor(0xD9, 0xD9, 0xDD)
BLUE = RGBColor(0x18, 0x63, 0xDC)
CORAL = RGBColor(0xFF, 0x77, 0x59)
CORAL_SOFT = RGBColor(0xFF, 0xAD, 0x9B)
GREEN_CELL = RGBColor(0x17, 0xB8, 0x5A)
GREEN_BRIGHT = RGBColor(0x2F, 0xE6, 0x73)

DISPLAY = "Space Grotesk"
TEXT = "Calibri"
MONO = "Consolas"

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]
W, H = 13.333, 7.5


def slide(bg=WHITE):
    s = prs.slides.add_slide(BLANK)
    rect = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, prs.slide_width, prs.slide_height)
    rect.fill.solid()
    rect.fill.fore_color.rgb = bg
    rect.line.fill.background()
    rect.shadow.inherit = False
    return s


def box(s, x, y, w, h, fill=None, line=None, radius=None):
    shape_type = MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE
    sp = s.shapes.add_shape(shape_type, Inches(x), Inches(y), Inches(w), Inches(h))
    sp.shadow.inherit = False
    if radius:
        try:
            sp.adjustments[0] = radius
        except Exception:
            pass
    if fill is None:
        sp.fill.background()
    else:
        sp.fill.solid()
        sp.fill.fore_color.rgb = fill
    if line is None:
        sp.line.fill.background()
    else:
        sp.line.color.rgb = line
        sp.line.width = Pt(1)
    return sp


def text(s, x, y, w, h, txt, size=18, color=BODY, font=TEXT, bold=False, align=PP_ALIGN.LEFT, spacing=1.15, mono=False):
    tx = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tx.text_frame
    tf.word_wrap = True
    lines = txt.split("\n")
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.text = line
        p.font.size = Pt(size)
        p.font.bold = bold
        p.font.color.rgb = color
        p.font.name = MONO if mono else font
        p.alignment = align
        p.line_spacing = spacing
        p.space_after = Pt(2)
    return tx


def label(s, x, y, txt, color=SLATE):
    return text(s, x, y, 8, 0.35, txt.upper(), size=11, color=color, mono=True, spacing=1.0)


def footer(s, n, dark=False):
    c = WHITE if dark else MUTED
    box(s, 0.6, 7.05, 12.13, 0.012, fill=(WHITE if dark else HAIRLINE))
    text(s, 0.6, 7.12, 5, 0.3, "YOJANA SETU  ·  TEAM IMPERIAL X", size=9, color=c, mono=True)
    text(s, 11.9, 7.12, 0.8, 0.3, f"{n:02d}", size=10, color=c, mono=True, align=PP_ALIGN.RIGHT)


def bullets(s, x, y, w, items, size=17, color=BODY, gap=0.62, marker_color=GREEN_CELL):
    cy = y
    for head, body in items:
        box(s, x, cy + 0.09, 0.16, 0.16, fill=marker_color)
        text(s, x + 0.38, cy, w - 0.38, 0.45, head, size=size, color=color, bold=True, spacing=1.05)
        if body:
            text(s, x + 0.38, cy + 0.34, w - 0.38, 0.6, body, size=size - 2.5, color=MUTED if not (color == WHITE) else RGBColor(0xC9, 0xD4, 0xCF), spacing=1.12)
            cy += gap + 0.42
        else:
            cy += gap
    return cy


def header(s, kicker, title, sub=None):
    label(s, 0.6, 0.45, kicker)
    text(s, 0.6, 0.82, 11.5, 1.1, title, size=40, color=INK, font=DISPLAY, spacing=1.02)
    if sub:
        text(s, 0.6, 1.72, 10.5, 0.7, sub, size=17, color=MUTED, spacing=1.2)


# 1 — Title (dark, matrix motif)
s = slide(INK)
# Green pixel-cell name, right side (5x7 bitmap letters)
import random
random.seed(42)
PIXEL_FONT = {
    "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
    "Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
    "S": ["01110", "10001", "10000", "01110", "00001", "10001", "01110"],
    "W": ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
    "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
    "I": ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
}
PITCH = 0.088
CELL = 0.064
for li, word in enumerate(["BY", "SWAPNEEL", "SETHI"]):
    y0 = 0.70 + li * 0.92
    for ci, ch in enumerate(word):
        glyph = PIXEL_FONT[ch]
        for gy in range(7):
            for gx in range(5):
                if glyph[gy][gx] == "1":
                    c = GREEN_BRIGHT if random.random() < 0.16 else GREEN_CELL
                    box(s, 8.85 + (ci * 6 + gx) * PITCH, y0 + gy * PITCH, CELL, CELL, fill=c)
label(s, 0.6, 0.55, "AI Agent Hackathon 2026  ·  Cosmicraft Labs  ·  Open Innovation", color=CORAL_SOFT)
text(s, 0.6, 1.35, 8.2, 1.9, "YOJANA\nSETU", size=76, color=WHITE, font=DISPLAY, spacing=0.95)
text(s, 0.6, 3.55, 7.8, 0.9, "Autonomous public benefit agent", size=28, color=WHITE, font=DISPLAY)
text(s, 0.6, 4.35, 7.6, 1.1, "Welfare benefits, decoded and acted upon.\nDeterministic eligibility · cited sources · ready application packs.", size=16, color=RGBColor(0xC9, 0xD4, 0xCF), spacing=1.25)
box(s, 0.6, 5.75, 1.1, 0.07, fill=CORAL)
text(s, 0.6, 5.95, 8, 0.5, "TEAM IMPERIAL X", size=15, color=WHITE, mono=True)
text(s, 0.6, 6.32, 8, 0.4, "By Swapneel Sethi", size=15, color=WHITE, font=DISPLAY)
text(s, 0.6, 6.68, 8, 0.4, "yojana-setu-ebon.vercel.app", size=13, color=CORAL_SOFT, mono=True)

# 2 — Problem
s = slide()
header(s, "The problem", "Millions qualify. Almost none can prove it.", "Eligibility rules are scattered across portals, PDFs and notices. The people who need benefits most are least able to navigate them.")
bullets(s, 0.6, 2.75, 7.4, [
    ("Rules are fragmented", "Income caps, land limits, exclusions and document lists differ per scheme, per state, per notification."),
    ("Portals don't decide for you", "Each portal expects the citizen to already know if they qualify."),
    ("Chatbots describe, they don't certify", "A fluent answer is not a reproducible decision a help desk can rely on."),
], size=18, gap=0.75)
box(s, 8.5, 2.75, 4.23, 3.9, fill=STONE, radius=0.06)
text(s, 8.95, 3.1, 3.4, 0.4, "THE OVERLOOKED PROBLEM", size=11, color=SLATE, mono=True)
text(s, 8.95, 3.65, 3.4, 1.2, "“Which of these 18 schemes can my family actually claim — and what exactly is missing?”", size=20, color=INK, font=DISPLAY, spacing=1.15)
text(s, 8.95, 5.35, 3.4, 0.8, "No single tool answers that with evidence.", size=14, color=MUTED, spacing=1.2)
footer(s, 2)

# 3 — Why not ChatGPT / myScheme
s = slide()
header(s, "Positioning", "Why not just ChatGPT or myScheme?", "ChatGPT explores. Yojana Setu certifies — with an auditable workflow.")
rows, cols = 5, 4
gt = s.shapes.add_table(rows, cols, Inches(0.6), Inches(2.5), Inches(12.13), Inches(4.0)).table
widths = [3.1, 3.05, 2.7, 3.28]
for i, w in enumerate(widths):
    gt.columns[i].width = Inches(w)
data = [
    ["", "ChatGPT + browsing", "myScheme", "YOJANA SETU"],
    ["Rule-by-rule decision", "Generated judgment, varies per run", "Per-scheme questionnaire", "Computed: PASS / FAIL / UNKNOWN"],
    ["Reproducibility", "No guarantee", "Deterministic per scheme", "Same inputs + rule version = same result"],
    ["Audit trail", "Prose only", "Not exposed", "Rule IDs, sources, verified date, JSON record"],
    ["Application output", "Draft text", "Procedure + documents", "Checklist + steps + downloadable pack"],
]
for r in range(rows):
    for c in range(cols):
        cell = gt.cell(r, c)
        cell.text = ""
        cell.vertical_anchor = MSO_ANCHOR.MIDDLE
        cell.margin_left = Inches(0.14); cell.margin_right = Inches(0.14)
        cell.margin_top = Inches(0.06); cell.margin_bottom = Inches(0.06)
        p = cell.text_frame.paragraphs[0]
        p.text = data[r][c]
        p.font.size = Pt(14 if r else 15)
        p.font.name = TEXT
        p.line_spacing = 1.08
        if r == 0:
            cell.fill.solid(); cell.fill.fore_color.rgb = INK if c == 3 else GREEN
            p.font.bold = True; p.font.color.rgb = WHITE
        elif c == 3:
            cell.fill.solid(); cell.fill.fore_color.rgb = PALE_GREEN
            p.font.bold = True; p.font.color.rgb = INK
        elif c == 0:
            cell.fill.solid(); cell.fill.fore_color.rgb = STONE
            p.font.bold = True; p.font.color.rgb = INK
        else:
            cell.fill.solid(); cell.fill.fore_color.rgb = WHITE
            p.font.color.rgb = BODY
footer(s, 3)

# 4 — Solution
s = slide()
header(s, "The solution", "From one profile to a ready application pack.", "Citizen selects or edits a profile. The agent plans its own tool sequence, evaluates every scheme, and returns a ranked, cited action plan.")
steps = [
    ("01", "INPUT", "Citizen profile\nage · state · income\noccupation · land · family"),
    ("02", "AGENT RUNS", "6 tools over 18 schemes\nrules computed, not guessed\nunknown facts flagged"),
    ("03", "ACTION PACK", "Ranked matches\nmissing documents\nsteps + audit record"),
]
for i, (num, head, body) in enumerate(steps):
    x = 0.6 + i * 4.18
    box(s, x, 2.9, 3.85, 3.3, fill=(INK if i == 1 else STONE), radius=0.055)
    text(s, x + 0.35, 3.2, 3.1, 0.6, num, size=30, color=(CORAL_SOFT if i == 1 else GREEN_CELL), font=DISPLAY)
    text(s, x + 0.35, 3.95, 3.1, 0.4, head, size=13, color=(WHITE if i == 1 else SLATE), mono=True)
    text(s, x + 0.35, 4.5, 3.2, 1.4, body, size=16, color=(WHITE if i == 1 else BODY), spacing=1.25)
    if i < 2:
        text(s, x + 3.8, 4.25, 0.45, 0.5, "›", size=30, color=SLATE, align=PP_ALIGN.CENTER)
text(s, 0.6, 6.45, 12, 0.4, "Zero sign-up  ·  Profile stays in-memory  ·  Works even if the LLM is down", size=13, color=MUTED, mono=True)
footer(s, 4)

# 5 — Agent tools
s = slide()
header(s, "How it works · 06 tools", "An agent, not another chat box.", "The language model plans the sequence. Deterministic code performs every eligibility decision.")
tools = [
    ("search_schemes", "Filters the 18-scheme catalogue (12 central + 6 Bihar) by keyword, domain or level."),
    ("evaluate_eligibility", "Runs versioned rule predicates per scheme — pass, fail, or unknown with a reason."),
    ("estimate_benefit", "Returns documented benefits and indicative amounts. Never invented."),
    ("build_document_checklist", "Required documents plus profile-specific gaps, e.g. vending certificate, land records."),
    ("draft_application", "Official step-by-step process with live portal link for each match."),
    ("verify_sources", "Cites official sources with verified dates before answering. Final verdict is guard-checked."),
]
y = 2.55
for i, (name, desc) in enumerate(tools):
    fill = STONE if i % 2 == 0 else WHITE
    box(s, 0.6, y, 12.13, 0.68, fill=fill)
    text(s, 0.85, y + 0.16, 0.6, 0.4, f"{i+1:02d}", size=14, color=GREEN_CELL, mono=True)
    text(s, 1.5, y + 0.15, 3.6, 0.4, name, size=16, color=INK, mono=True, bold=True)
    text(s, 5.3, y + 0.17, 7.2, 0.4, desc, size=14.5, color=BODY, spacing=1.1)
    y += 0.72
footer(s, 5)

# 6 — Deterministic engine
s = slide()
header(s, "Trust layer", "Rules are computed, not guessed.", "Every scheme ships structured rules with IDs, official sources and a verified date (2026-12-26). Missing facts return UNKNOWN — never a guess.")
bullets(s, 0.6, 2.7, 6.9, [
    ("PM-KISAN, corrected", "No repealed 2-hectare ceiling. Exclusions checked: income tax, govt employee, pensioner, e-KYC, land in own name."),
    ("Decisive where facts are known", "Land-owning household fails Vas Sthal's landless condition outright — not a soft 'probably not'."),
    ("Regression-tested", "Automated checks lock the PM-KISAN fixes, exclusions and obsolete-portal guard."),
], size=17, gap=0.72)
box(s, 7.9, 2.7, 4.83, 3.95, fill=INK, radius=0.055)
text(s, 8.3, 3.0, 4.0, 0.35, "EXAMPLE · PM-KISAN", size=11, color=CORAL_SOFT, mono=True)
rows_ex = [
    ("pmkisan-land-ownership", "PASS", GREEN_BRIGHT),
    ("pmkisan-not-income-tax", "PASS", GREEN_BRIGHT),
    ("pmkisan-ekyc", "UNKNOWN", CORAL_SOFT),
    ("pmkisan-not-govt-employee", "PASS", GREEN_BRIGHT),
]
ey = 3.55
for rid, st, col in rows_ex:
    text(s, 8.3, ey, 3.1, 0.35, rid, size=12, color=WHITE, mono=True)
    text(s, 11.35, ey, 1.1, 0.35, st, size=12, color=col, mono=True, align=PP_ALIGN.RIGHT)
    ey += 0.5
text(s, 8.3, 5.75, 4.05, 0.6, "Source: pmkisan.gov.in · verified 2026-12-26", size=12, color=RGBColor(0xC9, 0xD4, 0xCF), mono=True)
footer(s, 6)

# 7 — Product screenshot
s = slide()
header(s, "Product", "One workspace: profile, agent trace, action plan.")
if UI_PNG.exists():
    box(s, 0.65, 2.28, 7.54, 4.76, fill=INK)
    s.shapes.add_picture(str(UI_PNG), Inches(0.72), Inches(2.35), Inches(7.40), Inches(4.62))
bullets(s, 8.65, 2.55, 4.1, [
    ("Live tool trace", "Every call, input and output inspectable."),
    ("Needs-info panel", "Exact follow-up questions, no guessing."),
    ("Audit in every pack", "Inputs, rule IDs, sources, decision."),
    ("Cohere design system", "Responsive · accessible · reduced-motion respected."),
], size=16, gap=0.5)
footer(s, 7)

# 8 — Architecture
s = slide()
header(s, "Implementation", "Built to be embedded, not just demoed.")
cards = [
    ("FRONTEND", "Next.js 16 · React 19\nCohere design system\n3-pane workspace\nStreaming NDJSON trace"),
    ("AGENT API", "POST /api/agent\nxKiro function-calling\nModel fallback chain\nDeterministic fallback loop"),
    ("KNOWLEDGE + ENGINE", "18 schemes · versioned rules\nOfficial portal citations\nNo DB · no login · in-memory\nAutomated self-check suite"),
]
for i, (head, body) in enumerate(cards):
    x = 0.6 + i * 4.18
    box(s, x, 2.5, 3.85, 3.55, fill=STONE, radius=0.055)
    text(s, x + 0.35, 2.85, 3.1, 0.4, head, size=13, color=GREEN, mono=True, bold=True)
    text(s, x + 0.35, 3.45, 3.2, 2.2, body, size=17, color=BODY, spacing=1.3)
text(s, 0.6, 6.35, 12, 0.4, "Public endpoints:  /api/agent   ·   /api/schemes   ·   /api/health", size=13, color=MUTED, mono=True)
footer(s, 8)

# 9 — Impact
s = slide()
header(s, "Impact", "Made for the counter, not just the phone.")
users = [
    ("CITIZENS", "One profile in. A ranked, honest answer out — including what to fix before applying."),
    ("CSC / NGO OPERATORS", "Consistent decisions for every case, with an audit record a supervisor can verify."),
    ("PANCHAYAT HELP DESKS", "Embeddable API + printable packs. No prompt-writing skill required."),
]
for i, (head, body) in enumerate(users):
    x = 0.6 + i * 4.18
    box(s, x, 2.6, 3.85, 3.2, fill=(GREEN if i == 1 else STONE), radius=0.055)
    text(s, x + 0.35, 3.0, 3.1, 0.4, head, size=13, color=(CORAL_SOFT if i == 1 else GREEN), mono=True, bold=True)
    text(s, x + 0.35, 3.6, 3.2, 1.8, body, size=17, color=(WHITE if i == 1 else BODY), spacing=1.3)
text(s, 0.6, 6.1, 12, 0.5, "Goal: fewer missed entitlements, fewer rejected applications, zero invented rules.", size=17, color=INK, font=DISPLAY, align=PP_ALIGN.CENTER)
footer(s, 9)

# 10 — Honest scope
s = slide()
header(s, "Scope & roadmap", "Honest about limits. Serious about trust.")
bullets(s, 0.6, 2.6, 6.0, [
    ("Today", "18 schemes (12 central + 6 Bihar), curated rules verified 2026-12-26, application preparation — not filing."),
    ("Not legal advice", "Every pack says: confirm criteria and deadlines on the official portal first."),
], size=17, gap=0.8)
bullets(s, 6.9, 2.6, 5.8, [
    ("Next", "More states · DigiLocker document fetch · application status tracking · vernacular intake."),
    ("Guardrails stay", "Rule IDs, verified dates and regression tests ship with every scheme added."),
], size=17, gap=0.8, marker_color=CORAL)
footer(s, 10)

# 11 — Closing (dark)
s = slide(INK)
label(s, 0.6, 0.55, "Try it · Team Imperial X", color=CORAL_SOFT)
text(s, 0.6, 1.15, 11.5, 1.4, "Built for the people\nsystems leave behind.", size=48, color=WHITE, font=DISPLAY, spacing=1.05)
rows_c = [
    ("LIVE DEMO", "yojana-setu-ebon.vercel.app"),
    ("GITHUB", "github.com/Swapneel-Sethi/yojana-setu"),
    ("DEMO VIDEO", "youtube.com/watch?v=_OobkWqF_W0"),
]
y = 3.3
for k, v in rows_c:
    text(s, 0.6, y, 2.6, 0.4, k, size=12, color=CORAL_SOFT, mono=True)
    text(s, 3.4, y - 0.04, 9.2, 0.45, v, size=20, color=WHITE, mono=True)
    y += 0.72
box(s, 0.6, 5.85, 1.1, 0.07, fill=CORAL)
text(s, 0.6, 6.1, 12, 0.5, "ChatGPT explores. Yojana Setu certifies — with receipts.", size=19, color=RGBColor(0xC9, 0xD4, 0xCF), font=DISPLAY)
footer(s, 11, dark=True)

prs.save(str(OUT))
prs.save(str(REPO_OUT))
prs.save(str(Path.home() / "Downloads" / "Yojana-Setu_IMPERIAL-X_FINAL.pptx"))
print(f"Saved {OUT} ({OUT.stat().st_size/1024:.0f} KB, {len(prs.slides.__iter__.__self__._sldIdLst)} slides)")
print(f"Saved {REPO_OUT}")
