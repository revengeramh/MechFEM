from pathlib import Path
import sys, re, html, base64, os
from fontTools.ttLib import TTFont
ROOT=Path(__file__).resolve().parents[1]
src=ROOT/'GUIDE-FA.md'
out=ROOT/'demo-output'/'MechFEM-User-Manual-FA-1.0.1.html'; out.parent.mkdir(parents=True,exist_ok=True)
images=Path(sys.argv[1]) if len(sys.argv)>1 else None
esc=html.escape
FA='۰۱۲۳۴۵۶۷۸۹'
def fa(n):return str(n).translate(str.maketrans('0123456789',FA))
# Keep a complete Latin technical expression or a native Persian number in
# its own direction. No enlarged, bold or substituted numeric glyphs.
run=re.compile(r'(?P<num>[+−-]?[۰-۹٠-٩]+(?:[٫٬.,:/−–-][۰-۹٠-٩]+)*(?:[%٪])?)|(?P<latin>[A-Za-z0-9Α-ω][A-Za-z0-9Α-ω ._+×÷−–=,;:/()%°·²³⁴₀-₉≤≥√^\\-]*[A-Za-z0-9Α-ω)%°²³⁴₀-₉]|[A-Za-z0-9Α-ω])')
def fmt(s):
    # Publication typography requested by the author: separated Persian yeh
    # for ezafe after final heh, not an above-heh hamza.
    s=s.replace("هٔ", "ه ی").replace("ۀ", "ه ی").replace("ه‌ی", "ه ی")
    s=re.sub(r'([۰-۹]+(?:[٫٬][۰-۹]+)?)([−+])(?=\s|$|[،؛.)])',r'\2\1',s)
    s=re.sub(r'!??\[([^\]]+)\]\([^)]+\)',r'\1',s).replace('**','').replace('__','').replace('`','').replace('\u200e','').replace('\u200f','')
    out=[]; pos=0
    for m in run.finditer(s):
        out.append(esc(s[pos:m.start()]))
        val=m[0]
        if m.lastgroup=='num':
            out.append('<bdi class="number" dir="ltr">'+esc(val.translate(str.maketrans('٠١٢٣٤٥٦٧٨٩',FA)))+'</bdi>')
        else:out.append('<bdi class="latin" dir="ltr" lang="en">'+esc(val)+'</bdi>')
        pos=m.end()
    out.append(esc(s[pos:]));return ''.join(out)
lines=src.read_text(encoding="utf-8").splitlines();sections=[];cur=None
for line in lines:
    if line.startswith('## '):
        cur=[line[3:].strip(),[]];sections.append(cur)
    elif cur:cur[1].append(line)
def body(lines):
    out=[]; p=[]; items=[]; fenced=False; code=[]
    def flush():
        if p:out.append('<p>'+fmt(' '.join(p))+'</p>');p.clear()
        if items:out.append('<ul>'+''.join('<li>'+fmt(t)+'</li>' for t in items)+'</ul>');items.clear()
    for raw in lines:
        t=raw.strip()
        if t.startswith('```'):
            if fenced:out.append('<pre dir="ltr" class="latin">'+esc('\n'.join(code))+'</pre>');code=[]
            else:flush()
            fenced=not fenced;continue
        if fenced:code.append(raw);continue
        if not t:flush();continue
        if t.startswith('### '):flush();out.append('<h3>'+fmt(t[4:])+'</h3>');continue
        if t.startswith('#### '):flush();out.append('<h4>'+fmt(t[5:])+'</h4>');continue
        if t.startswith(('- ','* ')):
            if p:flush()
            items.append(t[2:]);continue
        if items:flush()
        if re.match(r'^([0-9۰-۹]+)\.\s+',t):flush();out.append('<p class="step">'+fmt(t)+'</p>');continue
        p.append(t)
    flush();return ''.join(out)
style="""
@page{size:A4;margin:18mm 17mm 17mm;
 @top-right{content:"راهنمای جامع کاربری";font:10pt "B Nazanin","Traditional Arabic",serif;color:#1e555a;}
 @top-left{content:"MechFEM · 1.0.1";font:9.5pt "Times New Roman";color:#1e555a;}
 @bottom-right{content:"امیرمسعود هادی";font:9pt "B Nazanin","Traditional Arabic",serif;color:#53646b;}
 @bottom-left{content:counter(page,persian);font:10pt "B Nazanin","Traditional Arabic",serif;color:#1e555a;}
}
@page cover {margin:0; @top-right{content:none} @top-left{content:none} @bottom-right{content:none} @bottom-left{content:none}}
@counter-style persian{system:numeric;symbols:"۰" "۱" "۲" "۳" "۴" "۵" "۶" "۷" "۸" "۹";suffix:""}
*{box-sizing:border-box}html{font-family:"B Nazanin","Traditional Arabic","Times New Roman",serif;font-size:14pt;color:#1d2630;direction:rtl;}
body{margin:0;line-height:1.55;-webkit-print-color-adjust:exact;print-color-adjust:exact}
p{margin:0 0 7pt;text-align:justify;orphans:3;widows:3}
.latin{font-family:"Times New Roman";font-size:.87em;unicode-bidi:isolate}
.number{font-family:"B Nazanin","Traditional Arabic",serif;font-size:1em;font-weight:inherit;unicode-bidi:isolate;white-space:nowrap}
h1,h2,h3,h4{margin:0 0 8pt;break-after:avoid;line-height:1.35;color:#15565b}
h2{font-size:19pt;border-right:4pt solid #c09b50;padding:4pt 8pt;background:#eef5f3;margin-top:12pt}
h3{font-size:16pt;margin:10pt 0 4pt}h4{font-size:14pt;margin:7pt 0 3pt}
ul{padding:0 18pt 0 0;margin:3pt 0 8pt}li{margin:2pt 0;break-inside:avoid}
li::marker{color:#26736d}pre{white-space:pre-wrap;overflow-wrap:anywhere;direction:ltr;background:#f0f3f4;border:1pt solid #e0e6e5;padding:6pt;break-inside:avoid}
.cover{page:cover;width:210mm;height:297mm;break-after:page;padding:27mm 24mm;background:#102e3b;color:white;display:flex;flex-direction:column;justify-content:center;text-align:right}
.cover h1{font-family:"B Nazanin","Traditional Arabic",serif;font-size:31pt;color:white;margin-top:13mm}
.cover h2{color:#f4d18c;background:none;border:0;padding:0;margin:0;font:18pt "Times New Roman";direction:ltr;text-align:right}
.cover .brand{font-family:"Times New Roman";font-size:47pt;letter-spacing:1pt;color:#fff;direction:ltr;text-align:right}
.cover .rule{height:3pt;background:#c09b50;margin:13mm 0 9mm}
.cover .desc{font-size:17pt;color:#dce7e7;text-align:right}
.cover .credit{margin-top:22mm;font-size:16pt;color:#fff}
.cover .url{direction:ltr;font:12pt "Times New Roman";text-align:right;color:#f4d18c}
.contents{break-after:page}
.contents h1{font-size:26pt;border-bottom:1pt solid #bd9a56;padding:0 0 10pt;margin:0 0 14pt}
.contents a{display:flex;gap:12pt;text-decoration:none;color:#153e42;padding:4pt 6pt;border-bottom:1px solid #dfe6e5;align-items:baseline;break-inside:avoid}
.contents a:nth-of-type(even){background:#f4f8f6}.contents a span:first-child{width:24pt;font-family:"B Nazanin","Traditional Arabic",serif;color:#216e66;font-weight:bold}
.contents a span:last-child{flex:1}
figure{margin:9pt 0 0;break-inside:avoid}figure img{display:block;width:100%;max-height:195mm;object-fit:contain;object-position:center;border:1pt solid #dce5e4;border-radius:4pt}
figcaption{margin-top:7pt;color:#465b60;font-size:12pt;text-align:justify}
.screenshot{break-before:page}
"""
# Use Borna Rayaneh's original font files only when available and embedding is allowed.
# The raw font files and font-bearing HTML are not included in the public deliverable.
fontdir=os.getenv("MECHFEM_NAZANIN_DIR")
if fontdir:
    faces={}
    for f in Path(fontdir).rglob("*"):
        if f.suffix.lower() not in {".ttf", ".otf"}: continue
        try:
            ft=TTFont(f); family=ft["name"].getDebugName(1) or ""; style_name=ft["name"].getDebugName(2) or ""; fs=ft["OS/2"].fsType
            if "nazanin" not in family.lower() or "outline" in (family+style_name+(ft["name"].getDebugName(6) or "")).lower() or fs & 0x0002 or fs & 0x0200: continue
            weight=700 if "bold" in (family+style_name).lower() or ft["OS/2"].usWeightClass>=600 else 400
            faces[weight]=base64.b64encode(f.read_bytes()).decode()
        except Exception as e: print("Font skipped", f.name, str(e))
    if faces:
        rules="".join('@font-face{font-family:"B Nazanin";font-style:normal;font-weight:'+str(w)+';src:url(data:font/ttf;base64,'+v+') format("truetype");}' for w,v in faces.items())
        style=rules+style
        print("B Nazanin embedding weights:",sorted(faces))
ss=[]
if images:
    for label,name,cap in [
       ("محیط اسکچ و فرمان‌های رسم","sketch-fa.png","تصویر واقعی محیط فارسی نسخهٔ 1.0.1؛ نوار نتایج بالای بوم، درخت مدل کنار آن و سه مسیر پشتیبانی در سربرگ."),
       ("نمای اسکچ و واکنش تکیه‌گاه‌ها","sketch-en.png","نمونهٔ حل‌شده با واکنش‌های واقعی و کنترل‌های رسم دقیق."),
       ("نمای دوپنجرهٔ نتایج تحلیل","results-en.png","نمودار سازه در کنار جزئیات نتیجه، بدون نیاز به اسکرول کل صفحه."),
       ("نمای تمام‌عرض نتایج","results-expanded-en.png","در حالت جزئیات بزرگ، تمام فضای کاری به نمودار و داده‌ها اختصاص دارد."),
       ("راهنمای مدل","model-guide-en.png","راهنمای مدل در پنجره‌ای جدا از پنل خواص."),
       ("دایرهٔ مور و تنش عضو","member-workspace-en.png","نمای نتایج همان سازه، با کنترل موقعیت، زاویه و نمودارهای تنش."),
       ("جزئیات دایرهٔ مور","member-stress-en.png","تنش‌های اصلی، بیشینهٔ برش، تنش معادل ون‌مایزز و کنترل‌های موقعیت و زاویه."),
       ("شکل مود و کنترل‌های پخش","modal-en.png","شکل مود از حل عددی واقعی؛ دامنهٔ پخش صرفاً نمایشی است."),
       ("مرکز راهنمای آفلاین","help-scroll-en.png","فهرست موضوع‌ها و مقاله به‌طور مستقل پیمایش می‌شوند.")]:
        f=images/name
        if not f.exists():raise FileNotFoundError(f)
        ss.append((label,base64.b64encode(f.read_bytes()).decode(),cap))
cover='''<section class="cover"><div class="brand">MechFEM</div><div class="rule"></div><h1>راهنمای جامع کاربری نرم‌افزار</h1><h2>Windows • 1.0.1</h2><p class="desc">رسم، تحلیل سازه، مقاومت مصالح، اعتبارسنجی عددی و آموزش مرحله‌ای</p><p class="credit">طراحی و توسعهٔ نرم‌افزار: امیرمسعود هادی<br><bdi class="latin" dir="ltr">AmirMasouD Hadi · Computational Mechanics &amp; FEA</bdi></p><p class="url">github.com/revengeramh/MechFEM</p></section>'''
cover=cover.replace("هٔ", "ه ی").replace("ۀ", "ه ی").replace("ه‌ی", "ه ی")
toc='<section class="contents"><h1>فهرست مطالب</h1>'+''.join(f'<a href="#ch{i}"><span>{fa(i)}</span><span>{fmt(t)}</span></a>' for i,(t,_) in enumerate(sections+[(t,[]) for t,_,_ in ss],1))+'</section>'
chapters=''.join(f'<section id="ch{i}"><h2><span class="number">{fa(i)}.</span> {fmt(t)}</h2>{body(ls)}</section>' for i,(t,ls) in enumerate(sections,1))
figs=''.join(f'<section class="screenshot" id="ch{i}"><h2>{fa(i)}. {fmt(t)}</h2><figure><img alt="{esc(t)}" src="data:image/png;base64,{img}"><figcaption>{fmt(cap)}</figcaption></figure></section>' for i,(t,img,cap) in enumerate(ss,len(sections)+1))
out.write_text('<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>راهنمای جامع MechFEM 1.0.1</title><style>'+style+'</style></head><body>'+cover+toc+chapters+figs+'</body></html>',encoding='utf-8')
print(out,len(sections),len(ss),out.stat().st_size)
