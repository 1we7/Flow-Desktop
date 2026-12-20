#!/usr/bin/env bash
# Prepares the iOS project on a macOS machine (Codemagic). Run from anywhere.
set -euo pipefail
cd "$(dirname "$0")/../.."

# v1: no QuickJS "Movies & TV" extension host on iOS (its bundled C engine is a risk for the first builds).
sed -i '' 's/^default = \["media-ext"\]/default = []/' src-tauri/Cargo.toml
grep -n '^default' src-tauri/Cargo.toml

# Generate the Xcode project.
pnpm tauri ios init --ci

APPLE=src-tauri/gen/apple
test -d "$APPLE" || { echo "tauri ios init did not create $APPLE"; exit 1; }

# Ensure AppIcon.appiconset uses the official Flow Desktop iOS icons.
APPICON_DIR="$APPLE/Assets.xcassets/AppIcon.appiconset"
mkdir -p "$APPICON_DIR"
cp src-tauri/icons/ios/*.png "$APPICON_DIR/"
cat > "$APPICON_DIR/Contents.json" <<'EOF'
{
  "images": [
    { "filename": "AppIcon-20x20@2x.png", "idiom": "iphone", "scale": "2x", "size": "20x20" },
    { "filename": "AppIcon-20x20@3x.png", "idiom": "iphone", "scale": "3x", "size": "20x20" },
    { "filename": "AppIcon-29x29@2x.png", "idiom": "iphone", "scale": "2x", "size": "29x29" },
    { "filename": "AppIcon-29x29@3x.png", "idiom": "iphone", "scale": "3x", "size": "29x29" },
    { "filename": "AppIcon-40x40@2x.png", "idiom": "iphone", "scale": "2x", "size": "40x40" },
    { "filename": "AppIcon-40x40@3x.png", "idiom": "iphone", "scale": "3x", "size": "40x40" },
    { "filename": "AppIcon-60x60@2x.png", "idiom": "iphone", "scale": "2x", "size": "60x60" },
    { "filename": "AppIcon-60x60@3x.png", "idiom": "iphone", "scale": "3x", "size": "60x60" },
    { "filename": "AppIcon-20x20@1x.png", "idiom": "ipad", "scale": "1x", "size": "20x20" },
    { "filename": "AppIcon-20x20@2x-1.png", "idiom": "ipad", "scale": "2x", "size": "20x20" },
    { "filename": "AppIcon-29x29@1x.png", "idiom": "ipad", "scale": "1x", "size": "29x29" },
    { "filename": "AppIcon-29x29@2x-1.png", "idiom": "ipad", "scale": "2x", "size": "29x29" },
    { "filename": "AppIcon-40x40@1x.png", "idiom": "ipad", "scale": "1x", "size": "40x40" },
    { "filename": "AppIcon-40x40@2x-1.png", "idiom": "ipad", "scale": "2x", "size": "40x40" },
    { "filename": "AppIcon-76x76@1x.png", "idiom": "ipad", "scale": "1x", "size": "76x76" },
    { "filename": "AppIcon-76x76@2x.png", "idiom": "ipad", "scale": "2x", "size": "76x76" },
    { "filename": "AppIcon-83.5x83.5@2x.png", "idiom": "ipad", "scale": "2x", "size": "83.5x83.5" },
    { "filename": "AppIcon-512@2x.png", "idiom": "ios-marketing", "scale": "1x", "size": "1024x1024" }
  ],
  "info": { "author": "xcode", "version": 1 }
}
EOF

# Add the Liquid Glass tab bar and the native file bridge, then rebuild the project file.
mkdir -p "$APPLE/Sources"
cp ios/FlowTabBar.swift "$APPLE/Sources/FlowTabBar.swift"
cp ios/FlowFiles.swift "$APPLE/Sources/FlowFiles.swift"
ruby scripts/ios/patch_project.rb "$APPLE/project.yml"
(cd "$APPLE" && xcodegen generate)
