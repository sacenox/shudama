# Shudama (朱玉)

> *"Crimson Marble / Vermilion Orb"* — a 3D origami & sealing-wax rolling-marble physics platformer built with **Blood** (`wasm32`) and **[Gota](https://github.com/sacenox/gota)**.

**Play Live:** [https://shudama.xonecas.io](https://shudama.xonecas.io)

![Shudama — Rubric Fold Concept](docs/concepts/01-gameplay.jpg)

## Overview

**Shudama** pairs tactile **Rubric Fold** visuals—folded bone-cream cotton paper tracks floating above sunlit slate-cream clouds, brushed sumi-ink borders, and a glossy arterial-red sealing-wax marble—with tight, deterministic 120 Hz rolling-marble physics modeled on the MIT-licensed [`Vanilagy/MarbleBlast`](https://github.com/Vanilagy/MarbleBlast) behavioral oracle.

- **Pure Blood Runtime (`game/`):** Deterministic 120 Hz fixed-timestep simulation, camera, VFX emission, and diegetic paper-slip HUD compiled to a compact LTO WebAssembly binary (`caps: []`).
- **Engine-First Architecture ([Gota](https://github.com/sacenox/gota) `v0.4.0`):** Consumes pinned `gota.*` packages and the zero-dependency WebGL2 + Web Audio browser shell; new reusable engine capabilities (`gota.physics`, `gota.vfx`, `gota.input`, textured UI sprites, rotated SDF text, and velocity-pitched audio) live upstream in `sacenox/gota`.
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

## Courses & Features

- **8 Handcrafted Origami Courses:** `01 FIRST FOLD`, `02 INK SLALOM`, `03 GRAVITY LOOP`, `04 WET CALLIGRAPHY`, `05 TEAR ALONG THE FOLD`, `06 URCHIN GAUNTLET`, `07 CRIMSON SPIRE`, and `08 ORIGAMI CATHEDRAL`.
- **5 Powerups & Hazards:** Origami Crane (Gyrocopter glide), Paper Spring (Super Jump), Super Speed ink flare, Shock Absorber wax ring, Time-Fold Hourglass (`-5s` clock pause), Hanko gravity-flip seals, wet sumi-ink slicks, hinged paper trapdoors, moving cardstock platforms, and spiky kusudama mines.
- **20 Hz Personal-Best Ghost Replays & Medals:** Automatic local persistence for best times, Gold & Crimson Wax Seals, and toggleable PB ghost marble racing.
- **Pure-Blood Audio & Artisanal Rubric Fold Art:** 23 sculpted Rubric Fold GLBs with baked fold-crease AO/grain PBR textures, 4 artisanal RGBA GPU atlases (`ui-atlas.png`, `course-cards.png`, `desk-wood.png`, `vfx-atlas.png`) for deckled washi paper slips, hinoki desk, hand-inked architectural course sketches, and surface-aligned dry-brush sumi-ink VFX, plus 20 synthesized 22050 Hz WAV cues (including velocity-pitched rolling and ink-sliding loops).

## Controls

| Action | Input |
|---|---|
| Roll marble | `W A S D` / Arrow keys / Left stick |
| Camera orbit | Mouse (Pointer Lock on click) / Right stick |
| Jump | `Space` / South gamepad button |
| Use powerup | `E` / `Left Click` / West gamepad button |
| Toggle PB ghost | `G` |
| Quick restart | `R` |
| Mute audio | `M` |
| Course Select Desk | `Esc` (or `1`–`8` direct course jump) |

## Concept Plates & Art Bible

- [`docs/concepts/style.txt`](docs/concepts/style.txt) — Strict Rubric Fold palette, material, and origami sculpting rules
- [`docs/concepts/01-gameplay.jpg`](docs/concepts/01-gameplay.jpg) — Primary gameplay view, folded track ribbon, vertical loop, torii finish gate, and paper-slip HUD
- [`docs/concepts/02-props-powerups.jpg`](docs/concepts/02-props-powerups.jpg) — Modular origami track kit, hero wax marble, collectibles, surfaces, powerups, and hazards
- [`docs/concepts/03-hud-menus.jpg`](docs/concepts/03-hud-menus.jpg) — Gameplay HUD detail, stamped hanko banners, Origami Course Select Desk, and Course Complete Medal Slip

## License

MIT — see [LICENSE](LICENSE).
