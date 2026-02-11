@echo off
title Redmine Kanban Dashboard Starter

echo ==========================================
echo  Redmine Kanban Dashboard Starter
echo ==========================================
echo.

REM Check for Python
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python is not installed or not in your PATH.
    echo Please install Python 3.x and try again.
    pause
    exit /b
)

REM Check for Node.js/NPM
call npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js/npm is not installed or not in your PATH.
    echo Please install Node.js and try again.
    pause
    exit /b
)

echo [1/2] Starting Backend (FastAPI)...
start "Redmine Backend" cmd /k "cd backend && python -m uvicorn main:app --reload --port 8000"

echo [2/2] Starting Frontend (Next.js)...
start "Redmine Frontend" cmd /k "cd frontend && npm run dev"

echo.
echo ==========================================
echo  Redmine Kanban Dashboard is starting...
echo ==========================================
echo  Backend:  http://localhost:8000
echo  Frontend: http://localhost:3000
echo ==========================================
echo.
echo Please do not close this window or the opened terminals.
echo If windows close immediately, check for errors in them.
pause
