@echo off
chcp 65001 >nul
title Previa local - Andrea Balduino
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   O Node.js nao foi encontrado. Instale em https://nodejs.org e tente de novo.
  echo.
  pause
  exit /b
)
node ferramentas\servidor-local.mjs
pause
