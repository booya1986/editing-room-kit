# Checks what the studio needs on this Windows PC and installs what is missing. NEW, not yet tested on a real Windows PC.
#   powershell -ExecutionPolicy Bypass -File setup.ps1 -Check   only report, change nothing
#   powershell -ExecutionPolicy Bypass -File setup.ps1          install missing tools with winget, whisper.cpp,
#                                                               the HyperFrames skills, and the transcription model (1.6 GB)
param([switch]$Check)
$ProgressPreference = 'SilentlyContinue'
Set-Location -Path $PSScriptRoot
$NodeMin = '22.19'   # HyperFrames, which builds the video, needs Node 22.19 or newer
$Model = if ($env:WHISPER_MODEL) { $env:WHISPER_MODEL } else { Join-Path $HOME '.cache\whisper-cpp\ggml-large-v3-turbo.bin' }
$ModelUrl = 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo.bin'
$WhisperDir = Join-Path $env:LOCALAPPDATA 'editing-room\whisper.cpp'
$script:missing = 0

function Ok($t)   { Write-Host "  ok       $t" }
function Miss($t) { Write-Host "  MISSING  $t"; $script:missing++ }
function Has($cmd) { [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }
# A fresh PATH from the registry, so tools installed a moment ago are found without reopening the window.
function Refresh-Path {
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
}
# True when the node on PATH is NodeMin or newer. Compared in PowerShell, so an old node never crashes the check.
function Node-Ok {
  if (-not (Has 'node')) { return $false }
  try { return ([version]((& node -v).Trim().TrimStart('v')) -ge [version]$NodeMin) } catch { return $false }
}
function Hf-Ok {
  foreach ($d in (Join-Path $HOME '.claude\skills'), '.claude\skills', (Join-Path $HOME '.claude\plugins')) {
    if ((Test-Path $d) -and (Get-ChildItem -Name $d | Where-Object { $_ -match 'hyperframes' })) { return $true }
  }
  return $false
}

function Report {
  $script:missing = 0
  Write-Host "The room and building the video (Node $NodeMin or newer):"
  if (Node-Ok) { Ok "Node $(node -v)" }
  elseif (Has 'node') { Miss "Node $(node -v) is too old, $NodeMin or newer is needed   winget upgrade OpenJS.NodeJS.LTS" }
  else { Miss "Node $NodeMin or newer       winget install OpenJS.NodeJS.LTS" }
  Write-Host 'Stills from the take and from each render:'
  if ((Has 'ffmpeg') -and (Has 'ffprobe')) { Ok 'ffmpeg and ffprobe' } else { Miss 'ffmpeg                      winget install Gyan.FFmpeg' }
  Write-Host 'Transcribing a take on this computer:'
  if (Has 'whisper-cli') { Ok 'whisper.cpp' } else { Miss "whisper.cpp                 setup.ps1 puts it in $WhisperDir" }
  if (Test-Path $Model) { Ok 'transcription model' } else { Miss "transcription model, 1.6 GB  $Model" }
  Write-Host 'Building the video (HyperFrames skills for Claude Code):'
  if (Hf-Ok) { Ok 'HyperFrames skills' } else { Write-Host '  not found  HyperFrames skills        npx --yes hyperframes skills update   (only needed to build videos with Claude)' }
  if (-not (Has 'winget') -and $script:missing -ne 0) {
    Write-Host '  note     winget is not on this PC. It comes with the free "App Installer" from the Microsoft Store.'
  }
}

# The newest whisper.cpp release that ships Windows programs (the tagged releases sometimes have none).
function Install-Whisper {
  $asset = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { 'whisper-bin-win-cpu-arm64.zip' } else { 'whisper-bin-x64.zip' }
  $rel = Invoke-RestMethod -UseBasicParsing -Uri 'https://api.github.com/repos/ggml-org/whisper.cpp/releases?per_page=30' -Headers @{ 'User-Agent' = 'editing-room-setup' }
  $url = ($rel | ForEach-Object { $_.assets } | Where-Object { $_.name -eq $asset } | Select-Object -First 1).browser_download_url
  if (-not $url) { Write-Host "Could not find $asset in the whisper.cpp releases. Ask Claude to try again later."; return $false }
  Write-Host "Downloading whisper.cpp ($asset)..."
  $zip = Join-Path ([IO.Path]::GetTempPath()) $asset
  Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $zip
  if (Test-Path $WhisperDir) { Remove-Item -Recurse -Force $WhisperDir }
  Expand-Archive -Path $zip -DestinationPath $WhisperDir
  Remove-Item -Force $zip
  $exe = Get-ChildItem -Recurse -Filter 'whisper-cli.exe' $WhisperDir | Select-Object -First 1
  if (-not $exe) { Write-Host 'whisper-cli.exe was not in the download. Ask Claude to look at it.'; return $false }
  $bin = $exe.DirectoryName
  $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
  if (($userPath -split ';') -notcontains $bin) {
    [Environment]::SetEnvironmentVariable('Path', ($userPath.TrimEnd(';') + ';' + $bin).TrimStart(';'), 'User')
  }
  Refresh-Path
  return $true
}

Report
if ($Check) {
  Write-Host ''
  if ($script:missing -eq 0) { Write-Host 'Everything the room needs is installed.' }
  else { Write-Host "$($script:missing) missing. Run  powershell -ExecutionPolicy Bypass -File setup.ps1  to install." }
  exit 0
}

Get-ChildItem -Recurse -File . | Unblock-File
$installed = @()
if ($script:missing -ne 0) {
  $needsWinget = -not ((Node-Ok) -and (Has 'ffmpeg') -and (Has 'ffprobe'))
  if ($needsWinget -and -not (Has 'winget')) {
    Write-Host ''
    Write-Host 'winget is not on this PC yet. It is the free, standard installer that comes with Windows 10 and 11:'
    Write-Host '  1. Open the Microsoft Store and search for "App Installer". Install or update it.'
    Write-Host '  2. Quit Claude completely and open it again, then ask Claude to continue the setup.'
    Write-Host ''
    Write-Host 'Nothing was installed.'
    exit 1
  }
  $wg = @('--exact', '--silent', '--accept-source-agreements', '--accept-package-agreements')
  if (-not (Node-Ok)) {
    if (Has 'node') { winget upgrade --id OpenJS.NodeJS.LTS @wg } else { winget install --id OpenJS.NodeJS.LTS @wg }
    $installed += 'node'; Refresh-Path
    if (-not (Node-Ok)) {
      Write-Host ''
      Write-Host "winget installed Node, but an older Node ($(node -v)) comes first on this PC."
      Write-Host 'It was probably installed another way (nodejs.org or nvm). Quit Claude, open it again, and run the check once more.'
    }
  }
  if (-not ((Has 'ffmpeg') -and (Has 'ffprobe'))) { winget install --id Gyan.FFmpeg @wg; $installed += 'ffmpeg'; Refresh-Path }
  if (-not (Has 'whisper-cli')) { if (Install-Whisper) { $installed += 'whisper.cpp' } }
  if (-not (Test-Path $Model)) {
    Write-Host ''
    Write-Host 'Downloading the transcription model (1.6 GB, one time)...'
    New-Item -ItemType Directory -Force -Path (Split-Path $Model) | Out-Null
    & curl.exe -L --fail --progress-bar -o "$Model.part" $ModelUrl
    if ($LASTEXITCODE -eq 0) { Move-Item -Force "$Model.part" $Model }
    else { Remove-Item -Force "$Model.part" -ErrorAction SilentlyContinue; Write-Host 'The download failed. Run this again.'; exit 1 }
  }
  Write-Host ''
  Report
}

# The HyperFrames skills teach Claude to build the video. They are free and install in a few seconds.
$hfNew = $false
if ((Node-Ok) -and -not (Hf-Ok)) {
  Write-Host ''
  Write-Host 'Installing the HyperFrames skills for Claude...'
  & npx --yes hyperframes skills update
  if ($LASTEXITCODE -eq 0) { $hfNew = $true } else { Write-Host 'The HyperFrames skills did not install. Ask Claude to try again later.' }
}

Write-Host ''
if ($script:missing -eq 0) { Write-Host 'Ready. Open the room with a double-click on the .bat file in the editing-room folder.' }
else { Write-Host "$($script:missing) still missing, see above." }
# A program that was already open (Claude) does not see tools installed after it started.
if ($installed.Count -gt 0 -or $hfNew) {
  Write-Host ''
  Write-Host 'One more thing: quit Claude completely and open it again, so it finds what was just installed.'
  Write-Host 'Without a restart Claude may still say they are missing.'
}
