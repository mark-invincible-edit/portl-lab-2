import { SURFACE_TYPES } from '../world/surfaceTypes.js';
import { buildRoomShell } from './helpers.js';

/**
 * RELAXATION VAULT // MAIN MENU LOBBY
 * Sterile awakening room with bed, terminal, locked observation window,
 * and the physical wall-mounted Main Menu console.
 */
export const LEVEL_LOBBY = {
  id: 'lobby',
  title: 'RELAXATION VAULT',
  shortTitle: '00 // LOBBY',
  act: 0,
  isLobby: true,
  skyColor: 0x1d2328,
  ambience: 'ambience_lab',
  introDialogue: 'lobby_intro',
  spawn: { pos: [0, 0.05, 2.2], yaw: 0 },
  lighting: { sky: 0xf4f7fa, ground: 0x525a62, hemiIntensity: 1.05, dirIntensity: 0.75 },
  pointLights: [
    { pos: [0, 3.6, 0], color: 0xf0f6ff, intensity: 2.4, distance: 16 }
  ],
  geometry: [
    ...buildRoomShell({
      width: 9.0,
      height: 4.4,
      depth: 9.4,
      centerZ: 0,
      wallSurface: SURFACE_TYPES.NON_PORTALABLE,
      wallTexture: 'panel_portalable_albedo',
      floorTexture: 'floor_tile_lab_albedo',
      ceilingTexture: 'panel_metal_dark_albedo'
    }),
    // Observation glass looking into dark sealed supervisory room on right wall
    {
      pos: [4.46, 2.3, -0.5],
      size: [0.12, 1.8, 4.2],
      surface: SURFACE_TYPES.GLASS,
      texture: 'glass_observation_albedo'
    },
    // Dark inaccessible observation backing box
    {
      pos: [6.0, 2.2, -0.5],
      size: [2.8, 3.6, 5.2],
      surface: SURFACE_TYPES.NON_PORTALABLE,
      texture: 'panel_metal_dark_albedo',
      collide: false
    }
  ],
  decor: [
    { type: 'bed', pos: [-3.3, 0, 1.8], rot: [0, 0, 0] }
  ],
  cameras: [
    { pos: [4.1, 3.7, -3.9] }
  ],
  signs: [
    {
      style: 'terminal',
      title: 'SUBJECT LOG',
      subtitle: 'VAULT 09-B',
      lines: [
        'STATUS: AWAKE',
        'MEMORY RETENTION: 0%',
        'SUPERVISOR: MORROW',
        'DIRECTIVE: SELECT TEST'
      ],
      pos: [-4.4, 1.8, -1.2],
      rot: [0, 90, 0],
      width: 1.7,
      height: 1.15
    }
  ]
};
