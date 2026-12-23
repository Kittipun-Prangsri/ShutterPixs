# ShutterPixs board - safely replace the running server on this machine (PowerShell 5+).
#   powershell -ExecutionPolicy Bypass -File scripts\restart.ps1
# 1) finds what is listening on the port  2) stops it ONLY if it is a node.exe running THIS board folder
# 3) waits for the port to free up        4) starts "npm run start:tunnel" in this window (leave it open).
# Anything else on the port (another program, another folder, the old backend on 3005) is never touched.
# Messages are ASCII on purpose (PowerShell 5 mis-reads UTF-8 files without a BOM).
param(
  [int]$Port = 3000,
  [switch]$Yes,        # do not ask before stopping the old server
  [switch]$NoStart     # only stop the old server, do not start a new one
)
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")
$board = (Get-Location).Path
Write-Host "Board folder: $board   Port: $Port" -ForegroundColor Cyan

$conns = @(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
if ($conns.Count -eq 0) {
  Write-Host "Nothing is listening on port $Port - no old server to stop." -ForegroundColor Green
} else {
  $ids = @($conns | Select-Object -ExpandProperty OwningProcess -Unique)
  $toStop = @()
  foreach ($id in $ids) {
    $p = Get-CimInstance Win32_Process -Filter "ProcessId=$id"
    $cmd = if ($p -and $p.CommandLine) { $p.CommandLine } else { "" }
    Write-Host ""
    Write-Host "PID $id  $($p.Name)"
    Write-Host "  started: $($p.CreationDate)"
    Write-Host "  command: $cmd"
    $mine = ($p.Name -eq "node.exe") -and ($cmd.ToLower().Contains($board.ToLower()))
    if ($mine) { Write-Host "  -> this is the board server from this folder" -ForegroundColor Green; $toStop += $id }
    else { Write-Host "  -> NOT recognised as this board's server. It will NOT be stopped." -ForegroundColor Yellow }
  }
  if ($toStop.Count -ne $ids.Count) {
    throw "Port $Port is also used by something that is not this board's node server. Stopping here so nothing else is touched. Send the output above to the developer."
  }
  if (-not $Yes) {
    $a = Read-Host "Stop the old board server (PID $($toStop -join ', '))? Type yes to continue"
    if ($a -ne "yes") { throw "Cancelled. Nothing was stopped." }
  }
  foreach ($id in $toStop) { Stop-Process -Id $id; Write-Host "Stopped PID $id" }
  $free = $false
  for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep -Milliseconds 500
    if (@(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue).Count -eq 0) { $free = $true; break }
  }
  if (-not $free) { throw "Port $Port is still in use after stopping. Do not start a second server; check again with netstat." }
  Write-Host "Port $Port is free." -ForegroundColor Green
}

if ($NoStart) { Write-Host "Done (not starting a new server, -NoStart)."; exit 0 }
Write-Host ""
Write-Host "Starting the board server. Leave THIS window open. After you see 'Ready', run in ANOTHER window:" -ForegroundColor Cyan
Write-Host "  npm run smoke -- https://board.shutterpixsgallery.site"
npm run start:tunnel
