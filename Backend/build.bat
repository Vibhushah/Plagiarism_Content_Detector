@echo off
gcc -shared -o detector.dll detector.c -Wall
if errorlevel 1 (
    echo Build failed
    exit /b 1
)
echo Build successful