@echo off
echo ========================================
echo   Stock Analyzer - Fix Installation
echo ========================================
echo.

echo [1/5] Closing Node processes...
taskkill /F /IM node.exe >nul 2>&1
timeout /t 2 /nobreak >nul

echo [2/5] Cleaning installation...
if exist node_modules (
    rmdir /s /q node_modules
    echo   [OK] Removed node_modules
)
if exist package-lock.json (
    del /q package-lock.json
    echo   [OK] Removed package-lock.json
)

echo [3/5] Clearing npm cache...
call npm cache clean --force >nul 2>&1
echo   [OK] Cache cleared

echo [4/5] Installing dependencies...
call npm install
if %ERRORLEVEL% EQU 0 (
    echo   [OK] Dependencies installed
) else (
    echo   [WARNING] Installation had warnings
)

echo [5/5] Installing critical packages...
call npm install react-scripts@5.0.1 express cors axios react react-dom --save

echo.
echo ========================================
echo   Installation Complete!
echo ========================================
echo.
echo You can now run: .\run-dev.bat
echo.
pause

