param(
    [string]$OutputDirectory = 'release',
    [string]$OutputFileName = 'CyberSecretray-Working.html',
    [string]$Version
)

$ErrorActionPreference = 'Stop'
$repository = Split-Path $PSScriptRoot -Parent
$webDir = Join-Path $repository 'src\CyberSecretary.Web'
$calendarsDir = Join-Path $repository 'src\CyberSecretary.Core\Calendars'

if ([string]::IsNullOrWhiteSpace($Version)) {
    $resolved = & (Join-Path $repository 'scripts\resolve-release-version.ps1')
    $Version = $resolved.Version
}

$htmlTemplate = Get-Content -LiteralPath (Join-Path $webDir 'index.html') -Raw -Encoding UTF8
$styles = Get-Content -LiteralPath (Join-Path $webDir 'styles.css') -Raw -Encoding UTF8
$skinStyles = Get-Content -LiteralPath (Join-Path $webDir 'skins.css') -Raw -Encoding UTF8
$coreJs = Get-Content -LiteralPath (Join-Path $webDir 'core.js') -Raw -Encoding UTF8
$appJs = Get-Content -LiteralPath (Join-Path $webDir 'app.js') -Raw -Encoding UTF8
$calLicense = Get-Content -LiteralPath (Join-Path $calendarsDir 'LICENSE') -Raw -Encoding UTF8

$calendarFiles = Get-ChildItem -LiteralPath $calendarsDir -Filter '*.json' | Sort-Object Name
if ($calendarFiles.Count -eq 0) {
    throw 'No built-in calendar JSON files found in src/CyberSecretary.Core/Calendars.'
}
$calendarJsonEntries = foreach ($file in $calendarFiles) {
    (Get-Content -LiteralPath $file.FullName -Raw -Encoding UTF8).Trim()
}
$calendarsArrayJson = '[' + ($calendarJsonEntries -join ",`n") + ']'
$licenseJson = ConvertTo-Json -InputObject $calLicense -Compress

function Escape-ScriptBody([string]$text) {
    return $text -replace '</script>', '<\/script>'
}

$inlineCalendarsScript = "<script>`nwindow.__BUILTIN_CALENDARS__ = $(Escape-ScriptBody $calendarsArrayJson);`nwindow.__CALENDAR_LICENSE__ = $(Escape-ScriptBody $licenseJson);`n</script>"
$inlineStyles = "<style>`n$styles`n$skinStyles`n</style>"
$inlineCore = "<script>`n$(Escape-ScriptBody $coreJs)`n</script>"
$inlineApp = "<script>`n$(Escape-ScriptBody $appJs)`n</script>"

$outputHtml = $htmlTemplate.Replace('{{APP_VERSION}}', $Version)
$outputHtml = $outputHtml.Replace('<!-- INLINE_STYLES -->', $inlineStyles)
$outputHtml = $outputHtml.Replace('<!-- INLINE_CALENDARS -->', $inlineCalendarsScript)
$outputHtml = $outputHtml.Replace('<!-- INLINE_CORE_JS -->', $inlineCore)
$outputHtml = $outputHtml.Replace('<!-- INLINE_APP_JS -->', $inlineApp)

if ($outputHtml -match '<!-- INLINE_|{{APP_VERSION}}') {
    throw 'Unresolved placeholder detected in built HTML output.'
}

$resolvedOutDir = if ([IO.Path]::IsPathRooted($OutputDirectory)) { $OutputDirectory } else { Join-Path $repository $OutputDirectory }
New-Item -ItemType Directory -Force -Path $resolvedOutDir | Out-Null
$targetPath = Join-Path $resolvedOutDir $OutputFileName
[IO.File]::WriteAllText($targetPath, $outputHtml, [Text.UTF8Encoding]::new($false))

$info = Get-Item -LiteralPath $targetPath
Write-Output ('已生成本地 HTML 版本：' + $info.FullName + '（' + [math]::Round($info.Length / 1KB, 1) + ' KB）')
