#!/usr/bin/env python3
"""humanize.py - strip the machine fingerprint out of a draft.

    python3 humanize.py draft.txt --report         clean it, show what changed
    python3 humanize.py draft.txt -o clean.txt     write the cleaned text to a file
    cat draft.txt | python3 humanize.py -          read stdin, write stdout

What it fixes by itself:
  1. invisible characters (zero-width, soft hyphen, BOM, tag characters, ...)
  2. typography (em dash, curly quotes, ellipsis, bullet characters, ...)
  3. the slop lexicon in slop.json (stock words swapped for plain ones)

What it only flags, because it needs judgement: the structural tells
("it's not just X, it's Y", emoji bullet lists, hashtag walls, follow bait).
Rewrite those lines yourself, then run detect.py.

Standard library only. Nothing is uploaded; everything runs locally.
Hashtags, @mentions, URLs and emails are never touched.
detect.py imports the helpers in this file, so keep the two together.
"""
import argparse
import json
import os
import re
import sys
import unicodedata
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_LEXICON = os.path.join(HERE, "slop.json")


# --------------------------------------------------------------------------
# lexicon
# --------------------------------------------------------------------------

def _norm(s):
    return " ".join(s.lower().replace("\u2019", "'").split())


def _build_word_rx(table):
    alts = []
    for key in sorted(table, key=len, reverse=True):
        parts = []
        for part in key.split(" "):
            esc = re.escape(part).replace("\\'", "'").replace("'", "['\u2019]")
            parts.append(esc)
        alts.append(r"\s+".join(parts))
    return re.compile(r"(?<![\w])(?:%s)(?![\w])" % "|".join(alts), re.I)


def load_lexicon(path=None):
    path = path or DEFAULT_LEXICON
    with open(path, encoding="utf-8") as fh:
        raw = json.load(fh)
    lex = {
        "path": path,
        "invisible": raw["invisible"],
        "typography": raw["typography"],
        "words": raw["words"] + raw.get("words_instagram", []),
        "structural": raw["structural"] + raw.get("structural_instagram", []),
    }
    table = {}
    for cls in lex["invisible"]:
        for spec in cls["ranges"]:
            lo, _, hi = spec.partition("-")
            lo = int(lo, 16)
            hi = int(hi, 16) if hi else lo
            for cp in range(lo, hi + 1):
                table[cp] = cls
    lex["_inv"] = table
    lex["_wtable"] = {_norm(w["from"]): w["to"] for w in lex["words"]}
    lex["_wrx"] = _build_word_rx(lex["_wtable"])
    lex["_srx"] = [
        (rule, re.compile(rule["regex"], re.M | (0 if rule.get("case") else re.I)))
        for rule in lex["structural"]
    ]
    return lex


# --------------------------------------------------------------------------
# protect hashtags, mentions, URLs and emails from every rewrite
# --------------------------------------------------------------------------

_PROTECT = re.compile(
    r"https?://[^\s\u2014\u2013]+|www\.[^\s\u2014\u2013]+"
    r"|[\w.+-]+@[\w-]+\.[\w.-]+"
    r"|(?<![\w])[#@]\w+(?:\.\w+)*"
)


def mask(text):
    items = []

    def grab(m):
        items.append(m.group())
        return "\x00%d\x00" % (len(items) - 1)

    return _PROTECT.sub(grab, text), items


def unmask(text, items):
    return re.sub(r"\x00(\d+)\x00", lambda m: items[int(m.group(1))], text)


# --------------------------------------------------------------------------
# 1. invisible characters
# --------------------------------------------------------------------------

def _emojiish(ch):
    if not ch:
        return False
    cp = ord(ch)
    return (cp >= 0x1F000 or cp in (0xFE0F, 0x20E3) or 0x2190 <= cp <= 0x2BFF
            or unicodedata.category(ch) == "So")


def scan_invisible(text, lex):
    """Return (clean_text, Counter by class). A zero-width joiner that glues
    two emoji together, and the tag characters of a flag emoji, are kept."""
    counts = Counter()
    out = []
    table = lex["_inv"]
    n = len(text)
    for i, ch in enumerate(text):
        cp = ord(ch)
        cls = table.get(cp)
        if cls is not None:
            prev = out[-1] if out else ""
            if cp == 0x200D and _emojiish(prev) and i + 1 < n and _emojiish(text[i + 1]):
                out.append(ch)
                continue
            if 0xE0020 <= cp <= 0xE007F and prev and (
                    prev == "\U0001F3F4" or 0xE0020 <= ord(prev) <= 0xE007E):
                out.append(ch)
                continue
            counts[cls["name"]] += 1
            if cls["action"] == "space":
                out.append(" ")
            continue
        cat = unicodedata.category(ch)
        if cat == "Cf":
            counts["other format characters"] += 1
            continue
        if cat == "Cc" and ch not in "\t\n\r":
            counts["control characters"] += 1
            continue
        out.append(ch)
    return "".join(out), counts


# --------------------------------------------------------------------------
# 2. typography
# --------------------------------------------------------------------------

def _dashes(text, chars):
    c = "[" + re.escape(chars) + "]"
    text = re.sub(r"(?<=\d)[ \t]*%s[ \t]*(?=\d)" % c, "-", text)        # 10-20
    text = re.sub(r"(?m)^([ \t]*)%s[ \t]*" % c, r"\1- ", text)           # line start
    text = re.sub(r"(?m)[ \t]*%s[ \t]*$" % c, "", text)                  # line end
    return re.sub(r"[ \t]*%s[ \t]*" % c, ", ", text)                     # the rest


def _punct_cleanup(text):
    text = re.sub(r"([,:;])(?:[ \t]*,)+", r"\1", text)
    text = re.sub(r",[ \t]*([.!?;:])", r"\1", text)
    text = re.sub(r"([.!?])[ \t]*,", r"\1", text)
    text = re.sub(r",[ \t]*([)\]\"'])", r"\1", text)
    text = re.sub(r"(?m)^[ \t]*,[ \t]*", "", text)
    return text


def _apply_map(text, t):
    if t.get("mode") == "primes":
        return text.translate({0x2032: "'", 0x2033: '"'})
    return text.translate({ord(c): t["to"] for c in t["chars"]})


def count_typography(text, lex):
    counts = Counter()
    for t in lex["typography"]:
        n = sum(text.count(c) for c in t["chars"])
        if n:
            counts[t["name"]] += n
    return counts


def fix_typography(text, lex):
    counts = count_typography(text, lex)
    dashed = False
    for t in lex["typography"]:
        if t["name"] not in counts:
            continue
        if t.get("mode") == "dash":
            text = _dashes(text, t["chars"])
            dashed = True
        else:
            text = _apply_map(text, t)
    if dashed:
        text = _punct_cleanup(text)
    return text, counts


def straighten_quotes(text, lex):
    """Curly quotes to straight, nothing else. Used before matching."""
    for t in lex["typography"]:
        if t["id"] in ("curly_double", "curly_single", "primes"):
            text = _apply_map(text, t)
    return text


# --------------------------------------------------------------------------
# 3. slop lexicon
# --------------------------------------------------------------------------

def _match_case(src, rep):
    letters = [c for c in src if c.isalpha()]
    if not letters or not rep:
        return rep
    if len(letters) > 2 and all(c.isupper() for c in letters):
        return rep.upper()
    if letters[0].isupper():
        return rep[0].upper() + rep[1:]
    return rep


def _cap_first(chunk):
    m = re.match(r"(\s*)([^\W\d_])", chunk)
    if not m:
        return chunk
    return chunk[:m.start(2)] + m.group(2).upper() + chunk[m.end(2):]


def _vowel_sound(word):
    w = word.lower()
    if re.match(r"(uni|use|usu|eu|one|once|ubi)", w):
        return False
    return w[:1] in "aeiou" or w.startswith(("hour", "honest", "heir"))


def _fix_article(buf, rep):
    m = re.search(r"(?<![\w])([Aa][Nn]?)([ \t]+)$", buf)
    if not m or not rep:
        return buf
    want = "an" if _vowel_sound(rep) else "a"
    art = m.group(1)
    if art.lower() == want:
        return buf
    if len(art) == 2 and art.isupper():
        new = want.upper()
    else:
        new = want.capitalize() if art[0] == "A" else want
    return buf[:m.start()] + new + m.group(2)


_EAT = re.compile(r"[,;:!]*[ \t]*")


def swap_words(text, lex):
    """Swap stock words for plain ones. Returns (text, Counter of (from, to))."""
    counts = Counter()
    table = lex["_wtable"]
    buf = ""
    pos = 0
    pending_cap = False
    for m in lex["_wrx"].finditer(text):
        s, e = m.span()
        chunk = text[pos:s]
        if pending_cap and chunk.strip():
            chunk = _cap_first(chunk)
            pending_cap = False
        buf += chunk
        key = _norm(m.group())
        rep = table[key]
        counts[(key, rep)] += 1
        if rep == "":
            stripped = buf.rstrip(" \t")
            at_start = stripped == "" or stripped[-1] in ".!?\n"
            if at_start:
                pending_cap = True
            e = _EAT.match(text, e).end()
            if at_start and text[e:e + 1] in (".", "!", "?"):       # the sentence is gone, so is its full stop
                e = re.compile(r"[.!?]+[ \t]*").match(text, e).end()
            if (stripped == "" or stripped[-1] == "\n") and text[e:e + 1] == "\n":
                e += 1                                              # the whole line is gone
        else:
            buf = _fix_article(buf, rep)
            buf += _match_case(m.group(), rep)
        pos = e
    tail = text[pos:]
    if pending_cap:
        tail = _cap_first(tail)
    buf += tail
    if counts:
        buf = _punct_cleanup(buf)
    return buf, counts


def count_slop(text, lex):
    masked, _ = mask(straighten_quotes(text, lex))
    return Counter(_norm(m.group()) for m in lex["_wrx"].finditer(masked))


# --------------------------------------------------------------------------
# structural tells: flagged, never rewritten
# --------------------------------------------------------------------------

def find_structural(text, lex):
    text = straighten_quotes(text, lex)
    found = []
    for rule, rx in lex["_srx"]:
        hits = list(rx.finditer(text))
        if len(hits) < rule.get("min", 1):
            continue
        shown = []
        for m in hits[:6]:
            line = text.count("\n", 0, m.start()) + 1
            excerpt = " ".join(m.group().split())[:70]
            shown.append((line, excerpt))
        found.append({"id": rule["id"], "count": len(hits), "hits": shown,
                      "note": rule["note"], "weight": rule.get("weight", 1)})
    return found


# --------------------------------------------------------------------------
# tidy + pipeline
# --------------------------------------------------------------------------

def tidy(text):
    text = re.sub(r"(?<=\S)[ \t]{2,}(?=\S)", " ", text)
    return re.sub(r"(?m)[ \t]+$", "", text)


def humanize(text, lex):
    text, inv = scan_invisible(text, lex)
    masked, items = mask(text)
    masked, typo = fix_typography(masked, lex)
    masked, swaps = swap_words(masked, lex)
    out = unmask(tidy(masked), items)
    return {"text": out, "invisible": inv, "typography": typo, "swaps": swaps,
            "flags": find_structural(out, lex)}


def _fmt_counter(c):
    return ", ".join("%s x%d" % (k, v) for k, v in c.most_common())


def format_report(res, src, dst):
    inv, typo, swaps, flags = res["invisible"], res["typography"], res["swaps"], res["flags"]
    L = ["humanize report", ""]
    L.append("  invisible characters removed : %d%s" % (
        sum(inv.values()), "  (%s)" % _fmt_counter(inv) if inv else ""))
    L.append("  typography fixed             : %d%s" % (
        sum(typo.values()), "  (%s)" % _fmt_counter(typo) if typo else ""))
    L.append("  slop words swapped           : %d" % sum(swaps.values()))
    for (frm, to), n in sorted(swaps.items(), key=lambda kv: -kv[1]):
        L.append("      %-34s -> %-18s x%d" % (frm, to if to else "(deleted)", n))
    L.append("  structural tells to rewrite  : %d rule%s" % (len(flags), "" if len(flags) == 1 else "s"))
    for f in flags:
        L.append("      [%s] %s" % (f["id"], f["note"]))
        for line, excerpt in f["hits"]:
            L.append("          line %-3d %s" % (line, excerpt))
        if f["count"] > len(f["hits"]):
            L.append("          ... and %d more" % (f["count"] - len(f["hits"])))
    L.append("")
    L.append("  length: %d -> %d characters" % (len(src), len(dst)))
    if flags:
        L.append("  Next: rewrite the flagged lines by hand, then run detect.py.")
    return "\n".join(L)


def lexicon_summary(lex):
    ig = sum(1 for _ in lex["words"])
    return ("%s\n  words/phrases: %d\n  invisible classes: %d\n  typography rules: %d\n  structural tells: %d"
            % (lex["path"], ig, len(lex["invisible"]), len(lex["typography"]), len(lex["structural"])))


def read_input(path):
    if path in (None, "-"):
        data = sys.stdin.buffer.read()
    else:
        with open(path, "rb") as fh:
            data = fh.read()
    return data.decode("utf-8", errors="replace")


def main(argv=None):
    ap = argparse.ArgumentParser(description="Strip the machine fingerprint out of a draft.")
    ap.add_argument("file", nargs="?", help="draft to clean ('-' or omitted = stdin)")
    ap.add_argument("-o", "--output", help="write cleaned text here instead of stdout")
    ap.add_argument("--report", action="store_true", help="print what changed")
    ap.add_argument("-q", "--quiet", action="store_true", help="no summary line")
    ap.add_argument("--lexicon", help="path to a slop.json (default: next to this script)")
    ap.add_argument("--stats", action="store_true", help="print lexicon sizes and exit")
    args = ap.parse_args(argv)

    lex = load_lexicon(args.lexicon)
    if args.stats:
        print(lexicon_summary(lex))
        return 0
    if args.file is None and sys.stdin.isatty():
        ap.print_usage(sys.stderr)
        return 2

    src = read_input(args.file)
    res = humanize(src, lex)
    if args.output:
        with open(args.output, "w", encoding="utf-8", newline="") as fh:
            fh.write(res["text"])
    else:
        sys.stdout.write(res["text"])
        if not res["text"].endswith("\n"):
            sys.stdout.write("\n")
    info = sys.stdout if args.output else sys.stderr
    if args.report:
        print(("\n" if not args.output else "") + format_report(res, src, res["text"]), file=info)
    elif not args.quiet:
        print("humanize: %d invisible, %d typography, %d swaps, %d structural rule(s) to rewrite" % (
            sum(res["invisible"].values()), sum(res["typography"].values()),
            sum(res["swaps"].values()), len(res["flags"])), file=info)
    return 0


if __name__ == "__main__":
    sys.exit(main())
