@echo off
rem Double-click this to install / re-apply Zest on Spotify.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0zest.ps1" apply
echo.
pause
