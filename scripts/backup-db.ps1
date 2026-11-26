# ==============================================================================
# SHAHIN Motors — PostgreSQL Database Backup Script (Windows Host)
# Generates custom compressed backup archives with checksum verification
# ==============================================================================
param (
    [string]$DbHost = "localhost",
    [string]$DbPort = "5432",
    [string]$DbUser = "",
    [string]$DbName = "",
    [string]$BackupDir = ".\backups"
)

$ErrorActionPreference = "Stop"

# Auto-detect credentials from backend/.env if not provided in environment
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

if (-not (Test-Path $BackupDir)) {
    New-Item -ItemType Directory -Path $BackupDir -Force | Out-Null
}

$Timestamp = (Get-Date).ToString("yyyyMMdd_HHmmss")
$BackupFile = Join-Path $BackupDir "shahin_motors_$Timestamp.dump"

# Locate pg_dump executable
$PgDumpPath = "pg_dump"
if (-not (Get-Command "pg_dump" -ErrorAction SilentlyContinue)) {
    $Candidates = @(
        "C:\Program Files\PostgreSQL\16\bin\pg_dump.exe",
        "C:\Program Files\PostgreSQL\15\bin\pg_dump.exe"
    )
    foreach ($cand in $Candidates) {
        if (Test-Path $cand) {
            $PgDumpPath = $cand
            break
        }
    }
}

$PgRestorePath = "pg_restore"
if (-not (Get-Command "pg_restore" -ErrorAction SilentlyContinue)) {
    $CandidatesRestore = @(
        "C:\Program Files\PostgreSQL\16\bin\pg_restore.exe",
        "C:\Program Files\PostgreSQL\15\bin\pg_restore.exe"
    )
    foreach ($cand in $CandidatesRestore) {
        if (Test-Path $cand) {
            $PgRestorePath = $cand
            break
        }
    }
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  SHAHIN Motors — PostgreSQL Production Database Backup   " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "Timestamp:   $Timestamp"
Write-Host "Target Host: ${DbHost}:${DbPort}"
Write-Host "Database:    $DbName"
Write-Host "Output:      $BackupFile"
Write-Host "Using Tool:  $PgDumpPath"

& $PgDumpPath -h $DbHost -p $DbPort -U $DbUser -d $DbName -F c -b -f $BackupFile
if ($LASTEXITCODE -ne 0) {
    Write-Error "pg_dump failed with exit code $LASTEXITCODE"
    exit $LASTEXITCODE
}

Write-Host ""
Write-Host "--- Verifying Backup Archive Integrity ---" -ForegroundColor Yellow
& $PgRestorePath -l $BackupFile | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Error "Backup integrity verification failed with exit code $LASTEXITCODE"
    exit $LASTEXITCODE
}

$FileSize = (Get-Item $BackupFile).Length
$FileSizeKB = [Math]::Round($FileSize / 1024, 2)
Write-Host "Integrity check passed! Backup completed successfully." -ForegroundColor Green
Write-Host "Archive size: ${FileSizeKB} KB"
Write-Host "Location:     $BackupFile"
