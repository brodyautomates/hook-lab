<p align="center"><a href="https://brodyautomates.github.io/hook-lab/"><img src="docs/assets/cover.png" alt="FounderOS Hook Lab. Study real reels. Write a better first line. By Brody Glanville." width="100%"></a></p>

# Hook Lab

**Which of these two openings got more views?** Pick one before you see the numbers. Then open the transcript, compare the edits and write a first line you can back up on camera.

[**Download Hook Lab ↓**](https://github.com/brodyautomates/hook-lab/releases/latest/download/Hook-Lab.zip) &nbsp; · &nbsp; [Watch the walkthrough](https://brodyautomates.github.io/hook-lab/#watch) &nbsp; · &nbsp; [Installation guide](docs/START.md)

Free, open-source software for Mac, Windows and Linux. **Requires Python 3.9+ and your own [Apify account](https://console.apify.com/).** Apify usage can cost money. The app previews the price and asks you to confirm a cap for each new run. Claude is optional.

<p align="center"><img src="docs/assets/quick-start.png" width="100%" alt="01. Start with Apify"></p>

1. [Download the ZIP](https://github.com/brodyautomates/hook-lab/releases/latest/download/Hook-Lab.zip) and extract the whole folder. Install [Python](https://www.python.org/downloads/) if you need it.
2. Open **Start Hook Lab.command** on Mac or **Start Hook Lab.cmd** on Windows. On Linux run `python3 hooklab.py` in the extracted folder. Keep the terminal open.
3. Copy your [Apify token](https://console.apify.com/settings/integrations) into the local app at **127.0.0.1**. Never paste it into GitHub or chat.
4. Choose a completed [Instagram Reel Scraper](https://apify.com/apify/instagram-reel-scraper) run you own. Or try one public handle, six reels and speech transcripts. Review the estimated cost before starting a new run.

No Node, pip, database setup or separate model key is needed to get started. The full ZIP includes two Claude Code skills. For the smallest download, grab [hooklab.pyz](https://github.com/brodyautomates/hook-lab/releases/latest/download/hooklab.pyz) and run `python3 hooklab.pyz` or `py -3 hooklab.pyz`.

<details>
<summary>Clone and run from a terminal</summary>

```sh
git clone https://github.com/brodyautomates/hook-lab.git
cd hook-lab
python3 hooklab.py
```

On Windows use `py -3 hooklab.py` for the last command. The interface is already built. Run `python3 hooklab.py doctor` to check the installation.

</details>

[First run and troubleshooting](docs/START.md) · [Privacy and local storage](docs/PRIVACY.md) · [Current Apify pricing](https://apify.com/apify/instagram-reel-scraper/pricing)

<p align="center"><img src="docs/assets/research.png" width="100%" alt="02. Find the opening"></p>

![Hook Lab's reel library, including a blind comparison of two spoken opening lines](docs/assets/workspace.jpg)

*The walkthrough and workspace screenshots use fictional reels. The app opens with your own verified Apify account.*

### See what the numbers mean

- **Research** keeps the counts hidden while you choose between spoken hooks from one creator. Explore the strongest and weakest examples or bookmark a reel.
- **Breakdown** shows exactly which earlier posts contributed to the median. See when each number was measured and which comparisons have too little evidence.
- **Story beats** aligns the transcript with an estimated timeline. Match your own copy of the video to inspect frames and possible cuts locally. Compare the opening, turn and payoff against a second reel.

A post with 36,000 views against a median of 12,000 reached **3.00×** its baseline. That result alone cannot tell you why people watched. [Inspect the calculation and its limits](docs/METHOD.md).

<details>
<summary>See the transcript and comparison view</summary>

![The selected post with estimated story beats and the earlier reels behind the baseline](docs/assets/breakdown.jpg)

</details>

<p align="center"><img src="docs/assets/write.png" width="100%" alt="03. Write, review, film"></p>

### Catch a line that sounds right and still gets the facts wrong

> My best reel got 10,000 saves.

This invented example passed every wording check. The proof check stopped it because the number had no source. [Read the 24-line test and reproduce it](docs/CASE-STUDY.md).

**Write** gives you three editable starting points. Add your viewer, the outcome, the opening shot and the evidence you can show. Review [14 questions](.claude/skills/write-hooks/gate.md), keep revisions and export a Markdown shoot brief. A claim that matches a number still needs a human to verify the context.

![Writing and reviewing a hook against the research and the creator's evidence](docs/assets/writing.jpg)

**Voice** uses your own opening lines to measure typical length, identify recurring starts and apply your avoid list. **Results** connects a published cut to its saved draft. Record first-party retention, leads and saves separately. After three distinct posts of a given opening type have retention readings, your personal playbook shows the median.

**Use Claude if you want deeper rewrites.** In Claude Code, try `/study-reel` and `/write-hooks` from the full project directory. The app also supports an optional direct Claude API connection. [Configure Claude](docs/CLAUDE.md).

<p align="center"><img src="docs/assets/build.png" width="100%" alt="04. Inside the repo"></p>

| If you want to… | Start here |
| --- | --- |
| Open an existing run or troubleshoot setup | [Getting started](docs/START.md) |
| Understand an opening score | [Methodology](docs/METHOD.md) · [Research code](hooklab/research.py) |
| Use the app from your terminal | [CLI reference](docs/CLI.md) |
| Inspect the proof and originality checks | [Writing engine](hooklab/writing.py) · [Test cases](tests/test_quality.py) |
| See what leaves your computer | [Privacy](docs/PRIVACY.md) · [Apify client](hooklab/apify.py) |
| Build, test or contribute | [Development guide](CONTRIBUTING.md) |

The Python service binds to loopback, stores observations in an account-specific SQLite file and serves the bundled React interface. Each new scrape requires a fresh confirmation. Past observations survive a refresh. For new runs, transcripts are a paid add-on and shares require a paid Apify plan. The scraper does not supply saves, watch time or retention.

Built by [Brody Glanville](https://github.com/brodyautomates). [MIT](LICENSE) · [Notices](NOTICE.md) · [Security](SECURITY.md)

<a href="https://founderos.sh/"><img src="docs/assets/founderos.png" alt="Explore FounderOS" width="100%"></a>
