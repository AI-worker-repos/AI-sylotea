#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
ZIP_NAME="sylotea-cpanel-deploy.zip"
ZIP_PATH="$ROOT_DIR/$ZIP_NAME"
STANDALONE_PATH="$ROOT_DIR/.next/standalone"
STATIC_PATH="$ROOT_DIR/.next/static"
FONTS_PATH="$ROOT_DIR/public/fonts"

cd "$ROOT_DIR"
echo "Building the standalone production app..."
if ! npm run build; then
  echo "Production build failed; no deployment ZIP was created." >&2
  exit 1
fi

if [[ ! -f "$STANDALONE_PATH/server.js" ]]; then
  echo "Standalone server.js was not generated at '$STANDALONE_PATH'. Check next.config.ts for output: standalone." >&2
  exit 1
fi
if [[ ! -f "$STANDALONE_PATH/package.json" ]]; then
  echo "Standalone package.json was not generated at '$STANDALONE_PATH'." >&2
  exit 1
fi
if [[ ! -d "$STATIC_PATH" ]]; then
  echo "Next.js static assets were not found at '$STATIC_PATH'." >&2
  exit 1
fi
for font in NotoSans-Regular.ttf NotoSans-Bold.ttf; do
  if [[ ! -f "$FONTS_PATH/$font" ]]; then
    echo "Required invoice font was not found at '$FONTS_PATH/$font'." >&2
    exit 1
  fi
done
if ! command -v python3 >/dev/null 2>&1; then
  echo "Python 3 is required to create and verify the deployment ZIP." >&2
  exit 1
fi

echo "Excluding public assets from standalone output..."
# Storefront images are hosted on img.sylotea.com; no public assets are needed.
if [[ -e "$STANDALONE_PATH/public" || -L "$STANDALONE_PATH/public" ]]; then
  rm -rf -- "$STANDALONE_PATH/public"
fi

echo "Adding invoice fonts to standalone output..."
mkdir -p "$STANDALONE_PATH/fonts"
cp -f -- "$FONTS_PATH/NotoSans-Regular.ttf" "$FONTS_PATH/NotoSans-Bold.ttf" "$STANDALONE_PATH/fonts/"

echo "Adding Next.js static assets to standalone output..."
mkdir -p "$STANDALONE_PATH/.next"
cp -a "$STATIC_PATH" "$STANDALONE_PATH/.next/"

if [[ ! -d "$STANDALONE_PATH/.next/static" ]]; then
  echo "Next.js static assets were not copied into standalone output." >&2
  exit 1
fi

# Turbopack external packages are stored as hashed symlinks under
# .next/node_modules/@react-pdf/renderer-<hash> -> real node_modules path.
# cPanel unzip often drops Unix symlinks, which then fails at runtime with:
#   Cannot find package '@react-pdf/renderer-<hash>'
# Materialize every symlink into a real copy before zipping.
echo "Materializing symlinks for cPanel-safe ZIP..."
mapfile -d '' SYMLINKS < <(find "$STANDALONE_PATH" -type l -print0)
for link in "${SYMLINKS[@]}"; do
  [[ -z "$link" ]] && continue
  if ! target="$(readlink -f -- "$link")"; then
    echo "Broken symlink (readlink failed): $link" >&2
    exit 1
  fi
  if [[ ! -e "$target" ]]; then
    echo "Broken symlink: $link -> $(readlink -- "$link")" >&2
    exit 1
  fi
  rm -f -- "$link"
  cp -a -- "$target" "$link"
done

python3 - "$STANDALONE_PATH" "$ZIP_PATH" "$ZIP_NAME" <<'PY'
import os
import sys
import zipfile

standalone_path, zip_path, zip_name = sys.argv[1:]

print("Creating deployment ZIP...")
with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
    for current_dir, directories, filenames in os.walk(standalone_path):
        relative_dir = os.path.relpath(current_dir, standalone_path).replace(os.sep, "/")
        directories[:] = [
            directory
            for directory in directories
            if not (
                relative_dir == ".next" and directory == "cache"
                or relative_dir == "." and directory == "public"
            )
        ]

        for filename in filenames:
            file_path = os.path.join(current_dir, filename)
            relative_path = os.path.relpath(file_path, standalone_path).replace(os.sep, "/")
            if relative_path.startswith(".next/cache/") or relative_path.startswith("public/"):
                continue
            # Follow any remaining links and store real file bytes (never symlink entries).
            archive.write(os.path.realpath(file_path), relative_path)

if os.path.getsize(zip_path) == 0:
    raise SystemExit("The deployment ZIP is empty.")

with zipfile.ZipFile(zip_path, "r") as archive:
    names = archive.namelist()
    bundled_public_files = [name for name in names if name.startswith("public/")]
    if bundled_public_files:
        sample = ", ".join(bundled_public_files[:5])
        raise SystemExit(f"Deployment ZIP still contains public files ({len(bundled_public_files)}): {sample}")

    required_fonts = (
        "fonts/NotoSans-Regular.ttf",
        "fonts/NotoSans-Bold.ttf",
    )
    for required in required_fonts:
        if required not in names:
            raise SystemExit(f"Deployment ZIP is missing required file: {required}")

    hashed_react_pdf = [
        name
        for name in names
        if name.startswith(".next/node_modules/@react-pdf/renderer-")
        and name.endswith("/package.json")
    ]
    if not hashed_react_pdf:
        raise SystemExit(
            "Deployment ZIP is missing Turbopack hashed @react-pdf/renderer package under "
            ".next/node_modules/@react-pdf/renderer-<hash>/ — invoice PDF will fail on cPanel."
        )

size = os.path.getsize(zip_path)
print()
print(f"Zip created: {zip_name}")
print(f"Size: {size / (1024 * 1024):.2f} MB")
print(f"Verified hashed react-pdf package: {hashed_react_pdf[0]}")
PY
