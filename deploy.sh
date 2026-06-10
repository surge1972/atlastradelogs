#!/bin/bash
# SurgeOS Deploy Script
# Always deploys to the correct server: 207.148.9.130
set -e

REMOTE="root@207.148.9.130"
REMOTE_DIR="/var/www/surgetradeai.surgechain.io"

echo "=== SurgeOS Deploy ==="

# Step 1: TypeScript check
echo "[1/4] Type checking..."
npx tsc --noEmit
echo "  ✓ No type errors"

# Step 2: Build
echo "[2/4] Building..."
npx vite build 2>&1 | tail -5
echo "  ✓ Build complete"

# Step 3: Verify build output
JS_FILE=$(ls dist/assets/*.js 2>/dev/null | head -1)
CSS_FILE=$(ls dist/assets/*.css 2>/dev/null | head -1)
if [ -z "$JS_FILE" ] || [ -z "$CSS_FILE" ]; then
  echo "  ✗ ERROR: Build output missing JS or CSS"
  exit 1
fi
echo "  JS:  $JS_FILE"
echo "  CSS: $CSS_FILE"

# Step 4: Deploy to 207.148.9.130
echo "[3/4] Deploying to $REMOTE..."
scp -o StrictHostKeyChecking=no dist/index.html "$REMOTE:$REMOTE_DIR/index.html"
scp -o StrictHostKeyChecking=no dist/assets/* "$REMOTE:$REMOTE_DIR/assets/"
echo "  ✓ Files copied"

# Step 5: Verify on origin
echo "[4/4] Verifying..."
JS_NAME=$(basename "$JS_FILE")
ORIGIN_CHECK=$(ssh "$REMOTE" "ls -la $REMOTE_DIR/assets/$JS_NAME 2>/dev/null && echo OK")
if echo "$ORIGIN_CHECK" | grep -q "OK"; then
  echo "  ✓ Verified on origin server"
else
  echo "  ✗ ERROR: File not found on origin!"
  exit 1
fi

echo ""
echo "=== DEPLOYED ==="
echo "Site: https://surgetradeai.surgechain.io"
echo "Hard refresh (Ctrl+Shift+R) to see changes"
