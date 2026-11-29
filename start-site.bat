@echo off
REM Windows: double-click this file. Needs Python 3 (https://www.python.org/downloads/ - tick "Add python.exe to PATH").
cd /d "%~dp0"
where py >nul 2>nul && (py -3 serve.py & goto :eof)
where python >nul 2>nul && (python serve.py & goto :eof)
echo Python 3 was not found. Install it from https://www.python.org/downloads/ and run this file again.
pause
