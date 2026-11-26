@echo off
setlocal
cd /d "%~dp0backend"
where python >nul 2>nul || (echo Python is not installed. Get it from https://www.python.org/downloads/ & pause & exit /b 1)
if not exist .venv python -m venv .venv
call .venv\Scripts\activate.bat
python -m pip install -q --upgrade pip
pip install -q -r requirements.txt || (echo Dependency install failed & pause & exit /b 1)
if not exist .env copy .env.example .env >nul
echo.
echo ==============================================
echo  SmartRoad AI is starting at http://localhost:8000
echo  Login: user@smartroad.ai / user123
echo         admin@smartroad.ai / admin123
echo  (Optional real AI: run install-ai.bat once)
echo ==============================================
start "" http://localhost:8000
uvicorn app.main:app --port 8000
pause
