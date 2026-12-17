#!/usr/bin/env python3
"""detect.py - score a draft against five local checks, 0-100, higher = more human.

    python3 detect.py draft.txt                 score one text
    python3 detect.py before.txt after.txt      score both and show the delta
    cat draft.txt | python3 detect.py -         read stdin
    python3 detect.py draft.txt --json          machine-readable output

Exit status: 0 if the (last) text is a PASS, 1 otherwise.

The five checks: BURSTINESS, SPECIFICITY, SLOP DENSITY, FINGERPRINT, VOICE.
Overall = 60% mean + 40% weakest check. PASS needs overall >= 70 and no check
below 55.

These are local heuristics modelled on the signals public detectors key on.
They are NOT GPTZero, Originality, Copyleaks, Winston or Turnitin, they call
no API, and nothing leaves this machine. They cannot promise those verdicts.
Slop density uses the English lexicon in slop.json; Korean text is scored on
the other four checks with lighter heuristics.
"""
import argparse
import json
import os
import re
import statistics
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import humanize as hz  # noqa: E402

CHECKS = ["BURSTINESS", "SPECIFICITY", "SLOP DENSITY", "FINGERPRINT", "VOICE"]

HINTS = {
    "BURSTINESS": "vary the rhythm: put a 3-5 word line next to a 25+ word one.",
    "SPECIFICITY": "swap abstract nouns for a number, a place, a name, a price or a time.",
    "SLOP DENSITY": "run humanize.py, then replace any stock word it left by hand.",
    "FINGERPRINT": "run humanize.py to strip invisible characters, em dashes and curly quotes.",
    "VOICE": "use contractions, say I and you, and rewrite the flagged structural lines.",
}

WORD = re.compile(r"[^\W_]+(?:['-][^\W_]+)*")
FIRST_SECOND = {"i", "i'm", "i've", "i'll", "i'd", "me", "my", "mine", "myself", "we", "we're",
                "we've", "we'll", "our", "ours", "us", "you", "you're", "you've", "you'll",
                "you'd", "your", "yours", "yourself"}
CONTRACTION = re.compile(
    r"\b\w+(?:n't|'re|'ve|'ll|'d|'m)\b|\b(?:it|that|there|here|he|she|what|who|let|where|how)'s\b", re.I)
KO_PERSON = re.compile(
    r"^(?:나|내|저|제|우리|너|당신|여러분|니)(?:는|은|가|를|을|도|의|한테|에게|만|랑|와|과|야|예요|에요|인데|만의)?$")
KO_FORMAL = ("니다",)
KO_COLLOQ = ("요", "거든", "잖아", "더라", "죠")


def clamp(x, lo=0.0, hi=1.0):
    return max(lo, min(hi, x))


def words_of(s):
    return WORD.findall(s)


def analyse(text, lex):
    raw_len = len(text)
    norm = hz.straighten_quotes(text, lex)
    masked, items = hz.mask(norm)
    mentions = sum(1 for it in items if it.startswith("@"))
    body = re.sub(r"\x00\d+\x00", " ", masked)

    parts = re.split(r"(?<=[.!?\u3002\uff01\uff1f\u2026])\s+|\n+", body)
    sents = [w for w in (words_of(p) for p in parts) if w]
    toks = [t for s in sents for t in s]
    W = len(toks)
    if W == 0:
        raise ValueError("no words to score")

    letters = len(re.findall(r"[^\W\d_]", body))
    hangul = len(re.findall(r"[\uAC00-\uD7A3]", body))
    ko = bool(letters) and hangul / letters > 0.3

    res = {}

    # BURSTINESS - sentence-length variation
    lens = [len(s) for s in sents]
    if len(lens) < 4:
        res["BURSTINESS"] = (65, "only %d sentence%s, too short to measure (neutral)" % (
            len(lens), "" if len(lens) == 1 else "s"))
    else:
        cv = statistics.pstdev(lens) / statistics.mean(lens)
        res["BURSTINESS"] = (round(100 * clamp((cv - 0.20) / 0.45)),
                             "length variation %.2f over %d sentences (human ~0.6, formula ~0.3)" % (cv, len(lens)))

    # SPECIFICITY - concrete markers per 100 words
    nums = len(re.findall(r"\d[\d,.:/%]*", body))
    caps = 0
    for s in sents:
        for t in s[1:]:
            if len(t) > 1 and t[0].isupper() and t not in ("I'm", "I'll", "I've", "I'd"):
                caps += 1
    markers = nums + caps + mentions
    density = markers / W * 100
    thr = 4.0 if ko else 6.0
    res["SPECIFICITY"] = (round(100 * clamp(density / thr)),
                          "%d numbers, %d names, %d mentions = %.1f per 100 words" % (nums, caps, mentions, density))

    # SLOP DENSITY - lexicon hits per 100 words
    hits = hz.count_slop(text, lex)
    nh = sum(hits.values())
    per100 = nh / W * 100
    detail = "%d stock phrase%s = %.1f per 100 words" % (nh, "" if nh == 1 else "s", per100)
    if hits:
        detail += " (" + ", ".join(k for k, _ in hits.most_common(4)) + ")"
    if ko:
        detail += " [English lexicon only]"
    res["SLOP DENSITY"] = (round(100 * clamp(1 - per100 * 0.20)), detail)

    # FINGERPRINT - invisible characters and typographic perfection per 1k chars
    _, inv = hz.scan_invisible(text, lex)
    inv_w = {c["name"]: c.get("weight", 60) for c in lex["invisible"]}
    pen = sum(inv_w.get(k, 60) * v for k, v in inv.items())
    typo = hz.count_typography(text, lex)
    typo_w = {t["name"]: t.get("weight", 3) for t in lex["typography"]}
    pen += sum(typo_w.get(k, 3) * v for k, v in typo.items())
    denom = max(raw_len, 500) / 1000.0
    pen /= denom
    bits = []
    if inv:
        bits.append("%d invisible" % sum(inv.values()))
    for k, v in typo.most_common(3):
        bits.append("%d %s" % (v, k))
    res["FINGERPRINT"] = (round(100 - min(100, pen)),
                          ", ".join(bits) if bits else "no invisible characters, no typographic tells")

    # VOICE - contractions, person, structural tells
    flags = hz.find_structural(text, lex)
    spen = min(60, sum(f["weight"] * min(f["count"], 3) * 8 for f in flags))
    if ko:
        formal = sum(1 for t in toks if t.endswith(KO_FORMAL))
        colloq = sum(1 for t in toks if t.endswith(KO_COLLOQ) or re.search(r"[\u314b\u314e\u3160\u315c]{2,}", t))
        sc_c = 100 * colloq / (colloq + formal) if (colloq + formal) else 50
        person = sum(1 for t in toks if KO_PERSON.match(t))
        sc_p = 100 * clamp(person / W * 100 / 4.0)
        voice = 0.6 * sc_c + 0.4 * sc_p - spen
        vdetail = "%d casual / %d formal endings, %d first/second-person words" % (colloq, formal, person)
    else:
        contr = len(CONTRACTION.findall(norm))
        person = sum(1 for t in toks if t.lower() in FIRST_SECOND)
        sc_c = 100 * clamp(contr / W * 100 / 3.0)
        sc_p = 100 * clamp(person / W * 100 / 6.0)
        voice = 0.45 * sc_c + 0.55 * sc_p - spen
        vdetail = "%d contractions, %d I/you words" % (contr, person)
    if flags:
        vdetail += ", %d structural tell%s" % (len(flags), "" if len(flags) == 1 else "s")
    res["VOICE"] = (round(clamp(voice, 0, 100)), vdetail)

    scores = [res[c][0] for c in CHECKS]
    overall = round(0.6 * (sum(scores) / 5.0) + 0.4 * min(scores))
    weakest = min(CHECKS, key=lambda c: res[c][0])
    if overall >= 70 and min(scores) >= 55:
        verdict = "PASS"
    elif overall >= 50:
        verdict = "REVIEW"
    else:
        verdict = "FAIL"
    return {"words": W, "sentences": len(sents), "checks": {c: {"score": res[c][0], "detail": res[c][1]} for c in CHECKS},
            "overall": overall, "weakest": weakest, "verdict": verdict}


def _bar(score):
    n = round(score / 10)
    return "#" * n + "." * (10 - n)


def print_single(name, r):
    print("ig-human detect: %s  (%d words, %d sentences)\n" % (name, r["words"], r["sentences"]))
    print("  %-13s %5s  %-10s  %s" % ("check", "score", "", "reading"))
    for c in CHECKS:
        v = r["checks"][c]
        print("  %-13s %5d  %s  %s" % (c, v["score"], _bar(v["score"]), v["detail"]))
    w = r["weakest"]
    print("\n  overall %d | weakest %s (%d) | verdict: %s" % (
        r["overall"], w, r["checks"][w]["score"], r["verdict"]))
    if r["verdict"] != "PASS":
        print("  fix first: %s - %s" % (w, HINTS[w]))


def print_compare(n1, r1, n2, r2):
    print("ig-human detect: %s -> %s\n" % (n1, n2))
    print("  %-13s %7s %7s %7s" % ("check", "before", "after", "delta"))
    for c in CHECKS:
        a, b = r1["checks"][c]["score"], r2["checks"][c]["score"]
        print("  %-13s %7d %7d %+7d" % (c, a, b, b - a))
    print("  %-13s %7d %7d %+7d" % ("OVERALL", r1["overall"], r2["overall"], r2["overall"] - r1["overall"]))
    print("  %-13s %7s %7s" % ("verdict", r1["verdict"], r2["verdict"]))
    if r2["verdict"] != "PASS":
        w = r2["weakest"]
        print("\n  still weakest: %s (%d) - %s" % (w, r2["checks"][w]["score"], HINTS[w]))


FOOTER = ("\n  Local heuristics, not GPTZero/Originality/Copyleaks/Winston/Turnitin. "
          "Nothing leaves this machine. This is not a promise of any detector's verdict.")


def main(argv=None):
    ap = argparse.ArgumentParser(description="Score a draft against five local checks.")
    ap.add_argument("files", nargs="+", help="one text, or two to compare ('-' = stdin)")
    ap.add_argument("--json", action="store_true", help="machine-readable output")
    ap.add_argument("--lexicon", help="path to a slop.json (default: next to this script)")
    args = ap.parse_args(argv)
    if len(args.files) > 2:
        ap.error("give one file to score, or two to compare")

    lex = hz.load_lexicon(args.lexicon)
    results = []
    for f in args.files:
        try:
            results.append(analyse(hz.read_input(f), lex))
        except ValueError as e:
            print("%s: %s" % (f, e), file=sys.stderr)
            return 2

    if args.json:
        print(json.dumps(dict(zip(args.files, results)), indent=2, ensure_ascii=False))
    elif len(results) == 1:
        print_single(args.files[0], results[0])
        print(FOOTER)
    else:
        print_compare(args.files[0], results[0], args.files[1], results[1])
        print(FOOTER)
    return 0 if results[-1]["verdict"] == "PASS" else 1


if __name__ == "__main__":
    sys.exit(main())
