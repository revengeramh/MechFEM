Unicode true
!include "MUI2.nsh"
!include "LogicLib.nsh"
!include "FileFunc.nsh"
!ifndef MECHFEM_VERSION
  !error "MECHFEM_VERSION must be provided by build-windows.ps1"
!endif
!ifndef MECHFEM_FILE_VERSION
  !error "MECHFEM_FILE_VERSION must be provided by build-windows.ps1"
!endif
VIProductVersion "${MECHFEM_FILE_VERSION}"
VIAddVersionKey "ProductName" "MechFEM"
VIAddVersionKey "FileDescription" "MechFEM installer"
VIAddVersionKey "FileVersion" "${MECHFEM_VERSION}"
VIAddVersionKey "LegalCopyright" "AmirMasouD Hadi"
Name "MechFEM"
OutFile "..\dist\MechFEM-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\MechFEM"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ICON "mark.ico"
!define MUI_UNICON "mark.ico"
!define MUI_WELCOMEPAGE_TITLE "MechFEM"
!define MUI_WELCOMEPAGE_TEXT "2D and 3D structural analysis, buckling, dynamics and engineering reports.$\r$\n$\r$\nDesign and direction by AmirMasouD Hadi.$\r$\n$\r$\nRequires Windows x64 and Microsoft Edge WebView2 Runtime."
!insertmacro MUI_PAGE_WELCOME
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE CheckDestination
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\MechFEM.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
Function CheckDestination
  ${GetFileName} "$INSTDIR" $0
  ${If} $0 != "MechFEM"
    StrCpy $INSTDIR "$INSTDIR\MechFEM"
  ${EndIf}
  ${If} ${FileExists} "$INSTDIR\*.*"
  ${AndIfNot} ${FileExists} "$INSTDIR\MechFEM.exe"
    MessageBox MB_ICONEXCLAMATION "Choose an empty folder or an existing MechFEM installation."
    Abort
  ${EndIf}
FunctionEnd
Section
  SetOutPath "$INSTDIR"
  File /r "..\dist\Windows\*.*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\MechFEM.lnk" "$INSTDIR\MechFEM.exe"
  CreateShortcut "$SMPROGRAMS\MechFEM.lnk" "$INSTDIR\MechFEM.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\MechFEM" "DisplayName" "MechFEM"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\MechFEM" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\MechFEM" "DisplayVersion" "${MECHFEM_VERSION}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\MechFEM" "DisplayIcon" "$INSTDIR\MechFEM.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\MechFEM" "Publisher" "AmirMasouD Hadi"
SectionEnd
Section "Uninstall"
  Delete "$DESKTOP\MechFEM.lnk"
  Delete "$SMPROGRAMS\MechFEM.lnk"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\MechFEM"
  Delete "$INSTDIR\MechFEM.exe"
  Delete "$INSTDIR\Microsoft.Web.WebView2.Core.dll"
  Delete "$INSTDIR\Microsoft.Web.WebView2.WinForms.dll"
  Delete "$INSTDIR\WebView2Loader.dll"
  Delete "$INSTDIR\WebView2-LICENSE.txt"
  Delete "$INSTDIR\WebView2-NOTICE.txt"
  Delete "$INSTDIR\LICENSE"
  !include "..\dist\installed-files.nsh"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
