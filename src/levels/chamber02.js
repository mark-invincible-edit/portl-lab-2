import { SURFACE_TYPES } from '../world/surfaceTypes.js';
import { buildRoomShell, portalPanel } from './helpers.js';

/**
 * CHAMBER 02: THE GAP (Difficulty 2/10 - Easy)
 * Large toxic pit separates spawn deck from elevated exit deck.
 * Player uses portals across elevation differences + optional high exploration balcony.
 * Environmental storytelling: observation window into unused room with damaged robotic arm.
 */
export const LEVEL_CHAMBER02 = {
  id: 'chamber02',
  title: 'CHAMBER 02: THE GAP',
  shortTitle: '02 // THE GAP',
  act: 1,
  skyColor: 0x1d2329,
  ambience: 'ambience_lab',
  introDialogue: 'chamber02_enter',
  spawn: { pos: [0, 0.05, 8.2], yaw: 0 },
  lighting: { sky: 0xf0f6fc, ground: 0x454e56, hemiIntensity: 0.98, dirIntensity: 0.85 },
  pointLights: [
    { pos: [0, 6.8, 6.0], color: 0xeef5ff, intensity: 2.5, distance: 22 },
    { pos: [0, 7.2, -6.0], color: 0xeef5ff, intensity: 2.6, distance: 22 }
  ],
  geometry: [
    ...buildRoomShell({
      width: 14.0,
      height: 8.8,
      depth: 22.0,
      centerZ: 0,
      floorY: -3.2,
      includeFloor: true,
      wallSurface: SURFACE_TYPES.NON_PORTALABLE,
      wallTexture: 'panel_metal_dark_albedo',
      floorTexture: 'panel_metal_dark_albedo',
      exitDoorGap: { width: 2.8, height: 3.1, floorY: 2.6 }
    }),
    // Start deck (Z: +4 to +11, top at Y=0)
    { pos: [0, -1.6, 7.5], size: [14.0, 3.2, 7.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    // Elevated exit deck (Z: -11 to -5, top at Y=2.6)
    { pos: [0, -0.3, -8.0], size: [14.0, 5.8, 6.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    // Hazard edge trim strips
    { pos: [0, -0.04, 4.15], size: [14.0, 0.12, 0.35], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'hazard_stripe_albedo' },
    { pos: [0, 2.56, -5.15], size: [14.0, 0.12, 0.35], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'hazard_stripe_albedo' },

    // Optional exploration balcony on the right side (+X, Y=3.8)
    { pos: [5.0, 3.55, 0.5], size: [4.0, 0.5, 4.4], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },

    // Low portalable surfaces on start deck
    portalPanel([-6.88, 1.9, 7.2], [0.24, 3.6, 4.0]),
    portalPanel([0, 0.04, 5.4], [3.2, 0.12, 2.6]),
    // Elevated portalable walls on exit deck & optional balcony
    portalPanel([-6.88, 4.5, -7.8], [0.24, 3.6, 4.2]),
    portalPanel([6.88, 5.4, 0.5], [0.24, 3.2, 3.4]),
    // Observation window looking into abandoned bay behind right wall
    { pos: [6.92, 5.4, 6.2], size: [0.16, 2.2, 4.2], surface: SURFACE_TYPES.GLASS, texture: 'glass_observation_albedo' }
  ],
  hazards: [
    { id: 'c02_pit', kind: 'toxic', pos: [0, -2.7, -0.5], size: [13.6, 0.9, 8.8] }
  ],
  doors: [
    { id: 'c02_exit', pos: [0, 2.6, -11.1], openByDefault: true, isExit: true }
  ],
  decor: [
    { type: 'broken_arm', pos: [8.6, 3.6, 6.2], rot: [0, -90, 0] }
  ],
  signs: [
    {
      title: '02',
      subtitle: 'THE GAP',
      lines: ['TRAVERSE ELEVATED CHASM', 'AVOID CHEMICAL FLOOR'],
      pos: [6.88, 2.3, 8.4],
      rot: [0, -90, 0],
      width: 2.5,
      height: 1.3
    }
  ],
  checkpoints: [
    { id: 'c02_cp1', pos: [0, 2.6, -6.5], spawn: [0, 2.65, -6.5], yaw: 0 }
  ],
  exit: { pos: [0, 2.6, -12.8], radius: 1.9, nextLevelId: 'chamber03' }
};
