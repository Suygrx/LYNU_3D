@echo off
chcp 65001 >nul
setlocal
set "LYNU_HOME=%~dp0雪落洛师.html"
set "LYNU_EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
powershell.exe -NoProfile -Command "$url=([Uri]::new($env:LYNU_HOME)).AbsoluteUri+'#tour'; if(Test-Path -LiteralPath $env:LYNU_EDGE){Start-Process -FilePath $env:LYNU_EDGE -ArgumentList $url}else{Start-Process $url}"
