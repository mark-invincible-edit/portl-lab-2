import { SURFACE_TYPES } from '../world/surfaceTypes.js';
import { buildRoomShell, portalPanel } from './helpers.js';

/** Escape Area 02: Security Control — route the relay beam and slip through the conduit. */
export const LEVEL_SECURITY = {
  id: 'security', title: 'ESCAPE 02: SECURITY CONTROL', shortTitle: '13 // SECURITY CONTROL', act: 2,
  skyColor: 0x1b2024, ambience: 'ambience_industrial', introDialogue: 'security_enter',
  spawn: { pos: [0, 0.05, 10.0], yaw: 0 },
  lighting: { sky: 0xa2b4c4, ground: 0x2d3338, hemiIntensity: 0.78, dirIntensity: 0.75 },
  pointLights: [{ pos: [0, 7.2, 4], color: 0xff5533, intensity: 2.4, distance: 22 }, { pos: [0, 7.2, -7], color: 0x44aaff, intensity: 1.8, distance: 20 }],
  geometry: [
    ...buildRoomShell({ width: 18, height: 9, depth: 24, floorY: -1, wallSurface: SURFACE_TYPES.NON_PORTALABLE, wallTexture: 'panel_metal_dark_albedo', floorTexture: 'floor_tile_lab_albedo', exitDoorGap: { width: 2.8, height: 3.1, floorY: 0 } }),
    { pos: [0, 1.45, 1.0], size: [2.4, 2.9, 6.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'machinery_metal_albedo' },
    { pos: [0, 0.05, -7.5], size: [12, 0.3, 5.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'hazard_stripe_albedo' },
    portalPanel([-8.88, 2, 7], [0.24, 3.8, 4.2]),
    portalPanel([8.88, 2, 2], [0.24, 3.8, 4.2]),
    portalPanel([0, 2, -11.88], [4.2, 3.8, 0.24]),
    portalPanel([8.88, 4.8, -8], [0.24, 3.6, 4.0])
  ],
  turrets: [
    { id: 'sec_turret_a', pos: [-6.8, 0, -3], yaw: 0, range: 14 },
    { id: 'sec_turret_b', pos: [6.8, 0, -4.5], yaw: 180, range: 14 },
    { id: 'sec_turret_c', pos: [0, 0, -9], yaw: 180, range: 12 }
  ],
  lasers: {
    emitters: [{ id: 'sec_em', pos: [-8.2, 1.55, 3.8], dir: [1, 0, 0] }],
    receivers: [{ id: 'sec_override', pos: [8.2, 1.55, 3.8], normal: [-1, 0, 0] }]
  },
  props: [{ id: 'sec_reflector', kind: 'reflector_cube', pos: [1.8, 0.6, 6.4] }, { id: 'sec_cube', kind: 'weighted_cube', pos: [-1.6, 0.6, 6.4] }],
  buttons: [{ id: 'sec_exit_btn', pos: [0, 0, -7.8] }],
  doors: [{ id: 'sec_exit', pos: [0, 0, -11.1], linkedInputs: ['sec_override', 'sec_exit_btn'], logic: 'any', isExit: true }],
  decor: [{ type: 'pipe', pos: [0, 8.0, 1], length: 17, radius: 0.22 }, { type: 'damaged_robot', pos: [9.5, 0, 6], rot: [0, -90, 0] }],
  signs: [{ style: 'terminal', title: 'SECURITY CONTROL', subtitle: 'ACCESS DENIED', lines: ['TURRET ARRAY: LIVE', 'MANUAL OVERRIDE: OPTICAL', 'CONDUIT PRESSURE: SAFE'], pos: [-8.86, 2.1, 4.0], rot: [0, 90, 0], width: 2.6, height: 1.5 }],
  checkpoints: [{ id: 'sec_cp', pos: [0, 0, -6], spawn: [0, 0.05, -6], yaw: 0 }],
  exit: { pos: [0, 0, -12.6], radius: 1.8, nextLevelId: 'collapse' }
};
