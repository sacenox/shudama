# Shudama (朱玉)

A 3D origami and sealing-wax marble platformer built in Blood (`wasm32-unknown-unknown` and native Linux GLES 3.0) on [Gota](https://github.com/sacenox/gota) `v0.8.4`.

**Play live:** [https://shudama.xonecas.io](https://shudama.xonecas.io)

![Shudama gameplay on course 01 First Fold](assets/gameplay-first-fold.png)

![Shudama Origami Course Select Desk](assets/gameplay-course-desk.png)

Roll a red sealing-wax marble across folded cotton-paper courses suspended above sunlit clouds. The simulation runs at a fixed 120 Hz tick modeled on the MIT-licensed [Vanilagy/MarbleBlast](https://github.com/Vanilagy/MarbleBlast) physics rules. All gameplay logic, camera control, VFX emission, audio triggers, and HUD layout compile from pure Blood (`caps: []`) into both a 378 KB WebAssembly module (WebGL2) and a native Linux Wayland, X11, and headless GLES 3.0 binary (`build/shudama-native`).

## Run locally

Requirements: `blood` (`0.0.29+` with the `wasm32-unknown-unknown` target for web builds), `caddy` (or any static file server for `web/`), and a WebGL2 browser or Linux GLES 3.0 driver (Wayland, X11, or headless EGL).

Run headless physics, simulation, and native host tests:

```sh
blood test shudama && blood test shudama_native
```

### Web (WASM + WebGL2)

Build `web/shudama.wasm` and start the local server:

```sh
./scripts/build.sh && ./scripts/serve.sh
```

Open `http://127.0.0.1:4191` (pass a custom port as `./scripts/serve.sh <port>`).

### Native Linux (Wayland, X11, Headless GLES 3.0)

Build `build/shudama-native` (links only `libc.so.6` and `ld-linux`; windowing, EGL/GLES 3.0, and PulseAudio/ALSA load dynamically at runtime):

```sh
./scripts/build-native.sh
./build/shudama-native
```

Records and 20 Hz PB ghosts persist under `$XDG_STATE_HOME/shudama/` (`~/.local/state/shudama/`).

Common flags:

```sh
./build/shudama-native --display auto|wayland|x11|headless --audio auto|pulse|alsa|null
./build/shudama-native --course 1 --width 1920 --height 1080 --vsync
./build/shudama-native --display headless --audio null --shot first-fold --width 1920 --height 1080 --frames 3 --dump-png build/native-shudama-first-fold.png
```

## Courses and features

- 8 courses: `01 FIRST FOLD`, `02 INK SLALOM`, `03 GRAVITY LOOP`, `04 WET CALLIGRAPHY`, `05 TEAR ALONG THE FOLD`, `06 URCHIN GAUNTLET`, `07 CRIMSON SPIRE`, and `08 ORIGAMI CATHEDRAL`.
- 4 held powerups (Origami Crane glide, Paper Spring super jump, Super Speed ink flare, Shock Absorber shield) plus Time-Fold Hourglass pickups (`-5s` clock pause).
- Hazards and surfaces: hanko gravity-flip seals, wet sumi-ink slicks, hinged paper trapdoors, moving cardstock platforms, bumpers, boost pads, and spiky kusudama mines.
- 20 Hz personal-best ghost replays, best times, and Gold and Crimson Wax Seals persisted in `localStorage`.
- 23 GLB meshes (`web/models/`), 4 RGBA atlases (`ui-atlas.png`, `course-cards.png`, `desk-wood.png`, `vfx-atlas.png`) plus an SDF font atlas (`font-sdf.png`), and 20 synthesized 22050 Hz WAV cues (`web/audio/`), including velocity-pitched rolling and ink-sliding loops.

## Controls

| Action | Input |
| --- | --- |
| Roll marble | `W A S D` / Arrow keys / Left stick |
| Camera orbit | Mouse (Pointer Lock on click) / Right stick |
| Jump | `Space` / South gamepad button |
| Use powerup | `E` / Left click / West gamepad button |
| Toggle PB ghost | `G` |
| Quick restart | `R` |
| Mute audio | `M` |
| Course Select Desk | `Esc` (or `1`–`8` direct course jump) |

## Layout

- `game/`: Pure Blood (`caps: []`) simulation, 120 Hz physics, courses, ghost playback, camera, and HUD/scene emitters on [Gota](https://github.com/sacenox/gota) `v0.8.4`.
- `native/`: Native Linux GLES 3.0 host (`shudama_native`) running `shudama.State` in-process over Wayland, X11, or headless EGL with PulseAudio/ALSA/null audio and XDG persistence, plus vendored `gota` `v0.8.4` FFI packages under `native/vendor/gota/`.
- `web/`: Thin zero-dependency WebGL2 and Web Audio shell synced from `sacenox/gota` `v0.8.4`, plus models, textures, and WAV audio.
- `art/` and `tools/`: Blood asset pipelines (Baku) for models, PBR bakes, SDF font, and WAV synthesis.
- `scripts/`: Build (`build.sh`, `build-native.sh`), local server (`serve.sh`), art/audio rebuilds, and headless Chromium screenshot capture (`shots.sh`).

<details>
<summary>Pre-production concept plates and art bible</summary>

- [`docs/concepts/style.txt`](docs/concepts/style.txt): Rubric Fold palette, materials, and origami geometry rules
- [`docs/concepts/01-gameplay.jpg`](docs/concepts/01-gameplay.jpg): Gameplay framing, folded track ribbon, vertical loop, torii gate, and paper-slip HUD
- [`docs/concepts/02-props-powerups.jpg`](docs/concepts/02-props-powerups.jpg): Modular origami track kit, marble, collectibles, surfaces, powerups, and hazards
- [`docs/concepts/03-hud-menus.jpg`](docs/concepts/03-hud-menus.jpg): HUD slips, hanko banners, Course Select Desk, and Course Complete Medal Slip

</details>

## License

MIT. See [LICENSE](LICENSE).
