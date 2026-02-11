# How to Run

## Prerequisites
- Python 3.x with `pip`
- Node.js with `npm`

## Quick Start
Run the helper script:
- **Double-click** `run.bat` (Recommended)
- **PowerShell**: `.\start_app.ps1`

## Manual Start

### Backend
1. Open a terminal.
2. Navigate to `backend`.
3. Install requirements: `pip install -r requirements.txt` (only needed once)
4. Run server: `python -m uvicorn main:app --reload --port 8000`

### Frontend
1. Open a *new* terminal.
2. Navigate to `frontend`.
3. Install dependencies: `npm install` (only needed once)
4. Run dev server: `npm run dev`

Open [http://localhost:3000](http://localhost:3000) to view the dashboard.
