@echo off
setlocal
title YUZU dev — port 3100
rem C: is full, so node/npm caches live on F:
set "PATH=F:\.npm-global;%PATH%"
set "npm_config_cache=F:\.npm-cache"
set "TEMP=F:\.tmp"
set "TMP=F:\.tmp"

rem Always run from the project root, wherever this file is launched from
cd /d "%~dp0.."
echo.
echo   YUZU dev server
echo   http://localhost:3100
echo   http://localhost:3100/ar
echo.

if not exist "node_modules" (
  echo node_modules missing — installing dependencies...
  call npm install
  if errorlevel 1 goto :failed
)

start "" cmd /c "timeout /t 10 >nul & start http://localhost:3100"
call npm run dev -- --port 3100

echo.
echo Dev server stopped. Exit code: %errorlevel%
pause
exit /b 0

:failed
echo.
echo Install failed. Copy the error above and send it.
pause
exit /b 1
