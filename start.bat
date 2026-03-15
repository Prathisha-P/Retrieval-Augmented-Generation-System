@echo off
echo ⚡ NEXUS RAG — Complete Free Edition v3.0
echo ==========================================
echo.
findstr /C:"your_groq_api_key_here" backend\.env >nul 2>&1
if %errorlevel%==0 (
    echo [ERROR] Add your FREE Groq key to backend\.env
    echo.
    echo   1. Go to https://console.groq.com
    echo   2. Sign up free ^(no credit card^)
    echo   3. Create API Key
    echo   4. Open backend\.env and replace 'your_groq_api_key_here'
    pause & exit /b 1
)
echo [INFO] Setting up backend...
cd backend
python -m venv venv 2>nul
call venv\Scripts\activate.bat
pip install -r requirements.txt -q
if not exist "data\uploads" mkdir data\uploads
if not exist "data\chroma"  mkdir data\chroma
echo [INFO] Starting backend on http://localhost:8000 ...
start "NEXUS Backend" cmd /k "call venv\Scripts\activate.bat && uvicorn main:app --host 0.0.0.0 --port 8000 --reload"
cd ..
echo [INFO] Setting up frontend...
cd frontend
call npm install --silent
echo [INFO] Starting frontend on http://localhost:3000 ...
start "NEXUS Frontend" cmd /k "npm run dev"
cd ..
echo.
echo [OK] NEXUS is running!
echo     App:      http://localhost:3000
echo     API Docs: http://localhost:8000/docs
echo.
pause
