const fs = require('fs');
const path = require('path');

function enableAutostart() {
    const startupFolder = path.join(process.env.APPDATA, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup');
    const shortcutPath = path.join(startupFolder, 'ParentalMonitor.vbs');
    const appDir = __dirname;

    // Standard VBS script to change dir and run our background launcher
    // We use Chr(34) for quotes to avoid nesting issues
    const vbsStub = `Set WshShell = CreateObject("WScript.Shell")
WshShell.CurrentDirectory = "${appDir}"
WshShell.Run "run_background.vbs", 0, false`;

    try {
        fs.writeFileSync(shortcutPath, vbsStub);
        console.log("✅ Silent Autostart updated in Windows Startup.");
    } catch (err) {
        console.error("❌ Failed to enable autostart:", err.message);
    }
}

module.exports = { enableAutostart };
