@echo off
REM TrueFace AI-X Stop Script
REM Kills all running backend and frontend processes

echo ========================================
echo TrueFace AI-X - Stopping Services
echo ========================================
echo.

echo Stopping Backend (Python/Uvicorn)...
taskkill /F /FI "WINDOWTITLE eq TrueFace Backend*" 2>nul
taskkill /F /IM python.exe /FI "MEMUSAGE gt 50000" 2>nul

echo Stopping Frontend (Node/Next.js)...
taskkill /F /FI "WINDOWTITLE eq TrueFace Frontend*" 2>nul
taskkill /F /IM node.exe /FI "MEMUSAGE gt 50000" 2>nul

echo.
echo ========================================
echo All Services Stopped
echo ========================================
echo.
pause
