@echo off

echo Compilando Tailwind CSS para producao...
echo.

tools\tailwindcss.exe ^
    -c tailwind.config.js ^
    -i assets/css/input.css ^
    -o assets/css/tailwind.css ^
    --minify

if errorlevel 1 (
    echo.
    echo Falha ao compilar o Tailwind CSS.
    pause
    exit /b 1
)

echo.
echo Tailwind CSS compilado com sucesso.
pause