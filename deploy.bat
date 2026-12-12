@echo off
title Rajib Portfolio - Deploy
cd /d "%~dp0"
echo.
echo  ==========================================
echo    RAJIB PORTFOLIO  ^>  DEPLOY TO VERCEL
echo  ==========================================
echo.

where git >nul 2>nul || (echo [X] Git install xaina. https://git-scm.com bata install gara. & pause & exit /b 1)
where npm >nul 2>nul || (echo [X] Node.js install xaina. https://nodejs.org bata install gara. & pause & exit /b 1)

if not exist node_modules (
  echo [1/4] Packages install hudai...
  call npm install || (echo [X] npm install fail bhayo. & pause & exit /b 1)
) else (
  echo [1/4] Packages OK
)

echo [2/4] Build test hudai...
call npm run build >build.log 2>&1
if errorlevel 1 (
  echo [X] Build FAIL bhayo - deploy rokiyo. Error herna build.log khola.
  pause & exit /b 1
)
del build.log >nul 2>nul
echo       Build OK

set "CHANGED="
for /f "delims=" %%i in ('git status --porcelain') do set CHANGED=1
if not defined CHANGED (
  echo.
  echo [i] Kei change xaina - deploy garna parena.
  pause & exit /b 0
)

echo.
git status --short
echo.
set "MSG="
set /p MSG="[3/4] Commit message (Enter thiche auto): "
if "%MSG%"=="" set "MSG=Update portfolio %date% %time:~0,5%"

git add -A
git commit -m "%MSG%" || (echo [X] Commit fail bhayo. & pause & exit /b 1)

echo [4/4] GitHub ma push hudai...
git push origin main || (echo [X] Push fail bhayo - internet / GitHub login check gara. & pause & exit /b 1)

echo.
echo  [OK] Push sakiyo! Vercel le 1-2 minute ma auto deploy garxa.
echo       Site: https://rajibadhikari.com.np
echo.
choice /c YN /m "Vercel dashboard kholne"
if errorlevel 2 exit /b 0
start https://vercel.com/dashboard
