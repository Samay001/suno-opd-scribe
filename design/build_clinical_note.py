from html import escape
from pathlib import Path

OUT = Path(__file__).with_name("clinical-ai-note.svg")

ink = "#162A2A"
muted = "#71817D"
line = "#E2E9E4"
green = "#195548"
soft = "#F5F7F3"
parts = []


def add(value):
    parts.append(value)


def rect(x, y, w, h, fill="white", stroke="none", radius=0, sw=1):
    add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{radius}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>')


def text(x, y, value, size=12, color=ink, weight=400, family="DM Sans", anchor=None, spacing=None):
    attrs = f'x="{x}" y="{y}" fill="{color}" font-size="{size}" font-weight="{weight}" font-family="{family}, Arial, sans-serif"'
    if anchor:
        attrs += f' text-anchor="{anchor}"'
    if spacing:
        attrs += f' letter-spacing="{spacing}"'
    add(f'<text {attrs}>{escape(value)}</text>')


def rule(x1, y1, x2, y2, color=line):
    add(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}"/>')


def circle(x, y, r, fill):
    add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}"/>')


def label(x, y, value, color="#5A8976"):
    text(x, y, value, 10, color, 800, "Manrope", spacing="1.5")


def panel(x, y, w, h, step, title):
    rect(x, y, w, h, "#FFFFFF", line, 15)
    label(x + 22, y + 29, step)
    text(x + 22, y + 57, title, 19, ink, 800, "Manrope")
    rule(x, y + 78, x + w, y + 78)


def segment(y, time, role, content, active=False):
    if active:
        rect(37, y - 16, 353, 70, "#F1F8EE", "#DCEBD8", 8)
    text(45, y, time, 10, "#9AABA0")
    text(93, y, role, 10, "#287366" if role == "Doctor" else "#B17A40", 700)
    for i, line_text in enumerate(content):
        text(93, y + 18 + i * 15, line_text, 11, "#2D4039")


def fact(y, title, content, evidence, status="Conversation · documented"):
    label(447, y, title.upper(), "#809088")
    circle(452, y + 23, 3.5, "#78A5C6" if "denied" in status else "#86B78C")
    for i, line_text in enumerate(content):
        text(466, y + 27 + i * 17, line_text, 12, "#2D4039", 500)
    meta_y = y + 45 + (len(content) - 1) * 17
    text(466, meta_y, status, 9, "#9BA89E")
    rect(953, y + 11, 52, 26, "#F2F8ED", "#E0ECDC", 6)
    text(979, y + 28, evidence, 10, "#4C8968", 700, anchor="middle")
    rule(442, meta_y + 13, 1011, meta_y + 13, "#EDF0EB")
    return meta_y + 25


add('<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="900" viewBox="0 0 1440 900" role="img" aria-label="Suno clinical AI note workspace">')
rect(0, 0, 1440, 900, soft)

# Global navigation
add('<g id="topbar">')
rect(0, 0, 1440, 73, "#FFFFFF")
rule(0, 72, 1440, 72, "#E5EBE6")
rect(31, 18, 36, 36, green, radius=10)
text(49, 42, "✦", 19, "#D3F0BE", 700, anchor="middle")
text(78, 42, "suno.", 26, green, 800, "Manrope")
label(80, 55, "OPD SCRIBE", "#81918A")
circle(624, 36, 4, "#70B486")
label(639, 40, "CLINICAL WORKSPACE", "#64746E")
rule(791, 28, 791, 45, "#D7E1D9")
text(807, 40, "New consultation", 12, "#41564E", 600)
rect(1247, 22, 145, 29, "#F0F6EC", "#E3ECDD", 14)
text(1320, 41, "◇  Synthetic data only", 11, "#536E54", 700, anchor="middle")
add('</g>')

add('<g id="workspace-heading">')
label(38, 116, "CONSULTATION WORKSPACE")
rule(237, 112, 267, 112, "#8EB5A2")
text(38, 157, "Listen. Document.", 38, ink, 800, "Manrope")
text(409, 157, "Verify.", 38, "#2E7666", 800, "Manrope")
text(39, 181, "An evidence-backed clinical note, ready for your review.", 14, "#788981")
circle(1132, 153, 5, "#EDBD69")
text(1145, 157, "Draft in progress", 12, "#64776D")
text(1404, 157, "·  27 Dec 2026", 12, "#9AA9A0", anchor="end")
add('</g>')

add('<g id="conversation-panel">')
panel(24, 205, 381, 650, "01 / INPUT", "Conversation")
text(379, 253, "•••", 13, "#9EACA3", anchor="end")
rect(43, 300, 343, 37, "#F3F6F2", radius=9)
rect(47, 304, 84, 29, "#FFFFFF", radius=7)
text(89, 323, "Sample", 11, green, 700, anchor="middle")
text(174, 323, "Record", 11, "#7A8A82", 700, anchor="middle")
text(258, 323, "Upload", 11, "#7A8A82", 700, anchor="middle")
text(344, 323, "Paste", 11, "#7A8A82", 700, anchor="middle")
rect(43, 352, 343, 66, "#F7FBF5", "#E3EEE1", 10)
rect(55, 365, 40, 40, "#E9F5E3", radius=10)
text(75, 392, "✦", 19, "#397455", 700, anchor="middle")
text(107, 380, "Sample consultation", 12, ink, 700)
text(107, 398, "Hinglish · 2 speakers · 49 sec", 10, "#8B9A8E")
rect(329, 373, 46, 20, "#E7F3E8", radius=5)
text(352, 386, "READY", 9, "#447F53", 800, "Manrope", anchor="middle")
rule(24, 433, 405, 433)
text(48, 460, "▣  Transcript", 12, ink, 700)
rect(154, 444, 24, 20, "#EDF2EC", radius=5)
text(166, 458, "8", 10, "#708176", 700, anchor="middle")
rule(24, 477, 405, 477)
rect(43, 491, 343, 35, "#F7F9F6", "#EDF0EB", 8)
text(57, 513, "⌕", 18, "#93A297")
text(79, 513, "Search conversation", 11, "#93A297")
segment(552, "00:04", "Patient", ["Sir teen din se fever hai, kal raat se", "body pain bhi hai."])
segment(623, "00:10", "Doctor", ["Cough hai? Breathing mein dikkat?"])
segment(674, "00:14", "Patient", ["Thoda cough hai, breathing mein koi", "problem nahi hai."])
segment(747, "00:25", "Patient", ["Mujhe diabetes ya BP nahi hai. Papa", "ko diabetes hai. Penicillin se allergy hai."], True)
segment(819, "00:34", "Doctor", ["Temperature 101 Fahrenheit hai."])
add('</g>')

add('<g id="clinical-note-panel">')
panel(417, 205, 618, 650, "02 / DOCUMENT", "Clinical note")
rect(953, 235, 59, 23, "#E7F3E8", radius=6)
text(982, 251, "DRAFT", 9, "#447F53", 800, "Manrope", anchor="middle")
text(447, 316, "▤  Structured note", 11, "#2C6758", 800)
rect(887, 295, 125, 32, "#F5FAF3", "#DCE9DA", 8)
text(949, 315, "✦  Regenerate notes", 10, "#39765B", 800, anchor="middle")
rule(417, 337, 1035, 337)
y = 363
y = fact(y, "Chief complaints", ["Fever, body ache and mild cough"], "2 refs")
y = fact(y, "History of present illness", ["Fever for 3 days; body ache since last night"], "1 ref")
y = fact(y, "Relevant negatives", ["No breathing difficulty reported"], "1 ref", "Conversation · denied")
y = fact(y, "Medical history", ["Patient denies diabetes and hypertension"], "2 refs", "Conversation · denied")
y = fact(y, "Family history", ["Father has diabetes"], "1 ref")
y = fact(y, "Allergies", ["Penicillin allergy reported"], "1 ref")
rect(1026, 351, 3, 441, "#F1F4EF", radius=2)
rect(1026, 351, 3, 185, "#CCDCCF", radius=2)
rect(417, 809, 618, 46, "#FFFFFF")
rule(417, 809, 1035, 809)
text(447, 838, "◇  Doctor approval required", 10, "#628573", 600)
text(1007, 838, "10 documented facts", 10, "#94A399", 600, anchor="end")
add('</g>')

add('<g id="doctor-review-panel">')
panel(1047, 205, 369, 650, "03 / VERIFY", "Doctor review")
rect(1370, 232, 25, 25, "#F6F9F3", "#E7EEE5", 13)
text(1382, 249, "1", 11, "#52745D", 800, anchor="middle")
rect(1065, 301, 332, 103, "#EEF6EA", "#E5EFDF", 11)
rect(1079, 315, 30, 30, "#DFF0D8", radius=8)
text(1094, 336, "◇", 18, "#4D8661", anchor="middle")
text(1079, 365, "Review before it enters the record.", 12, ink, 800, "Manrope")
text(1079, 384, "Check evidence, clarify uncertainties, and", 10, "#788C7C")
text(1079, 397, "make any clinical corrections.", 10, "#788C7C")
label(1068, 436, "REVIEW QUEUE", "#8A9B8F")
text(1393, 436, "1 OPEN", 9, "#5E8B69", 800, "Manrope", anchor="end")
rect(1065, 450, 332, 155, "#FFFDF8", "#F0E4CD", 10)
text(1080, 475, "⚠", 17, "#B78641")
text(1103, 475, "Allergy verification", 11, "#4F4C40", 800)
text(1080, 497, "Confirm the reported penicillin allergy", 10, "#8C8D80")
text(1080, 512, "before approval.", 10, "#8C8D80")
text(1080, 537, "View source  →", 10, "#54876B", 800)
rect(1080, 551, 302, 37, "#FFFFFF", "#E8E4D8", 6)
text(1231, 575, "✓  Mark reviewed", 10, "#657968", 800, anchor="middle")
label(1068, 639, "SUPPORTING EVIDENCE", "#5D8A68")
rect(1065, 653, 332, 85, "#F8FCF6", "#DCE9DC", 10)
text(1079, 673, "Patient · 00:25", 9, "#709078", 700)
text(1079, 693, "“Mujhe diabetes ya BP nahi hai. Papa", 10, ink)
text(1079, 709, "ko diabetes hai. Penicillin se allergy hai.”", 10, ink)
text(1079, 729, "▶  Replay segment", 9, "#447D59", 700)
rule(1047, 754, 1416, 754)
rect(1065, 771, 332, 41, green, radius=8)
text(1231, 797, "Review & approve  →", 11, "#FFFFFF", 800, anchor="middle")
text(1136, 836, "▤  Copy note", 10, "#617B6C", 700, anchor="middle")
text(1333, 836, "▣  Print", 10, "#617B6C", 700, anchor="middle")
add('</g>')

add('<g id="footer">')
rule(0, 876, 1440, 876, "#E3E9E2")
circle(30, 887, 3, "#70B486")
label(41, 891, "SUNO · CLINICAL DOCUMENTATION", "#98A89A")
text(720, 891, "AI drafts. Doctors decide.", 9, "#98A89A", 800, "Manrope", anchor="middle")
text(1406, 891, "v0.1 / SYNTHETIC DEMO", 9, "#98A89A", 800, "Manrope", anchor="end")
add('</g>')
add('</svg>')

OUT.write_text("\n".join(parts), encoding="utf-8")
print(OUT)
