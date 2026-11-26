@echo off
if not exist .venv python -m venv .venv
call .venv\Scripts\activate
pip install -r requirements.txt
if not exist .env copy .env.example .env
if not exist models\best.pt python download_model.py
uvicorn app.main:app --reload --port 8000
