import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * Manages interactive physics props: weighted cubes, reflector cubes,
 * core-breaker canisters, and pickup/carry/throw/disintegration logic.
 */
export class PhysicsObjectManager {
  constructor(scene, physicsWorld, assets, audio, vfx) {
    this.scene = scene;
    this.physics = physicsWorld;
    this.assets = assets;
    this.audio = audio;
    this.vfx = vfx;

    this.objects = [];
    this.heldObject = null;

    this._tmpPos = new THREE.Vector3();
    this._tmpQuat = new THREE.Quaternion();
    this._tmpVel = new THREE.Vector3();
    this._tmpDir = new THREE.Vector3();
    this._raycaster = new THREE.Raycaster();
  }

  clear() {
    this.heldObject = null;
    for (let i = 0; i < this.objects.length; i++) {
      const obj = this.objects[i];
      if (obj.mesh) this.scene.remove(obj.mesh);
      if (obj.shadow) this.scene.remove(obj.shadow);
    }
    this.objects.length = 0;
  }

  createProp(def) {
    const kind = def.kind || 'weighted_cube'; // 'weighted_cube' | 'reflector_cube' | 'canister'
    const size = def.size || (kind === 'canister' ? 0.62 : 0.72);
    const half = size * 0.5;
    const spawnPos = new THREE.Vector3(def.pos[0], def.pos[1], def.pos[2]);

    const group = new THREE.Group();
    group.position.copy(spawnPos);
    group.userData.interactiveProp = true;
    group.userData.propKind = kind;
    group.userData.surfaceType = 'prop';

    const texKey = kind === 'reflector_cube'
      ? 'cube_reflector_albedo'
      : kind === 'canister'
        ? 'hazard_stripe_albedo'
        : 'cube_weighted_albedo';

    const bodyGeo = kind === 'canister'
      ? new THREE.CylinderGeometry(half * 0.85, half * 0.85, size, 12)
      : new THREE.BoxGeometry(size, size, size);
    const bodyMat = this.assets.getSurfaceMaterial(texKey, {
      roughness: kind === 'reflector_cube' ? 0.35 : 0.58,
      metalness: kind === 'reflector_cube' ? 0.45 : 0.25
    });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.userData.surfaceType = 'prop';
    group.add(bodyMesh);

    // Visual accents so reflector cube direction & weighted cube glow are unmistakable
    if (kind === 'reflector_cube') {
      const lensGeo = new THREE.BoxGeometry(size * 0.42, size * 0.42, size * 1.04);
      const lensMat = new THREE.MeshStandardMaterial({
        map: this.assets.getTexture('glass_observation_albedo'),
        color: 0x66d4ff,
        emissive: 0x0077bb,
        emissiveIntensity: 0.45,
        roughness: 0.12,
        metalness: 0.7
      });
      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.userData.surfaceType = 'prop';
      group.add(lens);

      // Front emitter ring marking output face (+Z local)
      const ringGeo = new THREE.RingGeometry(size * 0.14, size * 0.22, 16);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x00d0ff, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.z = half + 0.01;
      group.add(ring);
    } else if (kind === 'canister') {
      const coreGeo = new THREE.CylinderGeometry(half * 0.9, half * 0.9, size * 0.28, 12);
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xf2741f });
      group.add(new THREE.Mesh(coreGeo, coreMat));
    }

    // Fake blob shadow (Quest-friendly grounding without real-time shadow maps)
    const shadowGeo = new THREE.PlaneGeometry(size * 1.45, size * 1.45);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.assets.getTexture('blob_shadow_sprite'),
      transparent: true,
      depthWrite: false,
      opacity: 0.65
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI * 0.5;
    shadowMesh.position.set(spawnPos.x, spawnPos.y - half + 0.02, spawnPos.z);

    this.scene.add(group);
    this.scene.add(shadowMesh);

    const phys = this.physics.createDynamicBox(
      spawnPos,
      { x: half, y: half, z: half },
      { mass: def.mass ?? CONFIG.physics.cubeMass }
    );

    const prop = {
      id: def.id || `prop_${this.objects.length}`,
      kind,
      size,
      half,
      spawnPos: spawnPos.clone(),
      mesh: group,
      shadow: shadowMesh,
      body: phys.body,
      collider: phys.collider,
      teleportCooldown: 0,
      disintegrating: false,
      disintegrateTimer: 0,
      respawnable: def.respawnable !== false
    };

    group.userData.propRef = prop;
    bodyMesh.userData.propRef = prop;
    this.objects.push(prop);
    return prop;
  }

  tryToggleGrab(origin, direction) {
    if (this.heldObject) {
      this.dropHeld(false);
      return true;
    }

    // Find nearest prop within cone and reach distance
    let best = null;
    let bestScore = Infinity;
    for (let i = 0; i < this.objects.length; i++) {
      const obj = this.objects[i];
      if (obj.disintegrating) continue;
      this._tmpPos.copy(obj.mesh.position).sub(origin);
      const dist = this._tmpPos.length();
      if (dist > CONFIG.player.reachDistance) continue;
      this._tmpDir.copy(this._tmpPos).divideScalar(dist || 1);
      const dot = this._tmpDir.dot(direction);
      if (dot < 0.72) continue;
      const score = dist * (1.35 - dot);
      if (score < bestScore) {
        bestScore = score;
        best = obj;
      }
    }

    if (best) {
      this.heldObject = best;
      best.body.setGravityScale(0.0, true);
      best.body.setLinearDamping(8.0);
      best.body.setAngularDamping(8.0);
      this.audio.play('cube_pickup', best.mesh.position, 0.85);
      return true;
    }
    return false;
  }

  dropHeld(throwForward = false, forwardDir = null) {
    if (!this.heldObject) return;
    const obj = this.heldObject;
    this.heldObject = null;
    obj.body.setGravityScale(1.0, true);
    obj.body.setLinearDamping(CONFIG.physics.cubeLinearDamping);
    obj.body.setAngularDamping(CONFIG.physics.cubeAngularDamping);
    if (throwForward && forwardDir) {
      obj.body.setLinvel({
        x: forwardDir.x * CONFIG.physics.throwSpeed,
        y: forwardDir.y * CONFIG.physics.throwSpeed + 1.2,
        z: forwardDir.z * CONFIG.physics.throwSpeed
      }, true);
    }
    this.audio.play('cube_impact', obj.mesh.position, 0.55);
  }

  disintegrateProp(prop) {
    if (!prop || prop.disintegrating) return;
    if (this.heldObject === prop) {
      this.dropHeld(false);
    }
    prop.disintegrating = true;
    prop.disintegrateTimer = 0.75;
    this.audio.play('fizzler_disintegrate', prop.mesh.position, 0.9);
    if (this.vfx) {
      this.vfx.spawnFizzleBurst(prop.mesh.position);
    }
  }

  respawnProp(prop) {
    prop.disintegrating = false;
    prop.disintegrateTimer = 0;
    prop.mesh.visible = true;
    prop.mesh.scale.set(1, 1, 1);
    prop.body.setTranslation({ x: prop.spawnPos.x, y: prop.spawnPos.y, z: prop.spawnPos.z }, true);
    prop.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    prop.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    prop.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    prop.body.setGravityScale(1.0, true);
    if (this.vfx) {
      this.vfx.spawnPortalBurst(prop.spawnPos, 0x0099e5, 10);
    }
  }

  update(dt, holdOrigin, holdDirection, groundRayTargets) {
    // Move held object toward target point using damped velocity (keeps collisions valid!)
    if (this.heldObject) {
      const obj = this.heldObject;
      if (obj.disintegrating) {
        this.heldObject = null;
      } else {
        const targetX = holdOrigin.x + holdDirection.x * CONFIG.player.holdDistance;
        const targetY = holdOrigin.y + holdDirection.y * CONFIG.player.holdDistance;
        const targetZ = holdOrigin.z + holdDirection.z * CONFIG.player.holdDistance;
        const cur = obj.body.translation();

        const dx = targetX - cur.x;
        const dy = targetY - cur.y;
        const dz = targetZ - cur.z;
        const dist = Math.hypot(dx, dy, dz);

        if (dist > 3.2) {
          // Dropped if snagged far behind geometry
          this.dropHeld(false);
        } else {
          const gain = 14.0;
          obj.body.setLinvel({ x: dx * gain, y: dy * gain, z: dz * gain }, true);
          // Align reflector cube cleanly with player's horizontal aim so aiming lasers is intuitive!
          const yaw = Math.atan2(holdDirection.x, holdDirection.z);
          this._tmpQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
          obj.body.setRotation({
            x: this._tmpQuat.x,
            y: this._tmpQuat.y,
            z: this._tmpQuat.z,
            w: this._tmpQuat.w
          }, true);
          obj.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
        }
      }
    }

    for (let i = 0; i < this.objects.length; i++) {
      const obj = this.objects[i];
      if (obj.teleportCooldown > 0) obj.teleportCooldown = Math.max(0, obj.teleportCooldown - dt);

      if (obj.disintegrating) {
        obj.disintegrateTimer -= dt;
        const s = Math.max(0.01, obj.disintegrateTimer / 0.75);
        obj.mesh.scale.setScalar(s);
        obj.shadow.visible = false;
        if (obj.disintegrateTimer <= 0) {
          if (obj.respawnable) {
            this.respawnProp(obj);
          } else {
            obj.mesh.visible = false;
          }
        }
        continue;
      }

      const t = obj.body.translation();
      const r = obj.body.rotation();
      obj.mesh.position.set(t.x, t.y, t.z);
      obj.mesh.quaternion.set(r.x, r.y, r.z, r.w);

      // Respawn if fallen out of bounds
      if (t.y < -40 && obj.respawnable) {
        this.respawnProp(obj);
        continue;
      }

      // Position fake blob shadow right underneath the prop
      obj.shadow.visible = true;
      obj.shadow.position.set(t.x, t.y - obj.half + 0.018, t.z);
      if (groundRayTargets && groundRayTargets.length > 0) {
        this._tmpPos.set(t.x, t.y, t.z);
        this._tmpDir.set(0, -1, 0);
        this._raycaster.set(this._tmpPos, this._tmpDir);
        this._raycaster.far = 4.5;
        const hits = this._raycaster.intersectObjects(groundRayTargets, false);
        if (hits.length > 0) {
          obj.shadow.position.y = hits[0].point.y + 0.016;
          const fade = Math.max(0.12, 1.0 - hits[0].distance / 4.5);
          obj.shadow.material.opacity = 0.65 * fade;
        }
      }
    }
  }
}
