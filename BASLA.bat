@echo off
REM ============================================================
REM  LABY — GameLaby sunucusunu baslatir ve tarayiciyi acar.
REM  Bu dosyaya cift tiklamak yeterli. Pencereyi KAPATMA:
REM  sunucu bu pencerede calisir.
REM ============================================================

cd /d "%~dp0gamelaby"

if not exist "node_modules" (
    echo Ilk kurulum: bagimliliklar indiriliyor...
    call npm install --no-audit --no-fund
)

REM Yerel calisma icin oturum anahtari (canlida Render kendi uretir).
if not defined JWT_SECRET set JWT_SECRET=yerel-gamelaby-anahtari-degistirilebilir-uzun-metin
set PORT=3000

echo.
echo   GameLaby baslatiliyor...  http://localhost:3000
echo   Kapatmak icin bu pencereyi kapatin veya Ctrl+C.
echo.

start "" "http://localhost:3000/index.html"
node sunucu\sunucu.js

pause
