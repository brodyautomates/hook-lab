"""Make deterministic, allow-listed user downloads. No runtime Python dependencies."""

import hashlib
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out"
APP = (
    "__init__.py",
    "__main__.py",
    "apify.py",
    "research.py",
    "lint.py",
    "coach.py",
    "service.py",
    "playbook.py",
    "store.py",
    "writing.py",
    "server.py",
    "app.html",
)
EXTRAS = (
    "hooklab.py",
    "Start Hook Lab.cmd",
    "Start Hook Lab.command",
    "START HERE.txt",
    ".claude/skills/write-hooks/SKILL.md",
    ".claude/skills/write-hooks/gate.md",
    ".claude/skills/study-reel/SKILL.md",
    "docs/START.md",
    "docs/PRIVACY.md",
    "docs/CLAUDE.md",
    "docs/CLI.md",
    "docs/METHOD.md",
    "docs/CASE-STUDY.md",
)
BOOK = ("LICENSE", "THIRD_PARTY.md", "NOTICE.md")


def add(z, name, contents):
    item = ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
    item.create_system = 3
    item.external_attr = (0o100755 if name.endswith(".command") else 0o100644) << 16
    if name.endswith(".cmd"):
        contents = contents.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")
    z.writestr(item, contents, compress_type=ZIP_DEFLATED, compresslevel=9)


def main():
    OUT.mkdir(exist_ok=True)
    core = ["hooklab/" + filename for filename in APP] + list(BOOK)
    archives = ["Hook-Lab.zip", "hooklab.pyz"]
    for file in archives:
        app = file.endswith(".pyz")
        prefix = "" if app else "Hook Lab/"
        with ZipFile(OUT / file, mode="w") as z:
            if app:
                add(z, "__main__.py", (ROOT / "hooklab.py").read_bytes())
            for name in core + ([] if app else list(EXTRAS)):
                add(z, prefix + name, (ROOT / name).read_bytes())
        print(file, (OUT / file).stat().st_size, "bytes")
    (OUT / "SHA256SUMS.txt").write_text(
        "".join(
            hashlib.sha256((OUT / file).read_bytes()).hexdigest() + "  " + file + "\n"
            for file in archives
        ),
        encoding="ascii",
    )


if __name__ == "__main__":
    main()
