#!/usr/bin/env python3
"""Builds the TNUSRB SI prep site from _src.

_src/d1/NN-Slug/*.html     -> D1-Study-Content/NN-Slug.html
_src/d2/*.html             -> D2-Exam-Intelligence-Handbook.html
_src/d3/...                -> D3-Mock-Papers/Paper-NN.html, Real-*.html
_build/assets/*            -> assets/  (+ generated data.js, cards.js, keys.js)
Usage: python3 _build/build.py [--check]
"""
import json, re, sys, shutil, pathlib, html, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, B = ROOT / "_src", ROOT / "_build"
errors = []
VER = str(int(time.time()))
FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
         '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Tamil:wght@400;500;600;700;800&display=swap" rel="stylesheet">')
EARLY = ("<script>try{var p=JSON.parse(localStorage.getItem('tnusrb2:prefs')||'{}');"
         "if(p.sideOff)document.documentElement.classList.add('side-off');if(p.tocOff)document.documentElement.classList.add('toc-off');"
         "if(p.theme&&p.theme!=='system')document.documentElement.setAttribute('data-theme',p.theme);"
         "if(p.fs)document.documentElement.style.setProperty('--fs',p.fs+'px')}catch(e){}</script>")

SHORT = {"01": "Start here", "02": "Tamil grammar", "03": "Tamil literature", "04": "History", "05": "Polity & Constitution",
         "06": "Geography", "07": "Physics & Chemistry", "08": "Biology & Environment", "09": "Economy & Current affairs",
         "10": "Numerical ability", "11": "Reasoning & Mental ability", "12": "Communication skills", "13": "Static GK & Tamil lessons",
         "14": "Figure reasoning", "15": "Science boosters", "16": "Economy & institutions", "17": "World geography & static GK", "18": "Current affairs 2024–26", "19": "Science details pass", "20": "English grammar rulebook", "21": "Tamil Nadu & India geography detail", "22": "Physical tests & viva"}
GROUPS = [("Start here", ["01"]), ("Tamil Eligibility Test", ["02", "03"]),
          ("Main exam · General Knowledge", ["04", "05", "06", "07", "08", "09", "13", "15", "16", "17", "18", "19", "21"]),
          ("Main exam · Psychology test", ["10", "11", "12", "20", "14"]),
          ("Strategy", ["HB", "22"]), ("Practice", ["FL", "MK", "PQ", "DB"])]
ORDER = [i for g in GROUPS for i in g[1] if i.isdigit()]


# ---------------------------------------------------------------- validation
def check_fragment(name, text):
    for i, m in enumerate(re.finditer(r'<div class="mcq"([^>]*)>(.*?)</ol>', text, re.S)):
        attrs, body = m.group(1), m.group(2)
        if not re.search(r'data-ans="([ABCD])"', attrs):
            errors.append(f"{name}: MCQ #{i+1} missing/invalid data-ans")
        n = len(re.findall(r"<li[ >]", body))
        if n != 4:
            errors.append(f"{name}: MCQ #{i+1} has {n} options")
    for tag in ("details", "table", "ol", "ul"):
        o, c = len(re.findall(rf"<{tag}[\s>]", text)), len(re.findall(rf"</{tag}>", text))
        if o != c:
            errors.append(f"{name}: <{tag}> open {o} / close {c}")
    o, c = len(re.findall(r"<div[\s>]", text)), len(re.findall(r"</div>", text))
    if o != c:
        errors.append(f"{name}: <div> open {o} / close {c}")


def check_paper(name, p):
    seen = set()
    for s in p["sections"]:
        exp_n = s.get("expected_count")
        if exp_n and len(s["questions"]) != exp_n:
            errors.append(f"{name}/{s['key']}: {len(s['questions'])} questions, expected {exp_n}")
        for i, q in enumerate(s["questions"]):
            tag = f"{name}/{s['key']}/Q{q.get('n')}"
            if q.get("n") != s.get("start", 1) + i:
                errors.append(f"{tag}: numbering out of order (expected {s.get('start', 1) + i})")
            for k in ("subject", "topic", "diff", "ans", "exp_en"):
                if not q.get(k):
                    errors.append(f"{tag}: missing {k}")
            if q.get("ans", "").upper() not in ("A", "B", "C", "D"):
                errors.append(f"{tag}: bad ans {q.get('ans')}")
            if not (q.get("q_ta") or q.get("q_en")):
                errors.append(f"{tag}: no question text")
            for k in ("o_ta", "o_en"):
                if k in q and len(q[k]) != 4:
                    errors.append(f"{tag}: {k} has {len(q[k])} options")
            key = (q.get("q_en") or q.get("q_ta") or "").strip().lower()[:120]
            if key in seen:
                errors.append(f"{tag}: duplicate question text in paper")
            seen.add(key)


# ---------------------------------------------------------------- helpers
def strip(s):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s))).strip()


def slug(text):
    s = re.sub(r"[^a-z0-9஀-௿]+", "-", strip(text).lower()).strip("-")
    return (s or "s")[:60].strip("-") or "s"


def add_ids(text):
    """Give every h2/h3 a stable id; return (html, headings[])."""
    used, heads = {}, []

    def rep(m):
        tag, attrs, inner = m.group(1), m.group(2), m.group(3)
        t = strip(inner)
        s = slug(t)
        n = used.get(s, 0); used[s] = n + 1
        hid = s if n == 0 else f"{s}-{n+1}"
        heads.append({"tag": tag, "id": hid, "t": t})
        attrs = re.sub(r'\s*id="[^"]*"', "", attrs)
        return f'<{tag}{attrs} id="{hid}">{inner}</{tag}>'
    out = re.sub(r"<(h[23])([^>]*)>(.*?)</\1>", rep, text, flags=re.S)
    return out, heads


def topics_from(text, heads):
    """h3 topics with priority/time/day pills."""
    res, h2 = [], ""
    pos = [(m.start(), m.group(1), m.group(2)) for m in re.finditer(r'<(h[23])[^>]*id="([^"]+)"', text)]
    for i, (p0, tag, hid) in enumerate(pos):
        end = pos[i + 1][0] if i + 1 < len(pos) else len(text)
        h = next(x for x in heads if x["id"] == hid)
        if tag == "h2":
            h2 = h["t"]; continue
        seg = text[p0:end]
        pri = (re.search(r'class="pill (high|medium|low)"', seg) or [None, ""])[1]
        tm = re.search(r'class="pill time">(.*?)</span>', seg); dy = re.search(r'class="pill day">(.*?)</span>', seg)
        res.append({"id": hid, "t": h["t"], "h2": h2 or "Topics", "pri": pri, "time": strip(tm.group(1)) if tm else "", "day": strip(dy.group(1)) if dy else "", "mcq": len(re.findall(r'class="mcq"', seg))})
    return res


SHELL = """<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<meta name="description" content="TNUSRB Sub-Inspector exam preparation: study notes, mock papers, flashcards and progress tracking.">
<meta name="theme-color" content="#2563eb"><link rel="icon" href="{base}assets/icon.svg" type="image/svg+xml"><link rel="manifest" href="{base}manifest.webmanifest">
{fonts}<link rel="stylesheet" href="{base}assets/site.css?v={ver}">{early}
</head>
<body data-kind="{kind}">
<a class="skip" href="#page">Skip to content</a>
<header class="nav" id="nav"></header><div class="rp" id="rp"></div>
<div class="layout"><aside class="side" id="side" aria-label="Navigation"></aside>
<main class="main"><div class="main-in"><article class="page" id="page">
{content}
</article><aside class="toc" id="toc" aria-label="On this page"></aside></div></main></div>
<script>window.BASE={base_js};window.PAGE_ID={pid_js};window.PAGE_KIND={kind_js};{extra_js}</script>
<script src="{base}assets/data.js?v={ver}"></script>{scripts}<script src="{base}assets/site.js?v={ver}"></script>
</body></html>
"""


def shell(title, content, base, kind, pid="", scripts="", extra_js=""):
    return SHELL.format(title=html.escape(title) + " · TNUSRB SI Prep", fonts=FONTS, base=base, early=EARLY, kind=kind, content=content,
                        base_js=json.dumps(base), pid_js=json.dumps(pid), kind_js=json.dumps(kind), scripts=scripts, extra_js=extra_js, ver=VER)


def crumbs(items):
    out = []
    for i, (label, url) in enumerate(items):
        last = i == len(items) - 1
        out.append(f'<span class="cur">{html.escape(label)}</span>' if last else f'<a href="{url}">{html.escape(label)}</a>')
    return '<nav class="crumbs" aria-label="Breadcrumb">' + '<span class="sep">›</span>'.join(out) + "</nav>"


# ---------------------------------------------------------------- study pages
SITE = {"pages": {}, "order": ORDER, "groups": [{"name": n, "items": i} for n, i in GROUPS], "papers": [], "real": [], "pyq": [], "plan": [], "fast": [], "hb": []}
RAW = {}


def collect_d1():
    for d in sorted(p for p in (SRC / "d1").iterdir() if p.is_dir()):
        parts = sorted(d.glob("*.html"))
        if not parts:
            continue
        texts = []
        for f in parts:
            t = f.read_text(encoding="utf-8"); check_fragment(f"{d.name}/{f.name}", t); texts.append(t)
        t = "\n".join(texts)
        m = re.match(r"\s*<!--\s*title:\s*(.*?)\s*\|\s*crumb:\s*(.*?)\s*-->", t)
        title = m.group(1) if m else d.name
        t = re.sub(r"^\s*<!--.*?-->", "", t, count=1, flags=re.S)
        t, heads = add_ids(t)
        pid = d.name[:2]
        icon = (re.search(r'<div class="cover-icon">(.*?)</div>', t) or [None, "📄"])[1]
        sub = (re.search(r'<p class="subtitle">(.*?)</p>', t, re.S) or [None, ""])[1]
        tops = topics_from(t, heads)
        SITE["pages"][pid] = {"id": pid, "title": title, "short": SHORT.get(pid, title), "icon": strip(icon), "url": f"D1-Study-Content/{d.name}.html",
                              "sub": strip(sub), "topics": tops, "mcq": sum(x["mcq"] for x in tops)}
        RAW[pid] = (t, d.name)


def collect_d2():
    files = sorted((SRC / "d2").glob("*.html"))
    if not files:
        return
    texts = []
    for f in files:
        t = f.read_text(encoding="utf-8"); check_fragment(f.name, t); texts.append(t)
    t = re.sub(r"^\s*<!--.*?-->", "", "\n".join(texts), count=1, flags=re.S)
    t, heads = add_ids(t)
    SITE["hb"] = [{"t": h["t"], "id": h["id"]} for h in heads]
    tops = topics_from(t, heads)
    SITE["pages"]["HB"] = {"id": "HB", "title": "Exam Intelligence & Shortcut Handbook", "short": "Exam handbook", "icon": "🎯", "url": "D2-Exam-Intelligence-Handbook.html",
                           "sub": "", "topics": tops, "mcq": 0}
    RAW["HB"] = (t, None)


def parse_plan():
    d = SRC / "d1" / "01-Start-Here"

    def rows(files):
        out = {}
        for f in files:
            p = d / f
            if not p.exists():
                continue
            for tr in re.findall(r"<tr>(.*?)</tr>", p.read_text(encoding="utf-8"), re.S):
                tds = re.findall(r"<td[^>]*>(.*?)</td>", tr, re.S)
                if len(tds) < 2:
                    continue
                m = re.fullmatch(r"(\d+)( R)?(?:\s*[–-]\s*(\d+)( R)?)?", strip(tds[0]))
                if not m:
                    continue
                a, ra = int(m.group(1)), bool(m.group(2)); b2 = int(m.group(3)) if m.group(3) else a; rb = bool(m.group(4))
                if len(tds) >= 5:
                    s3, pr = [x.strip() for x in tds[1:4]], tds[4].strip()
                elif len(tds) == 4:
                    s3, pr = [x.strip() for x in tds[1:4]], ""
                else:
                    s3, pr = [tds[1].strip()], (tds[2].strip() if len(tds) > 2 else "")
                for dn in range(a, b2 + 1):
                    out[dn] = {"d": dn, "r": (dn == a and ra) or (dn == b2 and rb), "s": s3, "p": pr}
        return [out[k] for k in sorted(out)]
    SITE["plan"] = rows(["01-part3.html", "01-part4.html", "01-part5.html"])
    SITE["fast"] = rows(["01-part6.html"])
    names = {}
    for pid, p in SITE["pages"].items():
        if pid == "HB":
            continue
        for t in p["topics"]:
            names.setdefault(html.escape(t["t"], quote=False), (p["url"], t["id"]))
    if not names:
        return
    rx = re.compile("|".join(re.escape(n) for n in sorted(names, key=len, reverse=True)))

    def link(s):
        parts = re.split(r"(<[^>]+>)", s); depth = 0; out = []
        for i, seg in enumerate(parts):
            if i % 2:
                if seg.startswith("<a"):
                    depth += 1
                if seg.startswith("</a"):
                    depth -= 1
                out.append(seg)
            elif depth == 0:
                out.append(rx.sub(lambda m: '<a href="' + names[m.group(0)][0] + "#" + names[m.group(0)][1] + '" data-rel>' + m.group(0) + "</a>", seg))
            else:
                out.append(seg)
        return "".join(out)
    for key in ("plan", "fast"):
        for r in SITE[key]:
            r["s"] = [link(x) for x in r["s"]]; r["p"] = link(r["p"])


def build_study_pages():
    out = ROOT / "D1-Study-Content"; out.mkdir(exist_ok=True)
    for pid, (t, fname) in RAW.items():
        if pid == "HB":
            continue
        p = SITE["pages"][pid]
        group = next((n for n, ids in GROUPS if pid in ids), "Study")
        c = crumbs([("Home", "../index.html"), (group, "../index.html#" + slug(group)), (p["short"], "")]) + t
        (out / f"{fname}.html").write_text(shell(p["title"], c, "../", "study", pid), encoding="utf-8")
    if "HB" in RAW:
        c = crumbs([("Home", "index.html"), ("Strategy", "index.html#strategy"), ("Exam handbook", "")]) + RAW["HB"][0]
        (ROOT / "D2-Exam-Intelligence-Handbook.html").write_text(shell("Exam Intelligence & Shortcut Handbook", c, "", "handbook", "HB"), encoding="utf-8")


# ---------------------------------------------------------------- papers
def natkey(p):
    return [int(x) if x.isdigit() else x for x in re.split(r"(\d+)", p.name)]


PURPOSE_SHORT = {1: "Diagnostic", 2: "History & Polity", 3: "Geography & Science", 4: "Maths & Numerical", 5: "Reasoning", 6: "Tamil & Communication", 7: "Balanced", 8: "Higher difficulty", 9: "Exam-level", 10: "Final simulation"}


def paper_page(p, url, base="../"):
    data = json.dumps(p, ensure_ascii=False).replace("</", "<\\/")
    return shell(p["title_en"], '<div id="paperApp"></div>', base, "paper", "",
                 scripts=f'<script src="{base}assets/paper.js?v={VER}"></script>', extra_js="window.PAPER_URL=" + json.dumps(url) + ";window.PAPER=" + data + ";")


def build_d3():
    out = ROOT / "D3-Mock-Papers"; out.mkdir(exist_ok=True)
    cfg = json.loads((SRC / "d3" / "papers.json").read_text(encoding="utf-8"))
    built = []
    for head in cfg["papers"]:
        pid = int(head["id"]); name = f"paper-{pid:02d}"
        p = dict(head); p["sections"] = []
        for sec in cfg["sections"]:
            s = dict(sec); qs = []
            for f in sorted((SRC / "d3" / "parts").glob(f"{name}-{sec['key'].lower()}-*.json"), key=natkey):
                try:
                    qs += json.loads(f.read_text(encoding="utf-8"))
                except json.JSONDecodeError as e:
                    errors.append(f"{f.name}: JSON error {e}")
            s["questions"] = qs; p["sections"].append(s)
        if not any(s["questions"] for s in p["sections"]):
            continue
        check_paper(name, p)
        fn = f"Paper-{pid:02d}.html"; url = f"D3-Mock-Papers/{fn}"
        (out / fn).write_text(paper_page(p, url), encoding="utf-8")
        SITE["papers"].append({"n": pid, "title": p["title_en"], "short": f"Paper {pid} · {PURPOSE_SHORT.get(pid, '')}", "url": url, "purpose": p.get("purpose", ""),
                               "total": sum(len(s["questions"]) for s in p["sections"])})
        built.append((fn, p))
    for f in sorted((SRC / "d3" / "real").glob("*.json")):
        try:
            rp = json.loads(f.read_text(encoding="utf-8"))
        except json.JSONDecodeError as e:
            errors.append(f"{f.name}: JSON error {e}"); continue
        check_paper("real/" + f.name, rp)
        fn = f"Real-{rp['id']}.html"; url = f"D3-Mock-Papers/{fn}"
        (out / fn).write_text(paper_page(rp, url), encoding="utf-8")
        short = re.sub(r"^Real\s*(SI\s*)?", "", rp["title_en"]).split("(")[0].strip(" –-")
        SITE["real"].append({"id": rp["id"], "title": rp["title_en"], "short": short, "url": url, "purpose": rp.get("purpose", ""), "total": sum(len(s["questions"]) for s in rp["sections"])})
        built.append((fn, rp))
    return built


# ---------------------------------------------------------------- past question papers (PDF library)
def build_pyq():
    cfg = json.loads((SRC / "pyq" / "papers.json").read_text(encoding="utf-8"))
    out = []
    for p in cfg:
        if not (ROOT / p["file"]).exists():
            errors.append(f"pyq: missing encrypted file {p['file']} (run _build/encrypt_pdfs.py)"); continue
        out.append(dict(p))
    vault_file = ROOT / "D4-Question-Papers" / "vault.json"
    if not vault_file.exists():
        errors.append("pyq: D4-Question-Papers/vault.json is missing (run _build/encrypt_pdfs.py)")
    else:
        SITE["pyqvault"] = json.loads(vault_file.read_text(encoding="utf-8"))
    for stray in (ROOT / "D4-Question-Papers").rglob("*.pdf"):
        errors.append(f"pyq: plain PDF found in the publishable folder: {stray.relative_to(ROOT)} (keep PDFs in _private/pdf)")
    SITE["pyq"] = out
    lib = (crumbs([("Home", "index.html"), ("Past papers", "")])
           + '<div class="cover-icon">🗂️</div><h1>Past question papers</h1>'
           + f'<p class="subtitle">{len(out)} original TNUSRB Sub-Inspector papers, {min(p["year"] for p in out)} to {max(p["year"] for p in out)}, in one place. Open any paper here, mark it done, and take the newest ones as interactive tests.</p><div id="pyqApp"></div>')
    (ROOT / "question-papers.html").write_text(shell("Past question papers", lib, "", "pyq", "", scripts=f'<script src="assets/vault.js?v={VER}"></script><script src="assets/pyq.js?v={VER}"></script>'), encoding="utf-8")
    d4 = ROOT / "D4-Question-Papers"; d4.mkdir(exist_ok=True)
    view = '<div id="pyqView"><p class="subtitle">Loading paper…</p></div>'
    (d4 / "viewer.html").write_text(shell("Past question paper", view, "../", "pyqview", "", scripts=f'<script src="../assets/vault.js?v={VER}"></script><script src="../assets/pyqview.js?v={VER}"></script>'), encoding="utf-8")
    return len(out)


# ---------------------------------------------------------------- home
def tile(href, emoji, title, desc, extra="", attrs=""):
    return (f'<a class="tile" href="{href}" {attrs}><div class="ti"><span class="em">{emoji}</span><span>{html.escape(title)}</span></div>'
            f'<div class="d">{html.escape(desc)}</div>{extra}</a>')


def build_home():
    n_top = sum(len(p["topics"]) for k, p in SITE["pages"].items() if k != "HB")
    n_mcq = sum(p["mcq"] for p in SITE["pages"].values())
    start = SITE["pages"]["01"]["url"]
    subj = ""
    for gname, ids in GROUPS:
        pages = [i for i in ids if i.isdigit()]
        if not pages:
            continue
        subj += f'<div class="sectitle" id="{slug(gname)}"><h2>{html.escape(gname)}</h2></div><div class="grid2">'
        for i in pages:
            p = SITE["pages"].get(i)
            if not p:
                continue
            desc = p["sub"][:112] + ("…" if len(p["sub"]) > 112 else "")
            pb = f'<div class="pb"><i></i></div><div class="foot"><span class="pf">Not started</span><span>{len(p["topics"])} topics</span></div>'
            subj += tile(p["url"], p["icon"], p["short"], desc, pb, f'data-pg="{i}"')
        subj += "</div>"
    mocks = "".join(tile(q["url"], "📝", q["short"], f'{q["total"]} questions · 100 Tamil + 80 GK + 60 Psychology', '<div class="foot"><span class="pf">Not attempted</span><span></span></div>', f'data-paper="{q["n"]}"') for q in SITE["papers"])
    real = "".join(tile(q["url"], "📜", q["short"], f'{q["total"]} real questions · official answer key', '<div class="foot"><span class="pf">Real exam paper</span><span></span></div>') for q in SITE["real"])
    paces = (tile(start, "🐢", "Steady · 90 days", "4 hours a day. Every topic in full detail, with a mock paper every week from day 71.")
             + tile(start, "⚡", "Fast track · 60 days", "Already strong? The compressed plan with the high-priority topics first.")
             + tile("D2-Exam-Intelligence-Handbook.html", "🎯", "Last 15 days", "Handbook, formula sheets and the revision plan. Use Revise mode on the study pages."))
    tools = (tile("D2-Exam-Intelligence-Handbook.html", "🎯", "Exam handbook", "Question patterns, formulas, shortcuts, one-page revision sheets.")
             + tile("question-papers.html", "🗂️", "Past question papers", f"{len(SITE['pyq'])} original papers, 2010 to 2025.")
             + tile("flashcards.html", "🃏", "Flashcards", f"{n_mcq} questions as spaced-repetition cards.")
             + tile("dashboard.html", "📊", "My progress", "Scores, subject accuracy and your weakest topics."))

    def info(em, t, d):
        return f'<div class="tile" style="cursor:default"><div class="ti"><span class="em">{em}</span><span>{t}</span></div><div class="d">{d}</div></div>'
    how = (info("📘", "Learn · Revise · Test", "Switch the whole site between full explanations, key points only, or questions only.")
           + info("🖍", "Highlight as you read", "Select any text and pick a colour. Your highlights are saved on that page.")
           + info("⌘", "Search everything", "Press <b>/</b> or <b>⌘K</b> to jump to any topic, paper or action. Tamil words work too.")
           + info("★", "Mastery marks", "Finish a topic's questions with 80% or more and it is marked mastered in the side menu."))
    ys = sorted({p["year"] for p in SITE["pyq"]}, reverse=True)
    pyq = tile("question-papers.html", "🗂️", "All past papers", f"{len(SITE['pyq'])} PDFs from {ys[-1]} to {ys[0]}. Search, filter and mark them done.", '<div class="foot"><span class="pf">Open the library</span><span></span></div>')
    pyq += "".join(tile(f"question-papers.html#y{y}", "📅", str(y), f"{sum(1 for p in SITE['pyq'] if p['year'] == y)} papers") for y in ys)
    content = f"""{crumbs([("Home", "")])}
<section class="hero"><h1>TNUSRB SI Prep</h1>
<p>Everything for the Sub-Inspector exam in one place: {len(SITE['pages']) - 1} study pages, {len(SITE['papers'])} bilingual mock papers and {len(SITE['real'])} real past papers. Learn at your own speed, in Tamil and English.</p>
<div class="cta"><a class="btn primary" id="homeContinue" href="#" hidden>Continue</a><a class="btn primary" href="{start}">Start here</a><button class="btn" id="homeTodayBtn" type="button">Today's plan</button><button class="btn" id="homeSearchBtn" type="button">Search everything · ⌘K</button></div></section>
<div class="statrow"><div class="stat" id="hsDone"></div><div class="stat" id="hsAcc"></div><div class="stat" id="hsMock"></div><div class="stat" id="hsTime"></div></div>
<div class="sectitle"><h2>Today</h2><small>Your plan, one day at a time</small></div><div id="homeToday"></div>
<div class="sectitle"><h2>Pick your pace</h2><small>Switch any time, nothing is locked</small></div><div class="grid2">{paces}</div>
<div class="sectitle"><h2>How this site helps you learn</h2></div><div class="grid2">{how}</div>
{subj}
<div class="sectitle" id="strategy-tools"><h2>Strategy and practice tools</h2></div><div class="grid2">{tools}</div>
<div class="sectitle" id="mocks"><h2>Mock papers</h2><small>Original, bilingual, exam pattern</small></div><div class="grid2">{mocks}</div>
<div class="sectitle"><h2>Real past papers</h2><small>With the official answer keys</small></div><div class="grid2">{real}</div>
<div class="sectitle" id="pyq"><h2>Past question papers</h2><small>Original PDFs, by year</small></div><div class="grid2">{pyq}</div>
<p style="color:var(--fg-3);font-size:13px;margin-top:30px">Exam pattern (official 2025 syllabus): Tamil Eligibility Test 100 marks, minimum 40. Main exam 140 questions of ½ mark (GK 80, Psychology 60), 2½ hours, minimum 25 of 70.</p>"""
    (ROOT / "index.html").write_text(shell("Home", content, "", "home", ""), encoding="utf-8")
    return n_top, n_mcq


# ---------------------------------------------------------------- assets & tools
def write_assets():
    a = ROOT / "assets"; a.mkdir(exist_ok=True)
    for f in (B / "assets").glob("*"):
        if f.is_file():
            shutil.copy(f, a / f.name)
    site = json.dumps(SITE, ensure_ascii=False).replace("</", "<\\/")
    (a / "data.js").write_text("window.SITE=" + site + ";", encoding="utf-8")


def write_tools(built):
    import extras
    n = extras.build_cards(ROOT, SRC)
    flash = ('<div class="cover-icon">🃏</div><h1>Flashcards</h1><p class="subtitle">Every practice question as a card. Think of the answer, reveal it, then say whether you knew it. Cards you miss come back sooner.</p><div id="flashApp"></div>')
    (ROOT / "flashcards.html").write_text(shell("Flashcards", crumbs([("Home", "index.html"), ("Flashcards", "")]) + flash, "", "flash", "", scripts=f'<script src="assets/cards.js?v={VER}"></script><script src="assets/flash.js?v={VER}"></script>'), encoding="utf-8")
    extras.build_keys(ROOT, built)
    dash = ('<div class="cover-icon">📊</div><h1>My progress</h1><p class="subtitle">Built from your practice and the mock papers you have submitted in this browser.</p><div id="dashApp"></div>')
    (ROOT / "dashboard.html").write_text(shell("My progress", crumbs([("Home", "index.html"), ("My progress", "")]) + dash, "", "dash", "", scripts=f'<script src="assets/keys.js?v={VER}"></script><script src="assets/dash.js?v={VER}"></script>'), encoding="utf-8")
    return n


if __name__ == "__main__":
    collect_d1(); collect_d2(); parse_plan()
    build_study_pages()
    built = build_d3()
    n_pyq = build_pyq()
    n_top, n_mcq = build_home()
    n_cards = write_tools(built)
    write_assets()
    print(f"Past question papers: {n_pyq}")
    print(f"Study pages: {len(SITE['pages']) - 1} | topics: {n_top} | MCQs: {n_mcq} | flashcards: {n_cards} | plan days: {len(SITE['plan'])}/{len(SITE['fast'])}")
    for n, p in built:
        print(f"  {n}: " + ", ".join(f"{s['key']}={len(s['questions'])}" for s in p["sections"]))
    if errors:
        print(f"\n{len(errors)} problem(s):"); [print("  -", e) for e in errors[:200]]
        sys.exit(1 if "--check" in sys.argv else 0)
    print("OK")
