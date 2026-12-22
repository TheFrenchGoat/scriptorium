# scripts/essai-tauri.ps1
# Lance la version Tauri dans un dossier d essai : les vrais projets ne sont
# jamais modifies. npm run essai       : garde le dossier d essai.
# npm run essai:copie : repart d une copie fraiche des vraies donnees.
param([switch]$Copie)
$ErrorActionPreference = 'Stop'
$projet = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $projet
$base = Join-Path $env:TEMP 'scriptorium-essai'
$essai = Join-Path $base 'scriptorium'
if ($Copie) {
  if (Test-Path -LiteralPath $essai) { Remove-Item -LiteralPath $essai -Recurse -Force }
  New-Item -ItemType Directory -Force $essai | Out-Null
  $source = Join-Path ([Environment]::GetFolderPath('ApplicationData')) 'scriptorium'
  foreach ($nom in @('config.json', 'reglages-interface.json', 'projets', 'backups')) {
    $chemin = Join-Path $source $nom
    if (Test-Path -LiteralPath $chemin) { Copy-Item -LiteralPath $chemin -Destination $essai -Recurse -Force }
  }
}
New-Item -ItemType Directory -Force $essai | Out-Null
& npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'npm run build a echoue' }
& (Join-Path $env:USERPROFILE '.cargo\bin\cargo.exe') build --manifest-path src-tauri/Cargo.toml
if ($LASTEXITCODE -ne 0) { throw 'cargo build a echoue' }
$ancienAppData = $env:APPDATA
$ancienWebView = $env:WEBVIEW2_USER_DATA_FOLDER
try {
  $env:APPDATA = $base
  $env:WEBVIEW2_USER_DATA_FOLDER = Join-Path $base 'webview'
  Write-Host ('Dossier d essai : ' + $essai)
  Start-Process -FilePath (Join-Path $projet 'src-tauri\target\debug\scriptorium.exe') -Wait
} finally {
  $env:APPDATA = $ancienAppData
  $env:WEBVIEW2_USER_DATA_FOLDER = $ancienWebView
}
