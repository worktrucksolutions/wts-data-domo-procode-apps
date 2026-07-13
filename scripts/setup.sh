#!/usr/bin/env bash
# Domo Pro Code Apps — environment setup (macOS/Linux)
# Run from repository root: ./scripts/setup.sh

set -e

echo ""
echo "=== Domo Pro Code Workspace Setup ==="
echo ""

if command -v node >/dev/null 2>&1; then
  echo "[OK] Node.js $(node --version)"
else
  echo "[!!] Node.js not found. Install Node 18+ from https://nodejs.org/"
  exit 1
fi

if command -v domo >/dev/null 2>&1; then
  echo "[OK] Domo CLI $(domo --version 2>&1)"
else
  echo "[--] Domo CLI not installed."
  echo "     Run: npm install -g ryuu"
fi

if [ ! -f .env ] && [ -f .env.example ]; then
  cp .env.example .env
  echo "[OK] Created .env from .env.example — add your Domo credentials"
elif [ -f .env ]; then
  echo "[OK] .env exists"
fi

if [ ! -f .vscode/settings.json ] && [ -f .vscode/settings.json.example ]; then
  cp .vscode/settings.json.example .vscode/settings.json
  echo "[OK] Created .vscode/settings.json"
fi

echo ""
echo "Next steps:"
echo "  1. Edit .env with DOMO_INSTANCE and DOMO_DEVELOPER_TOKEN"
echo "  2. domo login   (or domo token + domo login)"
echo "  3. domo init apps/my-app"
echo "  4. Restart Cursor to load MCP — see docs/DOMO-MCP.md"
echo ""
