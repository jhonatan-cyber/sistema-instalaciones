@echo off
setlocal
rem Local-side entry point for the wsl-ubuntu environment recipe.
rem PowerShell keeps stdout for the single JSON result and sends progress to stderr.
powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "%~dp0wsl-ssh-create.ps1"
exit /b %ERRORLEVEL%
