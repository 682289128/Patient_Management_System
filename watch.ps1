$project = "F:\Projects\PatientManagementSystem"

$watcher = New-Object System.IO.FileSystemWatcher
$watcher.Path = "$project\src"
$watcher.IncludeSubdirectories = $true
$watcher.EnableRaisingEvents = $true

$action = {
    Start-Sleep -Seconds 2

    Write-Host "`nChanges detected. Rebuilding UniCare..." -ForegroundColor Yellow

    & "F:\Programs\NetBeans\java\maven\bin\mvn.cmd" package

    if ($LASTEXITCODE -eq 0) {
        Write-Host "Build successful! Tomcat will detect the updated WAR." -ForegroundColor Green
    }
    else {
        Write-Host "Build failed. Check the errors above." -ForegroundColor Red
    }
}

Register-ObjectEvent $watcher Changed -Action $action
Register-ObjectEvent $watcher Created -Action $action
Register-ObjectEvent $watcher Deleted -Action $action
Register-ObjectEvent $watcher Renamed -Action $action

Write-Host "UniCare automatic build watcher is running..." -ForegroundColor Green
Write-Host "Save a file inside src to trigger a build."
Write-Host "Press Ctrl+C to stop."
while ($true) {
    Wait-Event -Timeout 1 | Out-Null
}