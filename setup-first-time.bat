@echo off
REM TrueFace AI-X First Time Setup
REM Complete setup for new installations

echo ========================================
echo TrueFace AI-X - First Time Setup
echo ========================================
echo.
echo This will:
echo   1. Create Python virtual environment
echo   2. Install Python dependencies
echo   3. Install Node.js dependencies
echo   4. Download AI models
echo   5. Setup database
echo.
pause

REM Step 1: Create virtual environment
echo.
echo [1/5] Creating Python virtual environment...
python -m venv venv
if errorlevel 1 (
    echo ERROR: Failed to create virtual environment!
    echo Please ensure Python 3.10+ is installed.
    pause
    exit /b 1
)
echo ✓ Virtual environment created

REM Step 2: Install Python dependencies
echo.
echo [2/5] Installing Python dependencies...
call venv\Scripts\activate.bat
pip install --upgrade pip
pip install -r requirements.txt
if errorlevel 1 (
    echo ERROR: Failed to install Python dependencies!
    pause
    exit /b 1
)
echo ✓ Python dependencies installed

REM Step 3: Install Node.js dependencies
echo.
echo [3/5] Installing Node.js dependencies...
cd frontend
call npm install
if errorlevel 1 (
    echo ERROR: Failed to install Node.js dependencies!
    echo Please ensure Node.js 18+ is installed.
    pause
    exit /b 1
)
cd ..
echo ✓ Node.js dependencies installed

REM Step 4: Download models
echo.
echo [4/5] Downloading AI models (this may take several minutes)...
python scripts\setup_models.py
if errorlevel 1 (
    echo WARNING: Model download had issues. Check output above.
    pause
)
echo ✓ Models downloaded

REM Step 5: Setup database
echo.
echo [5/5] Setting up database...
cd backend
call alembic upgrade head
if errorlevel 1 (
    echo WARNING: Database migration failed. Check your .env configuration.
    pause
)
cd ..
echo ✓ Database setup complete

echo.
echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo Next steps:
echo   1. Configure .env file with your settings
echo   2. Run start-trueface.bat to start services
echo.
echo Services will be available at:
echo   Frontend: http://localhost:3000
echo   Backend:  http://localhost:8000
echo   API Docs: http://localhost:8000/docs
echo.
pause
