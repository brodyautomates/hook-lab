@echo off
setlocal
cd /d "%~dp0"
py -3 -c "import sys; assert sys.version_info >= (3,9)" >NUL 2>&1
if not errorlevel 1 (
    py -3 -B hooklab.py
    if errorlevel 1 pause
    exit /b
)
python -c "import sys; assert sys.version_info >= (3,9)" >NUL 2>&1
if not errorlevel 1 (
    python -B hooklab.py
    if errorlevel 1 pause
    exit /b
)
echo Install Python 3.9 or newer from https://www.python.org/downloads/ and try again.
pause
