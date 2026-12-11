@echo off
rem Comfy Shelf in its own window (needs pywebview: python -m pip install pywebview)
rem Usage: run_shelf_window.bat "C:\path\to\ComfyUI"   (or put the options in config.json)
cd /d "%~dp0"
set PY=python
if exist "%~dp0..\..\..\python_embeded\python.exe" set PY="%~dp0..\..\..\python_embeded\python.exe"
if not "%SHELF_PYTHON%"=="" set PY="%SHELF_PYTHON%"
if exist config.json (
  %PY% run_shelf.py --window --config config.json %*
) else if "%~1"=="" (
  echo Usage: run_shelf_window.bat "C:\path\to\ComfyUI"
  echo    or: copy config.example.json to config.json and edit it
  pause
  exit /b 1
) else (
  %PY% run_shelf.py --window --comfy-dir %*
)
if errorlevel 1 pause
