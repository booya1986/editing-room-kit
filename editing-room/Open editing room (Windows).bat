@echo off
rem Double-click to open the editing room in the browser. Closing this window stops the room. NEW, not yet tested on Windows.
cd /d "%~dp0.."
set PORT=4477
rem an earlier copy of the room (the listener only, never the browser)
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /r /c:":%PORT% .*LISTENING"') do taskkill /F /PID %%p >nul 2>&1
start "" /b powershell -NoProfile -Command "Start-Sleep 1; Start-Process 'http://127.0.0.1:%PORT%'"
echo The editing room is open in your browser. To close it, close this window.
node editing-room\server.mjs
