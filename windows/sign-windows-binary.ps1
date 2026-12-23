param(
    [Parameter(Mandatory=$true)][string]$Path,
    [Parameter(Mandatory=$true)][string]$Thumbprint,
    [Parameter(Mandatory=$true)][string]$TimestampUrl,
    [string]$SignTool
)
$ErrorActionPreference = 'Stop'
$Thumbprint = $Thumbprint.Replace(' ', '').ToUpperInvariant()
if ($Thumbprint -notmatch '^[A-F0-9]{40}$') { throw 'Specify an exact certificate thumbprint' }
$certificate = Get-Item "Cert:\CurrentUser\My\$Thumbprint" -ErrorAction Stop
if (!$certificate.HasPrivateKey -or $certificate.NotBefore -gt (Get-Date) -or $certificate.NotAfter -lt (Get-Date)) {
    throw 'The signing certificate is not usable'
}
if (!($certificate.EnhancedKeyUsageList | Where-Object { $_.ObjectId.Value -eq '1.3.6.1.5.5.7.3.3' -or $_.ObjectId -eq '1.3.6.1.5.5.7.3.3' })) {
    throw 'The certificate has no code-signing usage'
}
$uri = [Uri]$TimestampUrl
if (!$uri.IsAbsoluteUri -or $uri.Scheme -notin @('http','https')) { throw 'Specify an RFC 3161 timestamp service URL' }
if (!$SignTool) {
    $cmd = Get-Command signtool.exe -ErrorAction SilentlyContinue
    if ($cmd) { $SignTool = $cmd.Source }
    else {
        $sdk = Join-Path ${env:ProgramFiles(x86)} 'Windows Kits\10\bin'
        $SignTool = Get-ChildItem $sdk -Directory | Sort-Object Name -Descending |
            ForEach-Object { Join-Path $_.FullName 'x64\signtool.exe' } |
            Where-Object { Test-Path $_ } | Select-Object -First 1
    }
}
if (!$SignTool) { throw 'Install Windows SDK SignTool or specify its path' }
$SignTool = (Resolve-Path $SignTool).Path
$binary = (Resolve-Path $Path).Path
if ([IO.Path]::GetExtension($binary) -ne '.exe') { throw 'Expected a Windows executable' }
# /sha1 selects the certificate by thumbprint; the file/digest algorithm is SHA-256.
& $SignTool sign /s My /sha1 $Thumbprint /fd SHA256 /tr $TimestampUrl /td SHA256 $binary
if ($LASTEXITCODE -ne 0) { throw "Authenticode signing failed ($LASTEXITCODE)" }
& $SignTool verify /pa /v $binary
if ($LASTEXITCODE -ne 0) { throw "Authenticode verification failed ($LASTEXITCODE)" }
$sig = Get-AuthenticodeSignature -FilePath $binary
if ($sig.Status -ne 'Valid' -or !$sig.SignerCertificate -or $sig.SignerCertificate.Thumbprint -ne $Thumbprint -or !$sig.TimeStamperCertificate) {
    throw 'Signature, selected certificate, or trusted timestamp could not be verified'
}
Write-Host "Verified Authenticode signature: $([IO.Path]::GetFileName($binary))"
