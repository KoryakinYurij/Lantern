$ErrorActionPreference='Stop'
$parts = @('paint.js','sun.js','figures.js','flight.js','table.js','hands.js','glow.js','player.js')
$source = ($parts | ForEach-Object { if (Test-Path -LiteralPath "$PSScriptRoot/$_") { Get-Content -Raw -LiteralPath "$PSScriptRoot/$_" } }) -join "`n"
$template = Get-Content -Raw -LiteralPath "$PSScriptRoot/scene.html"
$audio = [Convert]::ToBase64String([IO.File]::ReadAllBytes("$PSScriptRoot/voice.mp3"))
$page = $template.Replace('@JS@',$source).Replace('@AUDIO@',$audio)
Set-Content -LiteralPath "$PSScriptRoot/../outputs/sun.html" -Value $page -Encoding utf8NoBOM
Set-Content -LiteralPath "$PSScriptRoot/check.js" -Value $source -Encoding utf8NoBOM
node --check "$PSScriptRoot/check.js"
