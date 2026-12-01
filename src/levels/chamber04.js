import { SURFACE_TYPES } from '../world/surfaceTypes.js';
import { buildRoomShell, portalPanel } from './helpers.js';

/**
 * CHAMBER 04: RESTRICTIONS (Difficulty 4/10 - Medium)
 * Mostly non-portalable steel surfaces with selective portalable concrete panels.
 * Introduces a clean, forgiving floor-drop-to-angled-wall momentum fling across a chasm.
 */
export const LEVEL_CHAMBER04 = {
  id: 'chamber04',
  title: 'CHAMBER 04: RESTRICTIONS',
  shortTitle: '04 // RESTRICTIONS',
  act: 1,
  skyColor: 0x1a2026,
  ambience: 'ambience_lab',
  introDialogue: 'chamber04_enter',
  spawn: { pos: [0, 2.05, 8.8], yaw: 0 },
  lighting: { sky: 0xe6f0f8, ground: 0x3b434b, hemiIntensity: 0.92, dirIntensity: 0.85 },
  pointLights: [
    { pos: [0, 8.2, 4.0], color: 0xe6f2ff, intensity: 2.6, distance: 26 },
    { pos: [0, 8.2, -6.5], color: 0xe6f2ff, intensity: 2.6, distance: 26 }
  ],
  geometry: [
    ...buildRoomShell({
      width: 16.0,
      height: 11.0,
      depth: 24.0,
      centerZ: 0,
      floorY: -4.2,
      wallSurface: SURFACE_TYPES.NON_PORTALABLE,
      wallTexture: 'panel_metal_dark_albedo',
      floorTexture: 'panel_metal_dark_albedo',
      exitDoorGap: { width: 2.8, height: 3.1, floorY: 3.2 }
    }),
    // Start elevated platform (top Y = 2.0, Z: +5.5 to +12)
    { pos: [0, -1.1, 8.75], size: [16.0, 6.2, 6.5], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'panel_metal_dark_albedo' },
    // Deep momentum drop pit floor on the left (top Y = -3.8, Z: +0.5 to +5.5, X: -6 to -1)
    { pos: [-3.5, -4.0, 3.0], size: [5.5, 0.4, 5.2], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    // Portalable floor pad at bottom of drop pit (player falls 5.8m straight into it!)
    portalPanel([-3.5, -3.76, 3.0], [3.6, 0.14, 3.6]),

    // Angled launch ramp/wall on center pylon facing -Z toward exit deck (35 deg upward fling)
    portalPanel([0, 3.6, 4.6], [3.8, 3.8, 0.28], [32, 0, 0]),
    // Supporting pylon behind launch panel
    { pos: [0, 0.2, 5.4], size: [4.2, 6.8, 1.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'machinery_metal_albedo' },

    // High exit deck across non-portalable chasm (top Y = 3.2, Z: -12 to -5)
    { pos: [0, -0.5, -8.5], size: [16.0, 7.4, 7.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    // Also include a high portalable fallback panel on the side wall above the exit deck for alternate portal traversal
    portalPanel([7.88, 5.2, -8.2], [0.24, 3.4, 4.0]),
    portalPanel([7.88, 3.8, 8.5], [0.24, 3.4, 3.6]),

    // Observation window on left upper wall
    { pos: [-7.9, 6.2, -1.0], size: [0.16, 2.2, 5.0], surface: SURFACE_TYPES.GLASS, texture: 'glass_observation_albedo' }
  ],
  hazards: [
    { id: 'c04_toxic', kind: 'toxic', pos: [2.8, -3.7, -1.2], size: [10.0, 0.9, 10.6] },
    { id: 'c04_toxic2', kind: 'toxic', pos: [-3.5, -3.7, -2.5], size: [5.5, 0.9, 5.0] }
  ],
  cameras: [
    { pos: [-7.4, 5.8, -1.0] }
  ],
  doors: [
    { id: 'c04_exit', pos: [0, 3.2, -12.1], openByDefault: true, isExit: true }
  ],
  signs: [
    {
      title: '04',
      subtitle: 'RESTRICTIONS',
      lines: ['DARK ALLOY: NON-PORTALABLE', 'USE DROP PIT MOMENTUM', 'TO CLEAR THE CHASM'],
      pos: [-7.86, 4.0, 8.8],
      rot: [0, 90, 0],
      width: 2.6,
      height: 1.4
    }
  ],
  checkpoints: [
    { id: 'c04_cp1', pos: [0, 3.2, -7.0], spawn: [0, 3.25, -7.0], yaw: 0 }
  ],
  exit: { pos: [0, 3.2, -13.8], radius: 1.9, nextLevelId: 'chamber05' }
};
