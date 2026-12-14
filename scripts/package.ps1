# Creates shyn-submission.zip at the repo root, without build output,
# dependencies, secrets (.env) or VCS data. PowerShell 5+; works from any directory.
$ErrorActionPreference = 'Stop'

$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$outName = 'shyn-submission.zip'
$out = Join-Path $root $outName
if (Test-Path $out) { Remove-Item $out -Force }

$excludedDirs = @('node_modules', 'target', 'dist', '.git', 'test-results', 'playwright-report')

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$files = Get-ChildItem -Path $root -Recurse -File -Force | Where-Object {
    $rel = $_.FullName.Substring($root.Length).TrimStart('\', '/') -replace '\\', '/'
    $segments = $rel -split '/'
    $dirs = $segments[0..($segments.Count - 2)]
    -not (
        ($segments.Count -gt 1 -and ($dirs | Where-Object { $excludedDirs -contains $_ })) -or
        $rel -like 'backend/data/*' -or
        $_.Name -eq '.env' -or
        $rel -eq $outName
    )
}

$zip = [System.IO.Compression.ZipFile]::Open($out, [System.IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($f in $files) {
        $entryName = $f.FullName.Substring($root.Length).TrimStart('\', '/') -replace '\\', '/'
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
            $zip, $f.FullName, $entryName, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
    }
} finally {
    $zip.Dispose()
}

Write-Host "Created $out ($($files.Count) files)"
