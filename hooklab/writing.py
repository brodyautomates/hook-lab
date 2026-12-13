"""Draft, check and export. Heuristics may flag a problem, never certify truth."""

from __future__ import annotations

import difflib
import re
import statistics
from collections import Counter

from . import lint
from .apify import Problem
from .research import form, spoken_words, text

NUMBERS = re.compile(
    r"(?<!\w)(?:[$€£])?\d[\d,]*(?:\.\d+)?\s?(?:%|[kKmM]\b|[x×]\b|million\b|thousand\b|billion\b)?",
    re.IGNORECASE,
)
WORD_NUM = re.compile(
    r"\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|fifty|hundred|thousand|million|double[ds]?|tripled?)\b",
    re.IGNORECASE,
)
METRIC = re.compile(
    r"\b(saves?|views?|leads?|likes?|shares?|clients?|customers?|followers?|revenue|sales|hours?|minutes?|seconds?|dollars?|subscribers?|deals?|clicks?|downloads?)\b",
    re.IGNORECASE,
)
INTERNAL = re.compile(
    r"\b(api|sdk|saas|repository|repo|cli|mcp|llm|kpi|rag|etl|roi)\b", re.IGNORECASE
)


def tokens(s):
    return spoken_words(s.replace("’", "'"))


def claims(s):
    return {re.sub(r"[\s,]", "", n).lower() for n in NUMBERS.findall(s)} | {
        n.lower() for n in WORD_NUM.findall(s)
    }


def numeric_issues(line, proof):
    values = claims(line)
    missing = values - claims(proof)
    if missing:
        return (
            "No source note for "
            + ", ".join(sorted(missing))
            + ". Add the exact result or remove it."
        )
    units = {u.lower().rstrip("s") for u in METRIC.findall(line)}
    supported = {u.lower().rstrip("s") for u in METRIC.findall(proof)}
    if (
        values
        or re.search(
            r"\b(best|most|fastest|only|never|always|first ever)\b", line, re.IGNORECASE
        )
    ) and units - supported:
        return "The proof note uses a different measure. Match each figure to its actual unit."
    for m in NUMBERS.finditer(line):
        unit = METRIC.match(line[m.end() :].lstrip())
        if unit:
            matches = [
                a
                for a in NUMBERS.finditer(proof)
                if claims(a.group()) == claims(m.group())
            ]
            if not any(
                re.match(
                    r"(?:[a-z-]+\s+){0,2}"
                    + re.escape(unit.group().rstrip("s"))
                    + r"s?\b",
                    proof[a.end() :].lstrip(),
                    re.IGNORECASE,
                )
                for a in matches
            ):
                return "Attach this figure to the same unit in your source note."
    return ""


def similarity(line, posts):
    words = tokens(line)
    if len(words) < 3:
        return 0, None
    grams = set(zip(words, words[1:]))
    best, post_id = 0.0, None
    for p in posts:
        ref = tokens(p["hook"])
        if not ref:
            continue
        common = len(grams.intersection(zip(ref, ref[1:])))
        if not common and len(words) > 4:
            continue
        ratio = difflib.SequenceMatcher(a=words, b=ref, autojunk=False).ratio()
        if len(words) >= 6:
            ratio = max(ratio, common / max(1, len(grams)))
        if ratio > best:
            best, post_id = ratio, p["id"]
    return round(best, 3), post_id


def clean_brief(data):
    if not isinstance(data, dict):
        raise Problem("Fill in your idea first.")
    b = {
        k: text(data.get(k), maxlen)
        for k, maxlen in [
            ("idea", 240),
            ("viewer", 100),
            ("payoff", 240),
            ("proof", 600),
            ("frame", 270),
            ("cta", 220),
            ("reference", 64),
        ]
    }
    if not b["idea"] or not b["payoff"]:
        raise Problem("Add a topic and the specific outcome viewers will see.")
    return b


def voice_profile(examples, avoid):
    if not isinstance(examples, str) or len(examples) > 18000:
        raise Problem("Keep your examples below 18,000 characters.")
    lines = [text(s, 400) for s in examples.splitlines() if len(tokens(s)) >= 3][:60]
    counts = [len(tokens(s)) for s in lines]
    openers = Counter(" ".join(tokens(s)[:2]) for s in lines)
    return {
        "lines": lines,
        "avoid": text(avoid, 320),
        "median": round(statistics.median(counts), 1) if lines else None,
        "questions": sum("?" in s for s in lines),
        "first": sum(
            bool(re.search(r"\b(I|my|we|our)\b", s, re.IGNORECASE)) for s in lines
        ),
        "openers": [x for x, n in openers.most_common(6) if n > 1],
        "leading": Counter(form(s) for s in lines).most_common(1)[0][0]
        if lines
        else None,
    }


def sources(posts, brief):
    requested = brief["reference"]
    if requested and not any(p["id"] == requested for p in posts):
        raise Problem("Your selected reference has changed. Pick a reel again.")
    terms = {w for w in tokens(brief["idea"] + " " + brief["payoff"]) if len(w) > 3}

    def relevance(p):
        overlap = len(terms.intersection(tokens(p["hook"])))
        return (
            p["id"] == requested,
            p["source"] == "spoken",
            bool(overlap),
            overlap,
            p["mode"] == "fixed",
            (p["ratio"] or 0),
            p["views"] or 0,
        )

    return sorted(
        [
            p
            for p in posts
            if (p["hook"] and not p["paid"] and not p["pinned"]) or p["id"] == requested
        ],
        key=relevance,
        reverse=True,
    )[:5]


def review(line, brief, posts, voice=None):
    line = text(line, 320)
    if not line:
        raise Problem("Write an opening to review.")
    voice = voice or {}
    checks = []

    def add(name, message, state="review"):
        checks.append(
            {"id": len(checks) + 1, "label": name, "note": message, "state": state}
        )

    mechanical = lint.check(line)
    fail = {r["rule"]: r["why"] for r in mechanical if not r["pass"]}
    n = len(tokens(line))
    add(
        "Clear subject",
        fail.get("subject is named") or "Can a stranger picture what this is about?",
        "fix" if "subject is named" in fail else "review",
    )
    add(
        "Outcome first", "Does the viewer hear the result before the tool or the setup?"
    )
    add(
        "For the viewer",
        "Would this matter to " + (brief["viewer"] or "the person watching") + "?",
    )
    jargon = INTERNAL.search(line)
    add(
        "Plain language",
        f"Would a beginner know “{jargon[0]}”?"
        if jargon
        else "Would someone outside your niche understand the whole line?",
    )
    multi = fail.get("two sentences at most") or fail.get("one question at most")
    add(
        "One idea",
        multi or "Does every word point to the same promise?",
        "fix" if multi else "review",
    )
    claim = numeric_issues(line, brief["proof"])
    add(
        "Proof",
        claim
        or "Verify the fact and context against the source yourself. A matching number alone proves nothing.",
        "fix" if claim else "review",
    )
    add(
        "Same payoff",
        "Do the shot, the ending and the call to action deliver this exact promise?",
    )
    add("New information", "Would this surprise someone who already knows the problem?")
    add("Something concrete", "What specific result or object can you put on screen?")
    avoid = [s.strip().lower() for s in voice.get("avoid", "").split(",") if s.strip()]
    custom = next(
        (
            w
            for w in avoid
            if re.search(r"(?<!\w)" + re.escape(w) + r"(?!\w)", line.lower())
        ),
        "",
    )
    style = [
        m
        for k, m in fail.items()
        if k
        not in {
            "length",
            "no warm-up",
            "subject is named",
            "two sentences at most",
            "one question at most",
        }
    ]
    if custom:
        style.append(f"Your avoid list includes “{custom}”.")
    add(
        "Voice and clichés",
        " ".join(style)
        or "Read it aloud. Does it sound like something you would actually say?",
        "fix" if style else "review",
    )
    add(
        "No warm-up",
        fail.get("no warm-up") or "No stock intro detected.",
        "fix" if "no warm-up" in fail else "pass",
    )
    length = fail.get("length")
    add(
        "One breath",
        length or f"{n} words. About {n / 3:.1f}s at three words per second.",
        "fix" if length or n > 20 or n < 2 else "review" if n > 15 else "pass",
    )
    refs = sources(posts, brief)
    reference = next((p for p in refs if p["id"] == brief["reference"]), None)
    if not reference:
        reference = next(
            (p for p in refs if p["form"] == form(line) and p["source"] == "spoken"),
            refs[0] if refs else None,
        )
    test = not (
        reference
        and reference["mode"] == "fixed"
        and reference["source"] == "spoken"
        and reference["form"] == form(line)
        and reference["ratio"] >= 1.5
    )
    add(
        "Research fit",
        "Treat this as a test. There is no matching high-performing fixed-age reference selected."
        if test
        else "A comparable spoken reference exists. Check what you borrowed and what differed.",
        "test" if test else "review",
    )
    sim, similar = similarity(line, posts)
    copied = sim >= 0.8
    add(
        "Original wording",
        (
            "Too close to an existing opening. Rewrite the thought in your own words."
            if copied
            else "Compare the thought and wording with your sources. Similarity only catches literal overlap."
        ),
        "fix" if copied else "review",
    )
    return {
        "line": line,
        "checks": checks,
        "words": n,
        "seconds": round(n / 3, 1),
        "form": form(line),
        "closest": similar,
        "similarity": sim,
        "test": test,
        "reference": reference["id"] if reference else "",
        "blocked": any(c["state"] == "fix" for c in checks),
    }


def trim_filler(value):
    copy = value.strip().rstrip(".!?")
    for _ in range(3):
        copy = re.sub(
            r"^(?:hi(?: guys)?|hey(?: everyone)?|so|today|in this video|i(?:'m| am) going to show you|here's how|let's talk about)\b[, :]*",
            "",
            copy,
            flags=re.IGNORECASE,
        ).strip()
    return (copy[:1].upper() + copy[1:]) if copy else value


def candidates(brief, posts, voice):
    """Transparent starting lines. No provider or hidden model call."""
    result = trim_filler(brief["payoff"])
    subject = trim_filler(brief["idea"]).strip('"')
    who = brief["viewer"].strip(" .,:")
    lead = result + "."
    embedded = (
        result
        if re.match(
            r"^(?:I(?:['’]|\b)|[A-Z]{2,}|[A-Z][a-z]+[A-Z]|Claude\b|Instagram\b)", result
        )
        else result[:1].lower() + result[1:]
    )
    call = (
        (who[:1].upper() + who[1:] + ", " + embedded + ".")
        if who
        else "What changed? " + lead
    )
    compare = (
        "What surprised me about "
        + (subject if subject.isupper() else subject[:1].lower() + subject[1:])
        + "?"
    )
    if re.match(
        r"^(how|why|what|can|could|when|which|where|will|does|do)\b",
        subject,
        re.IGNORECASE,
    ):
        compare = subject + "?"
    elif re.match(r"^(I |we |my |our |you |the )", subject, re.IGNORECASE):
        compare = subject + ". " + lead
    compare = (
        re.sub(
            r"^Why (.+?) (can|could|would|should|will|did|does|do) (.+)\?$",
            lambda m: "Why " + m[2] + " " + m[1] + " " + m[3] + "?",
            compare,
            flags=re.IGNORECASE,
        )
        if not re.match(
            r"^Why (can|could|would|should|will|did|does|do) ", compare, re.IGNORECASE
        )
        else compare
    )
    drafts = [
        ("Result first", lead, "Put the thing viewers can see in the first breath."),
        ("Callout", call, "Name the audience so the right person self-selects."),
        (
            "Curiosity",
            compare,
            "Leave one specific question for the second shot to answer.",
        ),
    ]
    source = sources(posts, brief)
    lead_form = source[0]["form"] if source else None
    target = voice.get("median") or 13

    def rank(item):
        line = item[1]
        count = len(tokens(line))
        return (
            count > 20,
            form(line) != voice.get("leading"),
            form(line) != lead_form,
            abs(target - count),
        )

    return [
        {"angle": a, "line": b, "why": c, "history": []}
        for a, b, c in sorted(drafts, key=rank)
    ]


def make_draft(db, data):
    b = clean_brief(data.get("brief"))
    posts = db.posts(True)
    line = text(data.get("line"), 320)
    report = review(line, b, posts, db.get_pref("voice", {}))
    if report["blocked"]:
        raise Problem("Resolve all flagged checks first.")
    if not b["proof"] or not b["frame"] or not b["viewer"]:
        raise Problem("Add your viewer, first frame and a proof note before saving.")
    required = [c["id"] for c in report["checks"] if c["state"] == "review"]
    if not isinstance(data.get("accepted"), list) or not all(
        i in data["accepted"] for i in required
    ):
        raise Problem("Review the editorial questions before saving.")
    history = data.get("history") if isinstance(data.get("history"), list) else []
    earlier = [
        text(d, 320)
        for d in history[-12:]
        if isinstance(d, str) and d.strip() and text(d, 320) != line
    ]
    ref = db.post(report["reference"]) if report["reference"] else None
    return db.save(
        "drafts",
        {
            "brief": b,
            "line": line,
            "report": report,
            "accepted": required,
            "history": earlier,
            "why": text(data.get("why"), 450),
            "evidence": {
                k: ref.get(k)
                for k in (
                    "creator",
                    "hook",
                    "source",
                    "ratio",
                    "reason",
                    "captured",
                    "observed",
                    "median",
                    "mode",
                )
            }
            if ref
            else None,
        },
    )
