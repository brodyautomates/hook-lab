#!/bin/sh
cd "$(dirname "$0")" || exit 1
if command -v python3 >/dev/null 2>&1 && python3 -c 'import sys; assert sys.version_info >= (3,9)' >/dev/null 2>&1; then
    python3 -B hooklab.py && exit 0
else
    echo 'Hook Lab needs Python 3.9 or newer. Install it from https://www.python.org/downloads/ then try again.'
fi
printf 'Press Return to close. '
read -r answer
