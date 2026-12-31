param(
    [string]$OutDir = "build"
)

$ErrorActionPreference = 'Stop'
$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$Out = Join-Path $OutDir "shudama.exe"
Write-Output "Building shudama_native.main -> $Out"
& blood build shudama_native.main --release -o $Out
if ($LASTEXITCODE -ne 0) {
    exit $LASTEXITCODE
}
