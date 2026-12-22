@echo off
cd /d "%~dp0"
if exist "dist\Windows\MechFEM.exe" (
  start "" "dist\Windows\MechFEM.exe"
) else if exist "%LOCALAPPDATA%\Programs\MechFEM\MechFEM.exe" (
  start "" "%LOCALAPPDATA%\Programs\MechFEM\MechFEM.exe"
) else (
  echo Run MechFEM-Setup.exe or build the Windows app first. See README.md.
  pause
)
