import { SURFACE_TYPES } from '../world/surfaceTypes.js';
import { buildRoomShell, portalPanel } from './helpers.js';

/** Escape Area 04: The Core — relay breach followed by the three-stage MORROW encounter. */
export const LEVEL_CORE = {
  id: 'core', title: 'ESCAPE 04: THE CORE', shortTitle: '15 // THE CORE', act: 2,
  skyColor: 0x1d1b19, ambience: 'ambience_industrial', introDialogue: 'core_enter', alarmActive: true,
  spawn: { pos: [0, 0.05, 11], yaw: 0 },
  lighting: { sky: 0xc3a087, ground: 0x302824, hemiIntensity: 0.72, dirColor: 0xffd0a0, dirIntensity: 0.9 },
  pointLights: [{ pos: [0, 10, 5], color: 0xff713b, intensity: 3.0, distance: 28 }, { pos: [0, 9, -6], color: 0xffa04b, intensity: 2.5, distance: 24 }],
  geometry: [
    ...buildRoomShell({ width: 22, height: 14, depth: 30, floorY: -3, wallSurface: SURFACE_TYPES.NON_PORTALABLE, wallTexture: 'machinery_metal_albedo', floorTexture: 'panel_metal_dark_albedo', exitDoorGap: { width: 3.2, height: 3.4, floorY: 0 } }),
    { pos: [0, -1.4, 8.0], size: [22, 3.2, 14], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    { pos: [0, -1.4, -8.8], size: [22, 3.2, 10.4], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    { pos: [0, 6.8, 0], size: [18, 0.4, 24], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'machinery_metal_albedo' },
    portalPanel([-10.88, 2.2, 8], [0.24, 4.0, 5]),
    portalPanel([10.88, 2.2, 7], [0.24, 4.0, 5]),
    portalPanel([0, 6.58, -1.0], [4.6, 0.14, 4.6]),
    portalPanel([10.88, 3.0, -9.0], [0.24, 4.0, 5]),
    portalPanel([-10.88, 4.0, -8.0], [0.24, 4.0, 5]),
    { pos: [0, 0.5, -13.8], size: [3.6, 1.0, 0.6], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'hazard_stripe_albedo' }
  ],
  hazards: [{ id: 'core_cooling', kind: 'toxic', pos: [0, -2.5, -1.5], size: [21.4, 0.8, 7.2] }],
  props: [
    { id: 'core_breaker', kind: 'canister', pos: [-5.5, 0.8, 6.0], size: 0.72 },
    { id: 'core_counterweight', kind: 'canister', pos: [6.0, 0.8, 6.0], size: 0.88 },
    { id: 'core_reflector', kind: 'reflector_cube', pos: [-2.4, 0.6, 8.0] }
  ],
  turrets: [
    { id: 'core_turret_a', pos: [-8.2, 0, -6.0], yaw: 90, range: 17 },
    { id: 'core_turret_b', pos: [8.2, 0, -6.0], yaw: -90, range: 17 }
  ],
  lasers: {
    emitters: [{ id: 'core_em', pos: [-9.8, 2.4, -8.0], dir: [1, 0, 0] }],
    receivers: [{ id: 'core_pre_breach', pos: [9.8, 2.4, -8.0], normal: [-1, 0, 0] }]
  },
  buttons: [{ id: 'core_breach_btn', pos: [0, 0, 7.5] }],
  doors: [
    { id: 'core_breach_door', pos: [0, 0, -13.1], linkedInputs: ['core_pre_breach', 'core_breach_btn'], logic: 'any', width: 3.2, height: 3.4 },
    { id: 'core_elevator_door', pos: [0, 0, -14.2], linkedInputs: ['boss_defeated'], width: 3.2, height: 3.4, isExit: true }
  ],
  boss: { pos: [0, 8.5, -3.5] },
  signs: [{ style: 'terminal', title: 'CENTRAL CORE', subtitle: 'SUPERVISORY AUTHORITY', lines: ['MORROW CORE: ACTIVE', 'CAPACITOR SHIELD: LIVE', 'THERMAL VENT: SEALED', 'ELEVATOR RELEASE: LOCKED'], pos: [10.86, 2.2, 8.5], rot: [0, -90, 0], width: 2.8, height: 1.7 }],
  checkpoints: [{ id: 'core_cp', pos: [0, 0, 8], spawn: [0, 0.05, 8], yaw: 0 }],
  exit: { pos: [0, 0, -15.8], radius: 2.0, nextLevelId: 'ending' }
};
