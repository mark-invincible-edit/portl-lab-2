# PortalLab

**PortalLab** is an original first-person spatial puzzle adventure for desktop browsers and WebXR headsets. It combines linked blue/orange portals, momentum transfer, physics props, laser relays, security hazards and an original story about the facility supervisor MORROW. No Portal-series characters, dialogue, models, textures or audio are included.

## Run the game

This is a no-build, static ES-module project. Serve the folder over HTTP; do not open `index.html` directly as a `file://` URL.

### Local desktop

1. Unzip the project.
2. In the project folder run a static server, for example `python3 -m http.server 8000`.
3. Open `http://localhost:8000` in a current desktop browser. An internet connection is required for the pinned Three.js, Rapier and lil-gui modules in the import map.
4. Select **Launch Desktop**. Use the lobby terminal to start the campaign.

### GitHub Pages

1. Upload the complete `PortalLab/` folder to a repository, keeping its folder structure intact.
2. Enable GitHub Pages for the chosen branch and directory. `index.html` is subdirectory-safe and all local URLs are relative.
3. Open the published HTTPS page. The `.nojekyll` file is included.

The app needs a secure context for WebXR. GitHub Pages and localhost qualify; a plain HTTP LAN URL generally does not. A static HTTPS host is recommended for headset testing.

### Quest 2/3 and Immersive Web Emulator

Open the HTTPS page in the headset browser and select **Enter VR**. The project requests `immersive-vr` and optional local-floor, bounded-floor and hand-tracking features. For desktop emulator testing, use a browser and WebXR emulator that support immersive VR sessions, controller input sources and the `local-floor` reference space. The emulator and physical Quest hardware were not available for verification in this build.

## Controls

### Desktop

| Action | Control |
|---|---|
| Move | W / A / S / D or arrow keys |
| Look | Mouse; click the world to lock the pointer |
| Place blue portal | Left mouse button |
| Place orange portal | Right mouse button |
| Grab or release a prop | E |
| Jump | Space |
| Clear both portals | R |
| Pause | Escape or P |
| Debug tuning panel | Backtick (`) |
| Menu interaction | Aim/click while the pointer is unlocked |

### WebXR controllers

| Action | Control |
|---|---|
| Move | Left thumbstick |
| Turn | Right thumbstick; snap or smooth mode is configurable |
| Place portals | Right trigger = blue, left trigger = orange; swap with left-handed mode |
| Grab or release a prop | Grip/squeeze |
| Jump | A button |
| Clear both portals | B or Y |
| Pause | X |
| Wrist controls | Point at the off-hand wrist panel and use a trigger |

A seated/standing play area with clear space is recommended. Teleporting is not the primary movement method; use the comfort settings if smooth locomotion is uncomfortable.

## Campaign

- **Lobby — Relaxation Vault:** wake-up, MORROW's introductory console and level selection.
- **Chambers 01–10:** movement and portal basics, pits, weighted cubes, restricted surfaces, emancipation fields, momentum, multi-stage relays, lasers and the final evaluation.
- **Disposal Bay:** MORROW's betrayal, an overhead claw transfer and a deliberately unhinted incinerator escape.
- **Escape 01–04:** Maintenance, Security Control, The Collapse and The Core, with turrets, optical overrides, moving/collapsing platforms and a three-phase MORROW encounter.
- **Surface Access:** elevator ascent, daylight, a hillside exit and the end-of-program credits card.

Progress, unlocked areas and comfort settings are saved with `localStorage` where available. Reads and writes are wrapped in `try/catch`; if browser storage is disabled, play remains available but progress may not persist.

## Add or change content

### Add a chamber or escape area

1. Add a plain JavaScript level definition under `src/levels/`. Use an existing level as a template.
2. Define a unique `id`, title, `spawn`, static `geometry`, and `exit` with the next area's ID. Add only known texture keys from `TEXTURE_MANIFEST`.
3. For puzzles, define buttons, doors, platforms, props, laser emitters/receivers, fizzlers, hazards, conveyors, checkpoints, turrets or a boss using the schemas already used by the level loader.
4. Add an import and entry in the ordered `LEVELS` array in `src/levels/index.js`.
5. Add any dialogue keys to `DIALOGUE_LINES` in `src/story/dialogue.js`, and verify them with `npm run check` (Node.js 18+).

The lobby and ending are intentional exceptions to the normal exit-chain rule: the lobby starts the campaign through its console; the ending returns to the lobby after the credits.

### Add textures and sounds

- Texture paths are listed in `src/core/assets.js`. PNGs may be replaced at the same lowercase path. Two normal maps use linear color space; transparent VFX sprites use RGBA. Missing textures are replaced at runtime with generated CanvasTexture placeholders.
- Sound paths are listed in `src/core/audio.js`. MP3s are optional; WebAudio synthesis fallbacks remain available.
- Use original or properly licensed assets. Do not copy Portal-series art, character likenesses, text, sound or trademarked marks.

### Add optional character/tool GLBs

Place original models at `assets/playermodel.glb` and `assets/portalgun.glb`. The game boots without them and builds procedural proxies. Player rig expectations and adjustable model transforms live in `src/player/rig.js` and `src/config.js`; tool scale, pose and muzzle offset live in `CONFIG.portalGun`. Keep embedded model materials unless you deliberately enable material overrides.

### Debug tuning

On desktop, press backtick to open the lil-gui tuning panel. The wrist menu also toggles it in VR. Changes are runtime-only unless saved through the facility settings; update `src/config.js` for defaults.

## Project layout

```text
PortalLab/
├── index.html
├── package.json
├── README.md
├── ASSET_MANIFEST.md
├── .nojekyll
├── assets/
│   ├── fonts/
│   ├── sounds/
│   └── textures/
├── src/
│   ├── config.js
│   ├── main.js
│   ├── core/
│   ├── enemies/
│   ├── levels/
│   ├── physics/
│   ├── player/
│   ├── portals/
│   ├── story/
│   ├── ui/
│   ├── vfx/
│   └── world/
└── tools/
    └── validate-project.mjs
```

## Known limitations and testing status

- The code has a static validation script and JavaScript syntax checks, but this environment could not launch the game in a real browser, WebXR emulator or physical Quest 2/3 headset. Please test the first boot and a few representative puzzles on your target devices.
- The 72 FPS target is an optimization goal, not a measured guarantee. Performance depends on browser, GPU, texture decoding and scene complexity.
- `assets/playermodel.glb` and `assets/portalgun.glb` are not bundled because no source models were present. Functional procedural fallbacks are included; add original GLBs if you want the skinned avatar and custom hand tool.
- The font is bundled Noto Mono under OFL 1.1 rather than IBM Plex Mono. The user interface has system monospace fallbacks.
- The project loads pinned third-party runtime modules from jsDelivr. Offline play is not supported unless those modules are separately mirrored and the import map is adjusted.
- The game contains original synthesized audio cues and procedural art, not authored voice performances. MORROW's dialogue is displayed as subtitles and represented by synthesized voice cadence.

## Validation

With Node.js 18 or newer, run:

```sh
npm run check
```

The checker verifies local imports/exports, campaign order and links, spawn and exit data, texture/audio/dialogue references, asset files and pinned module URLs.
