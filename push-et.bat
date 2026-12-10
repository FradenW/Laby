@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo ================================================
echo   LABY + GAMELABY - Degisiklikleri yayina gonder
echo ================================================
echo.

echo [1/3] Degisiklikler hazirlaniyor...
git add -A
if errorlevel 1 goto hata

echo [2/3] Kaydediliyor...
git commit -m "LABY ve GameLaby guncellemesi"
if errorlevel 1 (
    echo.
    echo NOT: Kaydedilecek yeni degisiklik yok. Yine de gonderiliyor...
)

echo [3/3] Sunucuya gonderiliyor...
git push -u origin main
if errorlevel 1 goto hata

echo.
echo ================================================
echo   TAMAM! Yayina gonderildi.
echo.
echo   Render'in siteleri yenilemesi 1-2 dakika surer:
echo     LABY     : https://laby-portal.onrender.com
echo     GameLaby : https://gamelaby.onrender.com
echo ================================================
echo.
pause
exit /b 0

:hata
echo.
echo ================================================
echo   HATA OLUSTU - yukaridaki mesaja bak
echo ================================================
echo.
pause
exit /b 1
