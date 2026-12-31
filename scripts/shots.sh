#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p build

PORT="${PORT:-4191}"
WIDTH="${WIDTH:-1280}"
HEIGHT="${HEIGHT:-720}"
BASE_URL="http://127.0.0.1:${PORT}"
AB_SESSION="shudama-shots$$"
SERVE_PID=""

if ! curl -sf "${BASE_URL}/" >/dev/null 2>&1; then
  caddy file-server --root web --listen "127.0.0.1:${PORT}" >/dev/null 2>&1 &
  SERVE_PID=$!
  i=0
  while [ "$i" -lt 40 ]; do
    if curl -sf "${BASE_URL}/" >/dev/null 2>&1; then
      break
    fi
    sleep 0.1
    i=$((i + 1))
  done
fi

tab() {
  timeout 35 agent-browser --session "$AB_SESSION" --args --use-angle=vulkan,--enable-features=Vulkan,--ignore-gpu-blocklist,--enable-gpu "$@"
}

cleanup() {
  tab close >/dev/null 2>&1 || true
  if [ -n "$SERVE_PID" ]; then
    kill "$SERVE_PID" 2>/dev/null || true
    wait "$SERVE_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

tab set viewport "$WIDTH" "$HEIGHT" >/dev/null

capture_shot() {
  shot_name="$1"
  out_file="build/v2-${shot_name}.png"
  tab open "${BASE_URL}/?shot=${shot_name}" >/dev/null
  tab eval "new Promise((resolve, reject) => {
    const deadline = performance.now() + 20000;
    function poll() {
      const prob = document.getElementById('problem');
      if (prob && prob.textContent && prob.textContent.trim()) {
        reject(new Error(prob.textContent.trim()));
        return;
      }
      const h = window.__gota;
      if (h && h.ready && h.assetsLoaded >= 23 && h.texturesLoaded >= 5) {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve('ready')));
        return;
      }
      if (performance.now() > deadline) {
        reject(new Error('Timed out waiting for __gota.ready'));
        return;
      }
      setTimeout(poll, 80);
    }
    poll();
  })" >/dev/null
  tab eval 'new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 180))))' >/dev/null
  tab screenshot "$out_file" >/dev/null
  echo "shot: $out_file"
  echo "  problem: $(tab eval 'document.getElementById("problem")?.textContent || "ok"')"
  echo "  assets: $(tab eval 'window.__gota?.assetsLoaded ?? 0')"
  echo "  textures: $(tab eval 'window.__gota?.texturesLoaded ?? 0')"
  echo "  webgl_error: $(tab eval 'document.getElementById("view")?.getContext("webgl2")?.getError()')"
  tab errors
}

if [ "$#" -gt 0 ]; then
  for name in "$@"; do
    capture_shot "$name"
  done
else
  capture_shot first-fold
  capture_shot countdown
  capture_shot hazards
  capture_shot gravity-loop
  capture_shot course-desk
  capture_shot medal-slip
fi
