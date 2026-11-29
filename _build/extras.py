"""Flashcards + progress dashboard, generated from the same sources."""
import json, re, html, pathlib

def _txt(s):
    s = re.sub(r"<[^>]+>", " ", s)
    return re.sub(r"\s+", " ", html.unescape(s)).strip()

def extract_cards(src_d1: pathlib.Path):
    cards = []
    for d in sorted(p for p in src_d1.iterdir() if p.is_dir()):
        t = "\n".join(f.read_text(encoding="utf-8") for f in sorted(d.glob("*.html")))
        m = re.search(r"<!--\s*title:\s*(.*?)\s*\|", t)
        page = m.group(1) if m else d.name
        h3 = ""
        pos = 0
        toks = re.finditer(r"<h3[^>]*>(.*?)</h3>|<div class=\"mcq\" data-ans=\"([ABCD])\">(.*?)</ol>\s*<div class=\"exp\">(.*?)</div>\s*</div>", t, re.S)
        for k in toks:
            if k.group(1) is not None:
                h3 = _txt(k.group(1)); h3 = re.sub(r"\bDone\b", "", h3).strip(); continue
            ans, body, exp = k.group(2), k.group(3), _txt(k.group(4))
            q = re.search(r'<p class="q">(.*?)</p>', body, re.S); qta = re.search(r'<p class="qta">(.*?)</p>', body, re.S)
            opts = [_txt(x) for x in re.findall(r"<li[^>]*>(.*?)</li>", body, re.S)]
            if not q or len(opts) != 4: continue
            qt = re.sub(r"^\s*\d+\.\s*", "", _txt(q.group(1)))
            cards.append({"p": page, "d": d.name[:2], "t": h3, "q": qt, "qa": _txt(qta.group(1)) if qta else "", "o": opts, "a": "ABCD".index(ans), "e": exp})
    return cards


def build_cards(root: pathlib.Path, src: pathlib.Path):
    cards = extract_cards(src / "d1")
    a = root / "assets"; a.mkdir(exist_ok=True)
    (a / "cards.js").write_text("window.CARDS=" + json.dumps(cards, ensure_ascii=False).replace("</", "<\\/") + ";", encoding="utf-8")
    return len(cards)


def build_keys(root: pathlib.Path, built):
    keys = {}
    for name, p in built:
        if not name.startswith("Paper-"):
            continue
        q = []
        for s in p["sections"]:
            for x in s["questions"]:
                q.append([f"{s['key']}-{x['n']}", x["subject"], x["topic"], x["ans"].upper()])
        keys[str(int(p["id"]))] = {"title": p["title_en"].replace("Mock Paper", "Paper"), "q": q}
    a = root / "assets"; a.mkdir(exist_ok=True)
    (a / "keys.js").write_text("window.PAPERKEYS=" + json.dumps(keys, ensure_ascii=False).replace("</", "<\\/") + ";", encoding="utf-8")
