import { SURFACE_TYPES } from '../world/surfaceTypes.js';

/** Surface Access — the final elevator ascent, open-air hillside, and quiet ending card. */
export const LEVEL_ENDING = {
  id: 'ending', title: 'SURFACE ACCESS', shortTitle: '16 // SURFACE ACCESS', act: 2,
  skyColor: 0x6f9fc3, ambience: 'elevator_ride', introDialogue: null, fog: { color: 0x8db6d2, near: 24, far: 110 },
  spawn: { pos: [0, 0.05, 2.0], yaw: 0 },
  lighting: { sky: 0xe7f5ff, ground: 0x6a7955, hemiIntensity: 1.2, dirColor: 0xfff0d7, dirIntensity: 1.35 },
  pointLights: [{ pos: [0, 5, 0], color: 0xffefd2, intensity: 1.8, distance: 18 }],
  geometry: [
    // Elevator car floor opens toward -Z. It is intentionally adjacent to a broad outdoor terrain slab.
    { pos: [0, -0.35, 1.1], size: [7.0, 0.7, 7.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'machinery_metal_albedo' },
    { pos: [0, 4.2, 2.0], size: [7.0, 0.35, 7.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'panel_metal_dark_albedo' },
    { pos: [-3.35, 2.0, 1.8], size: [0.3, 4.2, 6.8], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'machinery_metal_albedo' },
    { pos: [3.35, 2.0, 1.8], size: [0.3, 4.2, 6.8], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'machinery_metal_albedo' },
    { pos: [0, 2.0, 5.1], size: [7.0, 4.2, 0.3], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'machinery_metal_albedo' },
    { pos: [0, -0.2, -16], size: [120, 0.4, 80], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'nature_terrain_albedo' },
    // Bunker entrance and surrounding berms.
    { pos: [0, 1.3, -20.0], size: [8.0, 2.6, 5.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'concrete_maintenance_albedo' },
    { pos: [0, 2.9, -20.0], size: [9.0, 0.5, 6.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'nature_terrain_albedo' },
    // Simple original hillside contours as low broad terrain banks.
    { pos: [-20, 1.2, -24], size: [32, 2.4, 30], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'nature_terrain_albedo' },
    { pos: [24, 2.0, -31], size: [34, 4.0, 24], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'nature_terrain_albedo' }
  ],
  doors: [{ id: 'surface_elevator_door', pos: [0, 1.6, -2.2], width: 3.0, height: 3.4, openByDefault: false }],
  decor: [
    { type: 'tree', pos: [-9, 0, -14], rot: [0, 0, 0] },
    { type: 'tree', pos: [11, 0, -18], rot: [0, 22, 0] },
    { type: 'tree', pos: [-24, 0, -30], rot: [0, -14, 0] },
    { type: 'tree', pos: [27, 0, -27], rot: [0, 18, 0] },
    { type: 'bunker_shell', pos: [0, 0, -25], rot: [0, 0, 0] }
  ],
  signs: [{ title: 'SURFACE ACCESS', subtitle: 'MANUAL EGRESS AVAILABLE', lines: ['ELEVATOR BRAKE: RELEASED', 'ATMOSPHERE: SAFE', 'PROGRAM STATUS: COMPLETE'], pos: [3.0, 3.0, 1.0], rot: [0, -90, 0], width: 2.2, height: 1.4 }],
  checkpoints: [{ id: 'surface_cp', pos: [0, 0, -4.5], spawn: [0, 0.05, 0], yaw: 0 }]
};
