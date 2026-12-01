import { SURFACE_TYPES } from '../world/surfaceTypes.js';
import { buildRoomShell, portalPanel } from './helpers.js';

/**
 * CHAMBER 01: INITIALIZATION (Difficulty 1/10 - Very Easy)
 * Teaches walking, looking, picking up an optional cube, firing blue/orange portals,
 * and walking through a connected portal to bypass a divider wall to the exit platform.
 */
export const LEVEL_CHAMBER01 = {
  id: 'chamber01',
  title: 'CHAMBER 01: INITIALIZATION',
  shortTitle: '01 // INITIALIZATION',
  act: 1,
  skyColor: 0x20262c,
  ambience: 'ambience_lab',
  introDialogue: 'chamber01_enter',
  spawn: { pos: [0, 0.05, 6.2], yaw: 0 },
  lighting: { sky: 0xf7fafc, ground: 0x5c646d, hemiIntensity: 1.08, dirIntensity: 0.85 },
  pointLights: [
    { pos: [0, 5.4, 3.0], color: 0xf2f8ff, intensity: 2.5, distance: 20 },
    { pos: [0, 5.4, -4.5], color: 0xf2f8ff, intensity: 2.5, distance: 20 }
  ],
  geometry: [
    ...buildRoomShell({
      width: 12.0,
      height: 6.4,
      depth: 16.0,
      centerZ: 0,
      wallSurface: SURFACE_TYPES.NON_PORTALABLE,
      wallTexture: 'panel_metal_dark_albedo',
      floorTexture: 'floor_tile_lab_albedo',
      exitDoorGap: { width: 2.8, height: 3.1, floorY: 2.2 }
    }),
    // Raised exit platform at -Z separated from the start area by a glass-topped partition
    {
      pos: [0, 1.1, -5.0],
      size: [12.0, 2.2, 6.0],
      surface: SURFACE_TYPES.NON_PORTALABLE,
      texture: 'floor_tile_lab_albedo'
    },
    // Divider wall blocking direct walk to the exit ledge (with clear sightline over/through glass)
    {
      pos: [0, 2.6, -1.9],
      size: [12.0, 1.4, 0.2],
      surface: SURFACE_TYPES.GLASS,
      texture: 'glass_observation_albedo'
    },
    // Accessible white portalable wall panel in the start room (left wall)
    portalPanel([-5.88, 2.0, 2.2], [0.24, 3.8, 4.4]),
    // Second accessible white portalable wall panel in the start room (right wall)
    portalPanel([5.88, 2.0, 2.2], [0.24, 3.8, 4.4]),
    // Portalable wall panel on the raised exit platform (clearly visible from spawn!)
    portalPanel([-5.88, 4.1, -5.0], [0.24, 3.6, 4.2]),
    portalPanel([5.88, 4.1, -5.0], [0.24, 3.6, 4.2])
  ],
  props: [
    // Optional weighted cube for comfortable pickup/drop orientation practice
    { id: 'c01_cube', kind: 'weighted_cube', pos: [3.2, 0.6, 3.4] }
  ],
  buttons: [
    // Optional training pad lights up green when tested; exit door is already open in Chamber 01
    { id: 'c01_pad', pos: [-3.2, 0.0, 3.4] }
  ],
  doors: [
    { id: 'c01_exit', pos: [0, 2.2, -8.1], openByDefault: true, isExit: true }
  ],
  signs: [
    {
      title: '01',
      subtitle: 'INITIALIZATION',
      lines: ['FIRE BLUE + ORANGE PORTALS', 'ON WHITE COMPOSITE PANELS', 'WALK THROUGH TO EXIT'],
      pos: [0, 3.6, 7.9],
      rot: [0, 180, 0],
      width: 3.0,
      height: 1.5
    }
  ],
  exit: { pos: [0, 2.2, -9.8], radius: 1.9, nextLevelId: 'chamber02' }
};
