@echo off
cd /d "%~dp0"

echo Instalando dependencias (solo la primera vez)...
if not exist node_modules (
    npm install
)

echo.
echo Iniciando Watchlist...
echo Frontend: http://localhost:5173
echo.
start http://localhost:5173
npm run dev
