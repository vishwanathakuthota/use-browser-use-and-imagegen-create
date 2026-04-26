# Isometric Park Builder

Interactive isometric theme park simulation game built for the browser.

## What It Includes

- Isometric world rendering with camera pan and zoom
- Build/remove paths, rides, food stalls, scenery, and service buildings
- Guest simulation with movement, needs, queueing, and ride cycles
- Park management systems: money, cleanliness, happiness, reputation, and daily stats
- Playable UI with tool palette, inspection panel, and monitoring dashboard
- Scripted build buttons (`Build Starter`, `Expand Park`) for quick testing rounds

## Run Locally

From this project directory:

```bash
python3 -m http.server 4173
```

Then open:

`http://127.0.0.1:4173`

## Controls

- `WASD`: move camera
- Mouse wheel: zoom
- Middle mouse drag: pan camera
- Left click: place using selected tool
- Right click: inspect tile/object
- `Space`: pause/resume

## Core Gameplay Loop

1. Build paths and connect attractions.
2. Place rides and guest services.
3. Guests enter, move through the park, queue for rides, and spend money.
4. Monitor happiness, cleanliness, and queue pressure.
5. Expand layout and rebalance to grow reputation and throughput.

## Files

- `index.html` - app shell and UI layout
- `styles.css` - interface styling and responsive behavior
- `game.js` - simulation, rendering, input, and systems
- `IMAGEGEN_ASSET_PROMPTS.md` - prompt pack for generating cohesive art assets

## Imagegen Asset Workflow

The game currently uses procedural placeholder sprites generated in `game.js`.

A production prompt pack is provided in:

`IMAGEGEN_ASSET_PROMPTS.md`

Use it with the Codex imagegen skill (or CLI fallback) to generate polished isometric assets and swap them into the renderer.

