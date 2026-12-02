@echo off
rem Double-click this to remove Zest and put Spotify back to normal.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0zest.ps1" restore
echo.
pause
