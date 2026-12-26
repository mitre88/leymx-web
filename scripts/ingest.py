#!/usr/bin/env python3
"""Builds the free laws of the site from the official consolidated texts.

    python3 scripts/ingest.py            download (when missing), parse, write src/data/laws/*.json
    python3 scripts/ingest.py --offline  parse the files already in scripts/_work

Source: Cámara de Diputados, "Leyes Federales Vigentes" (diputados.gob.mx/LeyesBiblio), Word files.
The Word file keeps one paragraph per line, which the PDF does not, so nothing has to be re-joined.
The text of every article is copied as published. This script only cuts it into articles and tells
amendment notes apart from the text. Left out on purpose: the decree before the first article, the
transitory articles and reform decrees after the last one, the notes about headings ("Capítulo adicionado
DOF…") and the headings with no article under them; these last two are listed in scripts/_work/<CODE>.left.txt.
A ledger counts every character from the first article on: if they do not all land in a label, an article, a
heading or that list, the build stops.

Needs macOS `textutil` (reads the .doc). Checks at the end stop the build when the cut looks wrong.
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
import unicodedata
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORK = ROOT / "scripts" / "_work"
OUT = ROOT / "src" / "data" / "laws"
SEARCH = ROOT / "public" / "indice"   # what the search box downloads, one file per law (not under /leyes, which redirects)
BASE = "https://www.diputados.gob.mx/LeyesBiblio"

# code, slug, short name, full name, area, fewest articles expected, lowest number the last article may have
LAWS = [
    ("CPEUM", "constitucion", "Constitución", "Constitución Política de los Estados Unidos Mexicanos", "constitucional", 136, 136),
    ("CCF", "codigo-civil-federal", "Código Civil Federal", "Código Civil Federal", "civil", 3000, 3074),
    ("CPF", "codigo-penal-federal", "Código Penal Federal", "Código Penal Federal", "penal", 500, 429),
    ("LFT", "ley-federal-del-trabajo", "Ley Federal del Trabajo", "Ley Federal del Trabajo", "laboral", 1200, 1010),
]

def unaccent(s: str) -> str:
    return s.translate(str.maketrans("ÁÉÍÓÚáéíóú", "AEIOUaeiou"))


LATIN = "Bis|Ter|Qu[áa]ter|Quintus|Quinquies|Sextus|Sexies|Septimus|Septies|Octavus|Octies|Nonies|Decies|Undecies|Duodecies"
ARTICLE = re.compile(
    r"^(?:Art[íi]culo|ART[ÍI]CULO)\s+(?P<num>\d+)"
    r"(?P<ord>\s?[ºo°]\.?)?"
    r"(?:(?:\s?[-–]\s?(?P<letter>[A-ZÑ])(?=\s*[.\-–]|\s+(?i:" + LATIN + r")\b))|(?:\s(?P<spaced>[A-ZÑ])(?=\.\s?-|\.\s)))?"
    r"(?:\s?[-–]?\s?(?P<latin>(?i:" + LATIN + r"))\b)?"
    r"(?:\s(?P<sub>\d{1,2})(?=\s*[.\-–]))?"
    r"\s*(?P<sep>[.\-–]+)?\s*(?P<rest>.*)$"
)
END = re.compile(r"^(?:ART[IÍ]CULOS?\s+)?TRANSITORIOS?\s*:?$", re.I)
HEADING = re.compile(r"^(LIBRO|(?:PRIMERA|SEGUNDA|TERCERA|CUARTA|QUINTA)\s+PARTE|PARTE\s+(?:PRIMERA|SEGUNDA|TERCERA|CUARTA|QUINTA)|T[IÍ]TULO|CAP[IÍ]TULO|SECCI[OÓ]N|SUBSECCI[OÓ]N)\b", re.I)
NAMES = {unaccent(law[3]).upper() for law in LAWS}
LEVEL = {"LIBRO": 0, "PARTE": 1, "TITULO": 2, "CAPITULO": 3, "SECCION": 4, "SUBSECCION": 5}   # "TERCERA PARTE" and "PARTE SEGUNDA" → PARTE
NOTE = re.compile(
    r"^\(?(?:Art[íi]culo|P[áa]rrafo|Fracci[óo]n|Inciso|Subinciso|Apartado|Numeral|Base|Reforma|Fe de erratas|"
    r"Denominaci[óo]n|Disposici[óo]n|Ep[íi]grafe|Cap[íi]tulo|Secci[óo]n|T[íi]tulo|Libro|Nota|Aclaraci[óo]n|Encabezado|Derogad[oa]|Suspensi[óo]n)\b"
    r".{0,400}?DOF\s+\d{2}-\d{2}-\d{4}"
)
MARKER = re.compile(r"^(?:[IVXLCDM]+\s?[.\-–)]|[a-zñ]\)|\d{1,3}[.)]|[A-Z]\)|[A-Z]\.\s)")
REFORM = re.compile(r"[ÚU]ltimas?\s+reformas?\s+publicadas?\s+(?:en\s+el\s+)?(?:DOF\s+)?(\d{2})-(\d{2})-(\d{4})", re.I)
DATES = re.compile(r"^\d{2}-\d{2}-\d{4}(?:,\s*\d{2}-\d{2}-\d{4})*\.?$")


def plain(s: str) -> str:
    """One paragraph, as published, without the layout characters of the Word file."""
    s = unicodedata.normalize("NFC", s).replace("\x0c", " ").replace("\xa0", " ").replace("\t", " ")
    return re.sub(r" {2,}", " ", s).strip()


def fetch(code: str, offline: bool) -> str:
    WORK.mkdir(parents=True, exist_ok=True)
    doc, txt = WORK / f"{code}.doc", WORK / f"{code}.txt"
    if not doc.exists() or doc.stat().st_size < 50_000:
        if offline:
            sys.exit(f"{doc} is missing and --offline was given")
        subprocess.run(["curl", "-sS", "--fail", "--max-time", "180", "-A", "Mozilla/5.0",
                        "-o", str(doc), f"{BASE}/doc/{code}.doc"], check=True)
    subprocess.run(["textutil", "-convert", "txt", "-encoding", "UTF-8", "-output", str(txt), str(doc)], check=True)
    return txt.read_text(encoding="utf-8", errors="strict")


def table_rows(lines: list[str]) -> list[str]:
    """Word tables arrive as one cell per line ended by \\x07, and an empty \\x07 line closes the row."""
    out, row = [], []
    for ln in lines:
        if "\x07" not in ln:
            if row:
                out.append("\x07".join(row)); row = []
            out.append(ln)
            continue
        cells = ln.split("\x07")
        for i, cell in enumerate(cells[:-1]):
            if cell.strip() == "" and row and i == len(cells) - 2:
                out.append("\x07".join(row)); row = []
            else:
                row.append(cell)
        if cells[-1].strip():
            if row:
                out.append("\x07".join(row)); row = []
            out.append(cells[-1])
    if row:
        out.append("\x07".join(row))
    return out


def parse(code: str, raw: str, warn: list[str]):
    lines = table_rows(raw.split("\n"))
    m = REFORM.search(raw[:6000])
    reform = f"{m.group(3)}-{m.group(2)}-{m.group(1)}" if m else ""

    articles: list[dict] = []
    stack: list[dict] = []          # open headings, outermost first
    heading_open = False            # the lines that follow belong to the heading just read
    current: dict | None = None
    last = 0
    ended = False                   # the heading of the transitory articles was reached
    left: list[tuple[str, str]] = []   # lines after the first article that are on no page, with the reason
    seen: set[str] = set()
    # The ledger: every character read from the first article on must end in a label, a block, a heading or `left`.
    size = lambda text: sum(1 for c in text if not c.isspace() and c != "\x07")
    read = labels = 0
    headings: list[dict] = []          # every heading opened from the first article on

    def is_article(s: str):
        a = ARTICLE.match(s)
        if not a:
            return None
        # "Artículo 27 de la Constitución…" opens no article: an article has a separator or one of its suffixes.
        if not a["sep"] and not (a["letter"] or a["spaced"] or a["latin"] or a["ord"]):
            return None
        if not a["sep"] and a["rest"] and not a["rest"][:1].isupper() and not a["rest"].startswith("("):
            return None
        return a

    def next_text(i: int) -> str:
        for j in range(i + 1, min(i + 8, len(lines))):
            t = plain(lines[j])
            if t:
                return t
        return ""

    for i, ln in enumerate(lines):
        s = plain(ln)
        if not s:
            continue
        if articles and END.match(s):
            ended = True
            break

        a = is_article(s)
        if articles or a:
            read += size(s)
        if a:
            num = int(a["num"])
            if num < last or num - last > 60:
                warn.append(f"{code}: «{s[:70]}» after article {last} read as text")
                a = None
        if a:
            num = int(a["num"])
            letter = (a["letter"] or a["spaced"] or "").upper()
            latin = (a["latin"] or "").capitalize().replace("Quater", "Quáter")
            sub = a["sub"] or ""
            label = "Artículo " + str(num) + ("o." if a["ord"] and num < 10 else "")
            label += (f"-{letter}" if letter else "") + (f" {latin}" if latin else "") + (f" {sub}" if sub else "")
            slug = "-".join(x for x in [str(num), {"Ñ": "enie"}.get(letter, letter.lower()), unaccent(latin).lower(), sub] if x)
            if slug in seen:
                warn.append(f"{code}: second «{label}» read as text")
                current["blocks"].append({"t": "p", "x": s})
                continue
            seen.add(slug)
            for open_heading in stack:
                open_heading["used"] = True
            current = {
                "slug": slug, "n": num, "label": label,
                "path": [h["name"] + (" · " + " ".join(h["title"]) if h["title"] else "") for h in stack],
                "blocks": [],
            }
            rest = a["rest"].strip()
            labels += size(s) - size(rest)
            if rest:
                current["blocks"].append({"t": "n" if NOTE.match(rest) else "p", "x": rest})
            articles.append(current)
            last, heading_open = num, False
            continue

        h = HEADING.match(s)
        if h and len(s) < 140 and not NOTE.match(s):
            words = unaccent(h.group(1)).upper().split()
            level = LEVEL["PARTE" if "PARTE" in words else words[0]]
            del stack[next((k for k, x in enumerate(stack) if x["level"] >= level), len(stack)):]
            stack.append({"level": level, "name": s, "title": [], "used": False, "early": not articles})
            headings.append(stack[-1])
            heading_open = True
            continue
        if heading_open:
            if NOTE.match(s) or DATES.match(s):
                if articles:
                    left.append(("note about a heading", s))  # "Capítulo adicionado DOF…": says nothing about an article
            elif len(s) < 600:                               # some chapter names run past 200 characters
                stack[-1]["title"].append(s)
                if articles and stack[-1]["early"]:
                    stack[-1]["late"] = stack[-1].get("late", 0) + size(s)
            else:
                left.append(("TEXT AFTER A HEADING", s))
            continue
        if current is not None and (NOTE.match(s) or DATES.match(s)):
            notes = current["blocks"]
            if DATES.match(s) and notes and notes[-1]["t"] == "n":
                notes[-1]["x"] += " " + s       # a note that the Word file breaks in two
            else:
                notes.append({"t": "n", "x": s})
            continue
        # What an editor's note quotes from another law ("Nota: … Artículo 54.- …") is part of the note, not of the article.
        if current is not None and is_article(s) and current["blocks"] and current["blocks"][-1]["t"] == "n" \
                and current["blocks"][-1]["x"].startswith("Nota:"):
            current["blocks"].append({"t": "n", "x": s})
            continue
        # A short line without a full stop, right before a heading or an article, is a heading with no keyword.
        nxt = next_text(i)
        if (len(s) < 110 and s[:1].isupper() and not re.search(r"[.:;,]$|DOF|\d{2}-\d{2}-\d{4}", s) and not MARKER.match(s)
                and "\x07" not in s and (is_article(nxt) or (current is not None and HEADING.match(nxt)))):
            if current is None and unaccent(s).upper() in NAMES:
                continue            # the name of the law, printed above its first article
            del stack[next((k for k, x in enumerate(stack) if x["level"] >= 9), len(stack)):]
            stack.append({"level": 9, "name": s, "title": [], "used": False, "early": not articles})
            headings.append(stack[-1])
            continue
        if current is None:
            continue                # the decree that precedes the first article
        if "\x07" in s:
            current["blocks"].append({"t": "r", "x": [c.strip() for c in s.split("\x07")]})
        else:
            current["blocks"].append({"t": "p", "x": s})

    if not ended:
        sys.exit(f"CHECK FAILED {code}: the transitory articles were never reached")
    # A heading with no article under it (a repealed chapter, as a rule) is on no page: it goes to the list.
    shown = 0
    for h in headings:
        whole = h["name"] + " " + " ".join(h["title"])
        if not h["used"]:
            if not h["early"]:
                left.append(("heading with no article under it", whole))
            elif h.get("late"):
                sys.exit(f"CHECK FAILED {code}: the ledger cannot place the title of «{h['name']}»")
        elif not h["early"]:
            shown += size(whole)
        else:
            shown += h.get("late", 0)
    blocks = sum(size(b["x"] if b["t"] != "r" else "".join(b["x"])) for a in articles for b in a["blocks"])
    out = sum(size(text) for _, text in left)
    if read != labels + blocks + shown + out:
        sys.exit(f"CHECK FAILED {code}: {read:,} characters read from the first article on, but {labels:,} in labels + "
                 f"{blocks:,} in articles + {shown:,} in headings + {out:,} left out = {labels + blocks + shown + out:,}")
    print(f"  ledger {code}: {read:,} characters read = {labels:,} labels + {blocks:,} in articles + {shown:,} headings + {out:,} left out")
    lost = [text for why, text in left if why.isupper()]
    if lost:
        sys.exit(f"CHECK FAILED {code}: text of the law would be left out: «{lost[0][:90]}» ({len(lost)} lines)")
    (WORK / f"{code}.left.txt").write_text("\n".join(f"{why}\t{text}" for why, text in left) + "\n")
    return articles, reform, len(left)


def check(code: str, articles: list[dict], low: int, top: int, warn: list[str]) -> None:
    def stop(msg: str):
        sys.exit(f"CHECK FAILED {code}: {msg}")
    if len(articles) < low:
        stop(f"{len(articles)} articles, expected at least {low}")
    if articles[-1]["n"] < top:
        stop(f"last article is {articles[-1]['label']}, expected {top} or later")
    numbers = [a["n"] for a in articles]
    if numbers != sorted(numbers):
        stop("numbers go backwards")
    missing = sorted(set(range(1, numbers[-1] + 1)) - set(numbers))
    if missing:
        warn.append(f"{code}: no article numbered {missing[:20]}{'…' if len(missing) > 20 else ''} ({len(missing)})")
    for a in articles:
        text = [b["x"] for b in a["blocks"] if b["t"] == "p"]
        if not a["blocks"]:
            stop(f"{a['label']} is empty")
        first = a["blocks"][0]["x"] if a["blocks"][0]["t"] != "r" else "X"
        if first[:1].islower():
            stop(f"{a['label']} starts in lower case: «{first[:60]}»")
        if re.match(r"^(?:is|er|uáter|cties)\b", first):
            stop(f"{a['label']} starts with a cut suffix")
        if any(END.match(t) for t in text):
            stop(f"{a['label']} holds the transitory articles")


def main() -> int:
    offline = "--offline" in sys.argv
    OUT.mkdir(parents=True, exist_ok=True)
    SEARCH.mkdir(parents=True, exist_ok=True)
    warn: list[str] = []
    index = []
    for code, slug, short, full, area, low, top in LAWS:
        articles, reform, left = parse(code, fetch(code, offline), warn)
        check(code, articles, low, top, warn)
        if not reform:
            warn.append(f"{code}: date of the last amendment not found")
        chars = sum(len(b["x"]) if b["t"] != "r" else sum(map(len, b["x"])) for a in articles for b in a["blocks"])
        # The search file leaves the amendment notes out and keeps the start of the few very long articles.
        rows = [[a["slug"], a["label"], " ".join(b["x"] if b["t"] == "p" else " ".join(b["x"]) for b in a["blocks"] if b["t"] != "n")[:6000]]
                for a in articles]
        (SEARCH / f"{slug}.json").write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + "\n")
        (OUT / f"{slug}.json").write_text(json.dumps({"code": code, "articles": articles}, ensure_ascii=False, separators=(",", ":")) + "\n")
        index.append({"code": code, "slug": slug, "short": short, "name": full, "area": area,
                      "articles": len(articles), "reform": reform, "source": f"{BASE}/pdf/{code}.pdf"})
        print(f"{code}: {len(articles)} articles, {chars:,} characters, last amendment {reform or '?'}, "
              f"{left} lines left out, listed in scripts/_work/{code}.left.txt")
    (OUT / "index.json").write_text(json.dumps({"fetched": date.today().isoformat(), "laws": index}, ensure_ascii=False, indent=2) + "\n")
    for w in warn:
        print("  note:", w)
    return 0


if __name__ == "__main__":
    sys.exit(main())
