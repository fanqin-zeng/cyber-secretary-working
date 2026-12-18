param(
    [switch]$SkipTests,
    [switch]$WebOnly,
    [string]$Tag
)

$ErrorActionPreference = 'Stop'
$repository = $PSScriptRoot
$releaseVersion = & (Join-Path $repository 'scripts\resolve-release-version.ps1') -Tag $Tag
$tag = $releaseVersion.Tag
$destination = Join-Path $repository ('release\' + $tag)
New-Item -ItemType Directory -Force -Path $destination | Out-Null

$artifactsToHash = @()

if (-not $WebOnly) {
    $packageName = 'CyberSecretray-Working-' + $tag + '-win-x64'
    $staging = Join-Path $repository ('artifacts\package\' + $packageName)
    & (Join-Path $repository 'build.ps1') -SkipTests:$SkipTests -OutputDirectory $staging -Version $releaseVersion.Version
    $exe = Join-Path $destination ($packageName + '.exe')
    $archive = Join-Path $destination ($packageName + '.zip')
    Copy-Item -LiteralPath (Join-Path $staging 'CyberSecretray-Working.exe') -Destination $exe -Force
    Compress-Archive -Path (Join-Path $staging '*') -DestinationPath $archive -CompressionLevel Optimal -Force
    $artifactsToHash += @($exe, $archive)
}

# Build and package standalone local HTML release
if (-not $SkipTests) {
    $nodeCmd = Get-Command node -ErrorAction SilentlyContinue
    if ($nodeCmd) {
        & $nodeCmd.Source (Join-Path $repository 'tests\CyberSecretary.Web.Tests\core.test.mjs')
        if ($LASTEXITCODE -ne 0) { throw 'Web 核心规则与存储检查失败。' }
    }
}

$webPackageName = 'CyberSecretray-Working-' + $tag + '-web'
$webStaging = Join-Path $repository ('artifacts\package\' + $webPackageName)
if (Test-Path -LiteralPath $webStaging) { Remove-Item -LiteralPath $webStaging -Recurse -Force }
New-Item -ItemType Directory -Force -Path $webStaging | Out-Null

& (Join-Path $repository 'scripts\build-web.ps1') -OutputDirectory $webStaging -OutputFileName 'CyberSecretray-Working.html' -Version $releaseVersion.Version
Copy-Item -LiteralPath (Join-Path $repository '使用说明.txt') -Destination (Join-Path $webStaging '使用说明.txt') -Force
Copy-Item -LiteralPath (Join-Path $repository 'README.md'),(Join-Path $repository 'LICENSE') -Destination $webStaging -Force
Copy-Item -LiteralPath (Join-Path $repository 'src\CyberSecretary.Core\Calendars\LICENSE') -Destination (Join-Path $webStaging '日历数据许可.txt') -Force
New-Item -ItemType Directory -Force -Path (Join-Path $webStaging 'notices') | Out-Null
Copy-Item -LiteralPath (Join-Path $repository 'notices\holiday-cn-LICENSE.txt') -Destination (Join-Path $webStaging 'notices\holiday-cn-LICENSE.txt') -Force

$htmlFile = Join-Path $destination ($webPackageName + '.html')
$webArchive = Join-Path $destination ($webPackageName + '.zip')
Copy-Item -LiteralPath (Join-Path $webStaging 'CyberSecretray-Working.html') -Destination $htmlFile -Force
Compress-Archive -Path (Join-Path $webStaging '*') -DestinationPath $webArchive -CompressionLevel Optimal -Force
$artifactsToHash += @($htmlFile, $webArchive)

$checksums = $artifactsToHash | ForEach-Object {
    $hash = Get-FileHash -LiteralPath $_ -Algorithm SHA256
    $hash.Hash.ToLowerInvariant() + '  ' + [IO.Path]::GetFileName($_)
}
[IO.File]::WriteAllLines((Join-Path $destination 'SHA256SUMS.txt'), [string[]]$checksums, [Text.UTF8Encoding]::new($false))
Write-Output ('发布附件：' + $destination)
