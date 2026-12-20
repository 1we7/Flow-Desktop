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

# Add the Liquid Glass tab bar and rebuild the project file.
mkdir -p "$APPLE/Sources"
cp ios/FlowTabBar.swift "$APPLE/Sources/FlowTabBar.swift"
ruby scripts/ios/patch_project.rb "$APPLE/project.yml"
(cd "$APPLE" && xcodegen generate)
