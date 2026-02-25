@echo off
echo 🚀 Launching Parental Monitor...
echo ----------------------------------------
echo 1. Starting Node.js Server in background
echo 2. Starting Ngrok Tunnel in background
echo ----------------------------------------
cd /d "%~dp0"
cscript //nologo run_background.vbs
echo ✅ All services launched successfully!
echo.
echo 📱 Local URL: Check Your Local Ip Adress with Port :3000
echo 🌐 Ngrok URL: (Check your ngrok dashboard or wait a few seconds)
echo.
echo Note: This window will close automatically.
timeout /t 5
exit
