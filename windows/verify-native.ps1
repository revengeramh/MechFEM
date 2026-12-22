param([string]$Executable = "dist/Windows/MechFEM.exe")
$ErrorActionPreference = 'Stop'
$exe = (Resolve-Path $Executable).Path
$process = Start-Process -FilePath $exe -ArgumentList '--self-test' -PassThru
try {
    if (!$process.WaitForExit(90000)) {
        throw 'MechFEM native self-test timed out'
    }
    if ($process.ExitCode -ne 0) {
        throw "MechFEM native self-test failed (exit $($process.ExitCode))"
    }
    Write-Host "MechFEM native self-test passed"
}
finally {
    if (!$process.HasExited) { $process.Kill() }
    $process.Dispose()
}
