# Zest installer.  Run this in PowerShell:
#   iwr -useb https://raw.githubusercontent.com/vowphobic/zest/main/install.ps1 | iex
#
# It downloads Zest from GitHub into %LOCALAPPDATA%\Zest\app, adds a "zest" command
# (zest apply / restore / status / update / uninstall) and applies Zest to Spotify.
# Options (set before running): $env:ZEST_REPO = "owner/repo", $env:ZEST_BRANCH = "main",
# $env:ZEST_ZIP = "C:\path\to\zest.zip" (install from a local zip instead of GitHub).

& {
  $ErrorActionPreference = 'Stop'
  $ProgressPreference = 'SilentlyContinue'   # makes downloads much faster in Windows PowerShell
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

  $repo   = if ($env:ZEST_REPO)   { $env:ZEST_REPO }   else { 'vowphobic/zest' }
  $branch = if ($env:ZEST_BRANCH) { $env:ZEST_BRANCH } else { 'main' }
  $home_  = Join-Path $env:LOCALAPPDATA 'Zest'
  $app    = Join-Path $home_ 'app'
  $bin    = Join-Path $home_ 'bin'

  function Say($m, $c = 'Gray') { Write-Host "[zest] $m" -ForegroundColor $c }
  Write-Host ''
  Write-Host '  Z E S T   -  extensions, themes and an ad blocker for Spotify' -ForegroundColor Green
  Write-Host ''

  # 1. Spotify has to be the normal desktop app
  $spotify = Join-Path $env:APPDATA 'Spotify\Spotify.exe'
  if (-not (Test-Path $spotify)) {
    if (Get-AppxPackage *Spotify* -ErrorAction SilentlyContinue) {
      Say 'You have the Microsoft Store version of Spotify, which Zest cannot change.' 'Red'
      Say 'Uninstall it, install Spotify from https://www.spotify.com/download, log in once, then run this again.' 'Red'
    } else {
      Say 'Spotify is not installed. Get it from https://www.spotify.com/download, log in once, then run this again.' 'Red'
    }
    return
  }

  # 2. download + unpack
  $tmp = Join-Path ([IO.Path]::GetTempPath()) ('zest-' + [Guid]::NewGuid().ToString('N'))
  New-Item -ItemType Directory -Force $tmp | Out-Null
  try {
    $zip = Join-Path $tmp 'zest.zip'
    $commit = $null
    if ($env:ZEST_ZIP) { Say "using local package $env:ZEST_ZIP"; Copy-Item $env:ZEST_ZIP $zip }
    else {
      # Look up the newest version first and download exactly that one (the plain
      # "branch.zip" link can be cached by GitHub and hand out an older copy).
      try { $commit = Invoke-RestMethod -UseBasicParsing "https://api.github.com/repos/$repo/commits/$branch" -Headers @{ 'User-Agent' = 'zest-installer' } } catch { $commit = $null }
      $url = if ($commit -and $commit.sha) { "https://codeload.github.com/$repo/zip/$($commit.sha)" } else { "https://github.com/$repo/archive/refs/heads/$branch.zip" }
      Say ("downloading Zest from github.com/$repo" + $(if ($commit) { " (version $($commit.sha.Substring(0, 7)))" } else { '' }) + ' ...')
      Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $zip
    }
    Expand-Archive -Path $zip -DestinationPath (Join-Path $tmp 'x') -Force
    $src = Get-ChildItem (Join-Path $tmp 'x') -Recurse -Filter 'zest.ps1' | Select-Object -First 1
    if (-not $src) { throw 'The download does not contain zest.ps1.' }

    # 3. install to %LOCALAPPDATA%\Zest\app (your backups in %LOCALAPPDATA%\Zest\backup are kept)
    if (Test-Path $app) { Remove-Item $app -Recurse -Force }
    New-Item -ItemType Directory -Force $app | Out-Null
    Copy-Item (Join-Path $src.DirectoryName '*') $app -Recurse -Force
    Get-ChildItem $app -Recurse -File | Unblock-File -ErrorAction SilentlyContinue
    # remember exactly which GitHub version this is, so Zest can tell when there's a newer one
    # (only when we know exactly which version was downloaded)
    if ($commit -and $commit.sha) {
      [ordered]@{ repo = $repo; branch = $branch; sha = $commit.sha; message = (($commit.commit.message -split "`n")[0]).Trim([char]0xFEFF); installedAt = (Get-Date).ToString('o') } |
        ConvertTo-Json | Set-Content (Join-Path $app 'installed.json') -Encoding UTF8
    } elseif (-not $env:ZEST_ZIP) { Say "couldn't read the version number from GitHub (update checks will be skipped)" 'Yellow' }
    Say "installed to $app"
  } finally { Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue }

  # 4. the "zest" command
  New-Item -ItemType Directory -Force $bin | Out-Null
  Set-Content (Join-Path $bin 'zest.cmd') "@echo off`r`npowershell -NoProfile -ExecutionPolicy Bypass -File `"%LOCALAPPDATA%\Zest\app\zest.ps1`" %*" -Encoding ASCII
  $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
  if (($userPath -split ';') -notcontains $bin) {
    [Environment]::SetEnvironmentVariable('Path', ($(if ($userPath) { $userPath.TrimEnd(';') + ';' } else { '' }) + $bin), 'User')
    Say 'added the "zest" command (open a new terminal to use it)'
  }
  $env:Path = "$env:Path;$bin"

  # 5. apply
  Say 'applying Zest to Spotify...'
  & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $app 'zest.ps1') apply
  if ($LASTEXITCODE -ne 0) { Say 'Something went wrong while applying (see above).' 'Red'; return }

  Write-Host ''
  Say 'Done! In Spotify, click the shopping-bag button next to Home (or press Ctrl+Alt+Z).' 'Green'
  Say 'Commands:  zest apply | zest restore | zest status | zest update | zest uninstall' 'Green'
  Say 'After a Spotify update, just run:  zest apply' 'Green'
}
