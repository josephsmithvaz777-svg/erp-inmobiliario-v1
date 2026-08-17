$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
if (-not $root) { $root = "C:\Users\user\Desktop\Erp-inmobiliario" }
$env:PHPRC = Join-Path $root "tools"
$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")

$php = (Get-Command php).Source
Set-Location (Join-Path $root "apps\api")

if (-not (Test-Path "database\database.sqlite")) {
  New-Item -ItemType File -Path "database\database.sqlite" | Out-Null
}

& $php artisan key:generate --force
& $php artisan migrate --seed --force
if (-not (Test-Path "public\storage")) {
  & $php artisan storage:link
}

Write-Host "API en http://localhost:8000  |  Web en http://localhost:3000"
Write-Host "Login: admin@erp.test / password"

Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:PHPRC='$env:PHPRC'; `$env:Path=[System.Environment]::GetEnvironmentVariable('Path','Machine')+';'+[System.Environment]::GetEnvironmentVariable('Path','User'); Set-Location '$root\apps\api'; php artisan serve"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:Path=[System.Environment]::GetEnvironmentVariable('Path','Machine')+';'+[System.Environment]::GetEnvironmentVariable('Path','User'); Set-Location '$root\apps\web'; npm run dev"
