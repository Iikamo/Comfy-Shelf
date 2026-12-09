@echo off
rem Usage: run_shelf.bat "C:\path\to\ComfyUI"   (or put the options in config.json)
cd /d "%~dp0"
set PY=python
if exist "%~dp0..\..\..\python_embeded\python.exe" set PY="%~dp0..\..\..\python_embeded\python.exe"
if exist config.json (
  %PY% run_shelf.py --config config.json %*
) else if "%~1"=="" (
  echo Usage: run_shelf.bat "C:\path\to\ComfyUI"
  echo    or: copy config.example.json to config.json and edit it
  pause
  exit /b 1
) else (
  start "" /b cmd /c "timeout /t 3 >nul & start http://127.0.0.1:8190/"
  %PY% run_shelf.py --comfy-dir %*
)
