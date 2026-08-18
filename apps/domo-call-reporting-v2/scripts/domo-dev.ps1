$ErrorActionPreference = 'Stop'
$distDir = Join-Path $PSScriptRoot '..\dist' | Resolve-Path

if (-not (Test-Path (Join-Path $distDir 'manifest.json'))) {
  Write-Error "Missing dist/manifest.json. Run npm run build first."
  exit 1
}

Write-Host "cwd: $distDir"
Write-Host "running: domo dev"
Set-Location $distDir
& domo dev
