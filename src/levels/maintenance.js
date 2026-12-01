import { SURFACE_TYPES } from '../world/surfaceTypes.js';
import { buildRoomShell, portalPanel } from './helpers.js';

/** Escape Area 01: Maintenance — first clear signs of life beyond the test chambers. */
export const LEVEL_MAINTENANCE = {
  id: 'maintenance', title: 'ESCAPE 01: MAINTENANCE', shortTitle: '12 // MAINTENANCE', act: 2,
  skyColor: 0x20201c, ambience: 'ambience_industrial', introDialogue: 'maintenance_enter',
  spawn: { pos: [0, 0.05, 10.2], yaw: 0 },
  lighting: { sky: 0xb8aa8a, ground: 0x302a22, hemiIntensity: 0.76, dirIntensity: 0.72 },
  pointLights: [{ pos: [0, 6.8, 4], color: 0xffb55b, intensity: 2.1, distance: 20 }, { pos: [-6, 4, -4], color: 0xff4c24, intensity: 1.7, distance: 12 }],
  geometry: [
    ...buildRoomShell({ width: 16, height: 8, depth: 24, floorY: -1.0, wallSurface: SURFACE_TYPES.NON_PORTALABLE, wallTexture: 'concrete_maintenance_albedo', floorTexture: 'panel_metal_dark_albedo', exitDoorGap: { width: 2.8, height: 3.1, floorY: 0 } }),
    { pos: [0, 1.4, 2.5], size: [16, 2.8, 5.2], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'machinery_metal_albedo' },
    { pos: [0, -0.2, -7.5], size: [12, 0.4, 5.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    portalPanel([-7.88, 2.0, 7.0], [0.24, 3.6, 4.2]),
    portalPanel([7.88, 2.0, -6.5], [0.24, 3.6, 4.2]),
    portalPanel([0, 2.0, 11.88], [4.0, 3.6, 0.24]),
    { pos: [0, 6.0, -11.88], size: [4.0, 0.3, 0.24], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'hazard_stripe_albedo' }
  ],
  turrets: [
    { id: 'm01_turret_a', pos: [-5.8, 0, -3.8], yaw: 0, range: 13 },
    { id: 'm01_turret_b', pos: [5.8, 0, -8.8], yaw: 180, range: 12 }
  ],
  hazards: [{ id: 'm01_sump', kind: 'toxic', pos: [0, -0.7, -2.2], size: [7.8, 0.7, 4.0] }],
  props: [{ id: 'm01_cube', kind: 'weighted_cube', pos: [0, 0.5, 6.0] }],
  buttons: [{ id: 'm01_exit_btn', pos: [0, 0, -7.4] }],
  doors: [{ id: 'm01_exit', pos: [0, 0, -11.1], linkedInputs: ['m01_exit_btn'], isExit: true }],
  decor: [
    { type: 'pipe', pos: [0, 7.1, 3.5], length: 15, radius: 0.25 },
    { type: 'broken_arm', pos: [-6.5, 0, 5.3], rot: [0, 0, -20] },
    { type: 'damaged_robot', pos: [6.8, 0, -1.0], rot: [0, 75, 0] }
  ],
  signs: [{ title: 'MAINTENANCE', subtitle: 'SECTOR 4', lines: ['AUTHORIZED STAFF ONLY', 'TURRET NETWORK: ONLINE', 'SERVICE HATCH: ABOVE'], pos: [7.86, 2.5, 6.0], rot: [0, -90, 0], width: 2.5, height: 1.4 }],
  checkpoints: [{ id: 'm01_cp', pos: [0, 0, -6.0], spawn: [0, 0.05, -6.0], yaw: 0 }],
  exit: { pos: [0, 0, -12.5], radius: 1.8, nextLevelId: 'security' }
};
