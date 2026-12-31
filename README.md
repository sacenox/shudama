# Shudama (朱玉)

> *"Crimson Marble / Vermilion Orb"* — a 3D origami & sealing-wax rolling-marble physics platformer built with **Blood** (`wasm32`) and **[Gota](https://github.com/sacenox/gota)**.

![Shudama — Rubric Fold Concept](docs/concepts/01-gameplay.jpg)

## Overview

**Shudama** pairs tactile **Rubric Fold** visuals—folded bone-cream cotton paper tracks floating above sunlit slate-cream clouds, brushed sumi-ink borders, and a glossy arterial-red sealing-wax marble—with tight, deterministic 120 Hz rolling-marble physics modeled on the MIT-licensed [`Vanilagy/MarbleBlast`](https://github.com/Vanilagy/MarbleBlast) behavioral oracle.

- **Pure Blood Runtime (`game/`):** Deterministic 120 Hz fixed-timestep simulation, camera, VFX emission, and diegetic paper-slip HUD compiled to a compact LTO WebAssembly binary (`caps: []`).
- **Engine-First Architecture ([Gota](https://github.com/sacenox/gota)):** Consumes `gota.*` packages and the zero-dependency WebGL2 + Web Audio browser shell; new reusable engine capabilities (`gota.physics`, `gota.vfx`, `gota.input`, velocity-pitched audio) live upstream in `sacenox/gota`.
- **Zero DOM Gameplay UI:** Every counter slip, stamped `READY · SET · GO!` hanko, brushstroke speed bar, Origami Course Select Desk, and Course Complete Medal Slip renders inside WebGL2 via Blood render commands and SDF typography.

## Quickstart

Requirements:
- Blood toolchain (`blood` with `wasm32-unknown-unknown` target)
- `caddy` (used by `scripts/serve.sh`, or any static file server pointing at `web/`)

Run headless Blood tests:

```sh
cd game && blood test
```

Build the release WebAssembly module and start the local server:

```sh
./scripts/build.sh && ./scripts/serve.sh
```

Open `http://127.0.0.1:4191` in a WebGL2-capable browser (pass a custom port as `./scripts/serve.sh <port>`).

## Concept Plates & Art Bible

- [`docs/concepts/style.txt`](docs/concepts/style.txt) — Strict Rubric Fold palette, material, and origami sculpting rules
- [`docs/concepts/01-gameplay.jpg`](docs/concepts/01-gameplay.jpg) — Primary gameplay view, folded track ribbon, vertical loop, torii finish gate, and paper-slip HUD
- [`docs/concepts/02-props-powerups.jpg`](docs/concepts/02-props-powerups.jpg) — Modular origami track kit, hero wax marble, collectibles, surfaces, powerups, and hazards
- [`docs/concepts/03-hud-menus.jpg`](docs/concepts/03-hud-menus.jpg) — Gameplay HUD detail, stamped hanko banners, Origami Course Select Desk, and Course Complete Medal Slip

## Milestone Roadmap

1. **M0 — Foundation (Complete):** Repository scaffold, locked Rubric Fold art bible and concept plates, pinned `gota.math` (`v0.2.0`), passing `blood test`, and release `wasm32` build script.
2. **M1 — Physics Core (`gota.physics`):** Upstream 120 Hz sphere-vs-triangle-mesh solver, gravity-flip basis, surface friction/restitution, and `Vanilagy/MarbleBlast` oracle test parity.
3. **M2 — Vertical Slice (`01 First Fold`):** Synced `gota/web` shell, Baku-authored origami track kit + sealing-wax marble with baked >= 512px fold-crease AO/grain PBR maps, orbit-follow camera, paper-slip HUD, and live Chromium visual + GPU benchmark gates.
4. **M3 — Powerups, Hazards & Velocity Audio:** Gyrocopter crane, Super Jump spring, Super Speed ink flare, Shock Absorber wax ring, Hanko gravity-flip seals, Time-Fold hourglasses, ink-slick ice, origami urchin bombs, `gota.vfx` ink/confetti particles, and velocity-pitched rolling Web Audio.
5. **M4 — Course Desk, Ghosts & Polish:** Full course progression (`01 First Fold`, `02 Ink Slalom`, `03 Gravity Loop`, `04 Crimson Spire`, and beyond), Origami Course Select Desk, gold/crimson wax Medal Slips, ghost replays, and 60 FPS @ 1080p verification.

## License

MIT — see [LICENSE](LICENSE).
