import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SURFACE_TYPES } from './surfaceTypes.js';

/**
 * Creates a BoxGeometry whose UVs are scaled directly in world meters so
 * tileable textures never stretch on tall walls or wide floors, even when
 * merged into one draw call per (surfaceType, textureKey) bucket.
 */
export function createWorldTiledBoxGeometry(size, pos, rotDeg = null, tileMeters = 2.0) {
  const [sx, sy, sz] = size;
  const geo = new THREE.BoxGeometry(sx, sy, sz);

  const uv = geo.attributes.uv;
  // BoxGeometry face order: +x, -x (4 verts each), +y, -y, +z, -z
  const faceScales = [
    [sz / tileMeters, sy / tileMeters], // +X
    [sz / tileMeters, sy / tileMeters], // -X
    [sx / tileMeters, sz / tileMeters], // +Y
    [sx / tileMeters, sz / tileMeters], // -Y
    [sx / tileMeters, sy / tileMeters], // +Z
    [sx / tileMeters, sy / tileMeters]  // -Z
  ];

  for (let f = 0; f < 6; f++) {
    const [uScale, vScale] = faceScales[f];
    for (let v = 0; v < 4; v++) {
      const idx = f * 4 + v;
      uv.setXY(idx, uv.getX(idx) * uScale, uv.getY(idx) * vScale);
    }
  }
  uv.needsUpdate = true;

  const mat4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  if (rotDeg) {
    const euler = new THREE.Euler(
      THREE.MathUtils.degToRad(rotDeg[0] || 0),
      THREE.MathUtils.degToRad(rotDeg[1] || 0),
      THREE.MathUtils.degToRad(rotDeg[2] || 0),
      'XYZ'
    );
    quat.setFromEuler(euler);
  }
  mat4.compose(
    new THREE.Vector3(pos[0], pos[1], pos[2]),
    quat,
    new THREE.Vector3(1, 1, 1)
  );
  geo.applyMatrix4(mat4);

  return { geo, quat };
}

/**
 * Builds static level geometry merged by (surfaceType, textureKey) for minimal draw calls
 * while registering exact matching Rapier static box colliders.
 */
export function buildStaticLevelGeometry(blocks, assets, physicsWorld, targetGroup, rayTargets) {
  const buckets = new Map();

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    const surfaceType = b.surface || SURFACE_TYPES.NON_PORTALABLE;
    const textureKey = b.texture || (
      surfaceType === SURFACE_TYPES.PORTALABLE
        ? 'panel_portalable_albedo'
        : surfaceType === SURFACE_TYPES.GLASS
          ? 'glass_observation_albedo'
          : 'panel_metal_dark_albedo'
    );
    const tileMeters = b.tile || (textureKey === 'hazard_stripe_albedo' ? 1.0 : 2.2);

    const { geo, quat } = createWorldTiledBoxGeometry(b.size, b.pos, b.rot, tileMeters);

    const bucketKey = `${surfaceType}::${textureKey}`;
    if (!buckets.has(bucketKey)) {
      buckets.set(bucketKey, { surfaceType, textureKey, geos: [] });
    }
    buckets.get(bucketKey).geos.push(geo);

    // Register matching static physics collider unless decorative/non-colliding
    if (b.collide !== false && physicsWorld) {
      physicsWorld.createStaticBox(
        { x: b.pos[0], y: b.pos[1], z: b.pos[2] },
        { x: b.size[0], y: b.size[1], z: b.size[2] },
        b.rot ? quat : null
      );
    }
  }

  for (const bucket of buckets.values()) {
    const merged = mergeGeometries(bucket.geos, false);
    for (let i = 0; i < bucket.geos.length; i++) {
      bucket.geos[i].dispose();
    }
    if (!merged) continue;

    const isGlass = bucket.surfaceType === SURFACE_TYPES.GLASS;
    const mat = assets.getSurfaceMaterial(bucket.textureKey, {
      transparent: isGlass,
      opacity: isGlass ? 0.36 : 1.0
    });

    const mesh = new THREE.Mesh(merged, mat);
    mesh.userData.surfaceType = bucket.surfaceType;
    mesh.userData.textureKey = bucket.textureKey;
    targetGroup.add(mesh);
    rayTargets.push(mesh);
  }
}
