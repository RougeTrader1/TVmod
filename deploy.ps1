#Requires -Version 7.0
param([string]$Notes, [switch]$ArchiveOnly)
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
function Assert-Success { if ($LASTEXITCODE -ne 0) { throw "Command failed ($LASTEXITCODE)" } }
$manifest=Get-Content appinfo.json -Raw | ConvertFrom-Json
$version=$manifest.version
if ($version -notmatch '^\d+\.\d+\.\d+$' -or $manifest.id -ne 'com.rougetrader1.tvmod') { throw 'Unexpected manifest' }
$tag="v$version"
if (!$Notes) { $Notes="TVmod $tag" }
$stage="build/acceptance-$version"
$name="$($manifest.id)_${version}_all.ipk"
$ipk="build/$name"
$runtime=@('app.js','appinfo.json','hls.min.js','icon.png','index.html','largeIcon.png','live-stall-watchdog.js','login.html','login.js','mpegts.min.js','new-logo.png','player-fixes.js','polyfills.js','startup-splash.png','style.css')
$node="$HOME\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if (!(Test-Path $node)) { $node='node' }
$cli="$HOME\Documents\Skydive\webos-cli\node_modules\@webos-tools\cli\bin"
$session="$HOME\Documents\Skydive\webos-cli-session"
if ((git branch --show-current) -ne 'main' -or (git remote get-url --push origin) -ne 'https://github.com/RougeTrader1/TVmod.git') { throw 'Expected TVmod main' }
if (git diff --cached --name-only) { throw 'Review staged changes before deployment' }
foreach ($file in $runtime -like '*.js') { & $node --check $file; Assert-Success }
foreach ($test in Get-ChildItem tests/*.test.js) { & $node $test.FullName; Assert-Success }
$repo='RougeTrader1/TVmod'
$api="https://api.github.com/repos/$repo"
$origin="https://github.com/$repo.git"
$cred = "url=$origin`n`n" | git credential fill | ConvertFrom-StringData
if (!$cred.password) { throw 'GitHub authentication unavailable' }
$headers=@{Authorization="Bearer $($cred.password)";Accept='application/vnd.github+json'}
$meta=Invoke-RestMethod $api -Headers $headers
if ($meta.full_name -ne $repo -or !$meta.permissions.push) { throw 'Missing push permission' }

$head=git rev-parse HEAD
$existing=git ls-remote origin "refs/tags/$tag"
Assert-Success
if ($existing -and ($existing.Split()[0] -ne $head -or (git status --porcelain))) { throw 'Version already used. Bump appinfo.json.' }
if ($ArchiveOnly -or $existing) {
    foreach ($file in $runtime) {
        if ((Get-FileHash $file).Hash -ne (Get-FileHash "$stage/$file").Hash) { throw "Stage mismatch: $file" }
    }
} else {
    if (Test-Path $stage) { throw 'Existing staging directory. Verify package and use -ArchiveOnly or choose a new version.' }
    New-Item -ItemType Directory -Path $stage | Out-Null
    Copy-Item -LiteralPath $runtime -Destination $stage
    & $node "$cli\ares-package.js" --no-minify $stage -o build
    Assert-Success
}
$hash=(Get-FileHash $ipk).Hash.ToLower()
if (!$existing) {
    git add -- $runtime README.md install-tv.bat deploy.ps1 continue-watching-requirements.md tests/*.test.js
    Assert-Success
    if (git diff --cached --name-only) { git commit -m "TVmod $tag - $Notes"; Assert-Success }
    $head=git rev-parse HEAD
    git push --atomic origin HEAD:main "HEAD:refs/tags/$tag"
    Assert-Success
}
$release=Invoke-RestMethod "$api/releases/tags/$tag" -Headers $headers -SkipHttpErrorCheck -StatusCodeVariable status
if ($status -eq 404) {
    $body=@{tag_name=$tag;name="TVmod $tag";body="$Notes`n`nSHA256 $hash"} | ConvertTo-Json
    $release=Invoke-RestMethod "$api/releases" -Method Post -Headers $headers -ContentType application/json -Body $body
} elseif ($status -ne 200) { throw "Release lookup failed ($status)" }
$asset=$release.assets | Where-Object name -eq $name
if (!$asset) {
    $upload="https://uploads.github.com/repos/$repo/releases/$($release.id)/assets?name=$name"
    $asset=Invoke-RestMethod $upload -Method Post -Headers $headers -ContentType application/octet-stream -InFile $ipk
}
if ($asset.digest -ne "sha256:$hash") {
    Invoke-WebRequest $asset.browser_download_url -OutFile "$ipk.verify"
    if ((Get-FileHash "$ipk.verify").Hash -ne $hash) { throw 'Release checksum mismatch' }
}
Write-Output $release.html_url
Write-Output $asset.browser_download_url
if (!$ArchiveOnly) {
    $previousHome=$env:HOME
    try {
        $env:HOME=$session
        & $node "$cli\ares-install.js" -d LivingTV $ipk
        Assert-Success
        & $node "$cli\ares-launch.js" -d LivingTV $manifest.id
        Assert-Success
        Start-Sleep 3
        if (!(& $node "$cli\ares-launch.js" -d LivingTV -r | Select-String -SimpleMatch $manifest.id)) { throw 'Launch unverified' }
    } finally { $env:HOME=$previousHome }
}

