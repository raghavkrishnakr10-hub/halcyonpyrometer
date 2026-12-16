# G0687 — HALCYON PYROMETER

**Genre:** 2D Space Puzzle / Arcade / Atmospheric Sci-Fi  
**Subtitle:** *"Synchronize the stars. Preserve the light."*  
**Tech Stack:** HTML5 Canvas, CSS3, Vanilla JavaScript, Procedural Web Audio API (zero external assets or frameworks)

## Overview
Pilot an amphibious celestial pyrometer rig across five animated cosmic tidepool sectors. Match the colors and symbols of two energy nodes (**Cyan ◆**, **Violet ▲**, **Gold ●**) to each target kiln requirement, fire energy transfers to stabilize fragile stellar cores, manage **Battery A & B** during dashes, and outmaneuver **moving moon-tide eddies**, **energy surges**, and **eclipse waves**.

## Controls
- **WASD / Arrow Keys:** Move pyrometer rig
- **Left Click:** Select a pyrometer node to cycle its color, or click a kiln to select & transfer
- **E:** Activate / confirm energy transfer to the selected kiln
- **Shift / Space:** High-speed dash (consumes Battery A / B)
- **C:** Emergency core stabilization vent (Levels 3–5)
- **Esc:** Pause / Resume
- **R:** Restart current level (with confirmation)
- **M:** Toggle sound mute
- **Mobile / Touch:** Built-in virtual joystick and action buttons (`AUTO` / `ON` / `OFF` in Settings)

## Five Playable Levels
1. **Level 1 — Sheltered Cove (Easy):** Interactive tutorial, two-node pyrometer, single kiln zone, calm starlit tidepool.
2. **Level 2 — Moon-Tide Circuit (Easy–Medium):** Two kiln zones, dual-battery dash conservation, moving receding moon-tide eddies with route warnings.
3. **Level 3 — Nebula Furnace (Medium):** Three kiln zones, three filament colors, rotating hazard fields, emergency vents, and **energy surge color reversals**.
4. **Level 4 — The Eclipse Tideline (Hard):** Four kiln zones, recharge stations, eclipse darkness pulses, and **eclipse route-disabling waves**.
5. **Level 5 — Halcyon Ascension (Expert / Final Boss):** Four-phase boss encounter centered on the Master Pyrometer and four Zenith kilns leading to **HALCYON RESTORED**.

## Running Locally
Open [index.html](index.html) directly in any modern desktop or mobile browser, or serve the folder with any static server:

```bash
python -m http.server 8000
```
Then visit `http://localhost:8000`.
