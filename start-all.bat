@echo off
rem Local development only. The deployed server (deploy/) needs none of this:
rem chat, speech-to-text and the voice all go through OpenAI from the backend.
echo Starting local development...

start "Backend" cmd /k "cd /d %~dp0backend && npm run start:dev"
timeout /t 3 /nobreak >nul
rem nuget.exe (needed by flutter_tts on Windows) lives in %LOCALAPPDATA%\nuget
start "Flutter" cmd /k "set PATH=%LOCALAPPDATA%\nuget;%PATH% && cd /d %~dp0mobile && flutter run "

echo Backend and app starting in separate windows...
