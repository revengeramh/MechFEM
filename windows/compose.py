"""Package the local sketch UI in two languages for the Windows shell."""
from pathlib import Path
import argparse
import json
import re
import runpy
from version import read_version

root = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--output", type=Path, default=root.parent / "dist/Windows/ui")
out = parser.parse_args().output.resolve()
out.mkdir(parents=True, exist_ok=True)
(out/"version.js").write_text("const APP_VERSION = " + json.dumps(read_version()) + ";\n", encoding="utf-8")
base = (root.parent/"src/mechfem/studio.html").read_text(encoding="utf8")
base = re.sub(r'<dialog id="guide">.*?</dialog>', '', base, flags=re.S)
base = re.sub(r'<title>.*?</title>', '<title>MechFEM</title>', base)
base = base.replace('replace(examples[0][1]);','')
base = re.sub(r'\$\("notice"\)\.hidden\s*\? \$\("metrics"\)\.scrollIntoView\(\{ block: "nearest" \}\)\s*:\s*\$\("notice"\)\.scrollIntoView\(\{ block: "nearest" \}\);', '', base)
base = base.replace('if (dirty()) {','if (dirty() && !window.switching) {')
base = base.replace('if (e.key === "Escape")', 'if (document.querySelector("dialog[open]")) return;\n if (e.key === "Escape")')
words = json.loads((root/"en.json").read_text(encoding="utf8"))
def english(match):
    return words[match[0]]

for en in (False, True):
    text = base
    if en:
        text = re.sub(r"""[\u0600-\u06ff][^<>"'\n]*[\u0600-\u06ff]|[\u0600-\u06ff]""",english,text)
        text = text.replace('lang="fa" dir="rtl"','lang="en" dir="ltr"')
        text = text.replace('>Node •','>nodes •').replace('" Node • "', '" nodes • "').replace('" Member";','" members";')
    def label(fa,en_text):
        return en_text if en else fa
    buttons = (
        '<div class="appearance">'
        '<button id="theme" type="button"></button>'
        '<button id="effects" type="button"></button><button id="appearanceSettings" type="button"></button></div>'
        '<button id="home">'+label("خانه","Home")+'</button>'
        '<button id="photo">'+label("حل از عکس","From photo")+'</button>'
        '<button id="ask">'+label("حل از روی متن","Word problem")+'</button>'
        '<button id="vibrate">'+label("ارتعاشات و دینامیک","Vibration & dynamics")+'</button>'
        '<button id="language">'+label("English","فارسی")+'</button>'
    )
    text = text.replace('<button id="help">',buttons+'<button id="help">')
    text = text.replace('</head>', '<link rel="stylesheet" href="atelier.css">'
                        '<link rel="stylesheet" href="appearance.css">'
                        '<link rel="stylesheet" href="extras.css"><link rel="stylesheet" href="design.css"><link rel="stylesheet" href="materials.css"><link rel="stylesheet" href="learn.css"><link rel="stylesheet" href="verification.css">'
                        '<script src="appearance.js"></script></head>')
    text = text.replace('<span class="tag" id="kind"></span>',
        '<span class="tag" id="kind"></span><span class="spacer"></span>'
        '<div class="extras"><button id="buckle">'+label("کمانش","Buckling")+'</button>'
        '<button id="space3">'+label("تحلیل سه‌بعدی","3D analysis")+'</button>'
        '<button id="loadCases">'+label("ترکیب بارها","Load combinations")+'</button>'
        '<button id="influence">'+label("خط تأثیر","Influence lines")+'</button>'
        '<button id="fatigue">'+label("خستگی","Fatigue")+'</button>'
        '<button id="nonlinear">'+label("تحلیل غیرخطی","Nonlinear")+'</button>'
        '<button id="plate">'+label("صفحه","Plate")+'</button>'
        '<button id="shell">'+label("پوسته","Shell")+'</button>'
        '<button id="catalog">'+label("کتابخانه","Library")+'</button>'
        '<button id="units">'+label("واحدها","Units")+'</button>'
        '<button id="exchange">'+label("تبادل فایل","Exchange")+'</button>'
        '<button id="analysisConsole">'+label("تحلیل عمومی","Analysis console")+'</button>'
        '<button id="verification">'+label("مرکز صحت‌سنجی","Verification center")+'</button><button id="support">'+label("پشتیبانی","Support")+'</button></div>')
    text = text.replace('<main>', '<main id="workspace">')
    text = text.replace('</main>', '''</main>
    <footer>''' + label("طراحی نرم‌افزار و دایرکتور","Software Designer & Director") + ''' · <b>امیرمسعود هادی</b> · <b dir="ltr">AmirMasouD Hadi</b></footer>
    <dialog id="guide"><button id="close">×</button><div id="guideContent"></div></dialog>
    <dialog id="photoDialog"></dialog><dialog id="problem"></dialog><dialog id="dynamics"></dialog>''')
    text = text.replace('</body>','<script src="version.js"></script><script src="desktop.js"></script><script src="layout.js"></script><script src="photo.js"></script><script src="extras.js"></script><script src="updates.js"></script><script src="draft.js"></script><script src="report.js"></script><script src="solid.js"></script><script src="catalog-data.js"></script><script src="catalog.js"></script><script src="profile.js"></script><script src="units-data.js"></script><script src="units.js"></script><script src="interchange.js"></script><script src="abaqus.js"></script><script src="space.js"></script><script src="loadcases.js"></script><script src="influence.js"></script><script src="fatigue.js"></script><script src="nonlinear.js"></script><script src="plate.js"></script><script src="shell.js"></script><script src="strength.js"></script><script src="materials.js"></script><script src="member-stress.js"></script><script src="academy.js"></script><script src="learn.js"></script><script src="help-data.js"></script><script src="help.js"></script><script src="verification-data.js"></script><script src="verification.js"></script><script src="analysis-console.js"></script><script src="workspace.js"></script></body>')
    # Fail the build rather than ship a panel script whose launcher is missing.
    for launcher in ("theme", "effects", "appearanceSettings", "home", "photo", "ask", "vibrate", "language", "buckle", "space3", "loadCases", "influence", "fatigue", "nonlinear", "plate", "shell", "catalog", "units", "exchange", "analysisConsole", "verification", "support"):
        if text.count(f'id="{launcher}"') != 1:
            raise RuntimeError(f"Expected exactly one {launcher} launcher in composed UI")
    (out/("english.html" if en else "studio.html")).write_text(text,encoding="utf8")
for asset in ["atelier.css","appearance.css","appearance.js","desktop.js","layout.js","photo.js","extras.js","updates.js","space.js","loadcases.js","influence.js","fatigue.js","nonlinear.js","plate.js","shell.js","catalog.js","profile.js","units.js","interchange.js","abaqus.js","extras.css","design.css","draft.js","report.js","solid.js","strength.js","materials.js","member-stress.js","materials.css","academy.js","learn.js","learn.css","help.js","verification.js","verification.css","analysis-console.js","workspace.js"]:
    (out/asset).write_bytes((root/asset).read_bytes())

(out/"catalog-data.js").write_text("const CATALOG_DATA = "+json.dumps(json.loads((root.parent/"src/mechfem/catalog.json").read_text(encoding="utf8")),ensure_ascii=False)+";\n",encoding="utf8")

(out/"units-data.js").write_text("const UNITS_DATA = "+json.dumps(json.loads((root.parent/"src/mechfem/units.json").read_text(encoding="utf8")),ensure_ascii=False)+";\n",encoding="utf8")

# Use the actual packaged manuals as the source of the offline searchable guide.
def manual_topics(path):
    topics = []
    current = None
    fenced = False
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.strip().startswith("```"):
            fenced = not fenced
        match = re.match(r"^#{1,3}\s+(.+)$", line) if not fenced else None
        if match:
            if current is not None and current["body"].strip():
                topics.append(current)
            current = {"title": match.group(1), "body": ""}
        elif current is not None:
            current["body"] += line + "\n"
    if current is not None and current["body"].strip():
        topics.append(current)
    return topics

manual={"en":manual_topics(root.parent/"docs/windows.md"),"fa":manual_topics(root.parent/"GUIDE-FA.md")}
# Keep the Persian UI’s readable half-space + yeh convention independent of
# the standalone manual’s typographic ezafe convention.
for topic in manual["fa"]:
    for key in ("title", "body"):
        topic[key] = re.sub(r"\u0647\u0654|\u06c0|\u0647\u200c\u064a", "ه‌ی", topic[key])
(out/"help-data.js").write_text("const HELP_DATA="+json.dumps(manual,ensure_ascii=False)+";\n",encoding="utf-8")

(out/"verification-data.js").write_text("const VERIFICATION_CASES="+json.dumps(runpy.run_path(str(root.parent/"src/mechfem/verification_cases.py"))["CASES"],ensure_ascii=False)+";\n",encoding="utf-8")
