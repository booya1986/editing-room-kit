# Installs (or updates) the editing room studio on Windows. No git needed. NEW, not yet tested on a real Windows PC.
#   powershell -ExecutionPolicy Bypass -c "irm https://raw.githubusercontent.com/booya1986/editing-room-kit/main/install.ps1 | iex"
# Installs to Documents\editing-room (set EDITING_ROOM_DIR for another folder).
# Updating never touches your videos: raw\, projects\ and exports\ stay as they are.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'   # Invoke-WebRequest is very slow with the progress bar on
$Repo = 'booya1986/editing-room-kit'
$Dest = if ($env:EDITING_ROOM_DIR) { $env:EDITING_ROOM_DIR } else { Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'editing-room' }
$Tmp = Join-Path ([IO.Path]::GetTempPath()) ('editing-room-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $Tmp | Out-Null
try {
  Write-Host 'Downloading the editing room...'
  $Zip = Join-Path $Tmp 'kit.zip'
  Invoke-WebRequest -UseBasicParsing -Uri "https://codeload.github.com/$Repo/zip/refs/heads/main" -OutFile $Zip
  Expand-Archive -Path $Zip -DestinationPath $Tmp
  $Src = (Get-ChildItem -Path $Tmp -Directory | Select-Object -First 1).FullName

  if (Test-Path (Join-Path $Dest 'editing-room')) {
    Write-Host "Updating $Dest (your videos are not touched)"
    foreach ($p in 'editing-room', 'docs', '.claude\skills\editing-room', '.claude\skills\video-guide') {
      $t = Join-Path $Dest $p; if (Test-Path $t) { Remove-Item -Recurse -Force $t }
    }
    New-Item -ItemType Directory -Force -Path (Join-Path $Dest '.claude\skills') | Out-Null
    Copy-Item -Recurse (Join-Path $Src 'editing-room'), (Join-Path $Src 'docs') $Dest
    Copy-Item -Recurse (Join-Path $Src '.claude\skills\editing-room'), (Join-Path $Src '.claude\skills\video-guide') (Join-Path $Dest '.claude\skills')
    foreach ($f in 'setup.sh', 'install.sh', 'setup.ps1', 'install.ps1', 'README.md', 'CLAUDE.md') { Copy-Item (Join-Path $Src $f) $Dest -Force }
    foreach ($d in 'raw', 'projects', 'exports') { New-Item -ItemType Directory -Force -Path (Join-Path $Dest $d) | Out-Null }
  } else {
    Write-Host "Installing to $Dest"
    New-Item -ItemType Directory -Force -Path $Dest | Out-Null
    Copy-Item -Recurse -Force (Join-Path $Src '*') $Dest   # on Windows * includes .claude (dot names are not hidden)
    foreach ($f in '.gitignore', 'LICENSE') { $t = Join-Path $Dest $f; if (Test-Path $t) { Remove-Item -Force $t } }
  }
  # Files downloaded from the internet are marked by Windows; unmark them so the launcher and scripts run.
  Get-ChildItem -Recurse -File $Dest | Unblock-File
} finally {
  Remove-Item -Recurse -Force $Tmp -ErrorAction SilentlyContinue
}

Write-Host ''
& powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $Dest 'setup.ps1') -Check
Write-Host ''
Write-Host "The studio is in $Dest"
Write-Host 'Next: open that folder in Claude Code and ask it to make a new video.'
