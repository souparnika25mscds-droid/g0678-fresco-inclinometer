# G0678: FRESCO INCLINOMETER

A 2D HTML5 Canvas & JavaScript platformer-puzzle game set in a Renaissance-inspired cosmic observatory. Balance floating dome scaffolds, place golden counterweight orbs on inclinometer beams, and collect crystal payloads to awaken the Sanctuary Altar.

## Project Structure

```text
├── index.html          # Game shell, HUD, and menu/state overlays
├── style.css           # Responsive desktop layout & gold/purple/navy styling
├── game.js             # Core engine, physics, systems, levels, and Web Audio
├── assets/
│   ├── favicon.svg     # Browser tab icon
│   ├── emblem.svg      # Main menu Renaissance inclinometer emblem
│   └── crystal.svg     # HUD crystal payload icon
└── README.md           # Documentation
```

## Features

- **Renaissance Space Environment**: Deep navy and purple nebula sky, parallax twinkling stars, rotating celestial astrolabe rings, floating dome scaffolds, ancient columns, and plaster mosaic platforms.
- **Inclinometer & Fragile Crystal Physics**: Control a plaster-mosaic balance beam carrying a fragile crystal payload across steep cosmic switchbacks. Gravity (`g * sin(theta)`) slides the crystal along the beam; tipping off costs a life.
- **5 Distinct Playable Levels & Progression**:
  1. **LEVEL 1 – CALM SCAFFOLD** (*Tutorial*): Wide beam (`240px`), slow plaster (`18s`), gentle switchback, 1 scaffold.
  2. **LEVEL 2 – CRYSTAL BALANCE** (*Easy*): Narrower beam (`195px`), 2 scaffolds, faster plaster (`14s`), moving platforms, astrolabe hazard.
  3. **LEVEL 3 – RENAISSANCE SWITCHBACK** (*Medium*): Steep switchbacks, 3 timed adjustment nodes (`10s` each), moving platforms, astrolabe & pendulum hazards.
  4. **LEVEL 4 – FADING FRESCO** (*Hard*): Rapidly drying lime plaster (`9.5s`), moving adjustable scaffolds, narrow `170px` beam, `8.5s` adjustment limit, and **2 Lives**.
  5. **LEVEL 5 – GRAND DOME CHALLENGE** (*Master*): Multi-node inclinometer network with auxiliary balance beams, `160px` fragile beam, `8.5s` plaster, `7.5s` adjustment limit, moving obstacles, and **2 Lives**.
- **Unlock, Scoring & Settings System**:
  - Completing each level unlocks the next and persists progress & per-level best scores in `localStorage`.
  - Earn points for completing switchbacks (`+150`), keeping the crystal centered (`PERFECT BALANCE`), and finishing before plaster dries (`+120`); lose points on danger (`-25`) or life loss (`-100`).
  - Individual level completion screens with **Performance Rating (`S`–`C`)**, a dedicated **Grand Victory** screen after Level 5, and a **Settings** screen with sound/music toggles and confirmation-guarded progress reset.
- **Procedural Web Audio**: Background Renaissance-cosmic arpeggio music and SFX (clicks, crystal slide, warnings, scaffold confirm, level complete, game over, victory) that start only after user interaction.

## Controls

### Keyboard
- **Tilt Left / Right**: `A` / `←` and `D` / `→`
- **Adjust Scaffold Position**: `W` or `↑`
- **Confirm Adjustment / Reposition**: `Space`
- **Pause / Resume**: `P` or `Esc`
- **Restart Level**: `R`
- **Toggle Sound**: `M`

### Mouse
- **Click & Drag** on the balance control wheel or canvas to tilt the inclinometer beam smoothly.

## Running the Game

Open `index.html` directly in any modern desktop browser, or serve the folder locally:

```bash
python -m http.server 8080
```

Then visit `http://localhost:8080`.
