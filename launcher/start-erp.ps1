# Micron ERP - one-click launcher
# Starts MySQL (XAMPP), the Spring Boot backend and the Vite frontend if they
# are not already running, waits until they answer, then opens Chrome.

$ErrorActionPreference = 'Stop'
$Host.UI.RawUI.WindowTitle = 'Micron ERP Launcher'

$Root      = Split-Path -Parent $PSScriptRoot
$Backend   = Join-Path $Root 'backend'
$Frontend  = Join-Path $Root 'frontend'
$Xampp     = 'C:\xampp'
$Maven     = 'C:\Users\User\tools\apache-maven-3.9.11\bin\mvn.cmd'
$Url       = 'http://localhost:5173'

# Java 21: prefer the machine JAVA_HOME, fall back to the Temurin install folder.
$JavaHome = [Environment]::GetEnvironmentVariable('JAVA_HOME', 'Machine')
if (-not $JavaHome -or -not (Test-Path $JavaHome)) {
    $JavaHome = (Get-ChildItem 'C:\Program Files\Eclipse Adoptium' -Directory -Filter 'jdk-21*' |
                 Select-Object -First 1).FullName
}
$env:JAVA_HOME = $JavaHome
$env:Path = "$JavaHome\bin;$(Split-Path $Maven);$env:Path"

function Test-Port([int]$Port) {
    $c = New-Object Net.Sockets.TcpClient
    try { $c.Connect('127.0.0.1', $Port); return $true } catch { return $false } finally { $c.Close() }
}

function Wait-Port([int]$Port, [string]$Name, [int]$TimeoutSec) {
    Write-Host -NoNewline "  Waiting for $Name "
    $deadline = (Get-Date).AddSeconds($TimeoutSec)
    while (-not (Test-Port $Port)) {
        if ((Get-Date) -gt $deadline) {
            Write-Host ' TIMED OUT' -ForegroundColor Red
            throw "$Name did not start on port $Port within $TimeoutSec seconds. Check its window for errors."
        }
        Write-Host -NoNewline '.'
        Start-Sleep -Seconds 2
    }
    Write-Host ' ready' -ForegroundColor Green
}

try {
    Write-Host ''
    Write-Host '  ================================' -ForegroundColor Red
    Write-Host '        MICRON ERP - Starting' -ForegroundColor Red
    Write-Host '  ================================' -ForegroundColor Red
    Write-Host ''

    # 1. MySQL / MariaDB (XAMPP)
    if (Test-Port 3306) {
        Write-Host '  [1/3] MySQL already running' -ForegroundColor Gray
    } else {
        Write-Host '  [1/3] Starting MySQL (XAMPP)...'
        Start-Process -FilePath "$Xampp\mysql\bin\mysqld.exe" `
            -ArgumentList "--defaults-file=`"$Xampp\mysql\bin\my.ini`"", '--standalone' `
            -WorkingDirectory "$Xampp\mysql" -WindowStyle Hidden
        Wait-Port 3306 'MySQL' 60
    }

    # 2. Backend (Spring Boot on 8080) - runs from source so code changes are picked up
    if (Test-Port 8080) {
        Write-Host '  [2/3] Backend already running' -ForegroundColor Gray
    } else {
        Write-Host '  [2/3] Starting backend (first start can take a minute)...'
        Start-Process -FilePath 'cmd.exe' `
            -ArgumentList '/k', "title Micron ERP - Backend && `"$Maven`" spring-boot:run" `
            -WorkingDirectory $Backend -WindowStyle Minimized
        Wait-Port 8080 'backend' 300
    }

    # 3. Frontend (Vite on 5173)
    if (Test-Port 5173) {
        Write-Host '  [3/3] Frontend already running' -ForegroundColor Gray
    } else {
        Write-Host '  [3/3] Starting frontend...'
        if (-not (Test-Path (Join-Path $Frontend 'node_modules'))) {
            Write-Host '  Installing frontend packages (first time only)...'
            Push-Location $Frontend; npm install --no-audit --no-fund; Pop-Location
        }
        Start-Process -FilePath 'cmd.exe' `
            -ArgumentList '/k', 'title Micron ERP - Frontend && npm run dev -- --host' `
            -WorkingDirectory $Frontend -WindowStyle Minimized
        Wait-Port 5173 'frontend' 120
    }

    # 4. Open Chrome
    Write-Host ''
    Write-Host "  Opening $Url in Chrome..." -ForegroundColor Green
    $chrome = @(
        'C:\Program Files\Google\Chrome\Application\chrome.exe',
        'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
        "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
    ) | Where-Object { Test-Path $_ } | Select-Object -First 1
    if ($chrome) { Start-Process $chrome $Url } else { Start-Process $Url }

    Start-Sleep -Seconds 2
}
catch {
    Write-Host ''
    Write-Host "  ERROR: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ''
    Read-Host '  Press Enter to close'
}
