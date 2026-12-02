<#
  Zest - a small Spicetify-style patcher for the Spotify desktop client (Windows).

    .\zest.ps1 apply     patch Spotify (adds the Zest Marketplace + all extensions/themes;
                         config.json sets which are on by default)
    .\zest.ps1 restore   put the original, untouched Spotify UI back
    .\zest.ps1 status    show what's currently installed
    .\zest.ps1 debug     start Spotify with DevTools on http://localhost:9222
    .\zest.ps1 update    download the newest Zest from GitHub and apply it
    .\zest.ps1 uninstall put Spotify back to normal and remove Zest completely

  How it works:
    Spotify's UI is a web app zipped into Apps\xpui.spa. Since 1.2.x most of
    its JavaScript is baked (as UTF-16 text) into v8_context_snapshot.bin.
    Zest pulls that code out, adds one hook so we can reach Spotify's internal
    "platform" object, and writes it plus our own scripts into a new xpui.spa.
    The original xpui.spa is backed up to %LOCALAPPDATA%\Zest\backup.
#>
param(
  [Parameter(Position = 0)]
  [ValidateSet('apply', 'restore', 'status', 'debug', 'update', 'uninstall')]
  [string]$Command = 'status'
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem

$Root      = $PSScriptRoot
$Spotify   = Join-Path $env:APPDATA 'Spotify'
$Exe       = Join-Path $Spotify 'Spotify.exe'
$Apps      = Join-Path $Spotify 'Apps'
$Spa       = Join-Path $Apps 'xpui.spa'
$Snapshot  = Join-Path $Spotify 'v8_context_snapshot.bin'
$StateDir  = Join-Path $env:LOCALAPPDATA 'Zest'
$BackupDir = Join-Path $StateDir 'backup'
$BackupSpa = Join-Path $BackupDir 'xpui.spa'
$BackupVer = Join-Path $BackupDir 'version.txt'
$Utf8      = New-Object System.Text.UTF8Encoding($false)

function Say($msg, $color = 'Gray') { Write-Host "[zest] $msg" -ForegroundColor $color }

function Get-SpotifyVersion { (Get-Item $Exe).VersionInfo.ProductVersion }

function Test-Patched([string]$path) {
  $zip = [IO.Compression.ZipFile]::OpenRead($path)
  try { return [bool]($zip.Entries | Where-Object { $_.FullName -eq 'zest/loader.js' }) }
  finally { $zip.Dispose() }
}

function Stop-Spotify {
  $procs = Get-Process Spotify -ErrorAction SilentlyContinue
  if ($procs) {
    Say 'closing Spotify...'
    $procs | Stop-Process -Force
    $procs | Wait-Process -Timeout 15 -ErrorAction SilentlyContinue
    Start-Sleep -Milliseconds 500
  }
}

function Read-ZipText($zip, [string]$name) {
  $entry = $zip.Entries | Where-Object { $_.FullName.TrimStart('/') -eq $name } | Select-Object -First 1
  if (-not $entry) { throw "$name not found in xpui.spa" }
  $reader = New-Object IO.StreamReader($entry.Open(), $Utf8)
  try { return $reader.ReadToEnd() } finally { $reader.Dispose() }
}

function Add-ZipText($zip, [string]$name, [string]$text) {
  $entry = $zip.CreateEntry($name, [IO.Compression.CompressionLevel]::Optimal)
  $writer = New-Object IO.StreamWriter($entry.Open(), $Utf8)
  try { $writer.Write($text) } finally { $writer.Dispose() }
}

# Pull Spotify's main module bundle out of the V8 startup snapshot.
function Get-ModulesFromSnapshot {
  $bytes = [IO.File]::ReadAllBytes($Snapshot)
  foreach ($offset in 0, 1) {
    $text = [Text.Encoding]::Unicode.GetString($bytes, $offset, $bytes.Length - $offset)
    $start = $text.IndexOf('var __webpack_modules__={', [StringComparison]::Ordinal)
    if ($start -lt 0) { continue }
    $endMarker = '//# sourceMappingURL=xpui-modules.js.map'
    $end = $text.IndexOf($endMarker, $start, [StringComparison]::Ordinal)
    if ($end -lt 0) { continue }
    return $text.Substring($start, $end + $endMarker.Length - $start)
  }
  return $null
}

# Reads the "@name / @description / @author / @preview" lines at the top of an add-on file.
function Get-AddonInfo([IO.FileInfo]$file) {
  $head = (Get-Content $file.FullName -TotalCount 12 -Encoding UTF8) -join "`n"
  $tag = { param($k) $m = [regex]::Match($head, "@$k[ \t]+([^\r\n]+)"); if ($m.Success) { $m.Groups[1].Value.Trim() } else { '' } }
  $info = [ordered]@{
    id          = $file.BaseName
    name        = $(if ($n = & $tag 'name') { $n } else { $file.BaseName })
    description = & $tag 'description'
    author      = & $tag 'author'
  }
  $preview = & $tag 'preview'
  if ($preview) { $info.preview = @($preview -split '\s+') }
  $tags = & $tag 'tags'
  $info.tags = @($(if ($tags) { $tags -split '\s*,\s*' } else { @() }))
  $info.icon = & $tag 'icon'
  return $info
}

# Spicetify-style color.ini: [SchemeName] sections of "key = hex" lines.
function Read-ColorIni([string]$path) {
  $schemes = [ordered]@{}; $cur = $null
  foreach ($raw in Get-Content $path -Encoding UTF8) {
    $line = ($raw -replace ';.*$', '').Trim()
    if (-not $line -or $line.StartsWith('#')) { continue }
    if ($line -match '^\[(.+)\]$') { $cur = [ordered]@{}; $schemes[$Matches[1].Trim()] = $cur; continue }
    if ($line -match '^([\w-]+)\s*=\s*#?([0-9a-fA-F]{3,6})\b') {
      if ($null -eq $cur) { $cur = [ordered]@{}; $schemes['Default'] = $cur }
      $cur[$Matches[1].ToLower()] = $Matches[2]
    }
  }
  return $schemes
}

# A theme folder, Spicetify style:
#   color.ini   one or more [Scheme] color sets (picked in the Marketplace)
#   user.css    the actual styling: layout, shapes, effects (uses --spice-* vars)
#   theme.js    optional script for things CSS can't do
#   theme.json  optional { "name", "description", "author", "tags": [] }
#   preview.jpg / preview.png   picture shown on the Marketplace card
function Get-FolderTheme([IO.DirectoryInfo]$dir) {
  $p = { param($f) Join-Path $dir.FullName $f }
  $base = "/zest/themes/$($dir.Name)"
  $info = $null
  if (Test-Path (& $p 'theme.json')) { $info = Get-Content (& $p 'theme.json') -Raw -Encoding UTF8 | ConvertFrom-Json }
  $schemes = if (Test-Path (& $p 'color.ini')) { Read-ColorIni (& $p 'color.ini') } else { [ordered]@{} }
  $userCss = if (Test-Path (& $p 'user.css')) { "$base/user.css" } else { '' }
  if (-not $userCss -and $schemes.Count -eq 0) { return $null }
  $preview = ''
  foreach ($f in 'preview.jpg', 'preview.png', 'preview.webp', 'preview.svg') { if (Test-Path (& $p $f)) { $preview = "$base/$f"; break } }
  return [ordered]@{
    id          = ($dir.Name.ToLower() -replace '[^a-z0-9]+', '-').Trim('-')
    name        = $(if ($info -and $info.name) { [string]$info.name } else { $dir.Name })
    description = $(if ($info -and $info.description) { [string]$info.description } else { '' })
    author      = $(if ($info -and $info.author) { [string]$info.author } else { '' })
    tags        = @($(if ($info -and $info.tags) { $info.tags } else { @() }))
    preview     = $preview
    schemes     = $schemes
    userCss     = $userCss
    themeJs     = $(if (Test-Path (& $p 'theme.js')) { "$base/theme.js" } else { '' })
    # theme.js that stops by itself when another theme is picked (no reload needed)
    liveSwitch  = [bool]($info -and $info.liveSwitch)
    # animated background scene (see core\live.js) and "pick your own picture" support
    live        = $(if ($info -and $info.live) { $info.live } else { $null })
    customBackground = [bool]($info -and $info.customBackground)
  }
}

# snippets\*.css: small tweaks with "@name / @description" in the top comment.
function Get-Snippets {
  $dir = Join-Path $Root 'snippets'
  foreach ($f in Get-ChildItem $dir -Filter *.css -File -ErrorAction SilentlyContinue | Sort-Object Name) {
    $info = Get-AddonInfo $f
    $css = Get-Content $f.FullName -Raw -Encoding UTF8
    $info.css = ($css -replace '(?s)^\s*/\*.*?\*/', '').Trim()
    $info
  }
}

# Fast text patches (compiled once): readable class names, GraphQL capture, webpack require.
Add-Type -Language CSharp -TypeDefinition @'
using System.Collections.Generic;
using System.Text.RegularExpressions;
public static class ZestText {
  // CSS: class selectors (.name)
  static readonly Regex CssToken = new Regex(@"(?<=\.)[A-Za-z0-9_-]{16,24}(?![A-Za-z0-9_-])", RegexOptions.Compiled);
  // JS: only inside quoted class strings ("a b c"), never code identifiers
  static readonly Regex JsToken = new Regex(@"(?<=[""'` ])[A-Za-z0-9_-]{16,24}(?=[""'` ])", RegexOptions.Compiled);
  public static string MapClasses(string s, Dictionary<string, string> map, bool isCss) {
    MatchEvaluator ev = m => { string v; return map.TryGetValue(m.Value, out v) ? v : m.Value; };
    return (isCss ? CssToken : JsToken).Replace(s, ev);
  }
  // new X.Y("name","query","<sha256>" ... -> remember it as Spicetify.GraphQL.Definitions.name
  static readonly Regex Gql = new Regex(@"(?<![\w$.])new ([\w$]+\.[\w$]+)\(""(\w+)"",""(query|mutation)"",""([0-9a-f]{64})""", RegexOptions.Compiled);
  public static string CaptureGraphQL(string s) {
    return Gql.Replace(s, m => "(globalThis.__zest_gql||(globalThis.__zest_gql={}))[\"" + m.Groups[2].Value + "\"]=" + m.Value);
  }
  // webpack runtime: function n(e){var t=p[e];if(void 0!==t)return t.exports;...}  ...  n.m=__webpack_modules__
  static readonly Regex Req = new Regex(@"function ([\w$]+)\(([\w$]+)\)\{var ([\w$]+)=([\w$]+)\[\2\];if\(void 0!==\3\)return \3\.exports;");
  public static string ExposeRequire(string s) {
    Match m = Req.Match(s);
    if (!m.Success) return s;
    string n = m.Groups[1].Value, cache = m.Groups[4].Value;
    string target = n + ".m=__webpack_modules__";
    int i = s.IndexOf(target, m.Index);
    if (i < 0) return s;
    return s.Substring(0, i) + "globalThis.__zest_require=" + n + "," + n + ".c=" + cache + "," + s.Substring(i);
  }
}
'@

# Spicetify's map of Spotify's scrambled class names -> readable ones (e.g. main-nowPlayingBar-container).
# Looks for zest\css-map.json, then an existing Spicetify install, then downloads Spicetify's latest copy.
function Get-CssMap {
  $cache = Join-Path $StateDir 'css-map.json'
  $candidates = @((Join-Path $Root 'css-map.json'), (Join-Path $env:LOCALAPPDATA 'spicetify\css-map.json'), $cache)
  $path = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
  if (-not $path -or ($path -eq $cache -and ((Get-Date) - (Get-Item $cache).LastWriteTime).TotalDays -gt 7)) {
    try {
      Say 'downloading the readable class-name map from the Spicetify project...'
      Invoke-WebRequest 'https://raw.githubusercontent.com/spicetify/cli/main/css-map.json' -OutFile $cache -UseBasicParsing -TimeoutSec 30
      $path = $cache
    } catch { if (-not (Test-Path $cache)) { return $null } else { $path = $cache } }
  }
  try {
    $obj = Get-Content $path -Raw -Encoding UTF8 | ConvertFrom-Json
    $map = New-Object 'System.Collections.Generic.Dictionary[string,string]'
    foreach ($p in $obj.PSObject.Properties) { if ($p.Name.Length -ge 16 -and $p.Name.Length -le 24) { $map[$p.Name] = [string]$p.Value } }
    return $map
  } catch { return $null }
}

function Get-Config {
  $cfgPath = Join-Path $Root 'config.json'
  if (Test-Path $cfgPath) { return Get-Content $cfgPath -Raw | ConvertFrom-Json }
  return [pscustomobject]@{ extensions = @('adblock'); theme = '' }
}

function Invoke-Apply {
  if (-not (Test-Path $Spa)) {
    if (Get-AppxPackage *Spotify* -ErrorAction SilentlyContinue) {
      throw 'This is the Microsoft Store version of Spotify, which Zest can''t change. Uninstall it, install Spotify from spotify.com/download, log in once, then run Apply Zest again.'
    }
    throw "Couldn't find Spotify at $Spotify. Install it from spotify.com/download, log in once, then run Apply Zest again."
  }
  Stop-Spotify
  New-Item -ItemType Directory -Force $BackupDir | Out-Null
  $version = Get-SpotifyVersion

  # 1. Back up the clean UI. If the current one is clean (fresh install or a
  #    Spotify update replaced our patch), it becomes the new backup.
  if (-not (Test-Patched $Spa)) {
    Copy-Item $Spa $BackupSpa -Force
    Set-Content $BackupVer $version
    Say "backed up clean xpui.spa (Spotify $version)"
  } elseif (-not (Test-Path $BackupSpa)) {
    throw 'xpui.spa is already patched but no backup exists. Reinstall Spotify, then run apply again.'
  }

  # 2. A leftover Apps\xpui folder (e.g. from an old Spicetify install) can
  #    shadow xpui.spa, so move it out of the way (not deleted).
  $folder = Join-Path $Apps 'xpui'
  if (Test-Path $folder) {
    $dest = Join-Path $StateDir ('old-xpui-folder-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
    Move-Item $folder $dest
    Say "moved leftover Apps\xpui folder to $dest"
  }

  # 3. Find Spotify's main code and add the hook that hands us its platform object.
  #    Newer Spotify keeps it inside v8_context_snapshot.bin; older versions ship
  #    it as xpui.js / xpui-modules.js inside xpui.spa.
  $modules = Get-ModulesFromSnapshot
  $modulesFrom = 'snapshot'
  if (-not $modules) {
    $probe = [IO.Compression.ZipFile]::OpenRead($BackupSpa)
    try {
      foreach ($cand in 'xpui-modules.js', 'xpui.js') {
        if ($probe.Entries | Where-Object { $_.FullName.TrimStart('/') -eq $cand }) { $modules = Read-ZipText $probe $cand; $modulesFrom = $cand; break }
      }
    } finally { $probe.Dispose() }
  }
  $hooked = $false
  if ($modules) {
    foreach ($pattern in '\{version:[\w$]+,container:[\w$]+,operatingSystem:', '\{version:[\w$.]+,container:[\w$.]+,') {
      $rx = [regex]$pattern
      if ($rx.Matches($modules).Count -eq 1) {
        $modules = $rx.Replace($modules, { param($m) 'globalThis.__zest_platform=' + $m.Value }, 1)
        $hooked = $true
        break
      }
    }
  }
  if ($hooked) { Say "patched platform hook ($modulesFrom)" }
  else {
    Say "WARNING: couldn't hook into this Spotify version ($version)." 'Yellow'
    Say '         Marketplace, themes and CSS-only extensions will work; ones that control playback may not.' 'Yellow'
  }

  # 4. Collect every extension + theme (the in-app Marketplace decides which run).
  $cfg = Get-Config
  $extFiles = @(Get-ChildItem (Join-Path $Root 'extensions') -Filter *.js -ErrorAction SilentlyContinue | Sort-Object Name)
  $themesDir = Join-Path $Root 'themes'
  $themeFiles = @(Get-ChildItem $themesDir -Filter *.css -File -ErrorAction SilentlyContinue | Sort-Object Name)
  $themeFolders = @(Get-ChildItem $themesDir -Directory -ErrorAction SilentlyContinue | Sort-Object Name)
  $themeEntries = @($themeFiles | ForEach-Object { $i = Get-AddonInfo $_; $i.file = $_.Name; $i })
  foreach ($dir in $themeFolders) { $t = Get-FolderTheme $dir; if ($t) { $themeEntries += $t } }
  $snippets = @(Get-Snippets)
  $appFolders = @(Get-ChildItem (Join-Path $Root 'apps') -Directory -ErrorAction SilentlyContinue | Where-Object { Test-Path (Join-Path $_.FullName 'index.js') } | Sort-Object Name)
  $apps = @($appFolders | ForEach-Object {
    $mf = Join-Path $_.FullName 'manifest.json'
    $info = if (Test-Path $mf) { Get-Content $mf -Raw -Encoding UTF8 | ConvertFrom-Json } else { $null }
    [ordered]@{
      id          = ($_.Name.ToLower() -replace '[^a-z0-9]+', '-').Trim('-')
      name        = $(if ($info -and $info.name) { [string]$info.name } else { $_.Name })
      description = $(if ($info -and $info.description) { [string]$info.description } else { '' })
      icon        = $(if ($info -and $info.icon) { [string]$info.icon } else { '' })
      script      = "/zest/apps/$($_.Name)/index.js"
      style       = $(if (Test-Path (Join-Path $_.FullName 'style.css')) { "/zest/apps/$($_.Name)/style.css" } else { '' })
    }
  })
  # which GitHub version is installed (written by install.ps1); used for "update available"
  $installPath = Join-Path $Root 'installed.json'
  $install = if (Test-Path $installPath) { try { Get-Content $installPath -Raw -Encoding UTF8 | ConvertFrom-Json } catch { $null } } else { $null }
  $manifest = [ordered]@{
    install    = $install
    extensions = @($extFiles | ForEach-Object { Get-AddonInfo $_ })
    themes     = $themeEntries
    snippets   = $snippets
    apps       = $apps
    defaults   = [ordered]@{ extensions = @(@($cfg.extensions) | Where-Object { $_ }); theme = [string]$cfg.theme }
  }
  $manifestJson = ConvertTo-Json $manifest -Depth 8 -Compress

  # 4b. Spicetify compatibility:
  #   - readable class names (Spicetify's css-map) so community themes can style Spotify
  #   - GraphQL query definitions collected into Spicetify.GraphQL.Definitions
  #   - webpack's require exposed so Spicetify.React / ReactDOM can be found
  $classMap = if ($cfg.PSObject.Properties['classMap'] -and -not $cfg.classMap) { $null } else { Get-CssMap }
  if ($classMap) { Say "readable class names: $($classMap.Count) mappings" } else { Say 'readable class names: skipped (no css-map available)' 'Yellow' }
  $transform = {
    param([string]$text, [string]$name)
    if ($name -match '\.js$') { $text = [ZestText]::CaptureGraphQL($text) }
    if ($name -eq 'xpui-snapshot.js' -or $name -eq 'xpui.js') { $text = [ZestText]::ExposeRequire($text) }
    if ($classMap -and $name -match '\.(js|css)$') { $text = [ZestText]::MapClasses($text, $classMap, $name -match '\.css$') }
    return $text
  }
  if ($hooked) { $modules = & $transform $modules 'xpui-modules.js' }

  # 5. Build the new xpui.spa from the clean backup.
  $tmp = Join-Path $StateDir 'xpui.spa.new'
  if (Test-Path $tmp) { Remove-Item $tmp -Force }
  $src = [IO.Compression.ZipFile]::OpenRead($BackupSpa)
  $dst = [IO.Compression.ZipFile]::Open($tmp, [IO.Compression.ZipArchiveMode]::Create)
  try {
    foreach ($e in $src.Entries) {
      $name = $e.FullName.TrimStart('/')
      if (-not $name -or $name.EndsWith('/') -or $name -eq 'index.html') { continue }
      if ($hooked -and $name -eq $modulesFrom) { continue } # replaced by our patched copy below
      if ($hooked -and $modulesFrom -eq 'snapshot' -and $name -eq 'xpui-modules.js') { continue }
      if ($name -match '\.(js|css)$' -and $name -notmatch '/') {
        Add-ZipText $dst $name (& $transform (Read-ZipText $src $name) $name)
        continue
      }
      $ne = $dst.CreateEntry($name, [IO.Compression.CompressionLevel]::Optimal)
      $in = $e.Open(); $out = $ne.Open()
      try { $in.CopyTo($out) } finally { $in.Dispose(); $out.Dispose() }
    }

    # Our scripts go in before Spotify's first main script; the Marketplace goes in before </body>.
    $html = Read-ZipText $src 'index.html'
    $tags = [regex]::Matches($html, '<script[^>]*src="/xpui[^"]*\.js"[^>]*></script>')
    if ($tags.Count -eq 0) { throw "Spotify $version has an index.html layout Zest doesn't recognise (no xpui script tags)." }
    $before = '<script src="/zest/manifest.js"></script><script src="/zest/loader.js"></script><script src="/zest/live.js"></script><script src="/zest/spicetify.js"></script>'
    if ($hooked -and $modulesFrom -eq 'snapshot') { $before += '<script defer="defer" src="/xpui-modules.js"></script>' }
    $html = $html.Insert($tags[0].Index, $before)
    $bodyEnd = $html.LastIndexOf('</body>')
    $mp = '<script defer="defer" src="/zest/marketplace.js"></script>'
    $html = if ($bodyEnd -ge 0) { $html.Insert($bodyEnd, $mp) } else { $html + $mp }

    Add-ZipText $dst 'index.html' $html
    if ($hooked) { Add-ZipText $dst $(if ($modulesFrom -eq 'snapshot') { 'xpui-modules.js' } else { $modulesFrom }) $modules }
    Add-ZipText $dst 'zest/manifest.js' "window.__zest_manifest=$manifestJson;"
    Add-ZipText $dst 'zest/loader.js' (Get-Content (Join-Path $Root 'core\loader.js') -Raw -Encoding UTF8)
    Add-ZipText $dst 'zest/spicetify.js' (Get-Content (Join-Path $Root 'core\spicetify.js') -Raw -Encoding UTF8)
    Add-ZipText $dst 'zest/live.js' (Get-Content (Join-Path $Root 'core\live.js') -Raw -Encoding UTF8)
    Add-ZipText $dst 'zest/marketplace.js' (Get-Content (Join-Path $Root 'core\marketplace.js') -Raw -Encoding UTF8)
    # Custom apps: apps\<name>\ (index.js + optional style.css + manifest.json), Spicetify layout.
    foreach ($dir in $appFolders) {
      foreach ($f in Get-ChildItem $dir.FullName -Recurse -File) {
        $rel = $f.FullName.Substring($dir.FullName.Length + 1).Replace('\', '/')
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($dst, $f.FullName, "zest/apps/$($dir.Name)/$rel") | Out-Null
      }
    }
    foreach ($f in $extFiles) { Add-ZipText $dst "zest/ext/$($f.Name)" (Get-Content $f.FullName -Raw -Encoding UTF8) }
    foreach ($f in $themeFiles) { Add-ZipText $dst "zest/themes/$($f.Name)" (Get-Content $f.FullName -Raw -Encoding UTF8) }
    # Theme folders: ship user.css plus any images/fonts it uses (color.ini is already in the manifest).
    foreach ($dir in $themeFolders) {
      foreach ($f in Get-ChildItem $dir.FullName -Recurse -File | Where-Object Name -ne 'color.ini') {
        $rel = $f.FullName.Substring($dir.FullName.Length + 1).Replace('\', '/')
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($dst, $f.FullName, "zest/themes/$($dir.Name)/$rel") | Out-Null
      }
    }
  } finally { $src.Dispose(); $dst.Dispose() }

  Move-Item $tmp $Spa -Force
  Say "applied to Spotify $version  ($($extFiles.Count) extensions, $($themeEntries.Count) themes, $($snippets.Count) snippets in the Marketplace)" 'Green'
  $pending = Join-Path $env:LOCALAPPDATA 'Spotify\Update'
  if ((Test-Path $pending) -and (Get-ChildItem $pending -Recurse -File -ErrorAction SilentlyContinue)) {
    Say 'NOTE: Spotify has an update downloaded and waiting. When it installs, it removes Zest.' 'Yellow'
    Say '      If the Z button is missing after Spotify restarts, just run Apply Zest again.' 'Yellow'
  }
  Say 'starting Spotify... look for the Z button in the top bar (or press Ctrl+Alt+Z)' 'Green'
  Start-Process $Exe
}

function Invoke-Restore {
  if (-not (Test-Path $BackupSpa)) { throw 'No backup found - nothing to restore.' }
  Stop-Spotify
  Copy-Item $BackupSpa $Spa -Force
  Say 'restored the original Spotify UI' 'Green'
}

function Show-Status {
  Say "Spotify:  $(if (Test-Path $Exe) { Get-SpotifyVersion } else { 'not found' })"
  if (Test-Path $Spa) { Say "Patched:  $(Test-Patched $Spa)" }
  if (Test-Path $BackupVer) { Say "Backup:   Spotify $(Get-Content $BackupVer) at $BackupSpa" } else { Say 'Backup:   none' }
  Say "Config:   $((Get-Config | ConvertTo-Json -Compress))"
}

function Get-Repo {
  $cfg = Get-Config
  if ($cfg.PSObject.Properties['repo'] -and $cfg.repo) { return [string]$cfg.repo }
  return 'vowphobic/zest'
}

# Download the newest Zest from GitHub (same as the one-line installer) and apply it.
function Invoke-Update {
  $repo = Get-Repo
  Say "updating from github.com/$repo ..."
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
  $script = (Invoke-WebRequest -UseBasicParsing "https://raw.githubusercontent.com/$repo/main/install.ps1").Content
  Invoke-Expression $script
}

# Put Spotify back, remove the "zest" command and delete %LOCALAPPDATA%\Zest.
function Invoke-Uninstall {
  if (Test-Path $BackupSpa) { Invoke-Restore } else { Say 'no backup found, Spotify was not changed by Zest' }
  $bin = Join-Path $StateDir 'bin'
  $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
  if ($userPath) {
    $keep = ($userPath -split ';') | Where-Object { $_ -and $_ -ne $bin }
    [Environment]::SetEnvironmentVariable('Path', ($keep -join ';'), 'User')
  }
  if (Test-Path $StateDir) { Remove-Item $StateDir -Recurse -Force -ErrorAction SilentlyContinue }
  Say 'Zest is uninstalled. Spotify is back to normal.' 'Green'
}

switch ($Command) {
  'apply'     { Invoke-Apply }
  'restore'   { Invoke-Restore }
  'status'    { Show-Status }
  'update'    { Invoke-Update }
  'uninstall' { Invoke-Uninstall }
  'debug'   { Stop-Spotify; Start-Process $Exe '--remote-debugging-port=9222'; Say 'Spotify started with DevTools at http://localhost:9222' }
}
