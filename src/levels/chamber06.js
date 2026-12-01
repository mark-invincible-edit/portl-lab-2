import { SURFACE_TYPES } from '../world/surfaceTypes.js';
import { buildRoomShell, portalPanel } from './helpers.js';

/**
 * CHAMBER 06: MOMENTUM (Difficulty 6/10 - Medium/Hard)
 * Deep vertical fling shaft + angled launch panel + elevated cube button terrace + high exit balcony.
 * Wall telemetry monitor displays unsettling anomalous survival statistics.
 */
export const LEVEL_CHAMBER06 = {
  id: 'chamber06',
  title: 'CHAMBER 06: MOMENTUM',
  shortTitle: '06 // MOMENTUM',
  act: 1,
  skyColor: 0x192026,
  ambience: 'ambience_lab',
  introDialogue: 'chamber06_enter',
  spawn: { pos: [0, 0.05, 9.5], yaw: 0 },
  lighting: { sky: 0xe6eff7, ground: 0x3b444d, hemiIntensity: 0.94, dirIntensity: 0.88 },
  pointLights: [
    { pos: [0, 10.5, 4.0], color: 0xe4f1ff, intensity: 2.8, distance: 30 },
    { pos: [0, 10.5, -7.5], color: 0xe4f1ff, intensity: 2.8, distance: 30 }
  ],
  geometry: [
    ...buildRoomShell({
      width: 18.0,
      height: 15.5,
      depth: 26.0,
      centerZ: 0,
      floorY: -6.0,
      wallSurface: SURFACE_TYPES.NON_PORTALABLE,
      wallTexture: 'panel_metal_dark_albedo',
      floorTexture: 'panel_metal_dark_albedo',
      exitDoorGap: { width: 2.8, height: 3.1, floorY: 5.2 }
    }),
    // Main lower testing floor (Y=0) with a deep vertical momentum shaft cut into the center-left
    { pos: [4.5, -3.0, 4.5], size: [9.0, 6.0, 17.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    { pos: [-4.5, -3.0, 9.0], size: [9.0, 6.0, 8.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    // Bottom floor of momentum drop pit (Y = -5.6, Z: -1 to +5, X: -9 to 0)
    { pos: [-4.5, -5.8, 2.0], size: [8.8, 0.4, 6.2], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    // Portalable floor pad at bottom of deep shaft!
    portalPanel([-4.5, -5.54, 2.0], [3.8, 0.14, 3.8]),

    // Elevated launch pylon facing -Z toward exit balcony (angled 38 deg upward)
    portalPanel([0, 3.4, 3.4], [4.2, 4.2, 0.28], [36, 0, 0]),
    { pos: [0, 0.6, 4.4], size: [4.6, 5.6, 1.2], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'machinery_metal_albedo' },

    // Mid-height side terrace on right (+X, Y=3.6) housing the pressure button
    { pos: [5.8, 3.35, -4.5], size: [6.2, 0.5, 5.5], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    // Portalable wall panel on the side terrace so the player can either fling or portal the cube onto it
    portalPanel([8.88, 5.4, -4.5], [0.24, 3.4, 4.0]),
    // Ground-level portalable panel near start for staging cube traversal
    portalPanel([8.88, 2.0, 7.5], [0.24, 3.6, 4.0]),

    // High exit deck (top Y=5.2, Z: -13 to -7)
    { pos: [0, -0.4, -10.0], size: [18.0, 11.2, 6.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    { pos: [0, 5.16, -7.12], size: [18.0, 0.14, 0.32], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'hazard_stripe_albedo' },
    // High wall portal panel beside the exit terrace (rewarding alternate vertical fling chain)
    portalPanel([-8.88, 7.2, -9.8], [0.24, 3.4, 3.8])
  ],
  hazards: [
    { id: 'c06_pit', kind: 'toxic', pos: [-4.5, -5.5, -4.2], size: [8.8, 0.9, 5.4] }
  ],
  props: [
    { id: 'c06_cube', kind: 'weighted_cube', pos: [4.5, 0.6, 7.8] }
  ],
  buttons: [
    { id: 'c06_btn', pos: [5.8, 3.6, -4.5] }
  ],
  doors: [
    { id: 'c06_exit', pos: [0, 5.2, -13.1], linkedInputs: ['c06_btn'], isExit: true }
  ],
  signs: [
    {
      style: 'terminal',
      title: 'TELEMETRY // LIVE',
      subtitle: 'SUBJECT #118',
      lines: [
        'RUN COUNT: 001 (ERR: 412)',
        'HEART RATE: 112 BPM',
        'SURVIVAL INDEX: 0.04%',
        'DISPOSAL QUEUE: ARMED'
      ],
      pos: [-8.86, 2.2, 8.2],
      rot: [0, 90, 0],
      width: 2.6,
      height: 1.5
    }
  ],
  checkpoints: [
    { id: 'c06_cp1', pos: [5.8, 3.6, -4.5], spawn: [5.8, 3.65, -4.5], yaw: 90 },
    { id: 'c06_cp2', pos: [0, 5.2, -8.5], spawn: [0, 5.25, -8.5], yaw: 0 }
  ],
  exit: { pos: [0, 5.2, -14.8], radius: 1.9, nextLevelId: 'chamber07' }
};
