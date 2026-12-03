# Script de lancement GreenProject (Windows PowerShell)
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$pgBin = "E:\Odoo\PostgreSQL\bin"
$pgData = Join-Path $root ".pgdata"
$pgLog = Join-Path $pgData "postgres.log"

if (Test-Path $pgBin) {
    Write-Host "Démarrage de PostgreSQL (port 5433)..." -ForegroundColor Cyan
    & "$pgBin\pg_ctl.exe" -D $pgData -l $pgLog -o "-p 5433" start
}

Write-Host "Lancement du backend FastAPI (http://127.0.0.1:8000)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\backend'; python -m uvicorn app.main:app --reload --port 8000"

Write-Host "Lancement du frontend Vite (http://localhost:5173)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\frontend'; npm run dev"
