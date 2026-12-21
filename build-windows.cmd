@echo off
cd /d "%~dp0"
python -m PyInstaller --noconfirm --onefile --windowed --name MechFEM --paths src --add-data "src/mechfem/studio.html;mechfem" --hidden-import matplotlib.backends.backend_pdf --hidden-import matplotlib.backends.backend_tkagg --exclude-module PyQt5 --exclude-module PyQt6 --exclude-module PySide6 --exclude-module scipy --exclude-module pandas --exclude-module pytest desktop.py
