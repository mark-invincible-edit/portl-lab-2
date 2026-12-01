import { SURFACE_TYPES } from '../world/surfaceTypes.js';
import { buildRoomShell, portalPanel } from './helpers.js';

/**
 * CHAMBER 05: THE FIZZLER (Difficulty 5/10 - Medium)
 * Emancipation grid divides the chamber over a toxic pit.
 * Direct path to exit crosses the fizzler (closing portals and vaporizing held cubes).
 * Solution: Portal the weighted cube onto the side bypass ledge past the fizzler,
 * cross the fizzler yourself, then retrieve the cube from the bypass ledge to press the exit button!
 */
export const LEVEL_CHAMBER05 = {
  id: 'chamber05',
  title: 'CHAMBER 05: THE FIZZLER',
  shortTitle: '05 // THE FIZZLER',
  act: 1,
  skyColor: 0x1a2127,
  ambience: 'ambience_lab',
  introDialogue: 'chamber05_enter',
  spawn: { pos: [0, 0.05, 9.2], yaw: 0 },
  lighting: { sky: 0xeaf3fa, ground: 0x424a52, hemiIntensity: 0.96, dirIntensity: 0.85 },
  pointLights: [
    { pos: [0, 6.2, 6.0], color: 0xe6f4ff, intensity: 2.4, distance: 22 },
    { pos: [0, 6.2, -6.0], color: 0xe6f4ff, intensity: 2.4, distance: 22 }
  ],
  geometry: [
    ...buildRoomShell({
      width: 16.0,
      height: 7.6,
      depth: 22.0,
      centerZ: 0,
      floorY: -3.2,
      wallSurface: SURFACE_TYPES.NON_PORTALABLE,
      wallTexture: 'panel_metal_dark_albedo',
      floorTexture: 'panel_metal_dark_albedo',
      exitDoorGap: { width: 2.8, height: 3.1, floorY: 0 }
    }),
    // Start deck (Z: +3 to +11, top Y=0)
    { pos: [0, -1.6, 7.0], size: [16.0, 3.2, 8.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    // Far exit deck (Z: -11 to -3, top Y=0)
    { pos: [0, -1.6, -7.0], size: [16.0, 3.2, 8.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    // Narrow central footbridge spanning the toxic pit directly through the fizzler
    { pos: [0, -0.25, 0], size: [3.4, 0.5, 6.4], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'hazard_stripe_albedo' },

    // Side bypass alcove past the fizzler on the left (-X, Z=-5.5) with portalable panel visible from start!
    portalPanel([-7.88, 2.0, 6.5], [0.24, 3.6, 4.0]),
    portalPanel([-7.88, 2.0, -5.8], [0.24, 3.6, 4.2]),
    // Right-side portalable wall on far deck
    portalPanel([7.88, 2.0, -6.0], [0.24, 3.6, 4.0]),

    // Observation window into abandoned test room
    { pos: [7.9, 4.6, 3.5], size: [0.16, 2.2, 4.8], surface: SURFACE_TYPES.GLASS, texture: 'glass_observation_albedo' }
  ],
  fizzlers: [
    // Emancipation grid blocking the bridge across the center
    { id: 'c05_fizzler', pos: [0, 0, 0], width: 3.5, height: 4.2, rotY: 0 }
  ],
  hazards: [
    { id: 'c05_toxic_l', kind: 'toxic', pos: [-4.8, -2.7, 0], size: [6.0, 0.9, 6.0] },
    { id: 'c05_toxic_r', kind: 'toxic', pos: [4.8, -2.7, 0], size: [6.0, 0.9, 6.0] }
  ],
  props: [
    { id: 'c05_cube', kind: 'weighted_cube', pos: [3.8, 0.6, 6.8] }
  ],
  buttons: [
    { id: 'c05_exit_btn', pos: [0, 0, -6.5] }
  ],
  doors: [
    { id: 'c05_exit', pos: [0, 0, -11.1], linkedInputs: ['c05_exit_btn'], isExit: true }
  ],
  checkpoints: [
    { id: 'c05_cp_bridge', pos: [0, 0, 3.8], spawn: [0, 0.05, 5.2], yaw: 0 },
    { id: 'c05_cp_far', pos: [0, 0, -4.2], spawn: [0, 0.05, -4.2], yaw: 0 }
  ],
  decor: [
    { type: 'damaged_robot', pos: [9.4, 3.4, 3.5], rot: [0, -70, 0] }
  ],
  signs: [
    {
      title: '05',
      subtitle: 'EMANCIPATION GRID',
      lines: ['FIELD CLOSES PORTALS', 'AND VAPORIZES CUBES', 'ROUTE CUBE AROUND GRID'],
      pos: [7.86, 2.0, 8.2],
      rot: [0, -90, 0],
      width: 2.5,
      height: 1.4
    }
  ],
  exit: { pos: [0, 0, -12.8], radius: 1.9, nextLevelId: 'chamber06' }
};
