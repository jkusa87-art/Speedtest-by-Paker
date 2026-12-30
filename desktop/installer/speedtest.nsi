; Instalator „Speedtest by Paker” – NSIS 3, kodowanie UTF-8
Unicode true
ManifestDPIAware true
!define APPNAME "Speedtest by Paker"
!define EXE "Speedtest by Paker.exe"
!ifndef VERSION
  !define VERSION "0.2.16"
!endif
!ifndef SRCDIR
  !define SRCDIR "dist\win-unpacked"
!endif
!define UNINSTKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\PakerSpeedtest"

!ifdef LEGACY ; 32 bity, Windows 7 i nowsze
OutFile "Speedtest-Windows7.exe"
InstallDir "$PROGRAMFILES32\Speedtest by Paker"
!else
OutFile "Speedtest-Setup-${VERSION}.exe"
InstallDir "$PROGRAMFILES64\Speedtest by Paker"
!endif
InstallDirRegKey HKLM "${UNINSTKEY}" "InstallLocation"
RequestExecutionLevel admin
SetCompressor /SOLID lzma
SetCompressorDictSize 64
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${APPNAME}"
VIAddVersionKey "FileDescription" "Instalator ${APPNAME}"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "Copyright © 2026 PakerSoft (pakersoft.com) – licencja GPL v3"
VIAddVersionKey "CompanyName" "Paker"

!include "MUI2.nsh"
!include "x64.nsh"
!include "FileFunc.nsh"
!include "LogicLib.nsh"
!ifdef LEGACY
  !include "WinVer.nsh"
!endif
!include "nsDialogs.nsh"
!include "skroty.nsh"

!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_WELCOMEFINISHPAGE_BITMAP "welcome.bmp"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP "welcome.bmp"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_RIGHT
!define MUI_HEADERIMAGE_BITMAP "header.bmp"
!define MUI_ABORTWARNING
!define MUI_LANGDLL_REGISTRY_ROOT "HKLM"
!define MUI_LANGDLL_REGISTRY_KEY "Software\Paker\Speedtest"
!define MUI_LANGDLL_REGISTRY_VALUENAME "InstallerLanguage"

!define MUI_WELCOMEPAGE_TITLE "$(T_WELCOME)"
!ifdef LEGACY
  !define MUI_WELCOMEPAGE_TEXT "$(T_WELCOME_TEXT)$\r$\n$\r$\n$(T_WIN7)"
!else
  !define MUI_WELCOMEPAGE_TEXT "$(T_WELCOME_TEXT)"
!endif

!define MUI_PAGE_CUSTOMFUNCTION_SHOW WelcomeAnimShow
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE WelcomeAnimLeave
!insertmacro MUI_PAGE_WELCOME
Page custom LangPageShow LangPageLeave

; ───── animowany ekran powitalny (4 klatki, kolejność tam i z powrotem) ─────
Var AnimIdx
Var AnimImg
Function WelcomeAnimShow
  InitPluginsDir
  File "/oname=$PLUGINSDIR\wa1.bmp" "welcome-1.bmp"
  File "/oname=$PLUGINSDIR\wa2.bmp" "welcome-2.bmp"
  File "/oname=$PLUGINSDIR\wa3.bmp" "welcome-3.bmp"
  File "/oname=$PLUGINSDIR\wa4.bmp" "welcome-4.bmp"
  StrCpy $AnimIdx 0
  StrCpy $AnimImg ""
  ; Play only when Windows allows client-area animation.
  Push $0
  Push $1
  System::Call 'user32::SystemParametersInfoW(i 0x1042, i 0, *i .r0, i 0)i.r1'
  ${If} $1 != 0
  ${AndIf} $0 != 0
    ${NSD_CreateTimer} WelcomeAnimTick 200
  ${EndIf}
  Pop $1
  Pop $0
FunctionEnd
Function WelcomeAnimTick
  Push $0
  IntOp $AnimIdx $AnimIdx + 1
  ${If} $AnimIdx >= 6
    ${NSD_KillTimer} WelcomeAnimTick
    StrCpy $AnimIdx 0
  ${EndIf}
  ${If} $AnimIdx > 3
    IntOp $0 7 - $AnimIdx
  ${Else}
    IntOp $0 $AnimIdx + 1
  ${EndIf}
  ${If} $AnimImg != ""
    ${NSD_FreeImage} $AnimImg
  ${EndIf}
  ${NSD_SetStretchedImage} $mui.WelcomePage.Image "$PLUGINSDIR\wa$0.bmp" $AnimImg
  Pop $0
FunctionEnd
Function WelcomeAnimLeave
  ${NSD_KillTimer} WelcomeAnimTick
FunctionEnd

!insertmacro MUI_PAGE_LICENSE "license.txt"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES

!define MUI_FINISHPAGE_TITLE "$(T_FINISH)"
!define MUI_FINISHPAGE_TEXT "$(T_FINISH_TEXT)"
!define MUI_FINISHPAGE_RUN ""
!define MUI_FINISHPAGE_RUN_TEXT "$(T_RUN)"
!define MUI_FINISHPAGE_RUN_FUNCTION RunAsUser
!define MUI_PAGE_CUSTOMFUNCTION_SHOW FinishImgShow
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!define LP_FULL
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Polish"
!insertmacro MUI_LANGUAGE "German"
!insertmacro MUI_LANGUAGE "French"
!insertmacro MUI_LANGUAGE "Spanish"
!insertmacro MUI_LANGUAGE "Italian"
!insertmacro MUI_LANGUAGE "PortugueseBR"
!insertmacro MUI_LANGUAGE "Dutch"
!insertmacro MUI_LANGUAGE "Czech"
!insertmacro MUI_LANGUAGE "Slovak"
!insertmacro MUI_LANGUAGE "Ukrainian"
!insertmacro MUI_LANGUAGE "Russian"
!insertmacro MUI_LANGUAGE "Turkish"
!insertmacro MUI_LANGUAGE "SimpChinese"
!include "langpage.nsh"
!ifdef LEGACY
  !include "win7.nsh"
!endif
!insertmacro MUI_RESERVEFILE_LANGDLL

LangString APPTITLE ${LANG_POLISH} "Speedtest by Paker"
LangString T_WELCOME ${LANG_POLISH} "Speedtest by Paker"
LangString T_WELCOME_TEXT ${LANG_POLISH} "Test prędkości internetu: pobieranie, wysyłanie, opóźnienie i drgania (jitter), do tego ping do wybranych serwerów, sprawdzanie DNS i adresu IP oraz historia wyników. Na komputerze także trasa (traceroute).$\r$\n$\r$\nProgram łączy się z internetem tylko na czas testu (serwery Cloudflare)."
LangString T_FINISH_TEXT ${LANG_POLISH} "Speedtest by Paker jest zainstalowany.$\r$\n$\r$\nProgram łączy się z internetem tylko na czas testu (serwery Cloudflare)."
LangString T_RUN ${LANG_POLISH} "Uruchom Speedtest by Paker"
LangString M_SHORTCUT ${LANG_POLISH} "sprawdzi, jak szybki jest internet"
LangString APPTITLE ${LANG_ENGLISH} "Speedtest by Paker"
LangString T_WELCOME ${LANG_ENGLISH} "Speedtest by Paker"
LangString T_WELCOME_TEXT ${LANG_ENGLISH} "Internet speed test: download, upload, latency and jitter, plus ping to chosen servers, DNS and IP address checks and a results history. On the computer also traceroute.$\r$\n$\r$\nThe program connects to the internet only during a test (Cloudflare servers)."
LangString T_FINISH_TEXT ${LANG_ENGLISH} "Speedtest by Paker is installed.$\r$\n$\r$\nThe program connects to the internet only during a test (Cloudflare servers)."
LangString T_RUN ${LANG_ENGLISH} "Run Speedtest by Paker"
LangString M_SHORTCUT ${LANG_ENGLISH} "checks how fast your internet is"
LangString APPTITLE ${LANG_GERMAN} "Speedtest by Paker"
LangString T_WELCOME ${LANG_GERMAN} "Speedtest by Paker"
LangString T_WELCOME_TEXT ${LANG_GERMAN} "Internet-Geschwindigkeitstest: Download, Upload, Latenz und Jitter, dazu Ping zu gewählten Servern, DNS- und IP-Prüfung und Ergebnisverlauf. Am Computer auch Traceroute.$\r$\n$\r$\nDas Programm verbindet sich nur während eines Tests mit dem Internet (Cloudflare-Server)."
LangString T_FINISH_TEXT ${LANG_GERMAN} "Speedtest by Paker wurde installiert.$\r$\n$\r$\nDas Programm verbindet sich nur während eines Tests mit dem Internet (Cloudflare-Server)."
LangString T_RUN ${LANG_GERMAN} "Speedtest by Paker starten"
LangString M_SHORTCUT ${LANG_GERMAN} "prüft, wie schnell Ihr Internet ist"
LangString APPTITLE ${LANG_FRENCH} "Test de débit by Paker"
LangString T_WELCOME ${LANG_FRENCH} "Test de débit by Paker"
LangString T_WELCOME_TEXT ${LANG_FRENCH} "Test de débit internet : téléchargement, envoi, latence et gigue, plus ping vers des serveurs choisis, vérification DNS et IP et historique des résultats. Sur ordinateur aussi traceroute.$\r$\n$\r$\nLe programme ne se connecte à internet que pendant un test (serveurs Cloudflare)."
LangString T_FINISH_TEXT ${LANG_FRENCH} "Test de débit by Paker est installé.$\r$\n$\r$\nLe programme ne se connecte à internet que pendant un test (serveurs Cloudflare)."
LangString T_RUN ${LANG_FRENCH} "Lancer Test de débit by Paker"
LangString M_SHORTCUT ${LANG_FRENCH} "mesure la vitesse de votre internet"
LangString APPTITLE ${LANG_SPANISH} "Test de velocidad by Paker"
LangString T_WELCOME ${LANG_SPANISH} "Test de velocidad by Paker"
LangString T_WELCOME_TEXT ${LANG_SPANISH} "Test de velocidad de internet: descarga, subida, latencia y jitter, además de ping a servidores elegidos, comprobación de DNS e IP e historial de resultados. En el ordenador también traceroute.$\r$\n$\r$\nEl programa solo se conecta a internet durante una prueba (servidores de Cloudflare)."
LangString T_FINISH_TEXT ${LANG_SPANISH} "Test de velocidad by Paker está instalado.$\r$\n$\r$\nEl programa solo se conecta a internet durante una prueba (servidores de Cloudflare)."
LangString T_RUN ${LANG_SPANISH} "Ejecutar Test de velocidad by Paker"
LangString M_SHORTCUT ${LANG_SPANISH} "mide la velocidad de tu internet"
LangString APPTITLE ${LANG_ITALIAN} "Test di velocità by Paker"
LangString T_WELCOME ${LANG_ITALIAN} "Test di velocità by Paker"
LangString T_WELCOME_TEXT ${LANG_ITALIAN} "Test di velocità di internet: download, upload, latenza e jitter, più ping a server scelti, controllo di DNS e IP e cronologia dei risultati. Sul computer anche traceroute.$\r$\n$\r$\nIl programma si connette a internet solo durante un test (server Cloudflare)."
LangString T_FINISH_TEXT ${LANG_ITALIAN} "Test di velocità by Paker è installato.$\r$\n$\r$\nIl programma si connette a internet solo durante un test (server Cloudflare)."
LangString T_RUN ${LANG_ITALIAN} "Avvia Test di velocità by Paker"
LangString M_SHORTCUT ${LANG_ITALIAN} "misura la velocità di internet"
LangString APPTITLE ${LANG_PORTUGUESEBR} "Teste de velocidade by Paker"
LangString T_WELCOME ${LANG_PORTUGUESEBR} "Teste de velocidade by Paker"
LangString T_WELCOME_TEXT ${LANG_PORTUGUESEBR} "Teste de velocidade da internet: download, upload, latência e jitter, além de ping para servidores escolhidos, verificação de DNS e IP e histórico de resultados. No computador também traceroute.$\r$\n$\r$\nO programa só se conecta à internet durante um teste (servidores da Cloudflare)."
LangString T_FINISH_TEXT ${LANG_PORTUGUESEBR} "Teste de velocidade by Paker foi instalado.$\r$\n$\r$\nO programa só se conecta à internet durante um teste (servidores da Cloudflare)."
LangString T_RUN ${LANG_PORTUGUESEBR} "Executar Teste de velocidade by Paker"
LangString M_SHORTCUT ${LANG_PORTUGUESEBR} "mede a velocidade da internet"
LangString APPTITLE ${LANG_DUTCH} "Snelheidstest by Paker"
LangString T_WELCOME ${LANG_DUTCH} "Snelheidstest by Paker"
LangString T_WELCOME_TEXT ${LANG_DUTCH} "Internetsnelheidstest: downloaden, uploaden, latentie en jitter, plus ping naar gekozen servers, DNS- en IP-controle en resultatengeschiedenis. Op de computer ook traceroute.$\r$\n$\r$\nHet programma maakt alleen tijdens een test verbinding met internet (Cloudflare-servers)."
LangString T_FINISH_TEXT ${LANG_DUTCH} "Snelheidstest by Paker is geïnstalleerd.$\r$\n$\r$\nHet programma maakt alleen tijdens een test verbinding met internet (Cloudflare-servers)."
LangString T_RUN ${LANG_DUTCH} "Snelheidstest by Paker starten"
LangString M_SHORTCUT ${LANG_DUTCH} "meet hoe snel uw internet is"
LangString APPTITLE ${LANG_CZECH} "Test rychlosti by Paker"
LangString T_WELCOME ${LANG_CZECH} "Test rychlosti by Paker"
LangString T_WELCOME_TEXT ${LANG_CZECH} "Test rychlosti internetu: stahování, odesílání, odezva a jitter, k tomu ping na vybrané servery, kontrola DNS a IP adresy a historie výsledků. Na počítači také traceroute.$\r$\n$\r$\nProgram se připojuje k internetu jen během testu (servery Cloudflare)."
LangString T_FINISH_TEXT ${LANG_CZECH} "Test rychlosti by Paker je nainstalován.$\r$\n$\r$\nProgram se připojuje k internetu jen během testu (servery Cloudflare)."
LangString T_RUN ${LANG_CZECH} "Spustit Test rychlosti by Paker"
LangString M_SHORTCUT ${LANG_CZECH} "změří rychlost internetu"
LangString APPTITLE ${LANG_SLOVAK} "Test rýchlosti by Paker"
LangString T_WELCOME ${LANG_SLOVAK} "Test rýchlosti by Paker"
LangString T_WELCOME_TEXT ${LANG_SLOVAK} "Test rýchlosti internetu: sťahovanie, odosielanie, odozva a jitter, k tomu ping na vybrané servery, kontrola DNS a IP adresy a história výsledkov. Na počítači aj traceroute.$\r$\n$\r$\nProgram sa pripája na internet len počas testu (servery Cloudflare)."
LangString T_FINISH_TEXT ${LANG_SLOVAK} "Test rýchlosti by Paker je nainštalovaný.$\r$\n$\r$\nProgram sa pripája na internet len počas testu (servery Cloudflare)."
LangString T_RUN ${LANG_SLOVAK} "Spustiť Test rýchlosti by Paker"
LangString M_SHORTCUT ${LANG_SLOVAK} "zmeria rýchlosť internetu"
LangString APPTITLE ${LANG_UKRAINIAN} "Тест швидкості by Paker"
LangString T_WELCOME ${LANG_UKRAINIAN} "Тест швидкості by Paker"
LangString T_WELCOME_TEXT ${LANG_UKRAINIAN} "Тест швидкості інтернету: завантаження, відправлення, затримка та джитер, а також пінг до вибраних серверів, перевірка DNS і IP та історія результатів. На комп’ютері також traceroute.$\r$\n$\r$\nПрограма підключається до інтернету лише під час тесту (сервери Cloudflare)."
LangString T_FINISH_TEXT ${LANG_UKRAINIAN} "Тест швидкості by Paker встановлено.$\r$\n$\r$\nПрограма підключається до інтернету лише під час тесту (сервери Cloudflare)."
LangString T_RUN ${LANG_UKRAINIAN} "Запустити Тест швидкості by Paker"
LangString M_SHORTCUT ${LANG_UKRAINIAN} "перевірить швидкість інтернету"
LangString APPTITLE ${LANG_RUSSIAN} "Тест скорости by Paker"
LangString T_WELCOME ${LANG_RUSSIAN} "Тест скорости by Paker"
LangString T_WELCOME_TEXT ${LANG_RUSSIAN} "Тест скорости интернета: загрузка, отправка, задержка и джиттер, а также пинг до выбранных серверов, проверка DNS и IP и история результатов. На компьютере также traceroute.$\r$\n$\r$\nПрограмма подключается к интернету только во время теста (серверы Cloudflare)."
LangString T_FINISH_TEXT ${LANG_RUSSIAN} "Тест скорости by Paker установлен.$\r$\n$\r$\nПрограмма подключается к интернету только во время теста (серверы Cloudflare)."
LangString T_RUN ${LANG_RUSSIAN} "Запустить Тест скорости by Paker"
LangString M_SHORTCUT ${LANG_RUSSIAN} "проверит скорость интернета"
LangString APPTITLE ${LANG_TURKISH} "Hız Testi by Paker"
LangString T_WELCOME ${LANG_TURKISH} "Hız Testi by Paker"
LangString T_WELCOME_TEXT ${LANG_TURKISH} "İnternet hız testi: indirme, yükleme, gecikme ve jitter; ayrıca seçilen sunuculara ping, DNS ve IP kontrolü ile sonuç geçmişi. Bilgisayarda traceroute da var.$\r$\n$\r$\nProgram yalnızca test sırasında internete bağlanır (Cloudflare sunucuları)."
LangString T_FINISH_TEXT ${LANG_TURKISH} "Hız Testi by Paker yüklendi.$\r$\n$\r$\nProgram yalnızca test sırasında internete bağlanır (Cloudflare sunucuları)."
LangString T_RUN ${LANG_TURKISH} "Hız Testi by Paker uygulamasını çalıştır"
LangString M_SHORTCUT ${LANG_TURKISH} "internetin hızını ölçer"
LangString APPTITLE ${LANG_SIMPCHINESE} "网速测试 by Paker"
LangString T_WELCOME ${LANG_SIMPCHINESE} "网速测试 by Paker"
LangString T_WELCOME_TEXT ${LANG_SIMPCHINESE} "网速测试：下载、上传、延迟和抖动，另有对所选服务器的 ping、DNS 与 IP 检查以及结果历史。电脑版还支持路由追踪（traceroute）。$\r$\n$\r$\n程序仅在测试期间连接互联网（Cloudflare 服务器）。"
LangString T_FINISH_TEXT ${LANG_SIMPCHINESE} "网速测试 by Paker 已安装。$\r$\n$\r$\n程序仅在测试期间连接互联网（Cloudflare 服务器）。"
LangString T_RUN ${LANG_SIMPCHINESE} "运行 网速测试 by Paker"
LangString M_SHORTCUT ${LANG_SIMPCHINESE} "测试你的网络有多快"
Name "$(APPTITLE)"
BrandingText "$(APPTITLE) ${VERSION}"
LangString T_FINISH ${LANG_POLISH} "Gotowe"
LangString T_FINISH ${LANG_ENGLISH} "Done"
LangString M_X64 ${LANG_POLISH} "Ten program wymaga 64-bitowego Windows 10 lub 11."
LangString M_X64 ${LANG_ENGLISH} "This program requires 64-bit Windows 10 or 11."

LangString T_FINISH ${LANG_GERMAN} "Fertig"
LangString M_X64 ${LANG_GERMAN} "Dieses Programm benötigt Windows 10 oder 11 (64 Bit)."
LangString T_FINISH ${LANG_FRENCH} "Terminé"
LangString M_X64 ${LANG_FRENCH} "Ce programme nécessite Windows 10 ou 11 en 64 bits."
LangString T_FINISH ${LANG_SPANISH} "Listo"
LangString M_X64 ${LANG_SPANISH} "Este programa requiere Windows 10 u 11 de 64 bits."
LangString T_FINISH ${LANG_ITALIAN} "Fine"
LangString M_X64 ${LANG_ITALIAN} "Questo programma richiede Windows 10 o 11 a 64 bit."
LangString T_FINISH ${LANG_PORTUGUESEBR} "Concluído"
LangString M_X64 ${LANG_PORTUGUESEBR} "Este programa requer Windows 10 ou 11 de 64 bits."
LangString T_FINISH ${LANG_DUTCH} "Klaar"
LangString M_X64 ${LANG_DUTCH} "Dit programma vereist 64-bits Windows 10 of 11."
LangString T_FINISH ${LANG_CZECH} "Hotovo"
LangString M_X64 ${LANG_CZECH} "Tento program vyžaduje 64bitový Windows 10 nebo 11."
LangString T_FINISH ${LANG_SLOVAK} "Hotovo"
LangString M_X64 ${LANG_SLOVAK} "Tento program vyžaduje 64-bitový Windows 10 alebo 11."
LangString T_FINISH ${LANG_UKRAINIAN} "Готово"
LangString M_X64 ${LANG_UKRAINIAN} "Для програми потрібна 64-бітна Windows 10 або 11."
LangString T_FINISH ${LANG_RUSSIAN} "Готово"
LangString M_X64 ${LANG_RUSSIAN} "Для программы нужна 64-разрядная Windows 10 или 11."
LangString T_FINISH ${LANG_TURKISH} "Bitti"
LangString M_X64 ${LANG_TURKISH} "Bu program 64 bit Windows 10 veya 11 gerektirir."
LangString T_FINISH ${LANG_SIMPCHINESE} "完成"
LangString M_X64 ${LANG_SIMPCHINESE} "本程序需要 64 位 Windows 10 或 11。"

; Uruchomienie programu na koncie użytkownika (bez uprawnień administratora) – przez Eksploratora.
Function RunAsUser
  Exec '"$WINDIR\explorer.exe" "$INSTDIR\${EXE}"'
FunctionEnd

Var FinImg
Function FinishImgShow
  InitPluginsDir
  File "/oname=$PLUGINSDIR\fin.bmp" "welcome.bmp"
  ${NSD_SetStretchedImage} $mui.FinishPage.Image "$PLUGINSDIR\fin.bmp" $FinImg
FunctionEnd

Section "Program" SecMain
  SectionIn RO
  SetShellVarContext all
  ; zamknij działającą wersję (aktualizacja)
  nsExec::Exec 'taskkill /im "${EXE}" /f'
  Sleep 400
  ; folder instalacji zawsze kończy się na „Speedtest by Paker” – odinstalowanie nie usunie cudzych plików
  ${GetFileName} "$INSTDIR" $0
  ${If} $0 != "Speedtest by Paker"
    StrCpy $INSTDIR "$INSTDIR\Speedtest by Paker"
  ${EndIf}
!ifdef LEGACY
  !insertmacro PakerInnaKopia "${UNINSTKEY}"
!endif
  SetOutPath "$INSTDIR"
  ; stary interfejs usuwany, by nie zostały nieużywane pliki po aktualizacji
  Delete "$INSTDIR\Uninstall Speedtest by Paker.exe"
  Delete "$DESKTOP\Speedtest by Paker.lnk"
  File /r /x "*.pdb" "${SRCDIR}\*.*"
  File "license.txt"
  WriteUninstaller "$INSTDIR\Odinstaluj.exe"

  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\${EXE}" "" "$INSTDIR\${EXE}"
  Delete "$SMPROGRAMS\Hız Testi by Paker.lnk"
  Delete "$SMPROGRAMS\Snelheidstest by Paker.lnk"
  Delete "$SMPROGRAMS\Speedtest by Paker.lnk"
  Delete "$SMPROGRAMS\Test de débit by Paker.lnk"
  Delete "$SMPROGRAMS\Test de velocidad by Paker.lnk"
  Delete "$SMPROGRAMS\Test di velocità by Paker.lnk"
  Delete "$SMPROGRAMS\Test rychlosti by Paker.lnk"
  Delete "$SMPROGRAMS\Test rýchlosti by Paker.lnk"
  Delete "$SMPROGRAMS\Teste de velocidade by Paker.lnk"
  Delete "$SMPROGRAMS\Тест скорости by Paker.lnk"
  Delete "$SMPROGRAMS\Тест швидкості by Paker.lnk"
  Delete "$SMPROGRAMS\网速测试 by Paker.lnk"
  Delete "$SMPROGRAMS\Speedtest by Paker.lnk"
  CreateShortCut "$SMPROGRAMS\$(APPTITLE).lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0 SW_SHOWNORMAL "" "$(M_SHORTCUT)"

  WriteRegStr HKLM "${UNINSTKEY}" "DisplayName" "$(APPTITLE)"
  WriteRegStr HKLM "${UNINSTKEY}" "DisplayIcon" "$INSTDIR\${EXE},0"
  WriteRegStr HKLM "${UNINSTKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKLM "${UNINSTKEY}" "Publisher" "pakersoft.com"
  WriteRegStr HKLM "${UNINSTKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKLM "${UNINSTKEY}" "UninstallString" '"$INSTDIR\Odinstaluj.exe"'
  WriteRegStr HKLM "${UNINSTKEY}" "QuietUninstallString" '"$INSTDIR\Odinstaluj.exe" /S'
  WriteRegDWORD HKLM "${UNINSTKEY}" "NoModify" 1
  WriteRegDWORD HKLM "${UNINSTKEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKLM "${UNINSTKEY}" "EstimatedSize" "$0"

  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd

; po cichej aktualizacji z programu (/S /RUN) – uruchom nową wersję na koncie użytkownika
Function .onInstSuccess
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/RUN" $R1
  ${IfNot} ${Errors}
    Exec '"$WINDIR\explorer.exe" "$INSTDIR\${EXE}"'
  ${EndIf}
FunctionEnd

Function .onInit
  Call LangParse
!ifdef LEGACY
  ${IfNot} ${AtLeastWin7}
    MessageBox MB_ICONSTOP "$(M_WIN7)"
    Abort
  ${EndIf}
  ${If} ${RunningX64} ; ten sam wpis co wydanie 64-bitowe, żeby widział go Menedżer
    SetRegView 64
  ${EndIf}
!else
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "$(M_X64)"
    Abort
  ${EndIf}
  SetRegView 64
!endif
FunctionEnd

Function un.onInit
  !insertmacro MUI_UNGETLANGUAGE
  ${If} ${RunningX64}
    SetRegView 64
  ${EndIf}
FunctionEnd

Section "Uninstall"
  SetShellVarContext all
  nsExec::Exec 'taskkill /im "${EXE}" /f'
  Sleep 300
  DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\${EXE}"
  DeleteRegKey HKLM "Software\Paker\Speedtest"
  !insertmacro PakerUsunSkroty "$INSTDIR\${EXE}" all
  Delete "$SMPROGRAMS\Hız Testi by Paker.lnk"
  Delete "$SMPROGRAMS\Snelheidstest by Paker.lnk"
  Delete "$SMPROGRAMS\Speedtest by Paker.lnk"
  Delete "$SMPROGRAMS\Test de débit by Paker.lnk"
  Delete "$SMPROGRAMS\Test de velocidad by Paker.lnk"
  Delete "$SMPROGRAMS\Test di velocità by Paker.lnk"
  Delete "$SMPROGRAMS\Test rychlosti by Paker.lnk"
  Delete "$SMPROGRAMS\Test rýchlosti by Paker.lnk"
  Delete "$SMPROGRAMS\Teste de velocidade by Paker.lnk"
  Delete "$SMPROGRAMS\Тест скорости by Paker.lnk"
  Delete "$SMPROGRAMS\Тест швидкості by Paker.lnk"
  Delete "$SMPROGRAMS\网速测试 by Paker.lnk"
  Delete "$SMPROGRAMS\Speedtest by Paker.lnk"
  !include "uninstall-files.nsh"
  Delete "$INSTDIR\license.txt"
  Delete "$INSTDIR\Odinstaluj.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKLM "${UNINSTKEY}"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd
