"""The mechanical half of the hook gate: things a script can catch for sure.

The judgement half (is it clear, is it true, does it match the video) is done by
Claude with the questions in .claude/skills/write-hooks/gate.md.
"""

from __future__ import annotations

import re

MAX_WORDS = 20
AIM_WORDS = 15

WARM_UPS = [
    r"^(hey|hi|hello|yo|what's up|whats up)\b",
    r"^welcome\b",
    r"^(so )?today\b",
    r"^in (this|today's) (video|reel|post)\b",
    r"^let's (talk|dive|get|go)\b",
    r"^(ok|okay|alright|so),? (so )?(today|guys|everyone)\b",
    r"^(guys|everyone|friends),",
    r"^quick (tip|one|video)\b",
]

AI_WORDS = [
    "game changer",
    "game-changer",
    "game changing",
    "game-changing",
    "unlock",
    "unleash",
    "revolutionize",
    "revolutionary",
    "supercharge",
    "skyrocket",
    "next level",
    "next-level",
    "mind-blowing",
    "mind blowing",
    "secret sauce",
    "dive in",
    "deep dive",
    "delve",
    "harness",
    "leverage",
    "elevate",
    "seamless",
    "seamlessly",
    "cutting-edge",
    "cutting edge",
    "in today's",
    "fast-paced",
    "landscape",
    "effortless",
    "effortlessly",
    "empower",
    "transformative",
    "transform your",
    "boost your",
    "here's the thing",
    "heres the thing",
    "you won't believe",
    "you wont believe",
    "nobody is talking about",
    "no one is talking about",
    "stop scrolling",
    "the truth about",
    "buckle up",
    "look no further",
    "say goodbye to",
    "ever wondered",
    "have you ever wondered",
    "did you know",
    "ai-powered",
    "powered by ai",
    "unprecedented",
    "the power of",
    "the future of",
    "level up",
    "hack your",
    "ultimate guide",
]

DASHES = re.compile(r"[‒–—―]| - | -- ")
EMOJI = re.compile("[\U0001f000-\U0001faff☀-➿⬀-⯿️]")


def check(hook: str) -> list[dict]:
    """Every mechanical rule with pass or fail and why."""
    h = hook.strip().strip('"').strip()
    low = h.lower()
    words = re.findall(r"[\w$%'.,-]+", h)
    n = len(words)
    sentences = [s for s in re.split(r"(?<=[.!?])\s+", h) if s.strip()]
    results = []

    def rule(name, ok, why=""):
        results.append({"rule": name, "pass": ok, "why": "" if ok else why})

    rule(
        "length",
        n <= MAX_WORDS,
        f"{n} words. Say it in one breath: aim for {AIM_WORDS} or fewer, never over {MAX_WORDS}.",
    )
    warm = next((w for w in WARM_UPS if re.search(w, low)), None)
    rule(
        "no warm-up",
        warm is None,
        "Opens with a greeting or intro. Start mid-thought, on the point.",
    )
    hits = [
        w
        for w in AI_WORDS
        if re.search(r"(?<![a-z])" + re.escape(w) + r"(?![a-z])", low)
    ]
    rule(
        "no AI words",
        not hits,
        "Hype or AI-sounding words: " + ", ".join(hits) + ". Say the plain thing.",
    )
    rule(
        "no dashes",
        not DASHES.search(h),
        "Uses a dash. Split it into two sentences or use a comma.",
    )
    rule("no emoji", not EMOJI.search(h), "Has an emoji. A hook is said out loud.")
    rule(
        "no exclamation marks",
        "!" not in h,
        "Has an exclamation mark. Let the words carry it.",
    )
    caps = [
        w
        for w in re.findall(r"\b[A-Z]{3,}\b", h)
        if w
        not in {
            "AI",
            "CEO",
            "SEO",
            "API",
            "USA",
            "UK",
            "TV",
            "PDF",
            "CRM",
            "ROI",
            "DM",
            "DMS",
            "GPT",
            "LLC",
            "USD",
        }
    ]
    rule("no shouting", not caps, "All-caps words: " + ", ".join(caps) + ".")
    rule(
        "two sentences at most",
        len(sentences) <= 2,
        f"{len(sentences)} sentences. A hook is one thought.",
    )
    rule("one question at most", h.count("?") <= 1, "More than one question.")
    lst = re.search(r"\b\w+, \w+(,)? and \w+\b", h)
    rule(
        "no lists of three",
        not lst,
        f'Reads like a list ("{lst.group(0) if lst else ""}"). Pick the one that matters.',
    )
    vague = re.match(r"^(this|it|that) (is|will|changes|might)\b", low) and n <= 6
    rule(
        "subject is named",
        not vague,
        'Starts with "this" or "it" and never says what it is.',
    )
    return results


def passed(results: list[dict]) -> bool:
    return all(r["pass"] for r in results)
