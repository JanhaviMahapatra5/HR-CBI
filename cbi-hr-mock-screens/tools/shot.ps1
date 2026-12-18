# Usage: powershell -File tools\shot.ps1 <pageNumber> <outPng> [open]
# Screenshots one page of index.html at 1334x794 (slide + pager bar), 1x scale.
param([int]$Page, [string]$Out, [string]$Open = "")
$root = Split-Path -Parent $PSScriptRoot
$e = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$q = ""
if ($Open -eq "open") { $q = "?rail=open" }
$url = "file:///" + ($root -replace '\\','/') + "/index.html$q#$Page"
$prof = Join-Path $env:TEMP ("edgeshot-" + [guid]::NewGuid().ToString("N"))
Start-Process -FilePath $e -ArgumentList @("--headless=new","--disable-gpu","--hide-scrollbars","--window-size=1334,794","--user-data-dir=$prof","--virtual-time-budget=1500","--screenshot=$Out",$url) -Wait
Remove-Item -Recurse -Force $prof -ErrorAction SilentlyContinue
