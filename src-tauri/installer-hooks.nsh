; src-tauri/installer-hooks.nsh
; Lot T11b : avant d installer, retire l ancienne version Electron de
; Scriptorium. Les projets, reglages et sauvegardes ne sont pas touches.

!define SCRIPTORIUM_OLD_KEY "2db86559-4dd9-507a-9c37-762d93ff0937"

!macro NSIS_HOOK_PREINSTALL
  Push $R0
  Push $R1

  ; Un Scriptorium ouvert ne doit jamais etre ferme de force (texte en cours).
  scriptorium_verifier:
  nsExec::Exec '"$SYSDIR\cmd.exe" /c "$SYSDIR\tasklist.exe /NH /FI "IMAGENAME eq Scriptorium.exe" | $SYSDIR\find.exe /I "Scriptorium.exe""'
  Pop $R1
  ${If} $R1 == 0
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Fermez Scriptorium, puis cliquez sur Recommencer." /SD IDCANCEL IDRETRY scriptorium_verifier
    Abort
  ${EndIf}

  ReadRegStr $R0 HKCU "Software\${SCRIPTORIUM_OLD_KEY}" "InstallLocation"
  ${If} $R0 != ""
  ${AndIf} ${FileExists} "$R0\Uninstall Scriptorium.exe"
    DetailPrint "Retrait de l ancienne version de Scriptorium"
    ClearErrors
    ; _?= : attendre la fin du desinstallateur (doit rester en dernier).
    ExecWait '"$R0\Uninstall Scriptorium.exe" /S /KEEP_APP_DATA /currentuser _?=$R0' $R1
    ${If} ${Errors}
    ${OrIf} $R1 != 0
      MessageBox MB_OK|MB_ICONEXCLAMATION "L ancienne version n a pas pu etre retiree. Vos textes sont intacts." /SD IDOK
      Abort
    ${EndIf}
    Delete "$R0\Uninstall Scriptorium.exe"
    RMDir "$R0"
  ${EndIf}

  Pop $R1
  Pop $R0
!macroend
