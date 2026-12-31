#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
for script in art/*/build.sh; do
  "$script"
done
count=0
total=0
for f in web/models/*.glb; do
  sz=$(wc -c < "$f")
  count=$((count + 1))
  total=$((total + sz))
  printf '  %-32s %7d bytes\n' "$f" "$sz"
done
echo "Exported ${count} GLB assets (${total} bytes total)."
