import { SURFACE_TYPES } from '../world/surfaceTypes.js';
import { buildRoomShell, portalPanel } from './helpers.js';

/**
 * ACT II OPENING: DISPOSAL BAY. MORROW's rail claw grabs the player and drops them
 * on a roaring incinerator conveyor. The escape route is intentionally unsignposted:
 * learn the room, use portals on the catwalk and escape the furnace without hints.
 */
export const LEVEL_BETRAYAL = {
  id: 'betrayal',
  title: 'DISPOSAL BAY',
  shortTitle: '11 // DISPOSAL BAY',
  act: 2,
  skyColor: 0x171a1c,
  ambience: 'ambience_industrial',
  introDialogue: null,
  spawn: { pos: [0, 0.05, 11.0], yaw: 0 },
  lighting: { sky: 0x725b48, ground: 0x282522, hemiIntensity: 0.66, dirColor: 0xffb36b, dirIntensity: 0.85 },
  pointLights: [
    { pos: [0, 7.5, 6.0], color: 0xff6428, intensity: 3.2, distance: 23 },
    { pos: [0, 5.2, -3.2], color: 0xff3d18, intensity: 2.8, distance: 18 },
    { pos: [7.0, 6.5, -8.0], color: 0xffa54d, intensity: 2.0, distance: 20 }
  ],
  geometry: [
    ...buildRoomShell({ width: 18, height: 9, depth: 26, floorY: -1.5, wallSurface: SURFACE_TYPES.NON_PORTALABLE, wallTexture: 'machinery_metal_albedo', floorTexture: 'panel_metal_dark_albedo' }),
    // Raised arrival gantry and inaccessible upper service rail.
    { pos: [0, 1.65, 10.1], size: [10.0, 0.3, 5.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'hazard_stripe_albedo' },
    { pos: [0, 7.2, 1.0], size: [14.0, 0.45, 22.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'machinery_metal_albedo' },
    // Incinerator trench, end wall glowing through its mouth.
    { pos: [0, -0.5, -2.0], size: [8.8, 1.0, 4.2], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'hazard_stripe_albedo' },
    { pos: [0, 2.5, -12.7], size: [11.0, 5.0, 0.5], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'hazard_stripe_albedo' },
    // Portalable escape catwalk panels are deliberately visible only after claw drop.
    portalPanel([-8.88, 3.7, -5.0], [0.24, 4.0, 5.0]),
    portalPanel([8.88, 3.7, 3.4], [0.24, 4.0, 5.0]),
    portalPanel([0, 3.8, 12.88], [5.0, 4.0, 0.24]),
    // A portalable underside-side launch panel gives skilled players an alternate escape.
    portalPanel([5.0, 2.6, -8.0], [3.8, 3.8, 0.24])
  ],
  hazards: [
    { id: 'incinerator', kind: 'incinerator', pos: [0, 0.5, -3.1], size: [8.2, 1.2, 4.0] }
  ],
  conveyors: [
    { id: 'disposal_belt', pos: [0, 0.12, -1.0], size: [7.8, 0.2, 9.0], velocity: [0, 0, -1.15], active: true }
  ],
  decor: [
    { type: 'pipe', pos: [0, 8.0, 0], length: 16, radius: 0.28 },
    { type: 'broken_arm', pos: [-7.0, 0, 5.0], rot: [0, 0, 18] },
    { type: 'damaged_robot', pos: [7.1, 0, -5.2], rot: [0, 38, 0] }
  ],
  signs: [
    { title: 'DISPOSAL SYSTEM', subtitle: 'AUTOMATIC TRANSFER ACTIVE', lines: ['PERSONNEL: 0', 'THERMAL CORE: NOMINAL', 'TRANSFER BAY: SEALED'], pos: [-8.85, 6.0, 4.2], rot: [0, 90, 0], width: 2.8, height: 1.5 }
  ],
  exit: { pos: [0, 0.1, -12.0], radius: 1.8, nextLevelId: 'maintenance' }
};
