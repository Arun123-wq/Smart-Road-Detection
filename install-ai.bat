@echo off
cd /d "%~dp0backend"
if not exist .venv python -m venv .venv
call .venv\Scripts\activate.bat
echo Installing AI packages (large download, several minutes)...
pip install -r requirements-ai.txt
if errorlevel 1 (echo. & echo AI install failed - the app still works without it. & pause & exit /b 1)
python download_model.py
echo Done. Restart start.bat.
pause
