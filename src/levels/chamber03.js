import { SURFACE_TYPES } from '../world/surfaceTypes.js';
import { buildRoomShell, portalPanel } from './helpers.js';

/**
 * CHAMBER 03: WEIGHT DISTRIBUTION (Difficulty 3/10 - Easy/Medium)
 * Weighted cube rests on an inaccessible upper alcove.
 * Secondary floor button opens a shutter shielding a portalable panel; player portals
 * to the alcove, transports the cube through portals, and places it on the primary button.
 */
export const LEVEL_CHAMBER03 = {
  id: 'chamber03',
  title: 'CHAMBER 03: WEIGHT DISTRIBUTION',
  shortTitle: '03 // WEIGHT DISTRIBUTION',
  act: 1,
  skyColor: 0x1e242a,
  ambience: 'ambience_lab',
  introDialogue: 'chamber03_enter',
  spawn: { pos: [0, 0.05, 7.6], yaw: 0 },
  lighting: { sky: 0xf2f7fb, ground: 0x4b535c, hemiIntensity: 1.0, dirIntensity: 0.85 },
  pointLights: [
    { pos: [0, 6.2, 2.0], color: 0xeff6ff, intensity: 2.4, distance: 22 },
    { pos: [-4.5, 5.8, -4.5], color: 0xeff6ff, intensity: 2.2, distance: 18 }
  ],
  geometry: [
    ...buildRoomShell({
      width: 15.0,
      height: 7.4,
      depth: 18.0,
      centerZ: 0,
      wallSurface: SURFACE_TYPES.NON_PORTALABLE,
      wallTexture: 'panel_metal_dark_albedo',
      floorTexture: 'floor_tile_lab_albedo',
      exitDoorGap: { width: 2.8, height: 3.1, floorY: 0 }
    }),
    // Upper cube alcove platform (inaccessible by jumping, Y=3.6)
    { pos: [-4.5, 3.35, -3.5], size: [5.6, 0.5, 5.4], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    { pos: [-4.5, 1.6, -3.5], size: [1.0, 3.2, 1.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'machinery_metal_albedo' },

    // Ground-level portalable walls
    portalPanel([7.38, 2.0, 3.2], [0.24, 3.6, 4.2]),
    portalPanel([-7.38, 2.0, 4.0], [0.24, 3.6, 4.0]),
    // Upper alcove portalable wall (reachable via portals from ground!)
    portalPanel([-7.38, 5.3, -3.5], [0.24, 3.2, 4.2]),
    // Portalable panel behind the secondary timed shutter (convenient shortcut wall)
    portalPanel([4.5, 2.0, -8.86], [3.4, 3.4, 0.24])
  ],
  props: [
    { id: 'c03_cube', kind: 'weighted_cube', pos: [-4.2, 4.2, -3.5] }
  ],
  buttons: [
    // Primary floor pressure plate opening the exit door
    { id: 'c03_main_btn', pos: [0, 0, -4.5] },
    // Secondary timed button opening the side shutter for easy return
    { id: 'c03_side_btn', pos: [4.5, 0, 2.5], timerSec: 8.0 }
  ],
  doors: [
    { id: 'c03_exit', pos: [0, 0, -9.1], linkedInputs: ['c03_main_btn'], isExit: true },
    { id: 'c03_shutter', pos: [4.5, 0, -8.3], width: 3.2, height: 3.2, linkedInputs: ['c03_side_btn'] }
  ],
  signs: [
    {
      style: 'terminal',
      title: 'ARCHIVE // 114',
      subtitle: 'DATA CORRUPTED',
      lines: [
        'PREV SUBJECT: #114',
        'CHAMBER 03 TIME: 02:18',
        'STATUS: [REDACTED]',
        'NOTE: RETAIN APERTURE GUN'
      ],
      pos: [7.36, 1.8, -2.5],
      rot: [0, -90, 0],
      width: 2.1,
      height: 1.35
    }
  ],
  exit: { pos: [0, 0, -10.9], radius: 1.9, nextLevelId: 'chamber04' }
};
