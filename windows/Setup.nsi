Unicode true
!include "MUI2.nsh"
Name "MechFEM"
OutFile "..\dist\MechFEM-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\MechFEM"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ICON "mark.ico"
!define MUI_UNICON "mark.ico"
!define MUI_WELCOMEPAGE_TITLE "MechFEM"
!define MUI_WELCOMEPAGE_TEXT "2D structural analysis, vibration and dynamics.$\r$\n$\r$\nDesign and direction by AmirMasouD Hadi.$\r$\n$\r$\nRequires Windows x64 and Microsoft Edge WebView2 Runtime."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\MechFEM.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
Section
  SetOutPath "$INSTDIR"
  File /r "..\dist\Windows\*.*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\MechFEM.lnk" "$INSTDIR\MechFEM.exe"
  CreateShortcut "$SMPROGRAMS\MechFEM.lnk" "$INSTDIR\MechFEM.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\MechFEM" "DisplayName" "MechFEM"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\MechFEM" "UninstallString" '"$INSTDIR\Uninstall.exe"'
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
  RMDir /r "$INSTDIR\ui"
  RMDir /r "$INSTDIR\Dynamics"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
