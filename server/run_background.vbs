Set WshShell = CreateObject("WScript.Shell")
' Get the directory of the current script
strPath = Left(WScript.ScriptFullName, InStrRev(WScript.ScriptFullName, "\"))
WshShell.CurrentDirectory = strPath

' 🚀 Start Node.js Server (Hidden)
' The server will automatically start the Cloudflare Tunnel internally
WshShell.Run "node index.js", 0, false
