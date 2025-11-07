# Comprehensive Fix Script for Stock Analyzer
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Stock Analyzer - Dependency Fix" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Close any running Node processes
Write-Host "[1/5] Closing any running Node processes..." -ForegroundColor Yellow
Get-Process -Name node -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

# Step 2: Clean installation
Write-Host "[2/5] Cleaning previous installation..." -ForegroundColor Yellow
if (Test-Path "node_modules") {
    Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
    Write-Host "  [OK] Removed node_modules" -ForegroundColor Green
}
if (Test-Path "package-lock.json") {
    Remove-Item -Force package-lock.json -ErrorAction SilentlyContinue
    Write-Host "  [OK] Removed package-lock.json" -ForegroundColor Green
}

# Step 3: Clear npm cache
Write-Host "[3/5] Clearing npm cache..." -ForegroundColor Yellow
npm cache clean --force 2>&1 | Out-Null
Write-Host "  [OK] Cache cleared" -ForegroundColor Green

# Step 4: Install dependencies
Write-Host "[4/5] Installing all dependencies (this may take a few minutes)..." -ForegroundColor Yellow
npm install
if ($LASTEXITCODE -eq 0) {
    Write-Host "  [OK] Dependencies installed" -ForegroundColor Green
} else {
    Write-Host "  [WARNING] Installation had warnings (may still work)" -ForegroundColor Yellow
}

# Step 5: Verify and install critical packages
Write-Host "[5/5] Verifying critical packages..." -ForegroundColor Yellow

$criticalPackages = @(
    "react-scripts@5.0.1",
    "express",
    "cors",
    "axios",
    "react",
    "react-dom"
)

$allInstalled = $true
foreach ($pkg in $criticalPackages) {
    $pkgName = $pkg.Split('@')[0]
    $pkgPath = "node_modules\$pkgName"
    if (Test-Path $pkgPath) {
        Write-Host "  [OK] $pkgName installed" -ForegroundColor Green
    } else {
        Write-Host "  [MISSING] $pkgName - Installing now..." -ForegroundColor Red
        npm install $pkg --save 2>&1 | Out-Null
        if (Test-Path $pkgPath) {
            Write-Host "  [OK] $pkgName installed successfully" -ForegroundColor Green
        } else {
            Write-Host "  [ERROR] Failed to install $pkgName" -ForegroundColor Red
            $allInstalled = $false
        }
    }
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
if ($allInstalled) {
    Write-Host "  [SUCCESS] All packages installed!" -ForegroundColor Green
    Write-Host ""
    Write-Host "You can now run:" -ForegroundColor Cyan
    Write-Host "  .\run-dev.bat" -ForegroundColor White
    Write-Host "  OR" -ForegroundColor White
    Write-Host "  npm run dev" -ForegroundColor White
} else {
    Write-Host "  [WARNING] Some packages may need manual installation" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Try running:" -ForegroundColor Cyan
    Write-Host "  npm install react-scripts@5.0.1 express cors axios --save" -ForegroundColor White
}
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
