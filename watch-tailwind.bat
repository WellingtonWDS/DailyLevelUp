@echo off

echo Iniciando Tailwind CSS em modo watch...
echo.

tools\tailwindcss.exe ^
    -c tailwind.config.js ^
    -i assets/css/input.css ^
    -o assets/css/tailwind.css ^
    --watch

pause