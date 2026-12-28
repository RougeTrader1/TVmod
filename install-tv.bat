@echo off
setlocal EnableDelayedExpansion
if "%~1"=="" (
    pwsh -NoProfile -File "%~dp0deploy.ps1"
    exit /b !errorlevel!
)
title TVmod webOS TV Installer
color 0A

cd /d "%~dp0"

set "APP_ID="
set "APP_VERSION="
for /f "tokens=1,2" %%A in ('powershell.exe -NoProfile -Command "$manifest = ConvertFrom-Json (Get-Content -Raw -LiteralPath appinfo.json); if ($manifest.id -and $manifest.version) { Write-Output ($manifest.id + ' ' + $manifest.version) }"') do (
    set "APP_ID=%%A"
    set "APP_VERSION=%%B"
)
if not defined APP_VERSION (
    echo ERROR: Could not read the app ID and version from appinfo.json.
    exit /b 1
)

set "DEVICE=%~1"
set "IPK_FILE=%~2"

if "%DEVICE%"=="" set "DEVICE=tv"

if not defined IPK_FILE set "IPK_FILE=build\%APP_ID%_%APP_VERSION%_all.ipk"

echo.
echo ============================================
echo  Stream Deck - LG webOS TV Installer
echo ============================================
echo  Device : %DEVICE%
echo  App ID : %APP_ID%
echo  Package: "%IPK_FILE%"
echo.

where ares-install >nul 2>&1
if errorlevel 1 (
    echo ERROR: webOS CLI not found.
    echo Install it first:
    echo   npm install -g @webos-tools/cli
    echo.
    goto :eof
)

where ares-launch >nul 2>&1
if errorlevel 1 (
    echo ERROR: webOS CLI is incomplete in PATH.
    echo Reinstall:
    echo   npm install -g @webos-tools/cli
    echo.
    goto :eof
)

if not exist "%IPK_FILE%" (
    echo ERROR: IPK file not found:
    echo   %IPK_FILE%
    echo Run build.bat to build the current version or pass an IPK path.
    echo.
    goto :eof
)

echo Checking device profile "%DEVICE%"...
ares-device-info --device "%DEVICE%" >nul 2>&1
if errorlevel 1 (
    echo Device "%DEVICE%" is not configured yet.
    echo Running ares-setup-device now...
    echo Use username: prisoner, port: 9922
    echo.
    ares-setup-device
    if errorlevel 1 (
        echo.
        echo Device setup was not completed.
        echo Please run: ares-setup-device
        goto :eof
    )
)

echo.
echo Installing IPK:
echo   %IPK_FILE%
ares-install --device "%DEVICE%" "%IPK_FILE%"
if errorlevel 1 (
    echo.
    echo Install failed.
    goto :eof
)

echo.
echo Launching app...
ares-launch --device "%DEVICE%" "%APP_ID%"
if errorlevel 1 (
    echo Launch failed. You can open it manually from TV apps.
    goto :eof
)

echo.
echo SUCCESS: App installed and launched on "%DEVICE%".
echo.
echo Tip: next time run
echo   install-tv.bat %DEVICE%
