@echo off
REM TrueFace AI-X Startup Script
REM Starts both Backend (FastAPI) and Frontend (Next.js) in separate windows

echo ========================================
echo TrueFace AI-X - Starting Services
echo ========================================
echo.

REM Check if venv exists
if not exist "venv\Scripts\activate.bat" (
    echo ERROR: Virtual environment not found!
    echo Please run: python -m venv venv
    echo Then run: pip install -r requirements.txt
    pause
    exit /b 1
)

REM Check if node_modules exists
if not exist "frontend\node_modules" (
    echo WARNING: Frontend dependencies not installed!
    echo Installing npm packages...
    cd frontend
    call npm install
    cd ..
    echo.
)

echo Starting Backend Server...
start "TrueFace Backend (FastAPI)" cmd /k "cd backend && ..\venv\Scripts\activate && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"

timeout /t 3 /nobreak > nul

echo Starting Frontend Server...
start "TrueFace Frontend (Next.js)" cmd /k "cd frontend && npm run dev"

timeout /t 2 /nobreak > nul

echo.
echo ========================================
echo Services Started Successfully!
echo ========================================
echo.
echo Backend:  http://localhost:8000
echo Frontend: http://localhost:3000
echo API Docs: http://localhost:8000/docs
echo.
echo Two new command windows have opened:
echo   1. Backend (FastAPI/Python)
echo   2. Frontend (Next.js/React)
echo.
echo Press Ctrl+C in each window to stop services.
echo Close this window when done.
echo.
pause
