@echo off
cd /d "%~dp0"

:: Verificar que existe .env.android con la URL de Railway
if not exist .env.android (
    echo ERROR: Falta el archivo .env.android
    echo Copiá .env.android.example a .env.android y completá la URL de Railway.
    pause
    exit /b 1
)

:: Leer VITE_API_URL desde .env.android
for /f "tokens=2 delims==" %%A in ('findstr /i "VITE_API_URL" .env.android') do set RAILWAY_URL=%%A

if "%RAILWAY_URL%"=="" (
    echo ERROR: VITE_API_URL no encontrada en .env.android
    pause
    exit /b 1
)

echo Instalando dependencias...
if not exist node_modules (
    npm install
)

:: Inicializar plataforma Android (solo la primera vez)
if not exist android (
    echo Configurando plataforma Android por primera vez...
    npx cap add android
)

echo.
echo Buildando para Android con backend: %RAILWAY_URL%
npm run build:android

echo.
echo Abriendo en Android Studio...
npm run cap:open

echo.
echo Listo. En Android Studio: Build ^> Generate Signed APK
pause
