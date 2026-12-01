import { SURFACE_TYPES } from '../world/surfaceTypes.js';
import { buildRoomShell, portalPanel } from './helpers.js';

/** Escape Area 03: The Collapse — collapsing spans and vertical portal traversal. */
export const LEVEL_COLLAPSE = {
  id: 'collapse', title: 'ESCAPE 03: THE COLLAPSE', shortTitle: '14 // THE COLLAPSE', act: 2,
  skyColor: 0x161b1f, ambience: 'ambience_industrial', introDialogue: 'collapse_enter',
  spawn: { pos: [0, 0.05, 10], yaw: 0 },
  lighting: { sky: 0x9caab5, ground: 0x292d31, hemiIntensity: 0.7, dirIntensity: 0.8 },
  pointLights: [{ pos: [0, 9, 6], color: 0xff8a4a, intensity: 2.6, distance: 26 }, { pos: [0, 11, -7], color: 0x5caaff, intensity: 2.0, distance: 26 }],
  geometry: [
    ...buildRoomShell({ width: 18, height: 13, depth: 26, floorY: -4, wallSurface: SURFACE_TYPES.NON_PORTALABLE, wallTexture: 'concrete_maintenance_albedo', floorTexture: 'panel_metal_dark_albedo', exitDoorGap: { width: 2.8, height: 3.1, floorY: 3.5 } }),
    { pos: [0, -1.8, 8], size: [18, 4.4, 8], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    { pos: [0, 1.65, -9.0], size: [18, 3.7, 5.2], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    { pos: [-5.4, 4.0, -1.3], size: [5.0, 0.4, 3.2], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'hazard_stripe_albedo' },
    portalPanel([-8.88, 2, 7], [0.24, 3.8, 4.2]),
    portalPanel([8.88, 4.2, -2.0], [0.24, 4.0, 4.2]),
    portalPanel([-8.88, 5.4, -9], [0.24, 3.8, 4.2]),
    portalPanel([0, -3.76, 1.0], [3.6, 0.14, 3.6]),
    { pos: [0, 10.8, -2], size: [11, 0.35, 18], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'machinery_metal_albedo' }
  ],
  hazards: [{ id: 'collapse_drop', kind: 'toxic', pos: [0, -3.3, 1], size: [17.6, 0.8, 10] }],
  platforms: [
    { id: 'collapse_span_a', start: [-4.6, 0.4, 4.0], end: [-4.6, 2.2, -3.2], size: [3.8, 0.45, 3.2], speed: 0.5, mode: 'collapse', collapseDelay: 1.35 },
    { id: 'collapse_lift_b', start: [4.6, 0.2, 2.8], end: [4.6, 3.6, -5.2], size: [3.6, 0.5, 3.2], speed: 0.38, mode: 'loop' }
  ],
  turrets: [{ id: 'col_turret', pos: [7.2, 3.5, -7], yaw: 180, range: 13 }],
  decor: [{ type: 'pipe', pos: [0, 11.2, 0], length: 18, radius: 0.3 }, { type: 'broken_arm', pos: [-7, 0, -4], rot: [0, 0, 30] }],
  signs: [{ title: 'STRUCTURAL FAILURE', subtitle: 'LOAD LIMIT EXCEEDED', lines: ['CATWALK ANCHORS: 37%', 'POWER ROUTING: DIVERTED', 'KEEP MOVING'], pos: [8.86, 2.5, 7], rot: [0, -90, 0], width: 2.6, height: 1.4 }],
  checkpoints: [{ id: 'col_cp1', pos: [0, 3.5, -7], spawn: [0, 3.55, -7], yaw: 0 }],
  exit: { pos: [0, 3.5, -12.3], radius: 1.8, nextLevelId: 'core' }
};
