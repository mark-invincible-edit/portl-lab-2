import * as THREE from 'three';
import { SURFACE_TYPES } from './surfaceTypes.js';

/**
 * Emancipation Grid (Fizzler):
 * - Rejects portal shots.
 * - Closes both open portals when the player walks through.
 * - Disintegrates dynamic physics props passing through (with VFX + respawn).
 */
export class FizzlerField {
  constructor(def, assets, audio, rayTargets) {
    this.id = def.id || `fizzler_${Math.random().toString(36).slice(2, 6)}`;
    this.position = new THREE.Vector3(def.pos[0], def.pos[1], def.pos[2]);
    this.width = def.width || 3.2;
    this.height = def.height || 3.4;
    this.rotY = THREE.MathUtils.degToRad(def.rotY || 0);
    this.audio = audio;

    this.group = new THREE.Group();
    this.group.position.copy(this.position);
    this.group.rotation.y = this.rotY;

    const frameMat = assets.getSurfaceMaterial('machinery_metal_albedo');
    const emitterGeo = new THREE.BoxGeometry(0.24, this.height, 0.28);
    const leftEmit = new THREE.Mesh(emitterGeo, frameMat);
    leftEmit.position.set(-this.width * 0.5, this.height * 0.5, 0);
    const rightEmit = new THREE.Mesh(emitterGeo, frameMat);
    rightEmit.position.set(this.width * 0.5, this.height * 0.5, 0);

    this.fieldMat = new THREE.MeshBasicMaterial({
      color: 0x38b6ff,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.fieldMesh = new THREE.Mesh(new THREE.PlaneGeometry(this.width, this.height), this.fieldMat);
    this.fieldMesh.position.set(0, this.height * 0.5, 0);
    this.fieldMesh.userData.surfaceType = SURFACE_TYPES.FIZZLER;

    this.group.add(leftEmit, rightEmit, this.fieldMesh);
    rayTargets.push(this.fieldMesh);

    this._invQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -this.rotY);
    this._local = new THREE.Vector3();
    this.playerInside = false;
  }

  containsPoint(worldPos, halfDepth = 0.35) {
    this._local.subVectors(worldPos, this.position).applyQuaternion(this._invQuat);
    return (
      Math.abs(this._local.x) < this.width * 0.52 &&
      this._local.y >= -0.1 &&
      this._local.y <= this.height + 0.1 &&
      Math.abs(this._local.z) < halfDepth
    );
  }

  update(elapsedTime, playerCenterPos, portalPlacement, physicsObjects) {
    this.fieldMat.opacity = 0.20 + 0.07 * Math.sin(elapsedTime * 7.5);

    const pIn = this.containsPoint(playerCenterPos, 0.36);
    if (pIn && !this.playerInside) {
      portalPlacement.clearPortals(false);
    }
    this.playerInside = pIn;

    if (physicsObjects && physicsObjects.objects) {
      for (let i = 0; i < physicsObjects.objects.length; i++) {
        const prop = physicsObjects.objects[i];
        if (prop.disintegrating) continue;
        if (this.containsPoint(prop.mesh.position, 0.42)) {
          physicsObjects.disintegrateProp(prop);
        }
      }
    }
  }
}

/**
 * Toxic Pit or Incinerator Furnace Kill Zone.
 */
export class HazardZone {
  constructor(def, assets) {
    this.id = def.id || `hazard_${Math.random().toString(36).slice(2, 6)}`;
    this.kind = def.kind || 'toxic'; // 'toxic' | 'incinerator'
    this.center = new THREE.Vector3(def.pos[0], def.pos[1], def.pos[2]);
    this.size = new THREE.Vector3(def.size[0], def.size[1], def.size[2]);

    const texKey = this.kind === 'incinerator' ? 'hazard_stripe_albedo' : 'toxic_sludge_albedo';
    const mat = assets.getSurfaceMaterial(texKey, {
      emissive: this.kind === 'incinerator' ? 0xf24b11 : 0x1d3b12,
      emissiveIntensity: this.kind === 'incinerator' ? 0.85 : 0.35,
      roughness: 0.35
    });

    this.mesh = new THREE.Mesh(new THREE.BoxGeometry(this.size.x, this.size.y, this.size.z), mat);
    this.mesh.position.copy(this.center);
    this.mesh.userData.surfaceType = SURFACE_TYPES.HAZARD;
  }

  contains(pos) {
    return (
      Math.abs(pos.x - this.center.x) < this.size.x * 0.5 &&
      Math.abs(pos.y - this.center.y) < this.size.y * 0.5 + 0.35 &&
      Math.abs(pos.z - this.center.z) < this.size.z * 0.5
    );
  }
}

/**
 * Conveyor Belt (pushes player and props steadily toward incinerator or across industrial bays).
 */
export class ConveyorBelt {
  constructor(def, assets, physicsWorld, rayTargets) {
    this.center = new THREE.Vector3(def.pos[0], def.pos[1], def.pos[2]);
    this.size = new THREE.Vector3(def.size[0], def.size[1], def.size[2]);
    this.velocity = new THREE.Vector3(def.velocity[0], def.velocity[1], def.velocity[2]);
    this.active = def.active !== false;

    const mat = assets.getSurfaceMaterial('panel_metal_dark_albedo', { roughness: 0.65, metalness: 0.4 });
    this.mesh = new THREE.Mesh(new THREE.BoxGeometry(this.size.x, this.size.y, this.size.z), mat);
    this.mesh.position.copy(this.center);
    this.mesh.userData.surfaceType = SURFACE_TYPES.NON_PORTALABLE;
    rayTargets.push(this.mesh);

    // Side hazard trim rails
    const trimMat = assets.getSurfaceMaterial('hazard_stripe_albedo');
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.18, this.size.y + 0.14, this.size.z), trimMat);
    railL.position.set(-this.size.x * 0.5 - 0.09, 0.07, 0);
    const railR = new THREE.Mesh(new THREE.BoxGeometry(0.18, this.size.y + 0.14, this.size.z), trimMat);
    railR.position.set(this.size.x * 0.5 + 0.09, 0.07, 0);
    this.mesh.add(railL, railR);

    physicsWorld.createStaticBox(this.center, this.size);
  }

  update(characterPhysics, physicsObjects) {
    if (!this.active) return;
    const topY = this.center.y + this.size.y * 0.5;
    const p = characterPhysics.position;
    if (
      Math.abs(p.x - this.center.x) < this.size.x * 0.52 &&
      Math.abs(p.z - this.center.z) < this.size.z * 0.52 &&
      Math.abs(p.y - topY) < 0.65
    ) {
      characterPhysics.externalVelocity.add(this.velocity);
    }

    if (physicsObjects && physicsObjects.objects) {
      for (let i = 0; i < physicsObjects.objects.length; i++) {
        const obj = physicsObjects.objects[i];
        if (obj.disintegrating || physicsObjects.heldObject === obj) continue;
        const pos = obj.mesh.position;
        if (
          Math.abs(pos.x - this.center.x) < this.size.x * 0.52 &&
          Math.abs(pos.z - this.center.z) < this.size.z * 0.52 &&
          Math.abs(pos.y - obj.half - topY) < 0.45
        ) {
          const lv = obj.body.linvel();
          obj.body.setLinvel({
            x: lv.x * 0.8 + this.velocity.x * 0.25,
            y: lv.y,
            z: lv.z * 0.8 + this.velocity.z * 0.25
          }, true);
        }
      }
    }
  }
}

/**
 * Checkpoint Volume with subtle floor indicator strip.
 */
export class CheckpointZone {
  constructor(def) {
    this.id = def.id;
    this.position = new THREE.Vector3(def.pos[0], def.pos[1], def.pos[2]);
    this.spawnPos = new THREE.Vector3(
      (def.spawn || def.pos)[0],
      (def.spawn || def.pos)[1],
      (def.spawn || def.pos)[2]
    );
    this.spawnYaw = THREE.MathUtils.degToRad(def.yaw || 0);
    this.radius = def.radius || 2.0;
    this.triggered = false;
  }

  check(playerPos) {
    if (this.triggered) return false;
    if (playerPos.distanceTo(this.position) <= this.radius) {
      this.triggered = true;
      return true;
    }
    return false;
  }
}
