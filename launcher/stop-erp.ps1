# Micron ERP - stop the backend (8080) and frontend (5173).
# MySQL is left running because XAMPP / other apps may use it.

# Close the server windows opened by start-erp.ps1 (and everything they started)
taskkill /FI "WINDOWTITLE eq Micron ERP - Backend*"  /T /F 2>$null | Out-Null
taskkill /FI "WINDOWTITLE eq Micron ERP - Frontend*" /T /F 2>$null | Out-Null

# Anything still listening on the ports (e.g. started some other way)
foreach ($port in 8080, 5173) {
    Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue |
        Select-Object -ExpandProperty OwningProcess -Unique |
        ForEach-Object { taskkill /PID $_ /T /F 2>$null | Out-Null }
}

Write-Host 'Micron ERP stopped.'
Start-Sleep -Seconds 2
