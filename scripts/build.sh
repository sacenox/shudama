#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p web
cd game
blood build shudama --release --opt 3 --lto full --emit cdylib --target wasm32-unknown-unknown -o ../web/shudama.wasm
chmod 644 ../web/shudama.wasm
