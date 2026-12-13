# A fluent sentence with nothing behind it

We tried this line in the original checker.

> My best reel got 10,000 saves.

It passed the mechanical checks. It was short and free of filler. We had invented the number. The Instagram Reel Scraper does not supply save counts, and no first-party source was attached.

The new review has a separate question about evidence. With an empty proof note it flags **10,000**. With a note for **10,000 views** it flags the unit mismatch. With a matching note the question still needs a person to confirm it.

## What we tested

We wrote 24 original test lines in three groups. These are deliberately constructed examples. No client records, public creator transcripts or engagement data were used. We ran the original wording checks and the added proof check against the same lines.

| Test set | Lines | Passed the old wording checks | Blocked by the new proof check |
| --- | ---: | ---: | ---: |
| Numbers without support | 8 | 8 | 8 |
| Numbers with a matching source note | 8 | 8 | 0 |
| No numerical claim | 8 | 8 | 0 |

This narrow test demonstrates one failure mode. It cannot tell you how often other errors slip through or whether a line will perform well. A user can still type an inaccurate source note. Look at the source before ticking the question.

## Reproduce the table

From the root of a source checkout run the standard-library test fixture.

```sh
python3 -B -m unittest discover -s tests -p test_quality.py
```

To print the table on macOS or Linux run `PYTHONPATH=tests python3 -B -m test_quality`. On Windows use `$env:PYTHONPATH = "tests"` in PowerShell followed by `py -3 -B -m test_quality`. The test has fixed inputs, makes no network calls and cannot open a workspace.

## One filmable result

**Opening** — I tested 24 hooks and found eight claims I couldn’t prove.

**First shot** — Highlight the made-up figure. Show the original wording check passing.

**Turn** — Put the proof note beside it. Change “views” to “saves” and ask what the number really measured.

**Payoff** — Show the test table and the exact questions that still need human attention.

**Try it** — With your own Apify run, select an opening and write two versions of a true statement. Keep the footage constant. Record retention separately after publication if you own both posts.
