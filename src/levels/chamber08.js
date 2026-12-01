import { SURFACE_TYPES } from '../world/surfaceTypes.js';
import { buildRoomShell, portalPanel } from './helpers.js';

/**
 * CHAMBER 08: REFLECTION (Difficulty 8/10 - Very Hard)
 * Introduces Laser Emitter, Reflector Cube, and Dual Laser Receivers.
 * Receiver A activates a moving platform; Receiver B unlocks the exit door.
 * Storytelling: Wrecked staff observation deck & "HUMAN STAFF ABSENT: 4,812 DAYS" terminal.
 */
export const LEVEL_CHAMBER08 = {
  id: 'chamber08',
  title: 'CHAMBER 08: REFLECTION',
  shortTitle: '08 // REFLECTION',
  act: 1,
  skyColor: 0x171d23,
  ambience: 'ambience_lab',
  introDialogue: 'chamber08_enter',
  spawn: { pos: [0, 0.05, 9.6], yaw: 0 },
  lighting: { sky: 0xdce7f0, ground: 0x353c43, hemiIntensity: 0.88, dirIntensity: 0.85 },
  pointLights: [
    { pos: [0, 7.2, 2.0], color: 0xffe8e0, intensity: 2.3, distance: 26 },
    { pos: [0, 7.2, -7.0], color: 0xe0eeff, intensity: 2.4, distance: 24 }
  ],
  geometry: [
    ...buildRoomShell({
      width: 18.0,
      height: 9.2,
      depth: 24.0,
      centerZ: 0,
      floorY: -3.0,
      wallSurface: SURFACE_TYPES.NON_PORTALABLE,
      wallTexture: 'panel_metal_dark_albedo',
      floorTexture: 'panel_metal_dark_albedo',
      exitDoorGap: { width: 2.8, height: 3.1, floorY: 3.2 }
    }),
    // Main testing floor (Y=0, Z: -2 to +12)
    { pos: [0, -1.5, 5.0], size: [18.0, 3.0, 14.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },
    // Elevated exit gallery (Y=3.2, Z: -12 to -6.5)
    { pos: [0, 0.1, -9.25], size: [18.0, 6.2, 5.5], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'floor_tile_lab_albedo' },

    // Portalable panels aligned with laser emitter & receivers
    // Left wall directly across from emitter (at Y=1.4, Z=3.0) so laser hits it cleanly!
    portalPanel([-8.88, 2.0, 3.0], [0.24, 3.6, 4.2]),
    // Back wall & right wall portalable surfaces to redirect beam toward Receiver A or Reflector Cube
    portalPanel([0, 2.0, 11.88], [4.2, 3.6, 0.24]),
    portalPanel([8.88, 2.0, -0.5], [0.24, 3.6, 4.2]),
    // High gallery portalable panel facing main room
    portalPanel([-8.88, 5.2, -9.0], [0.24, 3.4, 4.0]),

    // Cracked observation windows along upper right wall looking into abandoned offices
    { pos: [8.9, 6.2, 4.0], size: [0.16, 2.4, 7.0], surface: SURFACE_TYPES.GLASS, texture: 'glass_observation_albedo' }
  ],
  hazards: [
    { id: 'c08_pit', kind: 'toxic', pos: [0, -2.6, -4.2], size: [17.4, 0.8, 4.2] }
  ],
  lasers: {
    emitters: [
      // Fires straight from right wall (+8.6) toward left portalable wall (-8.88) at Y=1.45, Z=3.0
      { id: 'c08_em1', pos: [8.6, 1.45, 3.0], dir: [-1, 0, 0] }
    ],
    receivers: [
      // Receiver A on front pillar/edge: activates moving lift bridge to upper gallery
      { id: 'c08_rec_bridge', pos: [-4.5, 1.45, -1.8], normal: [0, 0, 1] },
      // Receiver B on upper exit wall: unlocks exit door (hit via Reflector Cube or portal redirect!)
      { id: 'c08_rec_exit', pos: [4.5, 4.6, -11.7], normal: [0, 0, 1] }
    ]
  },
  props: [
    { id: 'c08_reflector', kind: 'reflector_cube', pos: [2.5, 0.6, 6.8] },
    { id: 'c08_cube', kind: 'weighted_cube', pos: [-3.5, 0.6, 6.8] }
  ],
  buttons: [
    // Floor button on upper gallery acts as secondary latch so player can keep exit open once up top
    { id: 'c08_gallery_btn', pos: [-4.5, 3.2, -8.5] }
  ],
  doors: [
    { id: 'c08_exit', pos: [0, 3.2, -12.1], linkedInputs: ['c08_rec_exit', 'c08_gallery_btn'], logic: 'any', isExit: true }
  ],
  platforms: [
    {
      id: 'c08_lift',
      start: [0, 0.0, -2.5],
      end: [0, 2.95, -5.8],
      size: [4.2, 0.5, 3.0],
      speed: 0.45,
      mode: 'loop',
      linkedInputs: ['c08_rec_bridge']
    }
  ],
  decor: [
    { type: 'damaged_robot', pos: [10.4, 5.0, 3.8], rot: [0, -110, 0] }
  ],
  signs: [
    {
      style: 'terminal',
      title: 'STAFF MONITOR',
      subtitle: 'OBSERVATION DECK 08',
      lines: [
        'HUMAN PERSONNEL PRESENT: 0',
        'LAST BADGE SWIPE: 4,812 DAYS AGO',
        'AUTONOMOUS MODE: PERMANENT',
        'MORROW OVERRIDE: LOCKED'
      ],
      pos: [8.86, 2.2, 8.0],
      rot: [0, -90, 0],
      width: 2.6,
      height: 1.5
    }
  ],
  checkpoints: [
    { id: 'c08_cp1', pos: [0, 3.2, -8.5], spawn: [0, 3.25, -8.5], yaw: 0 }
  ],
  exit: { pos: [0, 3.2, -13.8], radius: 1.9, nextLevelId: 'chamber09' }
};
