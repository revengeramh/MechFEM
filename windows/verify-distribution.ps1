param([Parameter(Mandatory=$true)][string]$Artifacts)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path $Artifacts).Path
$files = @('MechFEM-Setup.exe', 'MechFEM-Portable.zip')
$hashes = @{}
foreach ($line in (Get-Content (Join-Path $root 'SHA256SUMS.txt'))) {
    if ($line -notmatch '^([0-9a-fA-F]{64})\s+([^/\\]+)$') { throw 'Invalid checksum manifest' }
    $hashes[$Matches[2]] = $Matches[1]
}
foreach ($file in $files) {
    $actual = (Get-FileHash (Join-Path $root $file) -Algorithm SHA256).Hash
    if ($actual -ne $hashes[$file]) { throw "Checksum mismatch: $file" }
}

# Run both delivered distributions, not the build directory.
$temp = Join-Path ([System.IO.Path]::GetTempPath()) ("MechFEM-acceptance-" + [guid]::NewGuid().ToString("N"))
$portable = Join-Path $temp 'portable'
$install = Join-Path $temp 'MechFEM'
New-Item $temp -ItemType Directory | Out-Null
$originalPath = $env:PATH
try {
    Expand-Archive (Join-Path $root 'MechFEM-Portable.zip') $portable
    # The bundled solver must not depend on Python or tools in PATH.
    $env:PATH = "$env:SystemRoot\System32;$env:SystemRoot"
    & "$PSScriptRoot/verify-native.ps1" -Executable (Join-Path $portable 'MechFEM.exe')

    # NSIS /D must be the final argument; this unique folder is empty.
    $setupVersion = (Get-Item (Join-Path $root 'MechFEM-Setup.exe')).VersionInfo.FileVersion
    $setup = Start-Process (Join-Path $root 'MechFEM-Setup.exe') -ArgumentList "/S /D=$install" -Wait -PassThru
    if ($setup.ExitCode -ne 0) { throw "Installer exit $($setup.ExitCode)" }
    $installedVersion = (Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\MechFEM').DisplayVersion
    if ($installedVersion -ne $setupVersion) { throw "Installer version mismatch: $installedVersion vs $setupVersion" }
    & "$PSScriptRoot/verify-native.ps1" -Executable (Join-Path $install 'MechFEM.exe')
    $uninstaller = Join-Path $install 'Uninstall.exe'
    if (!(Test-Path $uninstaller)) { throw 'Uninstaller missing' }
    # User-created content must survive removal of known program files.
    $sentinel = Join-Path $install 'user-project.mfem'
    Set-Content $sentinel '{"test":"preserve"}'
    $remove = Start-Process $uninstaller -ArgumentList '/S' -Wait -PassThru
    if ($remove.ExitCode -ne 0) { throw "Uninstaller exit $($remove.ExitCode)" }
    if (Test-Path (Join-Path $install 'MechFEM.exe')) { throw 'Uninstall left the executable' }
    if (!(Test-Path $sentinel)) { throw 'Uninstall removed a user project' }
    Write-Host "Portable and installer smoke tests, uninstall and checksums passed"
}
finally {
    $env:PATH = $originalPath
    Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $temp
}
