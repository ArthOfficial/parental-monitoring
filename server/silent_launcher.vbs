Set WshShell = CreateObject("WScript.Shell")
Set FSO = CreateObject("Scripting.FileSystemObject")
' Get the directory where this script is located
ScriptPath = FSO.GetParentFolderName(WScript.ScriptFullName)
' Change working directory to the script's location (server folder)
WshShell.CurrentDirectory = ScriptPath
' Run npm start silently
WshShell.Run "cmd /c npm start", 0, False
