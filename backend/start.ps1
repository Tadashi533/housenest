param([switch]$CheckOnly)

$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$env:XDEBUG_MODE = 'off'

try {
    $phpCommand = Get-Command php -ErrorAction SilentlyContinue
    $candidates = @()
    if ($env:HOUSENEST_PHP) { $candidates += $env:HOUSENEST_PHP }
    if ($phpCommand) { $candidates += $phpCommand.Source }
    # Locate WAMP relative to this project; do not depend on a particular drive.
    $ancestor = Get-Item -LiteralPath $PSScriptRoot
    while ($ancestor) {
        $phpRoot = Join-Path $ancestor.FullName 'bin\php'
        if (Test-Path -LiteralPath $phpRoot) {
            $candidates += Get-ChildItem -LiteralPath $phpRoot -Directory |
                Sort-Object Name -Descending |
                ForEach-Object { Join-Path $_.FullName 'php.exe' }
        }
        $ancestor = $ancestor.Parent
    }
    $php = $null
    foreach ($candidate in ($candidates | Select-Object -Unique)) {
        if (!(Test-Path -LiteralPath $candidate)) { continue }
        & $candidate scripts/check-runtime.php
        if ($LASTEXITCODE -eq 0) { $php = $candidate; break }
    }
    if (!$php) { throw 'Install PHP 8.2+ with intl, mbstring, mysqli and fileinfo, or set HOUSENEST_PHP to a suitable php.exe.' }
    if (!(Test-Path -LiteralPath 'vendor\autoload.php')) { throw 'Dependencies are missing. Run composer install in the backend folder.' }
    if (!(Test-Path -LiteralPath '.env')) {
        Copy-Item -LiteralPath '.env.example' -Destination '.env'
        Write-Host 'Created backend .env. Check your MySQL settings if the database check fails.'
    }
    & $php scripts/prepare.php
    if ($LASTEXITCODE -ne 0) { throw 'Backend file preparation failed.' }
    & $php doctor.php --db
    if ($LASTEXITCODE -ne 0) { throw 'Backend checks failed. Start WAMP MySQL and resolve the FAIL items above, then run this launcher again.' }
    & $php spark migrate
    if ($LASTEXITCODE -ne 0) { throw 'Database updates failed. Review the migration error above before starting the API.' }
    & $php doctor.php --db --analytics
    if ($LASTEXITCODE -ne 0) { throw 'Analytics database setup is incomplete. Review the database update errors above.' }
    if ($CheckOnly) { exit 0 }

    $client = New-Object System.Net.Sockets.TcpClient
    try { $client.Connect('127.0.0.1', 8080); $occupied = $true }
    catch { $occupied = $false }
    finally { $client.Dispose() }
    if ($occupied) {
        try { $health = Invoke-RestMethod -Uri 'http://127.0.0.1:8080/api/v1/health' -TimeoutSec 5 }
        catch { throw 'Port 8080 is occupied by another service. Close that service and run this launcher again.' }
        if ($health.ok -eq $true) {
            Write-Host 'HouseNest backend is already running at http://127.0.0.1:8080'
            exit 0
        }
        throw 'Port 8080 is occupied by another service. Close that service and run this launcher again.'
    }
    Write-Host "Starting HouseNest with $php"
    Write-Host 'API: http://127.0.0.1:8080/api/v1/health'
    Write-Host 'Keep this window open. Press Ctrl+C to stop.'
    # Bind exactly to the frontend's configured port, without Spark's port fallback.
    & $php -S '127.0.0.1:8080' -t public vendor/codeigniter4/framework/system/rewrite.php
    exit $LASTEXITCODE
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
