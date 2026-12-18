#!/bin/sh
# Stamp a new version so installed apps refresh themselves. Run before each publish.
cd "$(dirname "$0")" || exit 1
V=$(date -u +%Y%m%d%H%M%S)
sed -i "s/^const APP_VERSION = '[^']*';/const APP_VERSION = '$V';/" app.js
printf '{"v":"%s"}\n' "$V" > version.json
for f in index.html admin/index.html managers/index.html leaders/index.html attendance/index.html; do
  sed -i -E "s/(app\.css|i18n\.js|app\.js)(\?v=[0-9]+)?\"/\1?v=$V\"/g" "$f"
done
echo "version $V"
