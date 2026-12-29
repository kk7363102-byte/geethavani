' GEETHAVANI — Silent Standalone Windows App Launcher
' Launches GEETHAVANI in a clean app window (no browser tabs or address bar)
' Designed and Developed by Koushik Shetty

Option Explicit
Dim fso, shell, appDir, serverCmd, port, url, browserPath, edgePaths, chromePaths, p, found

Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
appDir = fso.GetParentFolderName(WScript.ScriptFullName)
port = 8765
url = "http://127.0.0.1:" & port & "/index.html"

' Start local Python HTTP server quietly if port is not already listening
If Not IsPortOpen(port) Then
  serverCmd = "cmd /c python -m http.server " & port & " --bind 127.0.0.1 --directory """ & appDir & """"
  shell.Run serverCmd, 0, False
  WScript.Sleep 1000
End If

' Find Microsoft Edge or Google Chrome for chromeless --app window mode
found = ""
edgePaths = Array( _
  shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%") & "\Microsoft\Edge\Application\msedge.exe", _
  shell.ExpandEnvironmentStrings("%ProgramFiles%") & "\Microsoft\Edge\Application\msedge.exe" _
)
chromePaths = Array( _
  shell.ExpandEnvironmentStrings("%ProgramFiles%") & "\Google\Chrome\Application\chrome.exe", _
  shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%") & "\Google\Chrome\Application\chrome.exe", _
  shell.ExpandEnvironmentStrings("%LocalAppData%") & "\Google\Chrome\Application\chrome.exe" _
)

For Each p In edgePaths
  If fso.FileExists(p) Then
    found = p
    Exit For
  End If
Next

If found = "" Then
  For Each p In chromePaths
    If fso.FileExists(p) Then
      found = p
      Exit For
    End If
  Next
End If

If found <> "" Then
  shell.Run """" & found & """ --app=""" & url & """ --window-size=1220,820", 1, False
Else
  shell.Run url, 1, False
End If

Function IsPortOpen(pNum)
  Dim http
  On Error Resume Next
  Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
  http.setTimeouts 300, 300, 300, 300
  http.Open "HEAD", "http://127.0.0.1:" & pNum & "/index.html", False
  http.Send
  If Err.Number = 0 And http.Status >= 200 And http.Status < 500 Then
    IsPortOpen = True
  Else
    IsPortOpen = False
  End If
  Err.Clear
  On Error GoTo 0
End Function
