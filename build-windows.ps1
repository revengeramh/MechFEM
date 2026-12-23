param(
    [Parameter(Mandatory=$true)][string]$WebViewSDK,
    [Parameter(Mandatory=$true)][string]$MakeNSIS,
    [switch]$ReuseEngine,
    [string]$SigningThumbprint,
    [string]$TimestampUrl,
    [string]$SignTool
)
$ErrorActionPreference="Stop"
Set-Location $PSScriptRoot
$WebViewSDK=(Resolve-Path $WebViewSDK).Path
$MakeNSIS=(Resolve-Path $MakeNSIS).Path
if ([bool]$SigningThumbprint -ne [bool]$TimestampUrl -or ($SignTool -and !$SigningThumbprint)) {
    throw 'Signing requires a certificate thumbprint and timestamp URL'
}
function SignIfRequested([string]$Binary) {
    if ($SigningThumbprint) { & "$PSScriptRoot/windows/sign-windows-binary.ps1" -Path $Binary -Thumbprint $SigningThumbprint -TimestampUrl $TimestampUrl -SignTool $SignTool }
}
# Parse the opt-in signing script even for unsigned CI builds.
$tokens=$null; $parseErrors=$null
$null=[System.Management.Automation.Language.Parser]::ParseFile((Join-Path $PSScriptRoot 'windows/sign-windows-binary.ps1'),[ref]$tokens,[ref]$parseErrors)
if ($parseErrors.Count) { throw 'Invalid signing script syntax' }

if (!$ReuseEngine) {
    python -m PyInstaller --noconfirm --onedir --console --name Dynamics --paths src --exclude-module matplotlib --exclude-module scipy --exclude-module pandas --exclude-module pytest --exclude-module tkinter windows/engine.py
    if ($LASTEXITCODE) {throw "Engine build failed"}
}
$out=New-Item -ItemType Directory -Force dist/Windows
New-Item -ItemType Directory -Force dist/Windows/Dynamics | Out-Null
Copy-Item dist/Dynamics/* dist/Windows/Dynamics -Recurse -Force
Copy-Item LICENSE $out.FullName
$license=python -c "import sys,pathlib; print(pathlib.Path(sys.base_prefix)/'LICENSE.txt')"
Copy-Item $license dist/Windows/Dynamics/Python-LICENSE.txt
Copy-Item "$WebViewSDK/lib/net462/Microsoft.Web.WebView2.Core.dll" $out.FullName
Copy-Item "$WebViewSDK/lib/net462/Microsoft.Web.WebView2.WinForms.dll" $out.FullName
Copy-Item "$WebViewSDK/runtimes/win-x64/native/WebView2Loader.dll" $out.FullName
Copy-Item "$WebViewSDK/LICENSE.txt" dist/Windows/WebView2-LICENSE.txt
Copy-Item "$WebViewSDK/NOTICE.txt" dist/Windows/WebView2-NOTICE.txt
Add-Type -AssemblyName System.Drawing
$bitmap=[System.Drawing.Bitmap]::new(64,64)
$g=[System.Drawing.Graphics]::FromImage($bitmap)
$g.SmoothingMode="AntiAlias"
$g.Clear([System.Drawing.Color]::FromArgb(16,34,49))
$pen=[System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(226,191,127),4)
$g.DrawPolygon($pen,[System.Drawing.Point[]]@([System.Drawing.Point]::new(8,49),[System.Drawing.Point]::new(32,12),[System.Drawing.Point]::new(56,49)))
$g.DrawLine($pen,32,12,32,49)
foreach($pt in @(@(8,49),@(32,12),@(56,49),@(32,49))){$g.FillEllipse([System.Drawing.Brushes]::White,($pt[0]-4),($pt[1]-4),8,8)}
$icon=[System.Drawing.Icon]::FromHandle($bitmap.GetHicon())
$file=[System.IO.File]::Create((Join-Path $PSScriptRoot "windows/mark.ico"))
$icon.Save($file)
$file.Close()
$g.Dispose()
$bitmap.Dispose()
python windows/compose.py
if ($LASTEXITCODE) {throw "UI build failed"}
$meta="$env:WINDIR\System32\WinMetadata"
$runtime="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319"
$refs=@('Foundation','Globalization','Media','Graphics','Storage') | ForEach-Object {"/reference:$meta\Windows.$_.winmd"}
$refs+="/reference:$runtime\System.Runtime.WindowsRuntime.dll"
$refs+="/reference:$runtime\System.Runtime.dll"
$refs+="/reference:System.Web.Extensions.dll"
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /win32icon:windows\mark.ico /out:dist\Windows\MechFEM.exe /reference:dist\Windows\Microsoft.Web.WebView2.Core.dll /reference:dist\Windows\Microsoft.Web.WebView2.WinForms.dll $refs windows\Host.cs windows\LocalReader.cs windows\ReleaseUpdates.cs
if ($LASTEXITCODE) {throw "Windows host build failed"}
SignIfRequested dist/Windows/MechFEM.exe
SignIfRequested dist/Windows/Dynamics/Dynamics.exe
$payload = (Resolve-Path dist/Windows).Path
$lines = @()
foreach ($part in @('ui','Dynamics')) {
    $folder = Join-Path $payload $part
    foreach ($file in (Get-ChildItem $folder -Recurse -File)) {
        $lines += 'Delete "$INSTDIR' + $file.FullName.Substring($payload.Length).Replace('$','$$') + '"'
    }
    foreach ($dir in (Get-ChildItem $folder -Recurse -Directory | Sort-Object { $_.FullName.Length } -Descending)) {
        $lines += 'RMDir "$INSTDIR' + $dir.FullName.Substring($payload.Length).Replace('$','$$') + '"'
    }
    $lines += 'RMDir "$INSTDIR\' + $part + '"'
}
Set-Content dist/installed-files.nsh $lines -Encoding utf8
& "$PSScriptRoot/windows/package-installer.ps1" -MakeNSIS $MakeNSIS
SignIfRequested dist/MechFEM-Setup.exe
if (!$SigningThumbprint) { Write-Host 'Unsigned development/distribution candidate; no publisher signature applied.' }
