# YUZU dev server on port 3100. C: is full, so caches live on F:.
$env:PATH = "F:\.npm-global;$env:PATH"
$env:npm_config_cache = "F:\.npm-cache"
$env:TEMP = "F:\.tmp"
$env:TMP = "F:\.tmp"
Set-Location (Join-Path $PSScriptRoot "..")
Start-Job -ScriptBlock { Start-Sleep 8; Start-Process "http://localhost:3100" } | Out-Null
npm run dev -- --port 3100
