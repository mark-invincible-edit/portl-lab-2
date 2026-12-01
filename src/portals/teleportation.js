import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * Portal Teleportation & Momentum Preservation System.
 *
 * Handles both the player (VR rig offset correction + upright yaw alignment +
 * velocity transformation) and dynamic Rapier physics props (cubes, canisters, turrets).
 */
export class PortalTeleportationSystem {
  constructor(bluePortal, orangePortal, audio, vfx) {
    this.blue = bluePortal;
    this.orange = orangePortal;
    this.audio = audio;
    this.vfx = vfx;

    this.playerCooldown = 0;

    // Pre-allocated scratch objects
    this._rotY180 = new THREE.Matrix4().makeRotationY(Math.PI);
    this._teleportMat = new THREE.Matrix4();
    this._teleportQuat = new THREE.Quaternion();
    this._delta = new THREE.Vector3();
    this._center = new THREE.Vector3();
    this._newPos = new THREE.Vector3();
    this._newVel = new THREE.Vector3();
    this._fwd = new THREE.Vector3();
    this._newFwd = new THREE.Vector3();
    this._headWorldBefore = new THREE.Vector3();
    this._headLocal = new THREE.Vector3();
    this._propPos = new THREE.Vector3();
    this._propVel = new THREE.Vector3();
    this._propQuat = new THREE.Quaternion();
  }

  computeTeleportTransform(src, dst) {
    this._teleportMat.copy(dst.matrixWorld).multiply(this._rotY180).multiply(src.matrixWorldInverse);
    this._teleportQuat.setFromRotationMatrix(this._teleportMat);
  }

  isInsideAperture(point, portal, margin = 0.94) {
    this._delta.subVectors(point, portal.position);
    const localX = this._delta.dot(portal.right) / (portal.width * 0.5 * margin);
    const localY = this._delta.dot(portal.up) / (portal.height * 0.5 * margin);
    return (localX * localX + localY * localY) <= 1.15;
  }

  update(dt, playerRig, characterPhysics, physicsObjects, turrets = []) {
    if (this.playerCooldown > 0) {
      this.playerCooldown = Math.max(0, this.playerCooldown - dt);
    }

    if (!this.blue.isOpen || !this.orange.isOpen) return;

    // 1. Check Player Crossing
    if (this.playerCooldown <= 0) {
      this.checkPlayerPortal(this.blue, this.orange, playerRig, characterPhysics) ||
        this.checkPlayerPortal(this.orange, this.blue, playerRig, characterPhysics);
    }

    // 2. Check Physics Props Crossing (Weighted Cubes, Reflector Cubes, Canisters)
    if (physicsObjects && physicsObjects.objects) {
      for (let i = 0; i < physicsObjects.objects.length; i++) {
        const prop = physicsObjects.objects[i];
        if (prop.disintegrating || prop.teleportCooldown > 0) continue;
        // Skip currently held object unless player themselves teleports (which carries it cleanly)
        if (physicsObjects.heldObject === prop) continue;
        this.checkPropPortal(this.blue, this.orange, prop) ||
          this.checkPropPortal(this.orange, this.blue, prop);
      }
    }

    // 3. Check Turrets Crossing (dropping a turret through a portal disables/relocates it!)
    if (turrets && turrets.length > 0) {
      for (let i = 0; i < turrets.length; i++) {
        const turret = turrets[i];
        if (!turret || turret.disabled || turret.teleportCooldown > 0) continue;
        this.checkTurretPortal(this.blue, this.orange, turret) ||
          this.checkTurretPortal(this.orange, this.blue, turret);
      }
    }
  }

  checkPlayerPortal(src, dst, playerRig, characterPhysics) {
    characterPhysics.getCenterPosition(this._center);
    this._delta.subVectors(this._center, src.position);
    const signedDist = this._delta.dot(src.normal);

    // Trigger right as player capsule reaches the portal opening while moving toward it
    const triggerDist = CONFIG.player.capsuleRadius + 0.16;
    if (signedDist > triggerDist || signedDist < -0.75) return false;

    const velToward = characterPhysics.velocity.dot(src.normal);
    // For floor portals, also allow standing/falling directly into the aperture
    const isFloorPortal = src.normal.y > 0.7;
    if (velToward > -0.15 && !(isFloorPortal && signedDist < triggerDist * 0.92)) {
      return false;
    }

    if (!this.isInsideAperture(this._center, src, 1.0)) return false;

    this.teleportPlayer(src, dst, playerRig, characterPhysics);
    return true;
  }

  teleportPlayer(src, dst, playerRig, characterPhysics) {
    this.computeTeleportTransform(src, dst);

    // 1. Capture headset world position before teleport for seamless VR rig offset correction
    playerRig.camera.getWorldPosition(this._headWorldBefore);
    playerRig.getForwardHorizontal(this._fwd);

    // 2. Transform player capsule center through M_teleport
    characterPhysics.getCenterPosition(this._center);
    this._newPos.copy(this._center).applyMatrix4(this._teleportMat);

    // Push slightly outward along dst.normal so the capsule exits cleanly in front of the wall/floor
    const exitClearance = dst.normal.y > 0.7
      ? (characterPhysics.capsuleCenterOffsetY + 0.15)
      : (CONFIG.player.capsuleRadius + 0.28);
    this._newPos.addScaledVector(dst.normal, exitClearance);

    // 3. Transform velocity and preserve full momentum magnitude for fling puzzles
    const incomingSpeed = characterPhysics.velocity.length();
    this._newVel.copy(characterPhysics.velocity).applyQuaternion(this._teleportQuat);

    // Ensure exiting a floor or angled portal always gives enough clearance to escape the rim
    const exitAlongNormal = this._newVel.dot(dst.normal);
    const minExit = dst.normal.y > 0.7 ? CONFIG.portals.minFloorExitSpeed : 2.1;
    if (exitAlongNormal < minExit) {
      this._newVel.addScaledVector(dst.normal, minExit - exitAlongNormal);
    }

    // Clamp peak fling velocity to keep Rapier collisions crisp and VR comfortable
    const outSpeed = Math.max(incomingSpeed, this._newVel.length());
    if (outSpeed > CONFIG.portals.maxExitSpeed) {
      this._newVel.multiplyScalar(CONFIG.portals.maxExitSpeed / this._newVel.length());
    }

    // 4. Compute upright-only yaw rotation so the player never tilts sideways or upside down
    this._newFwd.copy(this._fwd).applyQuaternion(this._teleportQuat);
    this._newFwd.y = 0;
    let deltaYaw = 0;
    if (this._newFwd.lengthSq() > 0.0004) {
      this._newFwd.normalize();
      const oldYaw = Math.atan2(this._fwd.x, this._fwd.z);
      const newYaw = Math.atan2(this._newFwd.x, this._newFwd.z);
      deltaYaw = newYaw - oldYaw;
    } else if (Math.abs(dst.normal.y) < 0.7) {
      // Exiting a vertical wall from a floor drop: face directly out of the destination wall
      const oldYaw = Math.atan2(this._fwd.x, this._fwd.z);
      const wallYaw = Math.atan2(dst.normal.x, dst.normal.z);
      deltaYaw = wallYaw - oldYaw;
    }

    // 5. Apply physics foot position and velocity
    const newFootPos = new THREE.Vector3(
      this._newPos.x,
      this._newPos.y - characterPhysics.capsuleCenterOffsetY,
      this._newPos.z
    );
    characterPhysics.setPosition(newFootPos, false);
    characterPhysics.velocity.copy(this._newVel);
    characterPhysics.grounded = false;

    // 6. Apply yaw + XR local-floor offset correction so headset arrives without visible popping
    playerRig.applyPortalYawAndOffset(deltaYaw, newFootPos);

    this.playerCooldown = CONFIG.portals.teleportCooldown;
    this.audio.play('portal_enter', newFootPos, 0.9);
    this.vfx.spawnPortalBurst(dst.position, dst.colorHex, 14);
  }

  checkPropPortal(src, dst, prop) {
    const t = prop.body.translation();
    this._propPos.set(t.x, t.y, t.z);
    this._delta.subVectors(this._propPos, src.position);
    const signedDist = this._delta.dot(src.normal);

    const threshold = prop.half + 0.16;
    if (signedDist > threshold || signedDist < -0.65) return false;

    const lv = prop.body.linvel();
    this._propVel.set(lv.x, lv.y, lv.z);
    const velToward = this._propVel.dot(src.normal);
    const isFloor = src.normal.y > 0.7;
    if (velToward > -0.1 && !(isFloor && signedDist < threshold)) return false;

    if (!this.isInsideAperture(this._propPos, src, 1.05)) return false;

    this.computeTeleportTransform(src, dst);
    this._newPos.copy(this._propPos).applyMatrix4(this._teleportMat);
    this._newPos.addScaledVector(dst.normal, prop.half + 0.24);

    this._newVel.copy(this._propVel).applyQuaternion(this._teleportQuat);
    const outNormal = this._newVel.dot(dst.normal);
    if (outNormal < 2.2) {
      this._newVel.addScaledVector(dst.normal, 2.2 - outNormal);
    }
    if (this._newVel.length() > CONFIG.portals.maxExitSpeed) {
      this._newVel.setLength(CONFIG.portals.maxExitSpeed);
    }

    const r = prop.body.rotation();
    this._propQuat.set(r.x, r.y, r.z, r.w).premultiply(this._teleportQuat);

    prop.body.setTranslation({ x: this._newPos.x, y: this._newPos.y, z: this._newPos.z }, true);
    prop.body.setRotation({
      x: this._propQuat.x,
      y: this._propQuat.y,
      z: this._propQuat.z,
      w: this._propQuat.w
    }, true);
    prop.body.setLinvel({ x: this._newVel.x, y: this._newVel.y, z: this._newVel.z }, true);
    prop.teleportCooldown = CONFIG.portals.teleportCooldown;

    this.audio.play('portal_enter', this._newPos, 0.7);
    this.vfx.spawnPortalBurst(dst.position, dst.colorHex, 10);
    return true;
  }

  checkTurretPortal(src, dst, turret) {
    // Allow floor portal placed directly underneath a turret to drop/reposition and disable it!
    this._propPos.copy(turret.group.position);
    this._delta.subVectors(this._propPos, src.position);
    const signedDist = this._delta.dot(src.normal);
    if (Math.abs(signedDist) > 0.85) return false;
    if (!this.isInsideAperture(this._propPos, src, 1.15)) return false;

    this.computeTeleportTransform(src, dst);
    this._newPos.copy(this._propPos).applyMatrix4(this._teleportMat);
    this._newPos.addScaledVector(dst.normal, 0.75);
    turret.teleportAndTipOver(this._newPos, dst.normal);
    this.audio.play('portal_enter', this._newPos, 0.85);
    this.vfx.spawnPortalBurst(dst.position, dst.colorHex, 14);
    return true;
  }
}
