# SmartRoad AI Full-Stack

React/Vite frontend + Python/FastAPI backend.

## Easiest frontend run

From this folder:

```powershell
npm install
npm run dev
```

The root `postinstall` is intentionally not used; if dependencies are not installed yet, run:

```powershell
npm run install:frontend
npm run dev
```

Or directly:

```powershell
cd frontend
npm install
npm run dev
```

## Backend

```powershell
cd backend
python -m venv .venv
.venv\\Scripts\\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The frontend is designed to remain usable with demo/local data if the Python API is unavailable. When the API is running, report analysis/submission can use the Python service.
