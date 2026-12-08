param(
  [string]$WikiRemote = "https://github.com/drunk-cat423/Sibyl.wiki.git"
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$SourceWiki = Join-Path $RepoRoot "docs\wiki"

if (-not (Test-Path $SourceWiki)) {
  throw "Source wiki directory not found: $SourceWiki"
}

$TempDir = Join-Path ([System.IO.Path]::GetTempPath()) ("sibyl-wiki-" + [System.Guid]::NewGuid().ToString("N"))

try {
  $probe = git ls-remote $WikiRemote 2>&1
  if ($LASTEXITCODE -ne 0) {
    Write-Host "GitHub Wiki remote is not initialized yet: $WikiRemote" -ForegroundColor Yellow
    Write-Host "Initialize it once in GitHub Web UI (Wiki -> Create the first page), then re-run this script." -ForegroundColor Yellow
    exit 2
  }

  git clone $WikiRemote $TempDir | Out-Null
  if ($LASTEXITCODE -ne 0) {
    throw "Failed to clone $WikiRemote"
  }

  Get-ChildItem -Path $SourceWiki -Filter "*.md" | ForEach-Object {
    $content = [System.IO.File]::ReadAllText($_.FullName, [System.Text.Encoding]::UTF8)
    # Convert intra-wiki relative links like (Architecture.md) to GitHub Wiki slug links (Architecture)
    $rewritten = [System.Text.RegularExpressions.Regex]::Replace(
      $content,
      '\]\(([A-Za-z0-9_-]+)\.md(#[^)]*)?\)',
      ']($1$2)'
    )
    $dest = Join-Path $TempDir $_.Name
    [System.IO.File]::WriteAllText($dest, $rewritten, (New-Object System.Text.UTF8Encoding($false)))
  }

  Push-Location $TempDir
  try {
    git add -A
    $status = git status --porcelain
    if ([string]::IsNullOrWhiteSpace($status)) {
      Write-Host "GitHub Wiki is already up to date." -ForegroundColor Green
    } else {
      git commit -m "docs(wiki): sync from docs/wiki"
      git push origin HEAD
      Write-Host "GitHub Wiki synced successfully." -ForegroundColor Green
    }
  } finally {
    Pop-Location
  }
} finally {
  if (Test-Path $TempDir) {
    Remove-Item -Path $TempDir -Recurse -Force -ErrorAction SilentlyContinue
  }
}
