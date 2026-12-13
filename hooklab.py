"""Source checkout launcher. No external Python dependencies."""

import sys

if sys.version_info < (3, 9):
    sys.exit(
        "Hook Lab requires Python 3.9 or newer. Get Python from python.org/downloads."
    )

from hooklab.__main__ import entry

if __name__ == "__main__":
    sys.exit(entry())
