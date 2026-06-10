#!/bin/bash
# ============================================================
# generate-icons.sh
# Gera todos os ícones necessários para Mac e Windows
# a partir de um PNG de alta resolução (1024x1024 recomendado)
#
# Uso:
#   chmod +x generate-icons.sh
#   ./generate-icons.sh logo.png
# ============================================================

LOGO=$1
ICONS_DIR="src-tauri/icons"

if [ -z "$LOGO" ]; then
  echo "Uso: ./generate-icons.sh <caminho-para-logo.png>"
  echo "Exemplo: ./generate-icons.sh ~/Downloads/command-center-logo.png"
  exit 1
fi

if ! command -v convert &> /dev/null; then
  echo "ImageMagick não encontrado. Instale com:"
  echo "  Mac: brew install imagemagick"
  echo "  Ubuntu: sudo apt install imagemagick"
  exit 1
fi

mkdir -p "$ICONS_DIR"

echo "Gerando ícones PNG..."
convert "$LOGO" -resize 32x32   "$ICONS_DIR/32x32.png"
convert "$LOGO" -resize 128x128 "$ICONS_DIR/128x128.png"
convert "$LOGO" -resize 256x256 "$ICONS_DIR/128x128@2x.png"
convert "$LOGO" -resize 512x512 "$ICONS_DIR/icon.png"

echo "Gerando icon.ico (Windows)..."
convert "$LOGO" -define icon:auto-resize=256,128,96,64,48,32,16 "$ICONS_DIR/icon.ico"

echo "Gerando icon.icns (macOS)..."
if command -v iconutil &> /dev/null; then
  # macOS nativo com iconutil
  ICONSET="$ICONS_DIR/icon.iconset"
  mkdir -p "$ICONSET"
  convert "$LOGO" -resize 16x16    "$ICONSET/icon_16x16.png"
  convert "$LOGO" -resize 32x32    "$ICONSET/icon_16x16@2x.png"
  convert "$LOGO" -resize 32x32    "$ICONSET/icon_32x32.png"
  convert "$LOGO" -resize 64x64    "$ICONSET/icon_32x32@2x.png"
  convert "$LOGO" -resize 128x128  "$ICONSET/icon_128x128.png"
  convert "$LOGO" -resize 256x256  "$ICONSET/icon_128x128@2x.png"
  convert "$LOGO" -resize 256x256  "$ICONSET/icon_256x256.png"
  convert "$LOGO" -resize 512x512  "$ICONSET/icon_256x256@2x.png"
  convert "$LOGO" -resize 512x512  "$ICONSET/icon_512x512.png"
  convert "$LOGO" -resize 1024x1024 "$ICONSET/icon_512x512@2x.png"
  iconutil -c icns "$ICONSET" -o "$ICONS_DIR/icon.icns"
  rm -rf "$ICONSET"
  echo "icon.icns gerado com iconutil"
else
  # Fallback via ImageMagick
  convert "$LOGO" -resize 1024x1024 "$ICONS_DIR/icon.icns"
  echo "icon.icns gerado via ImageMagick (fallback)"
fi

echo ""
echo "✅ Ícones gerados em $ICONS_DIR:"
ls -la "$ICONS_DIR"
