@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\transferer-donnees-pc.ps1"
if errorlevel 1 pause
