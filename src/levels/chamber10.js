import { SURFACE_TYPES } from '../world/surfaceTypes.js';
import { buildRoomShell, portalPanel } from './helpers.js';

/**
 * CHAMBER 10: FINAL EVALUATION (Difficulty 10/10 - Extremely Hard)
 * Grand multi-stage Act I finale combining all mechanics:
 * - Non-portalable containment & fizzler bypass
 * - Laser redirection + reflector cube to power moving shuttle & unlock cube vault
 * - Weighted cube + pressure button turning room lights GREEN & triggering MORROW's betrayal line
 * - Momentum fling across central atrium to the visibly elevated exit balcony!
 */
export const LEVEL_CHAMBER10 = {
  id: 'chamber10',
  title: 'CHAMBER 10: FINAL EVALUATION',
  shortTitle: '10 // FINAL EVALUATION',
  act: 1,
  skyColor: 0x161c22,
  ambience: 'ambience_lab',
  introDialogue: 'chamber10_enter',
  spawn: { pos: [0, 0.05, 11.4], yaw: 0 },
  lighting: { sky: 0xe2eef8, ground: 0x353d45, hemiIntensity: 0.9, dirIntensity: 0.88 },
  pointLights: [
    { pos: [0, 11.0, 5.0], color: 0xe6f3ff, intensity: 2.8, distance: 32 },
    { pos: [0, 11.0, -8.5], color: 0xe6f3ff, intensity: 2.8, distance: 32 }
  ],
  geometry: [
    ...buildRoomShell({
      width: 22.0,
      height: 15.0,
      depth: 28.0,
      centerZ: 0,
      floorY: -5.5,
      wallSurface: SURFACE_TYPES.NON_PORTALABLE,
      wallTexture: 'panel_metal_dark_albedo',
      floorTexture: 'panel_metal_dark_albedo',
      exitDoorGap: { width: 2.8, height: 3.1, floorY: 5.4 }
    }),
    // Start floor deck (Y=0, Z: +5 to +14)
    { pos: [0, -2.75, 9.5], size: [22.0, 5.5, 9.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    // Deep momentum shaft on left floor (bottom Y = -5.2)
    { pos: [-7.0, -5.3, 2.0], size: [6.4, 0.4, 5.8], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    portalPanel([-7.0, -5.04, 2.0], [3.8, 0.14, 3.8]),

    // Center angled launch pylon pointing toward exit balcony
    portalPanel([0, 3.8, 3.2], [4.2, 4.2, 0.28], [34, 0, 0]),
    { pos: [0, 0.6, 4.2], size: [4.6, 6.2, 1.2], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'machinery_metal_albedo' },

    // Right-side elevated cube vault (Y=3.6, X=+7.5, Z=-1.5)
    { pos: [7.5, 3.35, -1.5], size: [6.8, 0.5, 6.4], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },

    // High exit balcony visible from spawn (Y=5.4, Z: -14 to -8)
    { pos: [0, -0.05, -11.0], size: [22.0, 10.9, 6.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    { pos: [0, 5.36, -8.1], size: [22.0, 0.14, 0.35], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'hazard_stripe_albedo' },

    // Portalable walls across all stages
    portalPanel([-10.88, 2.2, 9.5], [0.24, 3.6, 4.4]),
    portalPanel([10.88, 2.2, 9.5], [0.24, 3.6, 4.4]),
    portalPanel([10.88, 5.6, -1.5], [0.24, 3.4, 4.0]),
    portalPanel([-10.88, 7.4, -10.8], [0.24, 3.6, 4.2])
  ],
  fizzlers: [
    { id: 'c10_fiz', pos: [4.2, 3.6, -1.5], width: 6.2, height: 3.6, rotY: 90 }
  ],
  hazards: [
    { id: 'c10_pit', kind: 'toxic', pos: [1.5, -5.0, -1.5], size: [12.5, 0.9, 12.2] },
    { id: 'c10_pit2', kind: 'toxic', pos: [-7.0, -5.0, -4.5], size: [6.4, 0.9, 6.2] }
  ],
  lasers: {
    emitters: [
      { id: 'c10_em1', pos: [-10.5, 1.45, 7.2], dir: [1, 0, 0] }
    ],
    receivers: [
      // Laser receiver opens right vault shutter and enables bridge shuttle
      { id: 'c10_rec_vault', pos: [10.5, 1.45, 7.2], normal: [-1, 0, 0] }
    ]
  },
  props: [
    { id: 'c10_reflector', kind: 'reflector_cube', pos: [-3.8, 0.6, 10.0] },
    { id: 'c10_cube', kind: 'weighted_cube', pos: [7.6, 4.2, -1.5] }
  ],
  buttons: [
    // Primary evaluation pad on start deck unlocks the high exit door and turns lights GREEN!
    { id: 'c10_btn_final', pos: [4.5, 0, 10.2] }
  ],
  doors: [
    { id: 'c10_vault_shutter', pos: [10.2, 3.6, -1.5], rotY: 90, width: 3.8, height: 3.6, linkedInputs: ['c10_rec_vault'] },
    { id: 'c10_exit', pos: [0, 5.4, -14.1], linkedInputs: ['c10_btn_final'], isExit: true }
  ],
  platforms: [
    {
      id: 'c10_shuttle',
      start: [5.5, 0.0, 3.8],
      end: [5.5, 5.15, -6.2],
      size: [3.8, 0.5, 3.6],
      speed: 0.35,
      mode: 'loop',
      linkedInputs: ['c10_rec_vault']
    }
  ],
  events: [
    {
      type: 'signal',
      signalId: 'c10_btn_final',
      dialogueKey: 'chamber10_complete',
      turnLightsGreen: true
    }
  ],
  checkpoints: [
    { id: 'c10_cp1', pos: [7.5, 3.6, -1.5], spawn: [7.5, 3.65, -1.5], yaw: 90 },
    { id: 'c10_cp2', pos: [0, 5.4, -9.8], spawn: [0, 5.45, -9.8], yaw: 0 }
  ],
  signs: [
    {
      title: '10',
      subtitle: 'FINAL EVALUATION',
      lines: ['COMPLETION GRANTS', 'DEPARTURE CLEARANCE'],
      pos: [0, 9.6, -13.88],
      rot: [0, 0, 0],
      width: 3.6,
      height: 1.5
    }
  ],
  exit: { pos: [0, 5.4, -15.8], radius: 1.9, nextLevelId: 'betrayal' }
};
