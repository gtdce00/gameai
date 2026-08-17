# สร้างไฟล์โปรแกรมเดียว CODE-QUEST.html + google-apps-script/App.html
# รัน: powershell -ExecutionPolicy Bypass -File tools\build-gas-app.ps1

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
if (-not (Test-Path (Join-Path $root 'app.html'))) {
  $root = Get-Location
}

Write-Host '== QA gate (ต้องผ่านก่อนสร้างไฟล์โปรแกรม) =='
$qa = Join-Path $root 'tools\qa-check.js'
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { throw 'ต้องติดตั้ง Node.js เพื่อรัน tools/qa-check.js ก่อนจบงาน' }
& node $qa
if ($LASTEXITCODE -ne 0) { throw 'QA ไม่ผ่าน — หยุดสร้างไฟล์โปรแกรม' }
Write-Host ''

function Read-Text($rel) {
  $path = Join-Path $root $rel
  if (-not (Test-Path $path)) { throw "Missing: $rel" }
  return Get-Content -Path $path -Raw -Encoding UTF8
}

function To-DataUri($relPath) {
  $path = Join-Path $root $relPath
  if (-not (Test-Path $path)) { return $null }
  $bytes = [IO.File]::ReadAllBytes($path)
  return ('data:image/png;base64,' + [Convert]::ToBase64String($bytes))
}

$css = @(
  'css/style.css',
  'css/game.css',
  'css/dashboard.css'
) | ForEach-Object { Read-Text $_ }

$assetMap = [ordered]@{
  ground = 'assets/fg/ground.png'
  groundL = 'assets/fg/ground-left.png'
  groundR = 'assets/fg/ground-right.png'
  brick = 'assets/fg/brick.png'
  spike = 'assets/fg/spike.png'
  bonus = 'assets/fg/bonus.png'
  box = 'assets/fg/box.png'
  coin = 'assets/fg/coin.png'
  coin2 = 'assets/fg/coin2.png'
  star = 'assets/fg/star.png'
  door = 'assets/fg/door.png'
  tree = 'assets/fg/tree.png'
  bush = 'assets/fg/bush.png'
  headstone = 'assets/fg/headstone.png'
  lantern = 'assets/fg/lantern.png'
  fence = 'assets/fg/fence.png'
  flag = 'assets/fg/flag.png'
  bg = 'assets/fg/bg.png'
  bg2 = 'assets/fg/bg2.png'
  chars = 'assets/characters/characters.png'
  dude = 'assets/characters/dude.png'
}
$assetLines = New-Object System.Collections.Generic.List[string]
[void]$assetLines.Add('window.CQ_ASSETS = {')
foreach ($key in $assetMap.Keys) {
  $uri = To-DataUri $assetMap[$key]
  if ($uri) {
    [void]$assetLines.Add(('  ' + $key + ': "' + $uri + '",'))
  }
}
[void]$assetLines.Add('};')
$assetJs = [string]::Join("`n", $assetLines)

$js = @(
  'js/config.js',
  'js/storage.js',
  'js/router.js',
  'js/demo-data.js',
  'js/api.js',
  'js/auth.js',
  'js/login.js',
  'js/levels.js',
  'js/level-art.js',
  'js/platformer.js',
  'js/game.js',
  'js/result.js',
  'js/dashboard.js',
  'js/spa.js'
) | ForEach-Object { Read-Text $_ }

$app = Read-Text 'app.html'
if ($app -match '(?s)<body>(.*)</body>') {
  $body = $Matches[1]
} else {
  throw 'Cannot find <body> in app.html'
}

$body = [regex]::Replace($body, '<link[^>]*>', '')
$body = [regex]::Replace($body, '(?s)<script\b[^>]*>.*?</script>', '')
$body = $body.Trim()

$out = @"
<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <base target="_top">
  <title>CODE QUEST: ภารกิจนักคิด</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Sarabun:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
$($css -join "`n")
  </style>
</head>
<body>
$body
  <script>
$assetJs

$($js -join "`n`n")
  </script>
</body>
</html>
"@

$destGas = Join-Path $root 'google-apps-script\App.html'
$destRoot = Join-Path $root 'CODE-QUEST.html'
Set-Content -Path $destGas -Value $out -Encoding UTF8
Set-Content -Path $destRoot -Value $out -Encoding UTF8
Write-Host "Built: $destRoot"
Write-Host "Built: $destGas"
Write-Host ("Size: {0:N0} bytes" -f (Get-Item $destRoot).Length)
