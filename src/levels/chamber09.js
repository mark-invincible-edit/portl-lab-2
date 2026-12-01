import { SURFACE_TYPES } from '../world/surfaceTypes.js';
import { buildRoomShell, portalPanel } from './helpers.js';

/**
 * CHAMBER 09: SYSTEM FAILURE (Difficulty 9/10 - Very Hard)
 * Partially malfunctioning test chamber:
 * - Periodically moving gantry platforms
 * - Timed security door + fizzler + optical laser relay
 * - Inaccessible maintenance hatch visible high on the wall
 */
export const LEVEL_CHAMBER09 = {
  id: 'chamber09',
  title: 'CHAMBER 09: SYSTEM FAILURE',
  shortTitle: '09 // SYSTEM FAILURE',
  act: 1,
  skyColor: 0x151a1f,
  ambience: 'ambience_industrial',
  introDialogue: 'chamber09_enter',
  spawn: { pos: [0, 0.05, 10.6], yaw: 0 },
  lighting: { sky: 0xcbd8e4, ground: 0x2e343a, hemiIntensity: 0.82, dirIntensity: 0.82 },
  pointLights: [
    { pos: [0, 8.5, 4.0], color: 0xffd7b8, intensity: 2.4, distance: 26 },
    { pos: [0, 8.5, -7.0], color: 0xd0e6ff, intensity: 2.4, distance: 26 }
  ],
  geometry: [
    ...buildRoomShell({
      width: 20.0,
      height: 11.4,
      depth: 26.0,
      centerZ: 0,
      floorY: -4.0,
      wallSurface: SURFACE_TYPES.NON_PORTALABLE,
      wallTexture: 'concrete_maintenance_albedo',
      floorTexture: 'panel_metal_dark_albedo',
      exitDoorGap: { width: 2.8, height: 3.1, floorY: 4.2 }
    }),
    // Start bay (Y=0, Z: +5 to +13)
    { pos: [0, -2.0, 9.0], size: [20.0, 4.0, 8.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    // Mid-chamber machinery island (Y=1.8, Z: -2 to +2)
    { pos: [-4.5, -1.1, 0.0], size: [6.8, 5.8, 4.4], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'machinery_metal_albedo' },
    // Exit gantry deck (Y=4.2, Z: -13 to -7.5)
    { pos: [0, 0.1, -10.25], size: [20.0, 8.2, 5.5], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },

    // Portalable panels carefully positioned for timing & laser redirection
    portalPanel([-9.88, 2.2, 9.0], [0.24, 3.6, 4.2]),
    portalPanel([9.88, 2.2, 9.0], [0.24, 3.6, 4.2]),
    portalPanel([-9.88, 3.8, 0.0], [0.24, 3.6, 4.0]),
    portalPanel([9.88, 6.2, -9.8], [0.24, 3.6, 4.2]),
    // High inaccessible maintenance hatch detail
    { pos: [-9.7, 9.2, -5.5], size: [0.3, 1.8, 2.2], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'hazard_stripe_albedo' }
  ],
  fizzlers: [
    { id: 'c09_fiz', pos: [-4.5, 1.8, -2.1], width: 6.4, height: 3.6, rotY: 0 }
  ],
  hazards: [
    { id: 'c09_pit', kind: 'toxic', pos: [0, -3.5, -1.2], size: [19.4, 0.9, 12.2] }
  ],
  lasers: {
    emitters: [
      { id: 'c09_em1', pos: [9.5, 1.4, 6.8], dir: [-1, 0, 0] }
    ],
    receivers: [
      { id: 'c09_rec1', pos: [-4.5, 3.4, 2.1], normal: [0, 0, 1] }
    ]
  },
  props: [
    { id: 'c09_reflector', kind: 'reflector_cube', pos: [3.2, 0.6, 8.8] },
    { id: 'c09_cube', kind: 'weighted_cube', pos: [-4.5, 2.5, 0.2] }
  ],
  buttons: [
    // Timed door button on mid island; also a cube button on start deck
    { id: 'c09_btn_timed', pos: [-4.5, 1.8, 0.2], timerSec: 11.0 }
  ],
  doors: [
    { id: 'c09_exit', pos: [0, 4.2, -13.1], linkedInputs: ['c09_btn_timed', 'c09_rec1'], logic: 'any', isExit: true }
  ],
  platforms: [
    // Always-oscillating maintenance shuttle platform across right lane
    {
      id: 'c09_plat1',
      start: [4.5, 0.1, 3.8],
      end: [4.5, 3.9, -5.6],
      size: [4.2, 0.5, 3.8],
      speed: 0.32,
      mode: 'loop'
    },
    // Second shuttle stabilized by laser receiver
    {
      id: 'c09_plat2',
      start: [-4.5, 1.8, -3.4],
      end: [-4.5, 4.0, -6.2],
      size: [3.8, 0.5, 3.0],
      speed: 0.55,
      mode: 'toggle',
      linkedInputs: ['c09_rec1']
    }
  ],
  decor: [
    { type: 'pipe', pos: [0, 10.2, -3.0], length: 19.0, radius: 0.28 },
    { type: 'pipe', pos: [0, 9.6, 4.5], length: 19.0, radius: 0.22 }
  ],
  checkpoints: [
    { id: 'c09_cp1', pos: [-4.5, 1.8, 0.2], spawn: [-4.5, 1.85, 0.2], yaw: 0 },
    { id: 'c09_cp2', pos: [0, 4.2, -9.2], spawn: [0, 4.25, -9.2], yaw: 0 }
  ],
  exit: { pos: [0, 4.2, -14.8], radius: 1.9, nextLevelId: 'chamber10' }
};
