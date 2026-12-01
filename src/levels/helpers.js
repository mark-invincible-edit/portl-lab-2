import { SURFACE_TYPES } from '../world/surfaceTypes.js';

/**
 * Generates an enclosed industrial room shell (ceiling + perimeter walls + optional floor)
 * with consistent outward/inward dimensions so static geometry merges cleanly.
 */
export function buildRoomShell({
  width,
  height,
  depth,
  centerZ = 0,
  floorY = 0,
  wallSurface = SURFACE_TYPES.NON_PORTALABLE,
  wallTexture = 'panel_metal_dark_albedo',
  floorTexture = 'floor_tile_lab_albedo',
  ceilingTexture = 'panel_metal_dark_albedo',
  includeFloor = true,
  exitDoorGap = null // { z, width, height, floorY }
}) {
  const blocks = [];
  const t = 1.0;
  const halfW = width * 0.5;
  const halfD = depth * 0.5;
  const midY = floorY + height * 0.5;

  if (includeFloor) {
    blocks.push({
      pos: [0, floorY - t * 0.5, centerZ],
      size: [width + t * 2, t, depth + t * 2],
      surface: SURFACE_TYPES.NON_PORTALABLE,
      texture: floorTexture
    });
  }

  // Ceiling
  blocks.push({
    pos: [0, floorY + height + t * 0.5, centerZ],
    size: [width + t * 2, t, depth + t * 2],
    surface: SURFACE_TYPES.NON_PORTALABLE,
    texture: ceilingTexture
  });

  // Left (-X) & Right (+X) walls
  blocks.push({
    pos: [-halfW - t * 0.5, midY, centerZ],
    size: [t, height, depth],
    surface: wallSurface,
    texture: wallTexture
  });
  blocks.push({
    pos: [halfW + t * 0.5, midY, centerZ],
    size: [t, height, depth],
    surface: wallSurface,
    texture: wallTexture
  });

  // Back (+Z) wall behind player spawn
  blocks.push({
    pos: [0, midY, centerZ + halfD + t * 0.5],
    size: [width + t * 2, height, t],
    surface: wallSurface,
    texture: wallTexture
  });

  // Front (-Z) wall (optionally split around an exit doorway + alcove)
  const frontZ = centerZ - halfD - t * 0.5;
  if (exitDoorGap) {
    const gw = exitDoorGap.width || 2.8;
    const gh = exitDoorGap.height || 3.1;
    const gy = exitDoorGap.floorY ?? floorY;
    const sideW = Math.max(1.0, (width - gw) * 0.5);

    // Left & right wall segments flanking exit door
    blocks.push({
      pos: [-(gw * 0.5 + sideW * 0.5), midY, frontZ],
      size: [sideW, height, t],
      surface: wallSurface,
      texture: wallTexture
    });
    blocks.push({
      pos: [gw * 0.5 + sideW * 0.5, midY, frontZ],
      size: [sideW, height, t],
      surface: wallSurface,
      texture: wallTexture
    });
    // Wall below doorway if elevated
    if (gy > floorY + 0.05) {
      const belowH = gy - floorY;
      blocks.push({
        pos: [0, floorY + belowH * 0.5, frontZ],
        size: [gw, belowH, t],
        surface: wallSurface,
        texture: wallTexture
      });
    }
    // Wall above doorway lintel
    const aboveTop = floorY + height;
    const lintelY = gy + gh;
    if (aboveTop > lintelY + 0.05) {
      const aboveH = aboveTop - lintelY;
      blocks.push({
        pos: [0, lintelY + aboveH * 0.5, frontZ],
        size: [gw, aboveH, t],
        surface: wallSurface,
        texture: wallTexture
      });
    }
    // Sealed exit elevator alcove behind the doorway
    const alcoveD = 4.0;
    const alcoveZ = centerZ - halfD - t - alcoveD * 0.5;
    blocks.push(
      { pos: [0, gy - 0.5, alcoveZ], size: [gw + 1.4, 1.0, alcoveD + 1.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'hazard_stripe_albedo' },
      { pos: [0, gy + gh + 0.5, alcoveZ], size: [gw + 1.4, 1.0, alcoveD + 1.0], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'panel_metal_dark_albedo' },
      { pos: [-(gw * 0.5 + 0.45), gy + gh * 0.5, alcoveZ], size: [0.6, gh, alcoveD], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'machinery_metal_albedo' },
      { pos: [gw * 0.5 + 0.45, gy + gh * 0.5, alcoveZ], size: [0.6, gh, alcoveD], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'machinery_metal_albedo' },
      { pos: [0, gy + gh * 0.5, alcoveZ - alcoveD * 0.5 - 0.3], size: [gw + 1.4, gh + 1.0, 0.6], surface: SURFACE_TYPES.NON_PORTALABLE, texture: 'machinery_metal_albedo' }
    );
  } else {
    blocks.push({
      pos: [0, midY, frontZ],
      size: [width + t * 2, height, t],
      surface: wallSurface,
      texture: wallTexture
    });
  }

  return blocks;
}

/**
 * Helper to place a clean recessed portalable panel pad slightly proud of a wall or floor.
 */
export function portalPanel(pos, size, rot = null) {
  return {
    pos,
    size,
    rot,
    surface: SURFACE_TYPES.PORTALABLE,
    texture: 'panel_portalable_albedo'
  };
}
