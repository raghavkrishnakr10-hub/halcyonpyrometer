# G0687: Halcyon Pyrometer

**Genre / Category:** Space (Match-Driven Tidepool-Eddy Pyrometer)  
**Difficulty:** Medium  
**Tech Stack:** Pure HTML5 Canvas, CSS3, and Vanilla JavaScript (zero external frameworks or libraries)

## Overview
Operate amphibious tidepool-eddy pyrometer rigs across sheltered exo-moon cove tidepools. Match each filament node's outer color to its inner target ring and regulate kiln zones before fragile cores melt—all while managing a **dual-battery gauge** (`Cell A` + `Cell B`) that drains during high-speed dashes ahead of **receding moon-tide eddies** blocking the route.

## Controls
- **Move Skimmer:** `WASD` / `Arrow Keys` or `Left-Click` anywhere in the tidepool
- **Tune Filament Color:** `E` (next color) / `Q` (previous color) near a node, or `Left-Click` directly on a node
- **Vent Fragile Core:** Hold `F` inside a kiln zone to cool overheating cores
- **High-Speed Dash:** Hold `Shift`, `Space`, or `Right-Click` (drains Cell A, then Cell B)
- **Pause / Resume:** `P` or `Esc`
- **Instant Restart:** `R`

## 5-Level Campaign
1. **Level 1 — Sheltered Cove:** Introductory single-screen layout with two 2-node pyrometers and **no active receding moon-tide eddies**.
2. **Level 2 — Moon-Tide Crossing:** High-pressure finale combining multi-node pyrometer control, moving receding moon-tide eddies, and dual-battery dash timing.
3. **Level 3 — Eddy Confluence:** Counter-rotating moon-tide eddies across reef channels with three 3-node kilns.
4. **Level 4 — Kiln Surge Archipelago:** Four tidal island kilns featuring oscillating thermal surge waves.
5. **Level 5 — Halcyon Zenith Protocol:** Five kiln zones anchored by a 4-node Zenith Core amidst fast moon-tide eddies.

## Project Architecture
- `index.html` & `styles.css` — Single-screen canvas viewport, responsive HUD bar, and menu/win/lose overlays
- `js/config.js` & `js/state.js` — Game constants, filament palette, and deterministic state container
- `js/input.js` — Keyboard and mouse controller
- `js/entities/` — `player.js`, `buoy.js`, `pyrometer.js`, `eddy.js`
- `js/systems/` — `battery.js`, `thermal.js`, `matching.js`, `collision.js`, `particles.js`, `audio.js`
- `js/render/` — `background.js`, `pyrometers.js`, `eddies.js`, `entities.js`, `hud.js`
- `js/levels.js` & `js/main.js` — 5-level definitions and main `requestAnimationFrame` engine loop

## Running Locally
Open `index.html` directly in any modern browser (Chrome, Edge, Firefox), or serve the folder via a static HTTP server.
