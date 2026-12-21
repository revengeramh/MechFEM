@echo off
cd /d "%~dp0"
set "PYTHONPATH=%CD%\src"
python -m mechfem.gui
if errorlevel 1 pause
