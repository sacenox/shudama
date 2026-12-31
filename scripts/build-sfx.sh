#!/bin/sh
set -eu
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
(cd "$ROOT/tools/sfx_gen" && blood run)
chmod 644 "$ROOT"/web/audio/*.wav
