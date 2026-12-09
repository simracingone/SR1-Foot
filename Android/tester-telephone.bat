@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\tester-telephone.ps1"
if errorlevel 1 pause
