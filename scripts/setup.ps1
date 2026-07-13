# Domo Pro Code Apps - environment setup (Windows)
# Run from repository root: .\scripts\setup.ps1

$ErrorActionPreference = "Stop"

Write-Host "`n=== Domo Pro Code Workspace Setup ===`n" -ForegroundColor Cyan

# Node.js
try {
    $nodeVersion = node --version
    Write-Host "[OK] Node.js $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "[!!] Node.js not found. Install Node 18+ from https://nodejs.org/" -ForegroundColor Red
    exit 1
}

# Domo CLI
$domoInstalled = Get-Command domo -ErrorAction SilentlyContinue
if ($domoInstalled) {
    $domoVersion = domo --version 2>&1
    Write-Host "[OK] Domo CLI: $domoVersion" -ForegroundColor Green
} else {
    Write-Host "[--] Domo CLI not installed." -ForegroundColor Yellow
    Write-Host "     Run: npm install -g ryuu" -ForegroundColor Yellow
}

# .env for MCP
if (-not (Test-Path ".env")) {
    if (Test-Path ".env.example") {
        Copy-Item ".env.example" ".env"
        Write-Host "[OK] Created .env from .env.example - add your Domo credentials" -ForegroundColor Green
    }
} else {
    Write-Host "[OK] .env exists" -ForegroundColor Green
}

# VS Code settings
if (-not (Test-Path ".vscode/settings.json") -and (Test-Path ".vscode/settings.json.example")) {
    Copy-Item ".vscode/settings.json.example" ".vscode/settings.json"
    Write-Host "[OK] Created .vscode/settings.json" -ForegroundColor Green
}

Write-Host "`nNext steps:" -ForegroundColor Cyan
Write-Host "  1. Edit .env with DOMO_INSTANCE and DOMO_DEVELOPER_TOKEN"
Write-Host "  2. domo login   (or domo token + domo login)"
Write-Host "  3. domo init apps/my-app"
Write-Host "  4. Restart Cursor to load MCP - see docs/DOMO-MCP.md"
Write-Host ""
