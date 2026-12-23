# ShutterPixs board - one-command update for the Windows server (PowerShell 5+).
#   Run from anywhere:   powershell -ExecutionPolicy Bypass -File scripts\update.ps1
# Steps: safety checks -> git pull -> npm install -> db:migrate -> build -> restart (pm2) -> smoke test.
# Stops at the FIRST failing step. Messages are ASCII on purpose (PowerShell 5 mis-reads UTF-8 files without a BOM).
param(
  [string]$Url = "https://board.shutterpixsgallery.site",
  [string]$Pm2Name = "shutterpixs-board",   # name shown by "pm2 list"
  [switch]$Yes,            # skip the "did you back up the database?" prompt
  [switch]$SkipEnvCheck    # skip the NEXT_PUBLIC_SITE_URL check
)
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")    # the board/ folder
Write-Host "ShutterPixs update in: $(Get-Location)" -ForegroundColor Cyan

function Step([string]$Name, [scriptblock]$Cmd) {
  Write-Host ""
  Write-Host "==> $Name" -ForegroundColor Cyan
  $global:LASTEXITCODE = 0
  & $Cmd
  if ($LASTEXITCODE -ne 0) { throw "STEP FAILED: $Name (exit code $LASTEXITCODE). Nothing after this step was run." }
}

# --- safety checks (nothing is changed yet) ---
if (-not (Test-Path ".env.local")) { throw ".env.local not found in $(Get-Location). Create it first (see .env.example)." }
if (-not $SkipEnvCheck) {
  $hasUrl = Select-String -Path ".env.local" -Pattern '^\s*NEXT_PUBLIC_SITE_URL\s*=\s*https?://\S+' -Quiet
  if (-not $hasUrl) {
    throw "NEXT_PUBLIC_SITE_URL is missing in .env.local. Add:  NEXT_PUBLIC_SITE_URL=$Url   (otherwise sitemap and share previews point at localhost). Use -SkipEnvCheck to ignore."
  }
}
if (-not $Yes) {
  $a = Read-Host "Have you backed up the database (migrations change tables)? Type yes to continue"
  if ($a -ne "yes") { throw "Cancelled. Back up the database first, then run again." }
}

# --- update ---
Step "git pull"        { git pull }
Step "npm install"     { npm install }
Step "db:migrate"      { npm run db:migrate }
Step "build"           { npm run build }

# --- restart ---
$usesPm2 = $false
try { npx pm2 describe $Pm2Name *> $null; if ($LASTEXITCODE -eq 0) { $usesPm2 = $true } } catch { $usesPm2 = $false }
if ($usesPm2) {
  Step "restart (pm2)" { npx pm2 restart $Pm2Name --update-env }
  Write-Host "Waiting for the server to come up..."
  Start-Sleep -Seconds 8
  Step "smoke test"    { npm run smoke -- $Url }
  Write-Host ""
  Write-Host "Update finished." -ForegroundColor Green
} else {
  Write-Host ""
  Write-Host "Build finished. pm2 process '$Pm2Name' was not found, so restart the server yourself:" -ForegroundColor Yellow
  Write-Host "  1) In the window running the old server press Ctrl+C"
  Write-Host "  2) npm run start:tunnel"
  Write-Host "  3) In a NEW window:  npm run smoke -- $Url"
}
