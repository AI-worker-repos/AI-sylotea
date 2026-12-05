# Builds a cPanel-ready standalone ZIP.
#
# IMPORTANT — storefront catalog (nav / footer / home categories):
# This script is usually run on a machine WITHOUT MySQL. If storefront
# pages are statically prerendered at build time, getActiveCategories()
# fails (ECONNREFUSED), .catch(() => []) bakes EMPTY categories into HTML,
# and that empty chrome gets shipped to production.
#
# Guard: (storefront)/layout.tsx must stay `export const dynamic = "force-dynamic"`
# so categories load from cPanel MySQL at request time. This script fails the
# ZIP if that contract is broken.

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

$zipName = "sylotea-cpanel-deploy.zip"
$zipPath = Join-Path $PSScriptRoot $zipName
$standalonePath = Join-Path $PSScriptRoot ".next\standalone"
$staticPath = Join-Path $PSScriptRoot ".next\static"
$fontsPath = Join-Path $PSScriptRoot "public\fonts"
$storefrontLayout = Join-Path $PSScriptRoot "src\app\(storefront)\layout.tsx"
$prerenderManifest = Join-Path $PSScriptRoot ".next\prerender-manifest.json"

# Routes that fetch categories for customer chrome — must NOT be prerendered
# without a live DB (see comment at top of this file).
$mustBeDynamicRoutes = @("/", "/about", "/shop", "/cart", "/contact")

Write-Host "Checking storefront layout is force-dynamic (avoids empty baked categories)..."
if (-not (Test-Path $storefrontLayout)) {
    throw "Missing storefront layout: $storefrontLayout"
}
$layoutSource = Get-Content -LiteralPath $storefrontLayout -Raw
if ($layoutSource -notmatch 'export\s+const\s+dynamic\s*=\s*["'']force-dynamic["'']') {
    throw @"
Storefront layout must declare: export const dynamic = `"force-dynamic`"
File: $storefrontLayout

Without this, `npm run build` on a machine without MySQL prerenders empty
nav/footer/home categories into the deploy ZIP.
"@
}

Write-Host "Building the standalone production app..."
Write-Host "(DB connection errors during build are OK — storefront is request-time dynamic.)"
npm run build
if ($LASTEXITCODE -ne 0) {
    throw "Production build failed; no deployment ZIP was created."
}

Write-Host "Verifying storefront routes were not statically prerendered..."
if (-not (Test-Path $prerenderManifest)) {
    throw "Missing build output: $prerenderManifest"
}
$prerender = Get-Content -LiteralPath $prerenderManifest -Raw | ConvertFrom-Json
$prerendered = @($prerender.routes.PSObject.Properties.Name)
$accidentallyStatic = @($mustBeDynamicRoutes | Where-Object { $prerendered -contains $_ })
if ($accidentallyStatic.Count -gt 0) {
    throw @"
Storefront routes were statically prerendered and may ship empty categories:
  $($accidentallyStatic -join ', ')

Keep ``export const dynamic = "force-dynamic"`` on src/app/(storefront)/layout.tsx
(and do not mark these pages force-static / ISR-only without a build-time DB).
"@
}
Write-Host "Storefront chrome routes are dynamic — OK."

if (-not (Test-Path (Join-Path $standalonePath "server.js"))) {
    throw "Standalone server.js was not generated at '$standalonePath'. Check next.config.ts for output: standalone."
}
if (-not (Test-Path (Join-Path $standalonePath "package.json"))) {
    throw "Standalone package.json was not generated at '$standalonePath'."
}
if (-not (Test-Path $staticPath)) {
    throw "Next.js static assets were not found at '$staticPath'."
}
foreach ($font in @("NotoSans-Regular.ttf", "NotoSans-Bold.ttf")) {
    if (-not (Test-Path (Join-Path $fontsPath $font))) {
        throw "Required invoice font was not found at '$(Join-Path $fontsPath $font)'."
    }
}

Write-Host "Excluding public assets from standalone output..."
# Storefront images are hosted on img.sylotea.com; no public assets are needed.
$standalonePublic = Join-Path $standalonePath "public"
if (Test-Path $standalonePublic) {
    Remove-Item -Path $standalonePublic -Recurse -Force
}

Write-Host "Adding invoice fonts to standalone output..."
$standaloneFonts = Join-Path $standalonePath "fonts"
New-Item -ItemType Directory -Path $standaloneFonts -Force | Out-Null
Copy-Item -Path (Join-Path $fontsPath "NotoSans-Regular.ttf"), (Join-Path $fontsPath "NotoSans-Bold.ttf") -Destination $standaloneFonts -Force

Write-Host "Adding Next.js static assets to standalone output..."
$standaloneNextPath = Join-Path $standalonePath ".next"
New-Item -ItemType Directory -Path $standaloneNextPath -Force | Out-Null
Copy-Item -Path $staticPath -Destination $standaloneNextPath -Recurse -Force

if (-not (Test-Path (Join-Path $standaloneNextPath "static"))) {
    throw "Next.js static assets were not copied into standalone output."
}

# Materialize symlinks so cPanel unzip (which often drops Unix links) still has
# Turbopack hashed packages like .next/node_modules/@react-pdf/renderer-<hash>.
Write-Host "Materializing symlinks for cPanel-safe ZIP..."
# Directory symlinks are DirectoryInfo (no .DirectoryName); use Split-Path for both.
$reparsePoints = @(Get-ChildItem -Path $standalonePath -Recurse -Force | Where-Object {
    $_.Attributes -band [System.IO.FileAttributes]::ReparsePoint
} | Sort-Object { $_.FullName.Length } -Descending)
foreach ($item in $reparsePoints) {
    $link = $item.FullName
    $parentDir = Split-Path -Parent $link
    $linkTarget = (Get-Item -LiteralPath $link -Force).Target
    if ($linkTarget -is [array]) {
        $linkTarget = $linkTarget[0]
    }
    if ([string]::IsNullOrWhiteSpace($linkTarget)) {
        throw "Symlink has no target: $link"
    }
    $target = [System.IO.Path]::GetFullPath((Join-Path $parentDir $linkTarget))
    if (-not (Test-Path -LiteralPath $target)) {
        throw "Broken symlink: $link -> $target"
    }
    # -Recurse avoids the interactive "Yes to All" confirm when removing
    # directory symlinks/junctions that PowerShell treats as containers.
    Remove-Item -LiteralPath $link -Force -Recurse
    Copy-Item -LiteralPath $target -Destination $link -Recurse -Force
}

Add-Type -AssemblyName System.IO.Compression.FileSystem
if (Test-Path $zipPath) {
    Remove-Item -Path $zipPath -Force
}

$zip = [System.IO.Compression.ZipFile]::Open($zipPath, "Create")
try {
    $files = Get-ChildItem -Path $standalonePath -Recurse -File -Force
    foreach ($file in $files) {
        $relativePath = $file.FullName.Substring($standalonePath.Length + 1)
        if ($relativePath -like ".next\cache\*" -or $relativePath -like ".next/cache/*") {
            continue
        }
        if ($relativePath -like "public\*" -or $relativePath -like "public/*") {
            continue
        }

        $entryName = $relativePath.Replace('\', '/')
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
            $zip,
            $file.FullName,
            $entryName,
            [System.IO.Compression.CompressionLevel]::Optimal
        ) | Out-Null
    }
}
finally {
    $zip.Dispose()
}

if ((Get-Item $zipPath).Length -eq 0) {
    throw "The deployment ZIP is empty."
}

$verify = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
try {
    $names = @($verify.Entries | ForEach-Object { $_.FullName })
    $bundledPublicFiles = @($verify.Entries | Where-Object {
        $_.FullName -match '(?i)^public/'
    })
    if ($bundledPublicFiles.Count -gt 0) {
        $sample = ($bundledPublicFiles | Select-Object -First 5 -ExpandProperty FullName) -join ", "
        throw "Deployment ZIP still contains public files ($($bundledPublicFiles.Count)): $sample"
    }
    foreach ($required in @(
        "fonts/NotoSans-Regular.ttf",
        "fonts/NotoSans-Bold.ttf"
    )) {
        if ($names -notcontains $required) {
            throw "Deployment ZIP is missing required file: $required"
        }
    }
    $hashedReactPdf = @($names | Where-Object {
        $_ -like ".next/node_modules/@react-pdf/renderer-*/package.json"
    })
    if ($hashedReactPdf.Count -eq 0) {
        throw "Deployment ZIP is missing Turbopack hashed @react-pdf/renderer package under .next/node_modules/@react-pdf/renderer-<hash>/"
    }
}
finally {
    $verify.Dispose()
}

$size = (Get-Item $zipPath).Length
Write-Host ""
Write-Host "Zip created: $zipName"
Write-Host "Size: $([math]::Round($size/1MB, 2)) MB"
