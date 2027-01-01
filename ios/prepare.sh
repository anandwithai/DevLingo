#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
assets=App/Assets.xcassets
icons=$assets/AppIcon.appiconset
mkdir -p "$icons"
echo '{"info":{"version":1,"author":"xcode"}}' > "$assets/Contents.json"
echo '{"images":[{"filename":"icon.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"version":1,"author":"xcode"}}' > "$icons/Contents.json"
sips -z 1024 1024 ../dist/devlingo-512.png --out "$icons/icon.png"
xcodegen generate
