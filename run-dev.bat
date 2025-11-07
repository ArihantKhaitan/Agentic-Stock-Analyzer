@echo off
echo ========================================
echo   Stock Analyzer - Starting Servers
echo ========================================
echo.

echo [1/2] Starting Backend Server on port 5001...
start "Stock Analyzer - Backend (Port 5001)" cmd /k "node start-server.js"
timeout /t 3 /nobreak >nul

echo [2/2] Starting Frontend on port 3002...
start "Stock Analyzer - Frontend (Port 3002)" cmd /k "set PORT=3002&& npm start"
timeout /t 2 /nobreak >nul

echo.
echo ========================================
echo   Servers Started in Separate Windows
echo ========================================
echo.
echo Backend API:  http://localhost:5001
echo Health Check: http://localhost:5001/api/health
echo.
echo Frontend:     http://localhost:3002
echo.
echo Press any key to close this window...
echo (The servers will continue running in other windows)
pause >nul

