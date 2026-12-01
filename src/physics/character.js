import * as THREE from 'three';
import { CONFIG } from '../config.js';

/**
 * Rapier Kinematic Character Controller wrapper.
 * Handles capsule collision, ground snap, gravity, air control, jumping,
 * external conveyor velocity, and portal momentum preservation.
 */
export class CharacterPhysics {
  constructor(physicsWorld) {
    this.physics = physicsWorld;
    this.body = null;
    this.collider = null;
    this.controller = null;

    this.position = new THREE.Vector3(0, 1.0, 0); // Foot/ground position
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.externalVelocity = new THREE.Vector3(0, 0, 0);
    this.grounded = false;
    this.capsuleCenterOffsetY = CONFIG.player.capsuleHalfHeight + CONFIG.player.capsuleRadius;

    this._desiredMove = { x: 0, y: 0, z: 0 };
  }

  create(spawnPos) {
    const R = this.physics.RAPIER;
    const r = CONFIG.player.capsuleRadius;
    const hh = CONFIG.player.capsuleHalfHeight;
    this.capsuleCenterOffsetY = hh + r;

    this.position.copy(spawnPos);
    this.velocity.set(0, 0, 0);
    this.externalVelocity.set(0, 0, 0);

    const rbDesc = R.RigidBodyDesc.kinematicPositionBased()
      .setTranslation(spawnPos.x, spawnPos.y + this.capsuleCenterOffsetY, spawnPos.z);
    this.body = this.physics.world.createRigidBody(rbDesc);

    const colDesc = R.ColliderDesc.capsule(hh, r);
    this.collider = this.physics.world.createCollider(colDesc, this.body);

    this.controller = this.physics.world.createCharacterController(0.03);
    this.controller.enableAutostep(0.38, 0.25, true);
    this.controller.enableSnapToGround(0.28);
    this.controller.setSlideEnabled(true);
    this.controller.setMaxSlopeClimbAngle(50 * Math.PI / 180);
    this.controller.setMinSlopeSlideAngle(55 * Math.PI / 180);
  }

  setPosition(footPos, resetVelocity = false) {
    this.position.copy(footPos);
    if (resetVelocity) {
      this.velocity.set(0, 0, 0);
    }
    if (this.body) {
      this.body.setNextKinematicTranslation({
        x: footPos.x,
        y: footPos.y + this.capsuleCenterOffsetY,
        z: footPos.z
      });
      this.body.setTranslation({
        x: footPos.x,
        y: footPos.y + this.capsuleCenterOffsetY,
        z: footPos.z
      }, true);
    }
  }

  getCenterPosition(out = new THREE.Vector3()) {
    return out.set(this.position.x, this.position.y + this.capsuleCenterOffsetY, this.position.z);
  }

  update(dt, wishDir, jumpRequested, locked = false) {
    if (!this.body || !this.controller || !this.collider) return;
    if (locked) {
      this.velocity.set(0, 0, 0);
      this.body.setNextKinematicTranslation({
        x: this.position.x,
        y: this.position.y + this.capsuleCenterOffsetY,
        z: this.position.z
      });
      return;
    }

    const moveSpeed = CONFIG.player.moveSpeed * CONFIG.player.sprintMultiplier;
    const wishVx = wishDir.x * moveSpeed;
    const wishVz = wishDir.z * moveSpeed;

    if (this.grounded) {
      // Crisp ground response while preserving brief high-speed momentum if jumping immediately
      const accel = 16.0;
      const t = Math.min(1, accel * dt);
      this.velocity.x += (wishVx - this.velocity.x) * t;
      this.velocity.z += (wishVz - this.velocity.z) * t;

      if (jumpRequested) {
        this.velocity.y = CONFIG.player.jumpSpeed;
        this.grounded = false;
      } else {
        this.velocity.y = -0.5; // Gentle downward stickiness for ground contact
      }
    } else {
      // Air control preserves portal fling momentum while letting the player steer landings
      const airAccel = CONFIG.player.airControl * 12.0;
      this.velocity.x += wishDir.x * airAccel * dt;
      this.velocity.z += wishDir.z * airAccel * dt;

      // Only damp horizontal air speed softly if user isn't moving at high portal-fling velocity
      const hSpeed = Math.hypot(this.velocity.x, this.velocity.z);
      if (hSpeed > CONFIG.portals.maxExitSpeed) {
        const scale = CONFIG.portals.maxExitSpeed / hSpeed;
        this.velocity.x *= scale;
        this.velocity.z *= scale;
      }

      this.velocity.y += CONFIG.physics.gravity * dt;
      if (this.velocity.y < -CONFIG.portals.maxExitSpeed) {
        this.velocity.y = -CONFIG.portals.maxExitSpeed;
      }
    }

    this._desiredMove.x = (this.velocity.x + this.externalVelocity.x) * dt;
    this._desiredMove.y = (this.velocity.y + this.externalVelocity.y) * dt;
    this._desiredMove.z = (this.velocity.z + this.externalVelocity.z) * dt;

    // Exclude player's own collider automatically via computeColliderMovement
    this.controller.computeColliderMovement(this.collider, this._desiredMove);
    const corrected = this.controller.computedMovement();
    this.grounded = this.controller.computedGrounded();

    const cur = this.body.translation();
    const nx = cur.x + corrected.x;
    const ny = cur.y + corrected.y;
    const nz = cur.z + corrected.z;

    this.body.setNextKinematicTranslation({ x: nx, y: ny, z: nz });
    this.position.set(nx, ny - this.capsuleCenterOffsetY, nz);

    // If we hit a ceiling while rising, zero upward velocity
    if (this.velocity.y > 0 && Math.abs(corrected.y) < Math.abs(this._desiredMove.y) * 0.25) {
      this.velocity.y = 0;
    }
    // Zero external velocity each frame (re-applied by conveyors/platforms)
    this.externalVelocity.set(0, 0, 0);
  }
}
