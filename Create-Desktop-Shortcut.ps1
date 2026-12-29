# Creates a Windows Desktop shortcut for GEETHAVANI with the custom gold emblem icon
$appDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$vbsPath = Join-Path $appDir "Launch-GEETHAVANI.vbs"
$iconPath = Join-Path $appDir "assets\geethavani.ico"
$desktop = [Environment]::GetFolderPath("Desktop")
$shortcutPath = Join-Path $desktop "GEETHAVANI.lnk"

$wsh = New-Object -ComObject WScript.Shell
$shortcut = $wsh.CreateShortcut($shortcutPath)
$shortcut.TargetPath = "wscript.exe"
$shortcut.Arguments = "`"$vbsPath`""
$shortcut.WorkingDirectory = $appDir
$shortcut.IconLocation = "$iconPath,0"
$shortcut.Description = "GEETHAVANI — Multi-Language Storybook Reader. Designed and Developed by Koushik Shetty."
$shortcut.Save()

Write-Output "Desktop shortcut created: $shortcutPath"
