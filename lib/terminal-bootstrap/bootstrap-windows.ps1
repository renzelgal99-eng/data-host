# DAAM demo — Windows bootstrap (Node 19+, then connect runner). Placeholder replaced at serve time.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$DaamRunnerUrl = '__CONNECT_RUNNER_URL__'
$NodeMinMajor = 19
$NodeInstallBase = Join-Path $env:LOCALAPPDATA 'daam-demo\node'

function Get-NodeMajor {
  try {
    $null = Get-Command node -ErrorAction Stop 2>$null
    $v = node --version 2>$null
    if ($v -match '^v(\d+)') { return [int]$Matches[1] }
  } catch {}
  return 0
}

function Add-NodeToPath {
  @(
    "${env:ProgramFiles}\nodejs",
    "${env:ProgramFiles(x86)}\nodejs",
    "${env:LocalAppData}\Microsoft\WindowsApps"
  ) | ForEach-Object {
    if ($_ -and (Test-Path "$_\node.exe")) {
      $env:PATH = "$_;${env:PATH}"
    }
  }
}

function Get-NodeLtsVersion {
  $resp = Invoke-WebRequest -Uri 'https://nodejs.org/dist/index.json' -UseBasicParsing
  $arr = $resp.Content | ConvertFrom-Json
  $lts = $arr | Where-Object { $_.lts -ne $false } | Select-Object -First 1
  if (-not $lts -or -not $lts.version) {
    throw 'Could not resolve Node.js LTS version from index.json'
  }
  return $lts.version
}

function Get-PortableNodeDir {
  param([string]$Version)
  Join-Path (Join-Path (Join-Path $NodeInstallBase $Version) 'PFiles64') 'nodejs'
}

function Get-PortableNodeExe {
  param([string]$Version)
  Join-Path (Get-PortableNodeDir -Version $Version) 'node.exe'
}

function Test-PortableNode {
  param([string]$Version)
  $exe = Get-PortableNodeExe -Version $Version
  return (Test-Path -LiteralPath $exe)
}

function Use-PortableNode {
  param([string]$Version)
  $dir = Get-PortableNodeDir -Version $Version
  $exe = Join-Path $dir 'node.exe'
  if (-not (Test-Path -LiteralPath $exe)) {
    return $false
  }
  $env:PATH = "$dir;${env:PATH}"
  return $true
}

function Find-UsablePortableNode {
  if (-not (Test-Path -LiteralPath $NodeInstallBase)) {
    return $null
  }
  $dirs = Get-ChildItem -LiteralPath $NodeInstallBase -Directory -ErrorAction SilentlyContinue |
    Sort-Object Name -Descending
  foreach ($d in $dirs) {
    $version = $d.Name
    if (-not (Test-PortableNode -Version $version)) {
      continue
    }
    Use-PortableNode -Version $version | Out-Null
    if ((Get-NodeMajor) -ge $NodeMinMajor) {
      return $version
    }
  }
  return $null
}

function Install-NodePortable {
  $version = Get-NodeLtsVersion
  $major = 0
  if ($version -match '^v(\d+)') {
    $major = [int]$Matches[1]
  }
  if ($major -lt $NodeMinMajor) {
    throw "Node.js LTS $version is below required major $NodeMinMajor"
  }

  if (Test-PortableNode -Version $version) {
    Use-PortableNode -Version $version | Out-Null
    return
  }

  $extractRoot = Join-Path $NodeInstallBase $version
  New-Item -ItemType Directory -Path $extractRoot -Force | Out-Null

  $msiFilename = "node-$version-x64.msi"
  $url = "https://nodejs.org/dist/$version/$msiFilename"
  $msiPath = Join-Path $env:TEMP "daam-node-$version-x64.msi"

  try {
    Invoke-WebRequest -Uri $url -OutFile $msiPath -UseBasicParsing
    $p = Start-Process msiexec.exe -ArgumentList @('/a', $msiPath, '/qn', "TARGETDIR=$extractRoot") -Wait -PassThru
    if ($p.ExitCode -ne 0) {
      throw "msiexec /a failed with exit code $($p.ExitCode)"
    }
  } finally {
    Remove-Item -LiteralPath $msiPath -Force -ErrorAction SilentlyContinue
  }

  $nodeExe = Get-PortableNodeExe -Version $version
  if (-not (Test-Path -LiteralPath $nodeExe)) {
    throw "Portable node.exe not found after extraction: $nodeExe"
  }

  Use-PortableNode -Version $version | Out-Null
}

Add-NodeToPath
$major = Get-NodeMajor

if ($major -lt $NodeMinMajor) {
  $null = Find-UsablePortableNode
  $major = Get-NodeMajor
}

if ($major -lt $NodeMinMajor) {
  try {
    Install-NodePortable
  } catch {
    Write-Error "Could not install Node.js $NodeMinMajor+. Install from https://nodejs.org/ and retry. $($_.Exception.Message)"
  }
  $major = Get-NodeMajor
}

if ($major -lt $NodeMinMajor) {
  Write-Error "Node.js $NodeMinMajor+ is required. Install from https://nodejs.org/ and retry."
}

$js = (Invoke-WebRequest -UseBasicParsing -Uri $DaamRunnerUrl).Content
$runnerTmp = Join-Path $env:TEMP ("daam-connect-runner-" + [System.Guid]::NewGuid().ToString("n") + ".js")
$utf8NoBom = New-Object System.Text.UTF8Encoding $false
[System.IO.File]::WriteAllText($runnerTmp, $js, $utf8NoBom)
try {
  & node $runnerTmp
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
  Remove-Item -LiteralPath $runnerTmp -Force -ErrorAction SilentlyContinue
}
