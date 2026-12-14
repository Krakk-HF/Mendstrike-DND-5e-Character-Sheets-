param([Parameter(Mandatory=$true)][string]$WebViewSdk,[Parameter(Mandatory=$true)][string]$OutputFolder,[string]$ArtFolder)
$ErrorActionPreference='Stop'
$csc="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$stage=Join-Path $OutputFolder ([Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $stage -Force | Out-Null
Copy-Item (Join-Path $PSScriptRoot '..\docs') $stage -Recurse
Copy-Item (Join-Path $WebViewSdk 'lib\net462\Microsoft.Web.WebView2.Core.dll'),(Join-Path $WebViewSdk 'lib\net462\Microsoft.Web.WebView2.WinForms.dll'),(Join-Path $WebViewSdk 'runtimes\win-x64\native\WebView2Loader.dll') $stage
Copy-Item (Join-Path $PSScriptRoot 'smoke.js') $stage
Copy-Item (Join-Path $stage 'docs\seed.json') (Join-Path $stage 'docs\desktop-seed.json')
if($ArtFolder){foreach($file in 'full.png','portrait.png','desktop-seed.json'){Copy-Item (Join-Path $ArtFolder $file) (Join-Path $stage 'docs') -Force}}
Copy-Item (Join-Path $WebViewSdk 'NOTICE.txt') (Join-Path $stage 'WebView2-NOTICE.txt')
$license=Join-Path $WebViewSdk 'LICENSE.txt'
if(Test-Path $license){Copy-Item $license (Join-Path $stage 'WebView2-LICENSE.txt')}
& $csc /nologo /target:winexe /platform:x64 "/out:$stage\Companion.exe" "/r:$stage\Microsoft.Web.WebView2.Core.dll" "/r:$stage\Microsoft.Web.WebView2.WinForms.dll" /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:System.Web.Extensions.dll (Join-Path $PSScriptRoot 'Companion.cs')
if($LASTEXITCODE){throw 'Desktop compilation failed'}
$zip=Join-Path $OutputFolder ([Guid]::NewGuid().ToString('N')+'.zip')
Compress-Archive -Path "$stage\*" -DestinationPath $zip
& $csc /nologo /target:winexe /platform:x64 "/out:$OutputFolder\Mendstrike-v1.6.exe" "/resource:$zip,bundle.zip" /r:System.Windows.Forms.dll /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll (Join-Path $PSScriptRoot 'Launcher.cs')
if($LASTEXITCODE){throw 'Launcher compilation failed'}

