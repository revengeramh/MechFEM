param([Parameter(Mandatory=$true)][string]$MakeNSIS)
$ErrorActionPreference = 'Stop'
$MakeNSIS = (Resolve-Path $MakeNSIS).Path
Set-Location (Split-Path $PSScriptRoot -Parent)
$version = python windows/version.py
if ($LASTEXITCODE) { throw 'Invalid application version' }
$fileVersion = python windows/version.py --file-version
if ($LASTEXITCODE) { throw 'Invalid Windows version' }
$compiler = Start-Process -FilePath $MakeNSIS -ArgumentList '/V2',"/DMECHFEM_VERSION=$version","/DMECHFEM_FILE_VERSION=$fileVersion",'windows\Setup.nsi' -NoNewWindow -PassThru -Wait
if ($compiler.ExitCode) { throw 'Installer build failed' }
