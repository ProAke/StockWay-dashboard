#!/usr/bin/env bash
# ── Deploy StockWay ขึ้น VPS (PM2) ────────────────────────────
# ใช้บนเซิร์ฟเวอร์:  bash deploy/deploy.sh
# ครั้งแรกต้องติดตั้ง PM2 ก่อน:  npm i -g pm2
set -euo pipefail

APP_DIR="${APP_DIR:-/var/www/appstock.uarea.in}"
APP_URL="${APP_URL:-https://appstock.uarea.in}"

cd "$APP_DIR"

echo "→ git pull"
git pull --ff-only

echo "→ npm ci"
npm ci --legacy-peer-deps

echo "→ build"
npm run build

echo "→ restart (PM2)"
export NUXT_PUBLIC_PUBLIC_APP_URL="$APP_URL"
if pm2 describe stockway >/dev/null 2>&1; then
  pm2 restart stockway --update-env
else
  pm2 start npm --name stockway -- start
fi
pm2 save

echo "✓ เสร็จ — ทดสอบ: curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/"
