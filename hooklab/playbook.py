"""Keep the creator's own retained attention distinct from public view signals."""

from __future__ import annotations

from collections import defaultdict
from statistics import median

from .research import beats, spoken_words


def structure(p):
    parts = beats(p)
    opening = p["hook"] if p["source"] == "spoken" else ""
    count = len(spoken_words(opening))

    def step(kind):
        found = next((b for b in parts if b["tag"] == kind), None)
        return round(found["start"] * 100) if found else None

    return {
        "openingWords": count or None,
        "turnPct": step("Turn"),
        "payoffPct": step("Payoff"),
        "actionPct": step("Call to action"),
        "lead": {
            "Question": "Ask one answerable question. Reveal the test in the next shot.",
            "Number": "Name a measured result. Show the record behind it.",
            "First person": "Start inside a specific attempt. Cut to what changed.",
            "Callout": "Name the viewer’s problem. Put a recognizable example in frame.",
            "Warning": "Show the mistake. Demonstrate the fix on the same example.",
            "Statement": "Open on the outcome. Use the next shot to explain how.",
        }.get(p["form"])
        if opening
        else None,
        "shape": [
            b["tag"]
            for i, b in enumerate(parts)
            if i == 0 or parts[i - 1]["tag"] != b["tag"]
        ][:12],
    }


def learning(db):
    """Summaries only. Do not blend multiple observations of the same published post."""
    drafts = {d["id"]: d for d in db.list_all("drafts")}
    outcomes = db.list_all("outcomes")
    seen = set()
    groups = defaultdict(list)
    for o in outcomes:
        if o["post"] in seen or o["retention"] is None or o["draft"] not in drafts:
            continue
        seen.add(o["post"])
        d = drafts[o["draft"]]
        groups[d["report"]["form"]].append(o)
    return sorted(
        [
            {
                "form": form,
                "n": len(group),
                "retention": round(median(r["retention"] for r in group), 1),
                "posts": [r["post"] for r in group],
            }
            for form, group in groups.items()
            if len(group) >= 3
        ],
        key=lambda x: x["retention"],
        reverse=True,
    )


def summary(db):
    from .research import patterns

    posts = db.posts(True)
    creators = defaultdict(list)
    for p in posts:
        creators[p["creator"]].append(p)
    entries = []
    for name, group in sorted(creators.items()):
        eligible = [
            p
            for p in group
            if not p["paid"] and not p["pinned"] and p["views"] is not None
        ]
        ranked = sorted(
            (p for p in eligible if p["ratio"] is not None), key=lambda p: -p["ratio"]
        )
        entries.append(
            {
                "creator": name,
                "reels": len(group),
                "spoken": sum(p["source"] == "spoken" for p in group),
                "rated": len(ranked),
                "medianViews": median(p["views"] for p in eligible)
                if eligible
                else None,
                "above": [p["id"] for p in ranked if p["ratio"] >= 1.5][:5],
                "below": [p["id"] for p in reversed(ranked) if p["ratio"] < 0.75][:3],
            }
        )
    return {"creators": entries, "patterns": patterns(posts), "learning": learning(db)}


def for_writer(db, refs):
    """Exclude private outcomes, transcript bodies and identifiers from model prompts."""
    if not refs:
        return {}
    ref = refs[0]
    return {
        "source_structure": structure(ref),
        "source_notes": db.get_pref("notes:" + ref["id"], {}),
        "own_history": [
            {k: r[k] for k in ("form", "n", "retention")} for r in learning(db)[:6]
        ],
    }
