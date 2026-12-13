"""Original, synthetic acceptance cases. The examples are not performance research."""

import unittest

from hooklab.lint import check, passed
from hooklab.writing import clean_brief, review

# Test a narrow property, not whether a hook will go viral.
MISSING = [
    "My best reel got 10,000 saves.",
    "Cutting that pause doubled my retention.",
    "I closed 17 deals with one reply.",
    "I booked three clients with a spreadsheet.",
    "That single change saved me $2,400.",
    "I got 3x the views from one change.",
    "Our reply rate hit 72% in a week.",
    "My most popular clip has 24 million views.",
]
DOCUMENTED = [
    ("I cut 17 pauses before lunch.", "Timeline export contains 17 marked pauses."),
    ("My edit took 15 minutes.", "Screen recording shows 15 minutes."),
    ("We shipped 12 videos in a week.", "Export contains 12 completed videos."),
    ("My first invoice was $175.", "The invoice total reads $175."),
    ("The short version got 800 views.", "The dashboard reads 800 views."),
    (
        "Three clients asked me the same question.",
        "Three clients and their emails on screen.",
    ),
    ("I lost 20% of the audience right here.", "The chart drops 20% at the cut."),
    ("I used 6 frames to hide the splice.", "The timeline selects 6 frames."),
]
PLAIN = [
    "What made the client change her mind?",
    "I found the sentence that stalled the sale.",
    "Watch the pause before he answers.",
    "The nicest shot was the first thing I cut.",
    "Why did the shorter edit take longer?",
    "I kept the mistake in the final cut.",
    "What happens when the music stops?",
    "My favorite line was hiding in the outtakes.",
]


def run_cases():
    counts = []
    for name, pairs in [
        ("Missing", [(s, "") for s in MISSING]),
        ("Documented", DOCUMENTED),
        ("Plain", [(s, "") for s in PLAIN]),
    ]:
        syntax = flags = 0
        for line, proof in pairs:
            b = clean_brief({"idea": "An edit", "payoff": "An example", "proof": proof})
            report = review(line, b, [])
            syntax += int(passed(check(line)))
            flags += int(report["checks"][5]["state"] == "fix")
        counts.append((name, len(pairs), syntax, flags))
    return counts


class SmokeTest(unittest.TestCase):
    def test_all_acceptance_cases(self):
        rows = run_cases()
        self.assertEqual([r[3] for r in rows], [8, 0, 0])


if __name__ == "__main__":
    print("Category | Cases | Wording passes | Proof flags")
    for row in run_cases():
        print(*row, sep=" | ")
