import { SURFACE_TYPES } from '../world/surfaceTypes.js';
import { buildRoomShell, portalPanel } from './helpers.js';

/**
 * CHAMBER 07: MULTI-STAGE TEST (Difficulty 7/10 - Hard)
 * Stage 1: Step on Button A (timed) to open shutter covering upper vault portal panel.
 * Stage 2: Portal into upper vault to fetch the weighted cube, bypassing the fizzler via a side portal shaft.
 * Stage 3: Place cube on Button B to activate the moving bridge and unlock the exit door!
 */
export const LEVEL_CHAMBER07 = {
  id: 'chamber07',
  title: 'CHAMBER 07: MULTI-STAGE TEST',
  shortTitle: '07 // MULTI-STAGE',
  act: 1,
  skyColor: 0x181f25,
  ambience: 'ambience_lab',
  introDialogue: 'chamber07_enter',
  spawn: { pos: [0, 0.05, 10.2], yaw: 0 },
  lighting: { sky: 0xe4eef6, ground: 0x394149, hemiIntensity: 0.9, dirIntensity: 0.85 },
  pointLights: [
    { pos: [-5.0, 7.5, 4.0], color: 0xe6f2ff, intensity: 2.3, distance: 22 },
    { pos: [5.0, 7.5, -5.0], color: 0xe6f2ff, intensity: 2.4, distance: 22 }
  ],
  geometry: [
    ...buildRoomShell({
      width: 18.0,
      height: 10.4,
      depth: 24.0,
      centerZ: 0,
      floorY: -3.2,
      wallSurface: SURFACE_TYPES.NON_PORTALABLE,
      wallTexture: 'panel_metal_dark_albedo',
      floorTexture: 'panel_metal_dark_albedo',
      exitDoorGap: { width: 2.8, height: 3.1, floorY: 3.4 }
    }),
    // Start floor (Y=0, Z: +2 to +12)
    { pos: [0, -1.6, 7.0], size: [18.0, 3.2, 10.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    // Upper cube vault on left (-X, Y=4.2, Z: -2 to +5)
    { pos: [-6.0, 3.95, 1.5], size: [6.0, 0.5, 7.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    // Far exit deck (top Y=3.4, Z: -12 to -6)
    { pos: [0, 0.1, -9.0], size: [18.0, 6.6, 6.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },

    // Ground-level portalable walls
    portalPanel([8.88, 2.0, 8.2], [0.24, 3.6, 4.0]),
    portalPanel([-8.88, 2.0, 8.8], [0.24, 3.6, 3.8]),
    // Upper cube vault portalable panel (initially hidden behind timed shutter door c07_shutter)
    portalPanel([-8.88, 6.0, 1.5], [0.24, 3.4, 4.0]),
    // Bypass drop shaft panel on right wall ahead of the fizzler
    portalPanel([8.88, 5.2, -8.5], [0.24, 3.4, 4.0]),
    // Drop pit pad on right floor for optional momentum boost
    portalPanel([5.0, 0.04, 4.0], [3.2, 0.12, 3.2])
  ],
  fizzlers: [
    // Separates upper cube vault edge so player must portal cube cleanly across
    { id: 'c07_fiz_vault', pos: [-3.1, 4.2, 1.5], width: 6.8, height: 3.6, rotY: 90 }
  ],
  hazards: [
    { id: 'c07_toxic', kind: 'toxic', pos: [0, -2.7, -2.0], size: [17.4, 0.9, 7.6] }
  ],
  props: [
    { id: 'c07_cube', kind: 'weighted_cube', pos: [-6.2, 4.8, 1.5] }
  ],
  buttons: [
    // Stage 1 timed button opens vault shutter so you can shoot a portal inside
    { id: 'c07_btn_shutter', pos: [5.0, 0, 8.2], timerSec: 12.0 },
    // Stage 3 main relay button activates bridge and exit door
    { id: 'c07_btn_main', pos: [-3.5, 0, 4.2] }
  ],
  doors: [
    { id: 'c07_shutter', pos: [-8.2, 4.2, 1.5], rotY: 90, width: 3.8, height: 3.6, linkedInputs: ['c07_btn_shutter'] },
    { id: 'c07_exit', pos: [0, 3.4, -12.1], linkedInputs: ['c07_btn_main'], isExit: true }
  ],
  platforms: [
    // Moving shuttle platform activated by Button B to carry player across toxic chasm to exit deck
    {
      id: 'c07_bridge',
      start: [0, 0.0, 0.6],
      end: [0, 3.15, -4.6],
      size: [3.8, 0.5, 3.4],
      speed: 0.42,
      mode: 'loop',
      linkedInputs: ['c07_btn_main']
    }
  ],
  events: [
    { type: 'signal', signalId: 'c07_btn_main', dialogueKey: 'chamber07_complete' }
  ],
  checkpoints: [
    { id: 'c07_cp1', pos: [0, 3.4, -7.8], spawn: [0, 3.45, -7.8], yaw: 0 }
  ],
  exit: { pos: [0, 3.4, -13.8], radius: 1.9, nextLevelId: 'chamber08' }
};
