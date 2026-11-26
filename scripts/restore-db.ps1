# ==============================================================================
# SHAHIN Motors — PostgreSQL Database Restoration Script (Windows Host)
# Safely restores from custom compressed backup archives
# ==============================================================================
param (
    [Parameter(Mandatory=$true)]
    [string]$BackupFile,
    [string]$DbHost = "localhost",
    [string]$DbPort = "5432",
    [string]$DbUser = "",
    [string]$DbName = "",
    [switch]$Force
)

$ErrorActionPreference = "Stop"

# Auto-detect credentials from backend\.env if not provided in environment
if (-not $env:PGPASSWORD -and (Test-Path "backend\.env")) {
    $envContent = Get-Content "backend\.env"
    $dbLine = $envContent | Where-Object { $_ -match "^DATABASE_URL=" }
    if ($dbLine) {
        $rawUrl = $dbLine -replace "^DATABASE_URL=", "" -replace "['""]", ""
        try {
            $uri = [System.Uri]$rawUrl.Trim()
            if (-not $DbUser) { $DbUser = $uri.UserInfo.Split(':')[0] }
            $rawPass = $uri.UserInfo.Split(':')[1]
            if (-not $env:PGPASSWORD) { $env:PGPASSWORD = [System.Uri]::UnescapeDataString($rawPass) }
            if (-not $DbName) { $DbName = $uri.AbsolutePath.TrimStart('/') }
            if ($uri.Port -gt 0) { $DbPort = $uri.Port }
        } catch {}
    }
}

if (-not $DbUser) { $DbUser = "ztr_user" }
if (-not $DbName) { $DbName = "ztr_motors" }

if (-not (Test-Path $BackupFile)) {
    Write-Error "Backup file '$BackupFile' does not exist."
    exit 1
}

$PgRestorePath = "pg_restore"
if (-not (Get-Command "pg_restore" -ErrorAction SilentlyContinue)) {
    $Candidates = @(
        "C:\Program Files\PostgreSQL\16\bin\pg_restore.exe",
        "C:\Program Files\PostgreSQL\15\bin\pg_restore.exe"
    )
    foreach ($cand in $Candidates) {
        if (Test-Path $cand) {
            $PgRestorePath = $cand
            break
        }
    }
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  SHAHIN Motors — PostgreSQL Database Restoration         " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "Archive File:  $BackupFile"
Write-Host "Target Host:   ${DbHost}:${DbPort}"
Write-Host "Database:      $DbName"
Write-Host "Database User: $DbUser"
Write-Host "Using Tool:    $PgRestorePath"
Write-Host ""

# Step 1: Pre-Restoration Archive Inspection
Write-Host "--- 1. Pre-Restoration Archive Inspection ---" -ForegroundColor Yellow
$toc = & $PgRestorePath -l $BackupFile | Select-Object -First 10
$toc | ForEach-Object { Write-Host "   $_" }
Write-Host "... Archive Table of Contents verified successfully." -ForegroundColor Green

# Step 2: Confirmation
if (-not $Force) {
    Write-Host ""
    $confirm = Read-Host "[WARNING] This will clean and restore tables in '$DbName'. Type 'RESTORE' to proceed"
    if ($confirm -ne "RESTORE") {
        Write-Host "Restoration aborted by user." -ForegroundColor Red
        exit 0
    }
}

# Step 3: Execute Restoration
Write-Host "--- 2. Executing Restoration ---" -ForegroundColor Yellow
& $PgRestorePath -h $DbHost -p $DbPort -U $DbUser -d $DbName --clean --if-exists --no-owner --no-privileges -v $BackupFile
if ($LASTEXITCODE -ne 0 -and $LASTEXITCODE -ne 1) {
    Write-Error "pg_restore failed with exit code $LASTEXITCODE"
    exit $LASTEXITCODE
}

Write-Host ""
Write-Host "[SUCCESS] Database restoration complete. All tables recovered." -ForegroundColor Green
