@echo off
chcp 65001 >nul
title Publicar site - Andrea Balduino
cd /d "%~dp0"

echo.
echo   ✦ Publicar o site da Andrea Balduino
echo   Repositorio: github.com/MarculinoX/andrea-bio  (o Netlify publica sozinho em ~1 minuto)
echo.

git status --short
echo.
set "MSG="
set /p "MSG=  Descreva a atualizacao (ou Enter para "Atualizacao do site"): "
if not defined MSG set "MSG=Atualizacao do site"

git add -A
git diff --cached --quiet || git commit -q -m "%MSG%"

echo.
echo   Enviando para o GitHub... (na primeira vez, abre a janela de login do GitHub: entre com a conta MarculinoX)
git push origin main
if errorlevel 1 (
  echo.
  echo   Nao foi possivel enviar. Confira a internet e o login do GitHub e tente de novo.
) else (
  echo.
  echo   Pronto! Acompanhe a publicacao em app.netlify.com  ^>  Deploys.
)
echo.
pause
